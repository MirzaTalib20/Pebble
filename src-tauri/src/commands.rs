//! Tauri IPC command handlers matching `src/lib/native.ts`.
//! All SQLite queries, Win32 shell/icon calls, and disk reads run off the UI thread.

use std::sync::atomic::Ordering;
use std::sync::Arc;

use tauri::{AppHandle, Emitter, Manager, State};

use crate::classifier::convert_color_to_formats;
use crate::clipboard::AppState;
use crate::clipboard_write::copy_item_to_clipboard;
use crate::database::read_image_data_url;
use crate::desktop::{
    apply_autostart, hide_panel as desktop_hide_panel, open_settings_window, refresh_tray,
    register_global_hotkey, show_copied_toast,
};
use crate::icons::{get_file_icon_data_url, get_language_icon_data_url};
use crate::license;
use crate::models::{
    events, ActivateLicenseResult, AppSettings, ClipboardItem, ColorFormatOption, CopyItemOptions,
    ItemColumn, LicenseStatus, PartialAppSettings, TogglePinResult,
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
pub async fn copy_item(
    app: AppHandle,
    state: State<'_, AppState>,
    id: String,
    options: Option<CopyItemOptions>,
) -> Result<bool, String> {
    let db = Arc::clone(&state.db);
    let opts_clone = options.clone();
    let result = tauri::async_runtime::spawn_blocking(move || {
        let Some(item) = db.get_item_by_id(&id) else {
            return None;
        };
        let ok = copy_item_to_clipboard(&item, opts_clone.as_ref());
        if !ok {
            return Some((false, item, None));
        }
        db.bump_item_to_top(&id);
        let all = db.get_all_items(500);
        Some((true, item, Some(all)))
    })
    .await
    .map_err(|e| e.to_string())?;

    let Some((ok, item, all_opt)) = result else {
        return Ok(false);
    };

    if ok {
        desktop_hide_panel(&app);
        if let Some(all) = all_opt {
            let _ = app.emit(events::ITEMS_UPDATED, all);
        }
        let detail = if let Some(custom) = options.as_ref().and_then(|o| o.custom_text.as_ref()) {
            Some(custom.chars().take(36).collect())
        } else if options.as_ref().and_then(|o| o.plain_text) == Some(true) {
            Some("Plain text".to_string())
        } else if item.column == ItemColumn::Files {
            item.file_meta.as_ref().map(|m| {
                format!("{} item{}", m.len(), if m.len() == 1 { "" } else { "s" })
            })
        } else if item.column == ItemColumn::Media {
            Some("Image / Media".to_string())
        } else {
            None
        };
        show_copied_toast(&app, "Copied", detail);
    }

    Ok(ok)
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
    let prev = state.settings.lock().map(|s| s.clone()).unwrap_or_default();
    let max_limit = state
        .license
        .lock()
        .map(|l| l.max_history_limit)
        .unwrap_or(200);

    let limit_changed = partial.history_limit.is_some();
    let autostart_changed = partial.start_with_windows;
    if let Some(lim) = partial.history_limit {
        partial.history_limit = Some(lim.clamp(10, max_limit));
    }

    let mut updated = {
        let mut s = state.settings.lock().map_err(|_| "settings lock poisoned")?;
        apply_partial(&mut s, partial);
        s.clone()
    };

    // Dynamic hotkey re-registration (revert if OS rejects shortcut)
    if updated.hotkey != prev.hotkey {
        if !register_global_hotkey(&app, &updated.hotkey) {
            let _ = register_global_hotkey(&app, &prev.hotkey);
            if let Ok(mut s) = state.settings.lock() {
                s.hotkey = prev.hotkey.clone();
                updated = s.clone();
            }
        }
    }

    if let Some(enabled) = autostart_changed {
        apply_autostart(&app, enabled);
    }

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
    refresh_tray(&app);
    let _ = app.emit(events::SETTINGS_UPDATED, &updated);
    Ok(updated)
}

#[tauri::command]
pub fn get_license_status(state: State<'_, AppState>) -> LicenseStatus {
    let fresh = license::get_license_status(&state.data_dir);
    if let Ok(mut l) = state.license.lock() {
        *l = fresh.clone();
    }
    fresh
}

#[tauri::command]
pub fn activate_license(
    app: AppHandle,
    state: State<'_, AppState>,
    key: String,
) -> ActivateLicenseResult {
    let res = license::activate_license(&state.data_dir, &key);
    if res.ok {
        if let Ok(mut l) = state.license.lock() {
            *l = res.status.clone();
        }
        let _ = app.emit(events::LICENSE_UPDATED, &res.status);
    }
    res
}

#[tauri::command]
pub async fn deactivate_license(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<LicenseStatus, String> {
    let status = license::deactivate_license(&state.data_dir);
    if let Ok(mut l) = state.license.lock() {
        *l = status.clone();
    }

    let clamped_settings = {
        let mut s = state.settings.lock().map_err(|_| "settings lock poisoned")?;
        if s.history_limit > status.max_history_limit {
            s.history_limit = status.max_history_limit;
            Some(s.clone())
        } else {
            None
        }
    };

    if let Some(next_settings) = clamped_settings {
        let data_dir = state.data_dir.clone();
        let db = Arc::clone(&state.db);
        let to_save = next_settings.clone();
        let items = tauri::async_runtime::spawn_blocking(move || {
            save_settings(&data_dir, &to_save);
            db.prune_history(to_save.history_limit);
            db.get_all_items(500)
        })
        .await
        .map_err(|e| e.to_string())?;
        let _ = app.emit(events::SETTINGS_UPDATED, &next_settings);
        let _ = app.emit(events::ITEMS_UPDATED, items);
    }

    let _ = app.emit(events::LICENSE_UPDATED, &status);
    Ok(status)
}

#[tauri::command]
pub fn hide_panel(app: AppHandle) {
    desktop_hide_panel(&app);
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
pub async fn open_settings(app: AppHandle) {
    desktop_hide_panel(&app);
    open_settings_window(&app);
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

    refresh_tray(&app);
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
pub async fn get_file_icon(
    app: AppHandle,
    state: State<'_, AppState>,
    file_path: String,
    is_directory: Option<bool>,
) -> Result<Option<String>, String> {
    let data_dir = state.data_dir.clone();
    let res_dir = app.path().resource_dir().ok();
    tauri::async_runtime::spawn_blocking(move || {
        get_file_icon_data_url(&data_dir, res_dir.as_deref(), &file_path, is_directory)
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_language_icon(
    app: AppHandle,
    language: String,
) -> Result<Option<String>, String> {
    let res_dir = app.path().resource_dir().ok();
    tauri::async_runtime::spawn_blocking(move || {
        get_language_icon_data_url(res_dir.as_deref(), &language)
    })
    .await
    .map_err(|e| e.to_string())
}
