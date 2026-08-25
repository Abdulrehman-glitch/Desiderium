use std::{fs, path::Path};

#[cfg(windows)]
use std::os::windows::fs::OpenOptionsExt;

use image::{Rgb, RgbImage};
use rusqlite::Connection;
use tempfile::tempdir;

use crate::memories::{MemoryRepository, PendingManagedFile};

fn write_test_image(path: &Path, color: [u8; 3]) {
    RgbImage::from_pixel(24, 16, Rgb(color))
        .save(path)
        .expect("test image should be writable");
}

#[test]
fn imports_a_valid_image_into_the_managed_library() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("evening.png");
    write_test_image(&source, [32, 48, 64]);
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");

    let report = repository
        .ingest_paths(&[source])
        .expect("import should complete");

    assert_eq!(report.imported.len(), 1);
    assert_eq!(report.duplicate_count, 0);
    assert!(report.failures.is_empty());
    let memory = &report.imported[0];
    assert_eq!(memory.original_name, "evening.png");
    assert_eq!((memory.width, memory.height), (24, 16));
    assert_eq!(memory.mime_type, "image/png");
    assert_eq!(memory.captured_at, None);
    assert_eq!(memory.orientation, None);
    assert!(Path::new(&memory.managed_path).is_file());
    assert!(Path::new(&memory.managed_path).starts_with(root.path().join("memories")));
}

fn write_test_jpeg_with_exif(path: &Path) {
    RgbImage::from_pixel(24, 16, Rgb([40, 50, 60]))
        .save(path)
        .expect("test JPEG should be writable");
    let jpeg = fs::read(path).expect("test JPEG should be readable");
    assert_eq!(&jpeg[..2], &[0xff, 0xd8]);

    let mut tiff = Vec::new();
    tiff.extend_from_slice(b"II");
    tiff.extend_from_slice(&42_u16.to_le_bytes());
    tiff.extend_from_slice(&8_u32.to_le_bytes());
    tiff.extend_from_slice(&2_u16.to_le_bytes());
    tiff.extend_from_slice(&0x0112_u16.to_le_bytes());
    tiff.extend_from_slice(&3_u16.to_le_bytes());
    tiff.extend_from_slice(&1_u32.to_le_bytes());
    tiff.extend_from_slice(&6_u16.to_le_bytes());
    tiff.extend_from_slice(&0_u16.to_le_bytes());
    tiff.extend_from_slice(&0x8769_u16.to_le_bytes());
    tiff.extend_from_slice(&4_u16.to_le_bytes());
    tiff.extend_from_slice(&1_u32.to_le_bytes());
    tiff.extend_from_slice(&38_u32.to_le_bytes());
    tiff.extend_from_slice(&0_u32.to_le_bytes());
    tiff.extend_from_slice(&2_u16.to_le_bytes());
    tiff.extend_from_slice(&0x9003_u16.to_le_bytes());
    tiff.extend_from_slice(&2_u16.to_le_bytes());
    tiff.extend_from_slice(&20_u32.to_le_bytes());
    tiff.extend_from_slice(&68_u32.to_le_bytes());
    tiff.extend_from_slice(&0x9011_u16.to_le_bytes());
    tiff.extend_from_slice(&2_u16.to_le_bytes());
    tiff.extend_from_slice(&7_u32.to_le_bytes());
    tiff.extend_from_slice(&88_u32.to_le_bytes());
    tiff.extend_from_slice(&0_u32.to_le_bytes());
    tiff.extend_from_slice(b"2021:07:03 18:04:59\0");
    tiff.extend_from_slice(b"+05:30\0");

    let mut app1 = b"Exif\0\0".to_vec();
    app1.extend_from_slice(&tiff);
    let segment_length = u16::try_from(app1.len() + 2).expect("test EXIF should fit APP1");
    let mut encoded = jpeg[..2].to_vec();
    encoded.extend_from_slice(&[0xff, 0xe1]);
    encoded.extend_from_slice(&segment_length.to_be_bytes());
    encoded.extend_from_slice(&app1);
    encoded.extend_from_slice(&jpeg[2..]);
    fs::write(path, encoded).expect("EXIF test JPEG should be writable");
}

