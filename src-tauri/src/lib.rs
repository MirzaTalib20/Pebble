mod classifier;
mod clipboard;
mod commands;
mod database;
mod models;
mod privacy;
mod settings;

use std::sync::Arc;

use tauri::Manager;

use clipboard::AppState;
use database::Database;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .expect("failed to resolve Tauri app data directory");

            let db = Arc::new(
                Database::open(data_dir.clone()).expect("failed to open Pebble SQLite database"),
            );
            let loaded_settings = settings::load_settings(&data_dir);

            app.manage(AppState::new(db, data_dir, loaded_settings));
            clipboard::start_watcher(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_items,
            commands::copy_item,
            commands::delete_item,
            commands::toggle_pin,
            commands::clear_history,
            commands::convert_color,
            commands::get_settings,
            commands::update_settings,
            commands::get_license_status,
            commands::activate_license,
            commands::deactivate_license,
            commands::hide_panel,
            commands::set_panel_pinned,
            commands::minimize_panel,
            commands::toggle_maximize_panel,
            commands::open_settings,
            commands::quit_app,
            commands::toggle_pause,
            commands::get_image_data_url,
            commands::get_file_icon,
            commands::get_language_icon,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Pebble");
}
