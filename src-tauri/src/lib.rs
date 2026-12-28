mod classifier;
mod clipboard;
mod commands;
mod models;
mod privacy;

use clipboard::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::new())
        .setup(|app| {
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
