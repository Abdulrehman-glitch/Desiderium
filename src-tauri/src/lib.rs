mod memories;

#[cfg(test)]
mod memories_tests;

use memories::{ImportReport, MemoryRecord, MemoryRepository};
use tauri::{Manager, State};
use tauri_plugin_dialog::DialogExt;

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let app_data_dir = app.path().app_data_dir()?;
            app.manage(MemoryRepository::open(app_data_dir)?);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![list_memories, import_memories])
        .run(tauri::generate_context!())
        .expect("error while running Desiderium");
}
