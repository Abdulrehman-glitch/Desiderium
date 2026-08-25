use std::io::Cursor;

use chrono::{NaiveDate, NaiveDateTime, NaiveTime};
use exif::{In, Reader, Tag, Value};

#[derive(Debug, Default, PartialEq, Eq)]
pub(crate) struct PhotoMetadata {
    pub(crate) captured_at: Option<String>,
    pub(crate) orientation: Option<u16>,
}

fn ascii_field(exif: &exif::Exif, tag: Tag) -> Option<&[u8]> {
    match &exif.get_field(tag, In::PRIMARY)?.value {
        Value::Ascii(values) => values.first().map(Vec::as_slice),
        _ => None,
    }
}

pub(crate) fn parse_exif_datetime(value: &[u8], offset: Option<&[u8]>) -> Option<String> {
    let text = std::str::from_utf8(value).ok()?.trim_matches(['\0', ' ']);
    let bytes = text.as_bytes();
    if bytes.len() != 19 || bytes[4] != b':' || bytes[7] != b':' || bytes[10] != b' ' {
        return None;
    }

    let parse = |range: std::ops::Range<usize>| text.get(range)?.parse::<u32>().ok();
    let year = i32::try_from(parse(0..4)?).ok()?;
    let date = NaiveDate::from_ymd_opt(year, parse(5..7)?, parse(8..10)?)?;
    let time = NaiveTime::from_hms_opt(parse(11..13)?, parse(14..16)?, parse(17..19)?)?;
    let captured = NaiveDateTime::new(date, time)
        .format("%Y-%m-%dT%H:%M:%S")
        .to_string();

    match offset.and_then(parse_exif_offset) {
        Some(valid_offset) => Some(format!("{captured}{valid_offset}")),
        None => Some(captured),
    }
}

fn parse_exif_offset(value: &[u8]) -> Option<String> {
    let text = std::str::from_utf8(value).ok()?.trim_matches(['\0', ' ']);
    let bytes = text.as_bytes();
    if bytes.len() != 6 || !matches!(bytes[0], b'+' | b'-') || bytes[3] != b':' {
        return None;
    }

    let hours = text.get(1..3)?.parse::<u8>().ok()?;
    let minutes = text.get(4..6)?.parse::<u8>().ok()?;
    if hours > 14 || minutes > 59 || (hours == 14 && minutes != 0) {
        return None;
    }

    Some(text.to_owned())
}

pub(crate) fn extract_photo_metadata(bytes: &[u8]) -> PhotoMetadata {
    let Ok(exif) = Reader::new().read_from_container(&mut Cursor::new(bytes)) else {
        return PhotoMetadata::default();
    };

    // DateTime and DateTimeDigitized describe file/edit or digitization time, not necessarily when
    // the photograph was captured. Keep the index honest by accepting DateTimeOriginal only.
    let captured_at = ascii_field(&exif, Tag::DateTimeOriginal)
        .and_then(|value| parse_exif_datetime(value, ascii_field(&exif, Tag::OffsetTimeOriginal)));
    let orientation = exif
        .get_field(Tag::Orientation, In::PRIMARY)
        .and_then(|field| field.value.get_uint(0))
        .and_then(|value| u16::try_from(value).ok())
        .filter(|value| (1..=8).contains(value));

    PhotoMetadata {
        captured_at,
        orientation,
    }
}
