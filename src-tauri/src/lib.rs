mod memories;

#[cfg(test)]
mod memories_tests;

use memories::{ImportReport, MemoryRecord, MemoryRepository};
use tauri::{Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

#[tauri::command]
fn list_memories(repository: State<'_, MemoryRepository>) -> Result<Vec<MemoryRecord>, String> {
    repository.list().map_err(|error| error.to_string())
}

#[tauri::command]
async fn import_memories(
    app: tauri::AppHandle,
    repository: State<'_, MemoryRepository>,
) -> Result<ImportReport, String> {
    let selected = app
        .dialog()
        .file()
        .add_filter(
            "Photographs",
            &["jpg", "jpeg", "png", "webp", "gif", "bmp", "tif", "tiff"],
        )
        .blocking_pick_files()
        .unwrap_or_default();
    let paths = selected
        .into_iter()
        .filter_map(|file| file.into_path().ok())
        .collect::<Vec<_>>();

    repository
        .ingest_paths(&paths)
        .map_err(|error| error.to_string())
}

fn poetry_source_url(poem_id: &str) -> Option<&'static str> {
    match poem_id {
        "ghalib-dil-hi-to-hai" | "ghalib-qaid-e-hayat" => {
            Some("https://ur.wikisource.org/wiki/دل_ہی_تو_ہے_نہ_سنگ_و_خشت_درد_سے_بھر_نہ_آئے_کیوں")
        }
        "ghalib-ishq-par-zor" => {
            Some("https://ur.wikisource.org/wiki/نکتہ_چیں_ہے_غم_دل_اس_کو_سنائے_نہ_بنے")
        }
        "mir-pata-pata" => {
            Some("https://ur.wikisource.org/wiki/پتا_پتا_بوٹا_بوٹا_حال_ہمارا_جانے_ہے")
        }
        "momin-qarar-tha" => Some(
            "https://ur.wikisource.org/wiki/وہ_جو_ہم_میں_تم_میں_قرار_تھا_تمہیں_یاد_ہو_کہ_نہ_یاد_ہو",
        ),
        _ => None,
    }
}

#[tauri::command]
fn open_poetry_source(app: tauri::AppHandle, poem_id: String) -> Result<(), String> {
    let url = poetry_source_url(&poem_id).ok_or_else(|| "Unknown poetry source.".to_owned())?;
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|_| "The poetry source could not be opened.".to_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
        .setup(|app| {
            let app_data_dir = app.path().app_local_data_dir()?;
            app.manage(MemoryRepository::open(app_data_dir)?);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_memories,
            import_memories,
            open_poetry_source
        ])
        .run(tauri::generate_context!())
        .expect("error while running Desiderium");
}

#[cfg(test)]
mod poetry_source_tests {
    use super::poetry_source_url;

    #[test]
    fn resolves_known_poems_to_https_wikisource_pages() {
        let url = poetry_source_url("ghalib-dil-hi-to-hai").expect("known poem should resolve");

        assert!(url.starts_with("https://ur.wikisource.org/wiki/"));
    }

    #[test]
    fn rejects_unknown_source_identifiers() {
        assert_eq!(poetry_source_url("https://example.com"), None);
    }
}
