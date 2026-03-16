mod commands;
mod context_normalization;
mod request_orchestrator;
mod settings_store;

use commands::{cancel_request, get_settings, select_capture_area, start_request, update_settings};
use request_orchestrator::RequestOrchestrator;
use settings_store::SettingsStore;
use tauri::Manager;

pub struct AppState {
    pub orchestrator: RequestOrchestrator,
    pub settings_store: SettingsStore,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let settings_store =
                SettingsStore::new(&app.handle()).map_err(std::io::Error::other)?;

            app.manage(AppState {
                orchestrator: RequestOrchestrator::new(),
                settings_store,
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            start_request,
            cancel_request,
            select_capture_area,
            get_settings,
            update_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
