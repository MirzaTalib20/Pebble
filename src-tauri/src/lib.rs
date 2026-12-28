mod classifier;
mod clipboard;
mod clipboard_write;
mod commands;
mod database;
mod desktop;
mod icons;
mod license;
mod link_preview;
mod models;
mod privacy;
mod settings;

use std::sync::Arc;

use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;

use clipboard::AppState;
use database::Database;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            let h = app.clone();
            tauri::async_runtime::spawn(async move {
                desktop::show_panel_near_cursor(&h);
            });
        }))
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .expect("failed to resolve Tauri app data directory");

            let db = Arc::new(
                Database::open(data_dir.clone()).expect("failed to open Pebble SQLite database"),
            );
            let loaded_settings = settings::load_settings(&data_dir);
            let loaded_license = license::get_license_status(&data_dir);
            let hotkey = loaded_settings.hotkey.clone();
            let autostart = loaded_settings.start_with_windows;

            app.manage(AppState::new(db, data_dir, loaded_settings, loaded_license));

            let handle = app.handle();
            desktop::setup_tray(handle);
            desktop::apply_autostart(handle, autostart);
            let _ = desktop::register_global_hotkey(handle, &hotkey);
            clipboard::start_watcher(handle.clone());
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
        .build(tauri::generate_context!())
        .expect("error while building Pebble")
        .run(|_app_handle, event| {
            // Stay alive in system tray when all windows are closed/idle-destroyed.
            // Explicit `app.exit(0)` has `code.is_some()` and exits cleanly.
            if let tauri::RunEvent::ExitRequested { api, code, .. } = event {
                if code.is_none() {
                    api.prevent_exit();
                }
            }
        });
}