#[test]
fn persists_only_the_useful_exif_fields() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("oriented.jpg");
    write_test_jpeg_with_exif(&source);
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");

    let report = repository
        .ingest_paths(&[source])
        .expect("metadata import should complete");
    let memory = report.imported.first().expect("image should import");

    assert_eq!(
        memory.captured_at.as_deref(),
        Some("2021-07-03T18:04:59+05:30")
    );
    assert_eq!(memory.orientation, Some(6));
    let persisted = repository.list().expect("library should load");
    assert_eq!(persisted[0].captured_at, memory.captured_at);
    assert_eq!(persisted[0].orientation, memory.orientation);
}

#[test]
fn migrates_the_existing_unversioned_memory_schema_in_place() {
    let root = tempdir().expect("temporary app data should be available");
    let database_path = root.path().join("desiderium.sqlite3");
    let connection = Connection::open(&database_path).expect("legacy database should open");
    connection
        .execute_batch(
            "CREATE TABLE memories (
                id TEXT PRIMARY KEY NOT NULL,
                sha256 TEXT NOT NULL UNIQUE,
                original_name TEXT NOT NULL,
                managed_filename TEXT NOT NULL UNIQUE,
                mime_type TEXT NOT NULL,
                width INTEGER NOT NULL,
                height INTEGER NOT NULL,
                imported_at TEXT NOT NULL
             );",
        )
        .expect("legacy schema should be created");
    drop(connection);

    MemoryRepository::open(root.path()).expect("legacy repository should migrate");

    let connection = Connection::open(database_path).expect("migrated database should open");
    let version: i64 = connection
        .query_row("PRAGMA user_version", [], |row| row.get(0))
        .expect("schema version should be readable");
    let mut statement = connection
        .prepare("PRAGMA table_info(memories)")
        .expect("schema should be readable");
    let columns = statement
        .query_map([], |row| row.get::<_, String>(1))
        .expect("columns should be queried")
        .collect::<Result<Vec<_>, _>>()
        .expect("columns should decode");

    assert_eq!(version, 2);
    assert!(columns.contains(&"captured_at".to_owned()));
    assert!(columns.contains(&"orientation".to_owned()));
}

#[test]
fn refuses_a_newer_database_schema_without_modifying_it() {
    let root = tempdir().expect("temporary app data should be available");
    let database_path = root.path().join("desiderium.sqlite3");
    Connection::open(&database_path)
        .expect("future database should open")
        .execute_batch("PRAGMA user_version = 99;")
        .expect("future version should be set");

    let error = MemoryRepository::open(root.path()).expect_err("future schema must be refused");

    assert!(error.to_string().contains("newer schema"));
    let version: i64 = Connection::open(database_path)
        .expect("future database should reopen")
        .query_row("PRAGMA user_version", [], |row| row.get(0))
        .expect("future version should remain readable");
    assert_eq!(version, 99);
}

#[test]
fn refuses_an_invalid_memories_table_instead_of_guessing_at_repairs() {
    let root = tempdir().expect("temporary app data should be available");
    Connection::open(root.path().join("desiderium.sqlite3"))
        .expect("invalid database should open")
        .execute_batch("CREATE TABLE memories (id TEXT PRIMARY KEY NOT NULL);")
        .expect("invalid table should be created");

    let error = MemoryRepository::open(root.path()).expect_err("invalid schema must be refused");

    assert!(error.to_string().contains("invalid schema"));
}

#[test]
fn reports_duplicate_bytes_without_creating_another_record() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let first = source_dir.path().join("first.png");
    let second = source_dir.path().join("renamed.png");
    write_test_image(&first, [90, 80, 70]);
    fs::copy(&first, &second).expect("duplicate fixture should copy");
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");

    repository
        .ingest_paths(&[first])
        .expect("first import should complete");
    let duplicate_report = repository
        .ingest_paths(&[second])
        .expect("duplicate import should complete");

    assert_eq!(duplicate_report.duplicate_count, 1);
    assert!(duplicate_report.imported.is_empty());
    assert_eq!(repository.list().expect("library should load").len(), 1);
}

#[test]
fn isolates_a_corrupt_file_failure_from_valid_imports() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let corrupt = source_dir.path().join("broken.jpg");
    let valid = source_dir.path().join("dawn.png");
    fs::write(&corrupt, b"this is not an image").expect("corrupt fixture should be writable");
    write_test_image(&valid, [210, 170, 120]);
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");

    let report = repository
        .ingest_paths(&[corrupt, valid])
        .expect("batch import should complete");

    assert_eq!(report.imported.len(), 1);
    assert_eq!(report.failures.len(), 1);
    assert_eq!(report.failures[0].file_name, "broken.jpg");
    assert_eq!(repository.list().expect("library should load").len(), 1);
}

