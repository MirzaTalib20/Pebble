//! Tauri IPC command handlers matching `src/lib/native.ts`.

use std::sync::atomic::Ordering;

use tauri::{AppHandle, Emitter, Manager, State};

use crate::classifier::convert_color_to_formats;
use crate::clipboard::AppState;
use crate::models::{
    events, ActivateLicenseResult, AppSettings, ClipboardItem, ColorFormatOption, CopyItemOptions,
    LicenseStatus, PartialAppSettings, TogglePinResult,
};

#[tauri::command]
pub fn get_items(state: State<'_, AppState>) -> Vec<ClipboardItem> {
    state.items.lock().map(|g| g.clone()).unwrap_or_default()
}

#[tauri::command]
pub fn copy_item(_id: String, _options: Option<CopyItemOptions>) -> bool {
    // Wired in Phase 5 (Win32 clipboard write-back + self-write guard)
    false
}

#[tauri::command]
pub fn delete_item(app: AppHandle, state: State<'_, AppState>, id: String) -> bool {
    let removed = if let Ok(mut items) = state.items.lock() {
        let before = items.len();
        items.retain(|i| i.id != id);
        let changed = items.len() < before;
        if changed {
            let _ = app.emit(events::ITEMS_UPDATED, items.clone());
        }
        changed
    } else {
        false
    };
    removed
}

#[tauri::command]
pub fn toggle_pin(app: AppHandle, state: State<'_, AppState>, id: String) -> TogglePinResult {
    if !state.is_premium_active() {
        return TogglePinResult {
            ok: false,
            error: Some(
                "Pinned items require Pebble Premium (or active 30-day trial).".to_string(),
            ),
            item: None,
        };
    }

    if let Ok(mut items) = state.items.lock() {
        if let Some(item) = items.iter_mut().find(|i| i.id == id) {
            item.pinned = !item.pinned;
            let updated = item.clone();
            items.sort_by(|a, b| {
                b.pinned
                    .cmp(&a.pinned)
                    .then_with(|| b.updated_at.cmp(&a.updated_at))
            });
            let _ = app.emit(events::ITEMS_UPDATED, items.clone());
            return TogglePinResult {
                ok: true,
                error: None,
                item: Some(updated),
            };
        }
    }

    TogglePinResult {
        ok: false,
        error: Some("Item not found".to_string()),
        item: None,
    }
}

#[tauri::command]
pub fn clear_history(
    app: AppHandle,
    state: State<'_, AppState>,
    include_pinned: Option<bool>,
) -> bool {
    let inc = include_pinned.unwrap_or(false);
    if let Ok(mut items) = state.items.lock() {
        if inc {
            items.clear();
        } else {
            items.retain(|i| i.pinned);
        }
        let _ = app.emit(events::ITEMS_UPDATED, items.clone());
    }
    true
}

#[tauri::command]
pub fn convert_color(state: State<'_, AppState>, input: String) -> Vec<ColorFormatOption> {
    convert_color_to_formats(&input, state.is_premium_active())
}

#[tauri::command]
pub fn get_settings(state: State<'_, AppState>) -> AppSettings {
    state.settings.lock().map(|s| s.clone()).unwrap_or_default()
}

#[tauri::command]
pub fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    partial: PartialAppSettings,
) -> AppSettings {
    let updated = if let Ok(mut s) = state.settings.lock() {
        if let Some(v) = partial.hotkey { s.hotkey = v; }
        if let Some(v) = partial.history_limit { s.history_limit = v.max(10); }
        if let Some(v) = partial.theme { s.theme = v; }
        if let Some(v) = partial.code_theme { s.code_theme = v; }
        if let Some(v) = partial.code_detection { s.code_detection = v; }
        if let Some(v) = partial.link_cleaning { s.link_cleaning = v; }
        if let Some(v) = partial.fetch_link_titles { s.fetch_link_titles = v; }
        if let Some(v) = partial.password_exclusion { s.password_exclusion = v; }
        if let Some(v) = partial.filter_adult_content { s.filter_adult_content = v; }
        if let Some(v) = partial.font_size { s.font_size = v; }
        if let Some(v) = partial.liquid_glass { s.liquid_glass = v; }
        if let Some(v) = partial.default_color_format { s.default_color_format = v; }
        if let Some(v) = partial.start_with_windows { s.start_with_windows = v; }
        if let Some(v) = partial.excluded_apps { s.excluded_apps = v; }
        if let Some(v) = partial.excluded_urls { s.excluded_urls = v; }
        if let Some(v) = partial.view_mode { s.view_mode = v; }
        if let Some(v) = partial.panel_bounds { s.panel_bounds = v; }
        if let Some(v) = partial.paused { s.paused = v; }
        s.clone()
    } else {
        AppSettings::default()
    };
    let _ = app.emit(events::SETTINGS_UPDATED, &updated);
    updated
}

#[tauri::command]
pub fn get_license_status(state: State<'_, AppState>) -> LicenseStatus {
    state.license.lock().map(|l| l.clone()).unwrap_or_default()
}

#[tauri::command]
pub fn activate_license(_key: String, state: State<'_, AppState>) -> ActivateLicenseResult {
    ActivateLicenseResult {
        ok: false,
        error: Some("Not implemented yet (Phase 5)".to_string()),
        status: state.license.lock().map(|l| l.clone()).unwrap_or_default(),
    }
}

#[tauri::command]
pub fn deactivate_license(state: State<'_, AppState>) -> LicenseStatus {
    state.license.lock().map(|l| l.clone()).unwrap_or_default()
}

#[tauri::command]
pub fn hide_panel(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
    }
}

#[tauri::command]
pub fn set_panel_pinned(state: State<'_, AppState>, pinned: bool) -> bool {
    state.panel_pinned.store(pinned, Ordering::Release);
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
        let next = if is_max {
            let _ = win.unmaximize();
            false
        } else {
            let _ = win.maximize();
            true
        };
        let _ = app.emit(events::MAXIMIZE_CHANGED, next);
        return next;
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
pub fn toggle_pause(app: AppHandle, state: State<'_, AppState>) -> bool {
    if let Ok(mut s) = state.settings.lock() {
        s.paused = !s.paused;
        let paused = s.paused;
        let snapshot = s.clone();
        drop(s);
        let _ = app.emit(events::SETTINGS_UPDATED, &snapshot);
        return paused;
    }
    false
}

#[tauri::command]
pub fn get_image_data_url(_file_path: String) -> Option<String> {
    // Wired in Phase 4 (disk storage + base64 data URL)
    None
}

#[tauri::command]
pub fn get_file_icon(_file_path: String, _is_directory: Option<bool>) -> Option<String> {
    // Wired in Phase 5
    None
}

#[tauri::command]
pub fn get_language_icon(_language: String) -> Option<String> {
    // Wired in Phase 5
    None
}
