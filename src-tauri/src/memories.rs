use std::{
    fs::{self, File},
    io::{Cursor, Write},
    path::{Path, PathBuf},
    time::Duration,
};

use chrono::{SecondsFormat, Utc};
use image::{GenericImageView, ImageError, ImageFormat, ImageReader, Limits};
use rusqlite::{Connection, OptionalExtension, params};
use serde::Serialize;
use sha2::{Digest, Sha256};
use thiserror::Error;
use uuid::Uuid;

use crate::photo_metadata::extract_photo_metadata;

const MAX_SOURCE_BYTES: u64 = 100 * 1024 * 1024;
const MAX_IMAGE_DIMENSION: u32 = 20_000;
const MAX_DECODE_BYTES: u64 = 192 * 1024 * 1024;
const SCHEMA_VERSION: i64 = 2;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MemoryRecord {
    pub id: String,
    pub original_name: String,
    pub managed_path: String,
    pub mime_type: String,
    pub width: u32,
    pub height: u32,
    pub imported_at: String,
    pub captured_at: Option<String>,
    pub orientation: Option<u16>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportFailure {
    pub file_name: String,
    pub message: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportReport {
    pub imported: Vec<MemoryRecord>,
    pub duplicate_count: usize,
    pub failures: Vec<ImportFailure>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RemovalReport {
    pub removed_id: String,
    pub cleanup_pending: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LibrarySnapshot {
    pub memories: Vec<MemoryRecord>,
    pub startup_notice: Option<String>,
}

#[derive(Debug, Error)]
pub enum MemoryError {
    #[error("The local memory library could not be accessed.")]
    Io(#[from] std::io::Error),
    #[error("The local memory index could not be accessed.")]
    Database(#[from] rusqlite::Error),
    #[error("The local memory index uses a newer schema and cannot be opened safely.")]
    NewerSchema,
    #[error("The local memory index has an invalid schema.")]
    InvalidSchema,
    #[error("That memory is no longer in Desiderium.")]
    NotFound,
    #[error("The managed photograph path in the local index is unsafe.")]
    UnsafeManagedPath,
    #[error("The managed photograph could not be restored after a database failure.")]
    RestoreFailed,
}

#[derive(Debug, Error)]
enum ImportItemError {
    #[error("The selected item is not a regular file.")]
    NotAFile,
    #[error("The file is empty.")]
    Empty,
    #[error("The image is larger than 100 MB.")]
    TooLarge,
    #[error("The file is not a supported image.")]
    UnsupportedFormat,
    #[error("The image is corrupt or could not be decoded.")]
    InvalidImage,
    #[error("The image exceeds Desiderium's safe image limits.")]
    UnsafeDimensions,
    #[error("The image could not be read.")]
    Read(#[from] std::io::Error),
    #[error("The image could not be added to the local index.")]
    Database(#[from] rusqlite::Error),
}

#[derive(Debug)]
enum IngestOutcome {
    Imported(MemoryRecord),
    Duplicate,
}

#[derive(Debug, Clone)]
pub struct MemoryRepository {
    database_path: PathBuf,
    library_dir: PathBuf,
    startup_notice: Option<String>,
}

#[derive(Debug)]
pub(crate) struct PendingManagedFile {
    path: PathBuf,
    retained: bool,
}

impl PendingManagedFile {
    pub(crate) fn new(path: PathBuf) -> Self {
        Self {
            path,
            retained: false,
        }
    }

    fn path(&self) -> &Path {
        &self.path
    }

    fn retain(mut self) {
        self.retained = true;
    }
}

impl Drop for PendingManagedFile {
    fn drop(&mut self) {
        if !self.retained {
            let _ = fs::remove_file(&self.path);
        }
    }
}

impl MemoryRepository {
    pub fn open(app_data_dir: impl AsRef<Path>) -> Result<Self, MemoryError> {
        let app_data_dir = app_data_dir.as_ref();
        let library_dir = app_data_dir.join("memories");
        fs::create_dir_all(&library_dir)?;

        let mut repository = Self {
            database_path: app_data_dir.join("desiderium.sqlite3"),
            library_dir,
            startup_notice: None,
        };
        let mut connection = repository.connection()?;
        connection.execute_batch("PRAGMA journal_mode = WAL;")?;
        let should_backfill_metadata = initialize_schema(&mut connection)?;
        drop(connection);
        if should_backfill_metadata {
            repository.backfill_photo_metadata()?;
        }
        let deferred_cleanup =
            repository.reconcile_tombstones()? + repository.reconcile_interrupted_imports()?;
        if deferred_cleanup > 0 {
            repository.startup_notice = Some(
                "Some local file cleanup is still pending. Desiderium will try again next time."
                    .to_owned(),
            );
        }

        Ok(repository)
    }

    pub fn list(&self) -> Result<Vec<MemoryRecord>, MemoryError> {
        let connection = self.connection()?;
        let mut statement = connection.prepare(
            "SELECT id, original_name, managed_filename, mime_type, width, height, imported_at,
                    captured_at, orientation
             FROM memories
             ORDER BY imported_at DESC, id DESC",
        )?;
        let records = statement
            .query_map([], |row| {
                let managed_filename: String = row.get(2)?;
                Ok(MemoryRecord {
                    id: row.get(0)?,
                    original_name: row.get(1)?,
                    managed_path: self
                        .library_dir
                        .join(managed_filename)
                        .to_string_lossy()
                        .into_owned(),
                    mime_type: row.get(3)?,
                    width: row.get(4)?,
                    height: row.get(5)?,
                    imported_at: row.get(6)?,
                    captured_at: row.get(7)?,
                    orientation: row.get(8)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;

        Ok(records)
    }

    pub fn snapshot(&self) -> Result<LibrarySnapshot, MemoryError> {
        Ok(LibrarySnapshot {
            memories: self.list()?,
            startup_notice: self.startup_notice.clone(),
        })
    }

    pub fn ingest_paths(&self, paths: &[PathBuf]) -> Result<ImportReport, MemoryError> {
        let mut report = ImportReport {
            imported: Vec::new(),
            duplicate_count: 0,
            failures: Vec::new(),
        };

        for path in paths {
            match self.ingest_one(path) {
                Ok(IngestOutcome::Imported(memory)) => report.imported.push(memory),
                Ok(IngestOutcome::Duplicate) => report.duplicate_count += 1,
                Err(error) => report.failures.push(ImportFailure {
                    file_name: display_name(path),
                    message: error.to_string(),
                }),
            }
        }

        Ok(report)
    }

    pub fn remove(&self, id: &str) -> Result<RemovalReport, MemoryError> {
        self.remove_with_cleanup(id, |path| fs::remove_file(path))
    }

    pub(crate) fn remove_with_cleanup(
        &self,
        id: &str,
        cleanup: impl FnOnce(&Path) -> std::io::Result<()>,
    ) -> Result<RemovalReport, MemoryError> {
        self.reconcile_tombstones()?;
        let mut connection = self.connection()?;
        let transaction = connection.transaction()?;
        let managed_filename = transaction
            .query_row(
                "SELECT managed_filename FROM memories WHERE id = ?1",
                [id],
                |row| row.get::<_, String>(0),
            )
            .optional()?
            .ok_or(MemoryError::NotFound)?;
        let managed_path = self.safe_managed_path(&managed_filename)?;
        let tombstone_path = self
            .library_dir
            .join(format!(".{managed_filename}.removing"));
        let moved_file = if managed_path.exists() {
            fs::rename(&managed_path, &tombstone_path)?;
            true
        } else {
            false
        };

        let deletion = transaction.execute("DELETE FROM memories WHERE id = ?1", [id]);
        let deleted = match deletion {
            Ok(count) => count,
            Err(error) => {
                drop(transaction);
                self.restore_after_failed_delete(moved_file, &tombstone_path, &managed_path)?;
                return Err(MemoryError::Database(error));
            }
        };
        if deleted != 1 {
            drop(transaction);
            self.restore_after_failed_delete(moved_file, &tombstone_path, &managed_path)?;
            return Err(MemoryError::NotFound);
        }
        if let Err(error) = transaction.commit() {
            self.restore_after_failed_delete(moved_file, &tombstone_path, &managed_path)?;
            return Err(MemoryError::Database(error));
        }

        let cleanup_pending = moved_file && cleanup(&tombstone_path).is_err();
        Ok(RemovalReport {
            removed_id: id.to_owned(),
            cleanup_pending,
        })
    }

    fn restore_after_failed_delete(
        &self,
        moved_file: bool,
        tombstone_path: &Path,
        managed_path: &Path,
    ) -> Result<(), MemoryError> {
        if moved_file {
            fs::rename(tombstone_path, managed_path).map_err(|_| MemoryError::RestoreFailed)?;
        }
        Ok(())
    }

    fn backfill_photo_metadata(&self) -> Result<(), MemoryError> {
        let mut connection = self.connection()?;
        let candidates = {
            let mut statement = connection.prepare(
                "SELECT id, managed_filename
                 FROM memories
                 WHERE captured_at IS NULL OR orientation IS NULL",
            )?;
            statement
                .query_map([], |row| {
                    Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
                })?
                .collect::<Result<Vec<_>, _>>()?
        };
        let transaction = connection.transaction()?;
        for (id, managed_filename) in candidates {
            let managed_path = self.safe_managed_path(&managed_filename)?;
            let Ok(bytes) = fs::read(managed_path) else {
                continue;
            };
            let metadata = extract_photo_metadata(&bytes);
            if metadata.captured_at.is_none() && metadata.orientation.is_none() {
                continue;
            }
            transaction.execute(
                "UPDATE memories
                 SET captured_at = COALESCE(captured_at, ?1),
                     orientation = COALESCE(orientation, ?2)
                 WHERE id = ?3",
                params![metadata.captured_at, metadata.orientation, id],
            )?;
        }
        transaction.commit()?;
        Ok(())
    }

    fn reconcile_interrupted_imports(&self) -> Result<usize, MemoryError> {
        let mut deferred = 0;
        for entry in fs::read_dir(&self.library_dir)? {
            let Ok(entry) = entry else {
                deferred += 1;
                continue;
            };
            let Ok(file_type) = entry.file_type() else {
                deferred += 1;
                continue;
            };
            if !file_type.is_file() {
                continue;
            }
            let file_name = entry.file_name();
            let Some(file_name) = file_name.to_str() else {
                continue;
            };
            if file_name.starts_with('.')
                && file_name.ends_with(".importing")
                && fs::remove_file(entry.path()).is_err()
            {
                deferred += 1;
            }
        }
        Ok(deferred)
    }

    fn safe_managed_path(&self, managed_filename: &str) -> Result<PathBuf, MemoryError> {
        let relative = Path::new(managed_filename);
        if relative.file_name().and_then(|name| name.to_str()) != Some(managed_filename)
            || relative.components().count() != 1
        {
            return Err(MemoryError::UnsafeManagedPath);
        }
        Ok(self.library_dir.join(relative))
    }

    fn reconcile_tombstones(&self) -> Result<usize, MemoryError> {
        let connection = self.connection()?;
        let mut deferred = 0;
        for entry in fs::read_dir(&self.library_dir)? {
            let Ok(entry) = entry else {
                deferred += 1;
                continue;
            };
            let Ok(file_type) = entry.file_type() else {
                deferred += 1;
                continue;
            };
            if !file_type.is_file() {
                continue;
            }
            let file_name = entry.file_name();
            let Some(file_name) = file_name.to_str() else {
                continue;
            };
            let Some(managed_filename) = file_name
                .strip_prefix('.')
                .and_then(|name| name.strip_suffix(".removing"))
            else {
                continue;
            };
            let Ok(managed_path) = self.safe_managed_path(managed_filename) else {
                deferred += 1;
                continue;
            };
            let record_exists = connection
                .query_row(
                    "SELECT 1 FROM memories WHERE managed_filename = ?1 LIMIT 1",
                    [managed_filename],
                    |_| Ok(()),
                )
                .optional()?
                .is_some();
            if record_exists && !managed_path.exists() {
                if fs::rename(entry.path(), managed_path).is_err() {
                    deferred += 1;
                }
            } else if fs::remove_file(entry.path()).is_err() {
                deferred += 1;
            }
        }
        Ok(deferred)
    }

    fn connection(&self) -> Result<Connection, rusqlite::Error> {
        let connection = Connection::open(&self.database_path)?;
        connection.busy_timeout(Duration::from_secs(5))?;
        connection.execute_batch("PRAGMA foreign_keys = ON;")?;
        Ok(connection)
    }

    fn ingest_one(&self, source: &Path) -> Result<IngestOutcome, ImportItemError> {
        let metadata = fs::metadata(source)?;
        if !metadata.is_file() {
            return Err(ImportItemError::NotAFile);
        }
        if metadata.len() == 0 {
            return Err(ImportItemError::Empty);
        }
        if metadata.len() > MAX_SOURCE_BYTES {
            return Err(ImportItemError::TooLarge);
        }

        let bytes = fs::read(source)?;
        let mut reader = ImageReader::new(Cursor::new(&bytes))
            .with_guessed_format()
            .map_err(|_| ImportItemError::InvalidImage)?;
        let format = reader.format().ok_or(ImportItemError::UnsupportedFormat)?;
        let (extension, mime_type) = supported_format(format)?;
        let mut limits = Limits::default();
        limits.max_image_width = Some(MAX_IMAGE_DIMENSION);
        limits.max_image_height = Some(MAX_IMAGE_DIMENSION);
        limits.max_alloc = Some(MAX_DECODE_BYTES);
        reader.limits(limits);
        let image = reader.decode().map_err(|error| match error {
            ImageError::Limits(_) => ImportItemError::UnsafeDimensions,
            _ => ImportItemError::InvalidImage,
        })?;
        let (width, height) = image.dimensions();
        let photo_metadata = extract_photo_metadata(&bytes);

        let sha256 = hex::encode(Sha256::digest(&bytes));
        let mut connection = self.connection()?;
        let duplicate_exists = connection
            .query_row(
                "SELECT 1 FROM memories WHERE sha256 = ?1 LIMIT 1",
                [&sha256],
                |_| Ok(()),
            )
            .optional()?
            .is_some();
        if duplicate_exists {
            return Ok(IngestOutcome::Duplicate);
        }

        let managed_filename = format!("{sha256}.{extension}");
        let managed_path = self.library_dir.join(&managed_filename);
        let created_managed_file = !managed_path.exists();
        if created_managed_file {
            let pending = PendingManagedFile::new(
                self.library_dir
                    .join(format!(".{}.importing", Uuid::new_v4())),
            );
            let mut pending_file = File::create(pending.path())?;
            pending_file.write_all(&bytes)?;
            pending_file.sync_all()?;
            drop(pending_file);
            fs::rename(pending.path(), &managed_path)?;
            pending.retain();
        }

        let id = Uuid::new_v4().to_string();
        let original_name = display_name(source);
        let imported_at = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);
        let transaction = connection.transaction()?;
        let insertion = transaction.execute(
            "INSERT INTO memories
                (id, sha256, original_name, managed_filename, mime_type, width, height, imported_at,
                 captured_at, orientation)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![
                id,
                sha256,
                original_name,
                managed_filename,
                mime_type,
                width,
                height,
                imported_at,
                photo_metadata.captured_at,
                photo_metadata.orientation,
            ],
        );
        if let Err(error) = insertion.and_then(|_| transaction.commit()) {
            if created_managed_file {
                let _ = fs::remove_file(&managed_path);
            }
            return Err(ImportItemError::Database(error));
        }

        Ok(IngestOutcome::Imported(MemoryRecord {
            id,
            original_name,
            managed_path: managed_path.to_string_lossy().into_owned(),
            mime_type: mime_type.to_owned(),
            width,
            height,
            imported_at,
            captured_at: photo_metadata.captured_at,
            orientation: photo_metadata.orientation,
        }))
    }
}

fn initialize_schema(connection: &mut Connection) -> Result<bool, MemoryError> {
    let version: i64 = connection.query_row("PRAGMA user_version", [], |row| row.get(0))?;
    if version > SCHEMA_VERSION {
        return Err(MemoryError::NewerSchema);
    }

    let transaction = connection.transaction()?;
    transaction.execute_batch(
        "CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY NOT NULL,
                sha256 TEXT NOT NULL UNIQUE,
                original_name TEXT NOT NULL,
                managed_filename TEXT NOT NULL UNIQUE,
                mime_type TEXT NOT NULL,
                width INTEGER NOT NULL,
                height INTEGER NOT NULL,
                imported_at TEXT NOT NULL,
                captured_at TEXT,
                orientation INTEGER
             );",
    )?;

    let columns = {
        let mut statement = transaction.prepare("PRAGMA table_info(memories)")?;
        statement
            .query_map([], |row| row.get::<_, String>(1))?
            .collect::<Result<Vec<_>, _>>()?
    };
    for required in [
        "id",
        "sha256",
        "original_name",
        "managed_filename",
        "mime_type",
        "width",
        "height",
        "imported_at",
    ] {
        if !columns.iter().any(|column| column == required) {
            return Err(MemoryError::InvalidSchema);
        }
    }
    if !columns.iter().any(|column| column == "captured_at") {
        transaction.execute("ALTER TABLE memories ADD COLUMN captured_at TEXT", [])?;
    }
    if !columns.iter().any(|column| column == "orientation") {
        transaction.execute("ALTER TABLE memories ADD COLUMN orientation INTEGER", [])?;
    }
    transaction.execute_batch(
        "CREATE INDEX IF NOT EXISTS memories_imported_at ON memories(imported_at DESC);
         PRAGMA user_version = 2;",
    )?;
    transaction.commit()?;
    Ok(version < SCHEMA_VERSION)
}

fn display_name(path: &Path) -> String {
    path.file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("Selected image")
        .to_owned()
}

fn supported_format(format: ImageFormat) -> Result<(&'static str, &'static str), ImportItemError> {
    match format {
        ImageFormat::Png => Ok(("png", "image/png")),
        ImageFormat::Jpeg => Ok(("jpg", "image/jpeg")),
        ImageFormat::WebP => Ok(("webp", "image/webp")),
        ImageFormat::Gif => Ok(("gif", "image/gif")),
        ImageFormat::Bmp => Ok(("bmp", "image/bmp")),
        ImageFormat::Tiff => Ok(("tiff", "image/tiff")),
        _ => Err(ImportItemError::UnsupportedFormat),
    }
}
