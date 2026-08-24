use std::{fs, path::Path};

use image::{Rgb, RgbImage};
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
    assert!(Path::new(&memory.managed_path).is_file());
    assert!(Path::new(&memory.managed_path).starts_with(root.path().join("memories")));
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