#[test]
fn rejects_images_with_unsafe_pixel_dimensions() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("too-wide.png");
    RgbImage::from_pixel(20_001, 1, Rgb([12, 18, 24]))
        .save(&source)
        .expect("oversized fixture should be writable");
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");

    let report = repository
        .ingest_paths(&[source])
        .expect("limited import should complete");

    assert!(report.imported.is_empty());
    assert_eq!(report.failures.len(), 1);
    assert!(report.failures[0].message.contains("safe image limits"));
}

#[test]
fn removes_an_uncommitted_managed_file() {
    let root = tempdir().expect("temporary app data should be available");
    let pending_path = root.path().join("partial.importing");
    fs::write(&pending_path, b"partial private bytes").expect("fixture should be writable");

    drop(PendingManagedFile::new(pending_path.clone()));

    assert!(!pending_path.exists());
}

#[test]
fn restart_cleans_interrupted_imports_without_deleting_unindexed_managed_bytes() {
    let root = tempdir().expect("temporary app data should be available");
    MemoryRepository::open(root.path()).expect("repository should initialize");
    let library_dir = root.path().join("memories");
    let interrupted = library_dir.join(".interrupted.importing");
    let orphan = library_dir.join(format!("{}.png", "a".repeat(64)));
    let unrelated = library_dir.join("keep-me.txt");
    fs::write(&interrupted, b"partial private bytes").expect("partial fixture should be writable");
    fs::write(&orphan, b"unindexed managed bytes").expect("orphan fixture should be writable");
    fs::write(&unrelated, b"not a managed image").expect("unrelated fixture should be writable");

    MemoryRepository::open(root.path()).expect("restart reconciliation should complete");

    assert!(!interrupted.exists());
    assert!(orphan.exists());
    assert!(unrelated.exists());
}

#[test]
fn a_missing_index_never_causes_existing_managed_bytes_to_be_deleted() {
    let root = tempdir().expect("temporary app data should be available");
    let library_dir = root.path().join("memories");
    fs::create_dir(&library_dir).expect("managed directory should be created");
    let managed = library_dir.join(format!("{}.png", "b".repeat(64)));
    fs::write(&managed, b"recoverable managed bytes").expect("managed fixture should be writable");
    assert!(!root.path().join("desiderium.sqlite3").exists());

    MemoryRepository::open(root.path()).expect("a new empty index should open safely");

    assert!(managed.exists());
}

#[test]
fn migration_backfills_reliable_metadata_from_existing_managed_photographs() {
    let root = tempdir().expect("temporary app data should be available");
    let library_dir = root.path().join("memories");
    fs::create_dir(&library_dir).expect("managed directory should be created");
    let managed_path = library_dir.join("legacy.jpg");
    write_test_jpeg_with_exif(&managed_path);
    let database_path = root.path().join("desiderium.sqlite3");
    Connection::open(&database_path)
        .expect("legacy database should open")
        .execute_batch(
            "CREATE TABLE memories (
                id TEXT PRIMARY KEY NOT NULL,
                sha256 TEXT NOT NULL UNIQUE,
                original_name TEXT NOT NULL,
                managed_filename TEXT NOT NULL UNIQUE,
                mime_type TEXT NOT NULL,
                width INTEGER NOT NULL,
                height INTEGER NOT NULL,
                imported_at TEXT NOT NULL
             );
             INSERT INTO memories
                (id, sha256, original_name, managed_filename, mime_type, width, height, imported_at)
             VALUES
                ('legacy-memory', 'legacy-hash', 'legacy.jpg', 'legacy.jpg', 'image/jpeg', 24, 16,
                 '2020-01-02T03:04:05.000Z');",
        )
        .expect("legacy record should be created");

    let repository = MemoryRepository::open(root.path()).expect("legacy repository should migrate");
    let memory = repository
        .list()
        .expect("migrated library should load")
        .into_iter()
        .next()
        .expect("legacy memory should remain");

    assert_eq!(
        memory.captured_at.as_deref(),
        Some("2021-07-03T18:04:59+05:30")
    );
    assert_eq!(memory.orientation, Some(6));
}

