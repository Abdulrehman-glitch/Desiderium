use crate::photo_metadata::{PhotoMetadata, extract_photo_metadata, parse_exif_datetime};

#[test]
fn parses_an_exif_capture_time_without_inventing_a_timezone() {
    assert_eq!(
        parse_exif_datetime(b"2021:07:03 18:04:59\0", None),
        Some("2021-07-03T18:04:59".to_owned())
    );
}

#[test]
fn preserves_a_valid_exif_offset_when_one_is_present() {
    assert_eq!(
        parse_exif_datetime(b"2019:12:31 23:58:02", Some(b"+05:30\0")),
        Some("2019-12-31T23:58:02+05:30".to_owned())
    );
}

#[test]
fn rejects_malformed_or_impossible_exif_dates() {
    for value in [
        b"2021-07-03 18:04:59".as_slice(),
        b"2021:02:29 18:04:59".as_slice(),
        b"2021:07:03 25:04:59".as_slice(),
        b"not a date".as_slice(),
    ] {
        assert_eq!(parse_exif_datetime(value, None), None);
    }
}

#[test]
fn ignores_an_invalid_offset_but_keeps_a_valid_capture_time() {
    assert_eq!(
        parse_exif_datetime(b"2020:02:29 08:09:10", Some(b"somewhere")),
        Some("2020-02-29T08:09:10".to_owned())
    );
}

#[test]
fn returns_no_metadata_when_exif_is_absent_or_malformed() {
    assert_eq!(
        extract_photo_metadata(b"ordinary image bytes"),
        PhotoMetadata::default()
    );
    assert_eq!(
        extract_photo_metadata(b"Exif\0\0II*\0broken"),
        PhotoMetadata::default()
    );
}
