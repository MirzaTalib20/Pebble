//! Tauri IPC command handlers matching `src/lib/native.ts`.
//! Phase 2 wires up typed stubs so the React UI boots cleanly inside Tauri;
//! Phases 3–5 replace these stubs with real clipboard, SQLite, and desktop implementations.

use tauri::{AppHandle, Manager};

use crate::models::{
    ActivateLicenseResult, AppSettings, ClipboardItem, ColorFormatOption, CopyItemOptions,
    LicenseStatus, PartialAppSettings, TogglePinResult,
};

#[tauri::command]
pub fn get_items() -> Vec<ClipboardItem> {
    Vec::new()
}

#[tauri::command]
pub fn copy_item(_id: String, _options: Option<CopyItemOptions>) -> bool {
    false
}

#[tauri::command]
pub fn delete_item(_id: String) -> bool {
    false
}

#[tauri::command]
pub fn toggle_pin(_id: String) -> TogglePinResult {
    TogglePinResult {
        ok: false,
        error: Some("Not implemented yet (Phase 4)".to_string()),
        item: None,
    }
}

#[tauri::command]
pub fn clear_history(_include_pinned: Option<bool>) -> bool {
    true
}

#[tauri::command]
pub fn convert_color(_input: String) -> Vec<ColorFormatOption> {
    Vec::new()
}

#[tauri::command]
pub fn get_settings() -> AppSettings {
    AppSettings::default()
}

#[tauri::command]
pub fn update_settings(_partial: PartialAppSettings) -> AppSettings {
    AppSettings::default()
}

#[tauri::command]
pub fn get_license_status() -> LicenseStatus {
    LicenseStatus::default()
}

#[tauri::command]
pub fn activate_license(_key: String) -> ActivateLicenseResult {
    ActivateLicenseResult {
        ok: false,
        error: Some("Not implemented yet (Phase 5)".to_string()),
        status: LicenseStatus::default(),
    }
}

#[tauri::command]
pub fn deactivate_license() -> LicenseStatus {
    LicenseStatus::default()
}

#[tauri::command]
pub fn hide_panel(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
    }
}

#[tauri::command]
pub fn set_panel_pinned(pinned: bool) -> bool {
    pinned
}

#[tauri::command]
pub fn minimize_panel(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.minimize();
    }
}

#[tauri::command]
pub fn toggle_maximize_panel(app: AppHandle) -> bool {
    if let Some(win) = app.get_webview_window("main") {
        let is_max = win.is_maximized().unwrap_or(false);
        if is_max {
            let _ = win.unmaximize();
            return false;
        } else {
            let _ = win.maximize();
            return true;
        }
    }
    false
}

#[tauri::command]
pub fn open_settings(_app: AppHandle) {
    // Wired in Phase 5
}

#[tauri::command]
pub fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
pub fn toggle_pause() -> bool {
    false
}

#[tauri::command]
pub fn get_image_data_url(_file_path: String) -> Option<String> {
    None
}

#[tauri::command]
pub fn get_file_icon(_file_path: String, _is_directory: Option<bool>) -> Option<String> {
    None
}

#[tauri::command]
pub fn get_language_icon(_language: String) -> Option<String> {
    None
}