#[test]
fn removes_only_the_managed_copy_and_keeps_the_original_source() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("source.png");
    write_test_image(&source, [70, 80, 90]);
    let source_bytes = fs::read(&source).expect("source should be readable");
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");
    let imported = repository
        .ingest_paths(std::slice::from_ref(&source))
        .expect("import should complete")
        .imported
        .into_iter()
        .next()
        .expect("image should import");
    let managed_path = imported.managed_path.clone();

    let report = repository
        .remove(&imported.id)
        .expect("managed memory should be removable");

    assert_eq!(report.removed_id, imported.id);
    assert!(!report.cleanup_pending);
    assert!(repository.list().expect("library should load").is_empty());
    assert!(!Path::new(&managed_path).exists());
    assert_eq!(
        fs::read(source).expect("source should remain"),
        source_bytes
    );
}

#[test]
fn restores_the_managed_file_when_database_deletion_fails() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("protected.png");
    write_test_image(&source, [100, 110, 120]);
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");
    let imported = repository
        .ingest_paths(&[source])
        .expect("import should complete")
        .imported
        .into_iter()
        .next()
        .expect("image should import");
    Connection::open(root.path().join("desiderium.sqlite3"))
        .expect("database should open")
        .execute_batch(
            "CREATE TRIGGER block_memory_delete BEFORE DELETE ON memories
             BEGIN SELECT RAISE(FAIL, 'blocked for test'); END;",
        )
        .expect("failure trigger should be created");

    assert!(repository.remove(&imported.id).is_err());

    assert!(Path::new(&imported.managed_path).is_file());
    assert_eq!(
        repository
            .list()
            .expect("library should remain intact")
            .len(),
        1
    );
}

#[test]
fn reports_deferred_cleanup_and_retries_it_on_restart() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("later.png");
    write_test_image(&source, [130, 140, 150]);
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");
    let imported = repository
        .ingest_paths(&[source])
        .expect("import should complete")
        .imported
        .into_iter()
        .next()
        .expect("image should import");

    let report = repository
        .remove_with_cleanup(&imported.id, |_| {
            Err(std::io::Error::new(
                std::io::ErrorKind::PermissionDenied,
                "simulated cleanup failure",
            ))
        })
        .expect("database removal should still be reported accurately");

    assert!(report.cleanup_pending);
    assert!(
        repository
            .list()
            .expect("removed row should stay removed")
            .is_empty()
    );
    assert_eq!(
        fs::read_dir(root.path().join("memories"))
            .expect("managed directory should be readable")
            .count(),
        1
    );

    drop(repository);
    MemoryRepository::open(root.path()).expect("restart should retry cleanup");
    assert_eq!(
        fs::read_dir(root.path().join("memories"))
            .expect("managed directory should be readable")
            .count(),
        0
    );
}

#[cfg(windows)]
#[test]
fn an_undeletable_stale_file_does_not_prevent_the_library_from_opening() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("locked-cleanup.png");
    write_test_image(&source, [140, 150, 160]);
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");
    let imported = repository
        .ingest_paths(&[source])
        .expect("import should complete")
        .imported
        .into_iter()
        .next()
        .expect("image should import");
    repository
        .remove_with_cleanup(&imported.id, |_| {
            Err(std::io::Error::new(
                std::io::ErrorKind::PermissionDenied,
                "simulated initial cleanup failure",
            ))
        })
        .expect("database removal should complete");
    let tombstone = fs::read_dir(root.path().join("memories"))
        .expect("managed directory should be readable")
        .next()
        .expect("tombstone should remain")
        .expect("tombstone entry should be readable")
        .path();
    let lock = fs::OpenOptions::new()
        .read(true)
        .share_mode(0)
        .open(&tombstone)
        .expect("tombstone should be lockable for the Windows failure test");

    let reopened = MemoryRepository::open(root.path())
        .expect("deferred cleanup must not prevent the library from opening");
    assert!(
        reopened
            .snapshot()
            .expect("library snapshot should load")
            .startup_notice
            .is_some()
    );

    drop(lock);
}

#[test]
fn removing_a_missing_managed_copy_cleans_only_its_stale_index_row() {
    let root = tempdir().expect("temporary app data should be available");
    let source_dir = tempdir().expect("temporary source should be available");
    let source = source_dir.path().join("missing.png");
    write_test_image(&source, [160, 170, 180]);
    let repository = MemoryRepository::open(root.path()).expect("repository should initialize");
    let imported = repository
        .ingest_paths(std::slice::from_ref(&source))
        .expect("import should complete")
        .imported
        .into_iter()
        .next()
        .expect("image should import");
    fs::remove_file(&imported.managed_path).expect("managed fixture should be removable");

    repository
        .remove(&imported.id)
        .expect("stale index row should be removable");

    assert!(source.is_file());
    assert!(repository.list().expect("library should load").is_empty());
}
