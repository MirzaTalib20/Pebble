//! Tauri IPC command handlers matching `src/lib/native.ts`.
//! All SQLite queries and disk reads run off the UI thread via `spawn_blocking`.

use std::sync::atomic::Ordering;
use std::sync::Arc;

use tauri::{AppHandle, Emitter, Manager, State};

use crate::classifier::convert_color_to_formats;
use crate::clipboard::AppState;
use crate::database::read_image_data_url;
use crate::models::{
    events, ActivateLicenseResult, AppSettings, ClipboardItem, ColorFormatOption, CopyItemOptions,
    LicenseStatus, PartialAppSettings, TogglePinResult,
};
use crate::settings::{apply_partial, save_settings};

#[tauri::command]
pub async fn get_items(state: State<'_, AppState>) -> Result<Vec<ClipboardItem>, String> {
    let db = Arc::clone(&state.db);
    tauri::async_runtime::spawn_blocking(move || db.get_all_items(500))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn copy_item(_id: String, _options: Option<CopyItemOptions>) -> bool {
    // Wired in Phase 5 (Win32 clipboard write-back + self-write guard)
    false
}

#[tauri::command]
pub async fn delete_item(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<bool, String> {
    let db = Arc::clone(&state.db);
    let (removed, all) = tauri::async_runtime::spawn_blocking(move || {
        let ok = db.delete_item_by_id(&id);
        let items = if ok { Some(db.get_all_items(500)) } else { None };
        (ok, items)
    })
    .await
    .map_err(|e| e.to_string())?;

    if let Some(items) = all {
        let _ = app.emit(events::ITEMS_UPDATED, items);
    }
    Ok(removed)
}

#[tauri::command]
pub async fn toggle_pin(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
) -> Result<TogglePinResult, String> {
    if !state.is_premium_active() {
        return Ok(TogglePinResult {
            ok: false,
            error: Some(
                "Pinned items require Pebble Premium (or active 30-day trial).".to_string(),
            ),
            item: None,
        });
    }

    let db = Arc::clone(&state.db);
    let (updated, all) = tauri::async_runtime::spawn_blocking(move || {
        let item = db.toggle_item_pin(&id);
        let items = item.as_ref().map(|_| db.get_all_items(500));
        (item, items)
    })
    .await
    .map_err(|e| e.to_string())?;

    if let (Some(item), Some(items)) = (updated, all) {
        let _ = app.emit(events::ITEMS_UPDATED, items);
        Ok(TogglePinResult {
            ok: true,
            error: None,
            item: Some(item),
        })
    } else {
        Ok(TogglePinResult {
            ok: false,
            error: Some("Item not found".to_string()),
            item: None,
        })
    }
}

#[tauri::command]
pub async fn clear_history(
    app: AppHandle,
    state: State<'_, AppState>,
    include_pinned: Option<bool>,
) -> Result<bool, String> {
    let inc = include_pinned.unwrap_or(false);
    let db = Arc::clone(&state.db);
    let items = tauri::async_runtime::spawn_blocking(move || {
        db.clear_all_items(inc);
        db.get_all_items(500)
    })
    .await
    .map_err(|e| e.to_string())?;

    let _ = app.emit(events::ITEMS_UPDATED, items);
    Ok(true)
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
pub async fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    mut partial: PartialAppSettings,
) -> Result<AppSettings, String> {
    let max_limit = state
        .license
        .lock()
        .map(|l| l.max_history_limit)
        .unwrap_or(200);
    let limit_changed = partial.history_limit.is_some();
    if let Some(lim) = partial.history_limit {
        partial.history_limit = Some(lim.clamp(10, max_limit));
    }

    let updated = {
        let mut s = state.settings.lock().map_err(|_| "settings lock poisoned")?;
        apply_partial(&mut s, partial);
        s.clone()
    };

    let data_dir = state.data_dir.clone();
    let db = Arc::clone(&state.db);
    let to_save = updated.clone();
    let pruned_items = tauri::async_runtime::spawn_blocking(move || {
        save_settings(&data_dir, &to_save);
        if limit_changed {
            db.prune_history(to_save.history_limit);
            Some(db.get_all_items(500))
        } else {
            None
        }
    })
    .await
    .map_err(|e| e.to_string())?;

    if let Some(items) = pruned_items {
        let _ = app.emit(events::ITEMS_UPDATED, items);
    }
    let _ = app.emit(events::SETTINGS_UPDATED, &updated);
    Ok(updated)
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
pub async fn toggle_pause(app: AppHandle, state: State<'_, AppState>) -> Result<bool, String> {
    let (paused, snapshot) = {
        let mut s = state.settings.lock().map_err(|_| "settings lock poisoned")?;
        s.paused = !s.paused;
        (s.paused, s.clone())
    };

    let data_dir = state.data_dir.clone();
    let to_save = snapshot.clone();
    tauri::async_runtime::spawn_blocking(move || save_settings(&data_dir, &to_save))
        .await
        .map_err(|e| e.to_string())?;

    let _ = app.emit(events::SETTINGS_UPDATED, &snapshot);
    Ok(paused)
}

#[tauri::command]
pub async fn get_image_data_url(file_path: String) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || read_image_data_url(&file_path))
        .await
        .map_err(|e| e.to_string())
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
