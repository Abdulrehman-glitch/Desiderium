use std::{
    fs,
    io::Cursor,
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

const MAX_SOURCE_BYTES: u64 = 100 * 1024 * 1024;
const MAX_IMAGE_DIMENSION: u32 = 20_000;
const MAX_DECODE_BYTES: u64 = 192 * 1024 * 1024;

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

#[derive(Debug, Error)]
pub enum MemoryError {
    #[error("The local memory library could not be accessed.")]
    Io(#[from] std::io::Error),
    #[error("The local memory index could not be accessed.")]
    Database(#[from] rusqlite::Error),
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

        let repository = Self {
            database_path: app_data_dir.join("desiderium.sqlite3"),
            library_dir,
        };
        let connection = repository.connection()?;
        connection.execute_batch(
            "PRAGMA journal_mode = WAL;
             PRAGMA foreign_keys = ON;
             CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY NOT NULL,
                sha256 TEXT NOT NULL UNIQUE,
                original_name TEXT NOT NULL,
                managed_filename TEXT NOT NULL UNIQUE,
                mime_type TEXT NOT NULL,
                width INTEGER NOT NULL,
                height INTEGER NOT NULL,
                imported_at TEXT NOT NULL
             );
             CREATE INDEX IF NOT EXISTS memories_imported_at
                ON memories(imported_at DESC);",
        )?;

        Ok(repository)
    }

    pub fn list(&self) -> Result<Vec<MemoryRecord>, MemoryError> {
        let connection = self.connection()?;
        let mut statement = connection.prepare(
            "SELECT id, original_name, managed_filename, mime_type, width, height, imported_at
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
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;

        Ok(records)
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

    fn connection(&self) -> Result<Connection, rusqlite::Error> {
        let connection = Connection::open(&self.database_path)?;
        connection.busy_timeout(Duration::from_secs(5))?;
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
            fs::write(pending.path(), &bytes)?;
            fs::rename(pending.path(), &managed_path)?;
            pending.retain();
        }

        let id = Uuid::new_v4().to_string();
        let original_name = display_name(source);
        let imported_at = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);
        let transaction = connection.transaction()?;
        let insertion = transaction.execute(
            "INSERT INTO memories
                (id, sha256, original_name, managed_filename, mime_type, width, height, imported_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                id,
                sha256,
                original_name,
                managed_filename,
                mime_type,
                width,
                height,
                imported_at,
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
        }))
    }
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
