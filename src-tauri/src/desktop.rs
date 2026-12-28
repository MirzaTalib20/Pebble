//! Desktop shell integration: panel positioning & blur-hide, Settings & Toast windows,
//! global hotkey (`tauri-plugin-global-shortcut`), system tray, and autostart.

use std::sync::atomic::{AtomicI64, AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tauri::image::Image;
use tauri::menu::{CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindowBuilder,
    WindowEvent,
};
use tauri_plugin_autostart::ManagerExt as AutostartExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

use crate::clipboard::AppState;
use crate::models::{events, PanelBounds, ToastPayload};
use crate::settings::save_settings;

const TRAY_ID: &str = "pebble-tray";
const PANEL_IDLE_DESTROY_SECS: u64 = 180;

static LAST_SHOWN_MS: AtomicI64 = AtomicI64::new(0);
static TOAST_GEN: AtomicU64 = AtomicU64::new(0);
static PANEL_IDLE_GEN: AtomicU64 = AtomicU64::new(0);

static TRAY_DARK_PNG: &[u8] = include_bytes!("../../resources/tray-dark.png");
static TRAY_LIGHT_PNG: &[u8] = include_bytes!("../../resources/tray-light.png");
static TRAY_PAUSED_PNG: &[u8] = include_bytes!("../../resources/tray-paused.png");

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[cfg(windows)]
fn cursor_screen_pos() -> Option<(i32, i32)> {
    use windows::Win32::Foundation::POINT;
    use windows::Win32::UI::WindowsAndMessaging::GetCursorPos;
    let mut pt = POINT::default();
    if unsafe { GetCursorPos(&mut pt) }.is_ok() {
        Some((pt.x, pt.y))
    } else {
        None
    }
}

#[cfg(not(windows))]
fn cursor_screen_pos() -> Option<(i32, i32)> {
    None
}

// ---------------------------------------------------------------------------
// Main panel window lifecycle
// ---------------------------------------------------------------------------

fn schedule_panel_idle_destroy(app: &AppHandle) {
    let gen = PANEL_IDLE_GEN.fetch_add(1, Ordering::AcqRel) + 1;
    let handle = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        std::thread::sleep(Duration::from_secs(PANEL_IDLE_DESTROY_SECS));
        if PANEL_IDLE_GEN.load(Ordering::Acquire) == gen {
            if let Some(win) = handle.get_webview_window("main") {
                if !win.is_visible().unwrap_or(false) {
                    let _ = win.destroy();
                }
            }
        }
    });
}

fn ensure_panel_window(app: &AppHandle) -> Option<tauri::WebviewWindow> {
    if let Some(existing) = app.get_webview_window("main") {
        return Some(existing);
    }

    let (width, height) = app
        .state::<AppState>()
        .settings
        .lock()
        .map(|s| (s.panel_bounds.width.max(340), s.panel_bounds.height.max(360)))
        .unwrap_or((1360, 540));

    let win = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
        .title("Pebble")
        .inner_size(width as f64, height as f64)
        .min_inner_size(340.0, 360.0)
        .decorations(false)
        .transparent(true)
        .always_on_top(true)
        .skip_taskbar(true)
        .shadow(false)
        .resizable(true)
        .visible(false)
        .build()
        .ok()?;

    let handle = app.clone();
    win.on_window_event(move |event| match event {
        WindowEvent::Focused(false) => {
            let state = handle.state::<AppState>();
            if state.panel_pinned.load(Ordering::Acquire) {
                return;
            }
            if now_ms() - LAST_SHOWN_MS.load(Ordering::Acquire) < 180 {
                return;
            }
            hide_panel(&handle);
        }
        WindowEvent::CloseRequested { api, .. } => {
            api.prevent_close();
            hide_panel(&handle);
        }
        WindowEvent::Moved(_) | WindowEvent::Resized(_) => {
            persist_panel_bounds(&handle);
        }
        _ => {}
    });

    Some(win)
}

fn persist_panel_bounds(app: &AppHandle) {
    let Some(win) = app.get_webview_window("main") else {
        return;
    };
    if win.is_maximized().unwrap_or(false) || win.is_minimized().unwrap_or(false) {
        return;
    }
    let scale = win.scale_factor().unwrap_or(1.0);
    let Ok(pos) = win.outer_position() else { return };
    let Ok(size) = win.inner_size() else { return };

    let bounds = PanelBounds {
        width: ((size.width as f64) / scale).round().max(340.0) as u32,
        height: ((size.height as f64) / scale).round().max(360.0) as u32,
        x: Some(((pos.x as f64) / scale).round() as i32),
        y: Some(((pos.y as f64) / scale).round() as i32),
    };

    let state = app.state::<AppState>();
    let snapshot = {
        let Ok(mut s) = state.settings.lock() else {
            return;
        };
        s.panel_bounds = bounds;
        s.clone()
    };
    let data_dir = state.data_dir.clone();
    tauri::async_runtime::spawn_blocking(move || save_settings(&data_dir, &snapshot));
}

pub fn show_panel_near_cursor(app: &AppHandle) {
    // Cancel any pending idle-destroy timer
    PANEL_IDLE_GEN.fetch_add(1, Ordering::AcqRel);
    let Some(win) = ensure_panel_window(app) else {
        return;
    };

    if win.is_minimized().unwrap_or(false) {
        let _ = win.unminimize();
    }

    if !win.is_maximized().unwrap_or(false) {
        let saved = app
            .state::<AppState>()
            .settings
            .lock()
            .map(|s| s.panel_bounds.clone())
            .unwrap_or_default();

        let scale = win.scale_factor().unwrap_or(1.0);
        let win_size = win
            .outer_size()
            .unwrap_or(PhysicalSize::new((saved.width as f64 * scale) as u32, (saved.height as f64 * scale) as u32));
        let win_w = win_size.width as i32;
        let win_h = win_size.height as i32;

        // Pick target monitor (cursor monitor, falling back to current/primary monitor)
        let cursor = cursor_screen_pos();
        let monitors = win.available_monitors().unwrap_or_default();
        let monitor = cursor
            .and_then(|(cx, cy)| {
                monitors.iter().find(|m| {
                    let p = m.position();
                    let s = m.size();
                    cx >= p.x && cx < p.x + s.width as i32 && cy >= p.y && cy < p.y + s.height as i32
                })
            })
            .cloned()
            .or_else(|| win.current_monitor().ok().flatten())
            .or_else(|| win.primary_monitor().ok().flatten());

        if let Some(mon) = monitor {
            let wa = mon.work_area();
            let wa_x = wa.position.x;
            let wa_y = wa.position.y;
            let wa_w = wa.size.width as i32;
            let wa_h = wa.size.height as i32;

            let (target_x, target_y) = if let (Some(sx), Some(sy)) = (saved.x, saved.y) {
                let px = (sx as f64 * scale).round() as i32;
                let py = (sy as f64 * scale).round() as i32;
                (
                    px.clamp(wa_x, (wa_x + wa_w - win_w).max(wa_x)),
                    py.clamp(wa_y, (wa_y + wa_h - win_h).max(wa_y)),
                )
            } else if let Some((cx, cy)) = cursor {
                let margin = (12.0 * scale) as i32;
                let tx = (cx - win_w / 2).clamp(wa_x + margin, (wa_x + wa_w - win_w - margin).max(wa_x));
                let ty = (cy - (48.0 * scale) as i32).clamp(wa_y + margin, (wa_y + wa_h - win_h - margin).max(wa_y));
                (tx, ty)
            } else {
                (wa_x + (wa_w - win_w) / 2, wa_y + (wa_h - win_h) / 2)
            };

            let _ = win.set_position(PhysicalPosition::new(target_x, target_y));
        }
    }

    LAST_SHOWN_MS.store(now_ms(), Ordering::Release);
    let _ = win.show();
    let _ = win.set_focus();

    let db = Arc::clone(&app.state::<AppState>().db);
    let handle = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let items = db.get_all_items(500);
        let _ = handle.emit(events::ITEMS_UPDATED, items);
        let _ = handle.emit(events::PANEL_SHOWN, ());
    });
}

pub fn hide_panel(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
    }
    schedule_panel_idle_destroy(app);
}

pub fn toggle_panel(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        if win.is_visible().unwrap_or(false) && !win.is_minimized().unwrap_or(false) {
            hide_panel(app);
            return;
        }
    }
    show_panel_near_cursor(app);
}

// ---------------------------------------------------------------------------
// Settings & Toast windows
// ---------------------------------------------------------------------------

pub fn open_settings_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("settings") {
        if win.is_minimized().unwrap_or(false) {
            let _ = win.unminimize();
        }
        let _ = win.show();
        let _ = win.set_focus();
        return;
    }

    if let Ok(win) =
        WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("settings.html".into()))
            .title("Pebble Settings")
            .inner_size(580.0, 640.0)
            .min_inner_size(540.0, 480.0)
            .decorations(false)
            .transparent(true)
            .shadow(true)
            .center()
            .build()
    {
        let _ = win.show();
        let _ = win.set_focus();
    }
}

pub fn show_copied_toast(app: &AppHandle, message: &str, detail: Option<String>) {
    let win = if let Some(existing) = app.get_webview_window("toast") {
        existing
    } else {
        let Ok(created) =
            WebviewWindowBuilder::new(app, "toast", WebviewUrl::App("toast.html".into()))
                .title("Pebble Toast")
                .inner_size(260.0, 64.0)
                .decorations(false)
                .transparent(true)
                .shadow(false)
                .resizable(false)
                .always_on_top(true)
                .skip_taskbar(true)
                .focused(false)
                .visible(false)
                .build()
        else {
            return;
        };
        let _ = created.set_ignore_cursor_events(true);
        created
    };

    // Position bottom-center on cursor's monitor
    if let Some(mon) = win
        .primary_monitor()
        .ok()
        .flatten()
        .or_else(|| win.current_monitor().ok().flatten())
    {
        let wa = mon.work_area();
        let size = win.outer_size().unwrap_or(PhysicalSize::new(260, 64));
        let scale = win.scale_factor().unwrap_or(1.0);
        let pos_x = wa.position.x + (wa.size.width as i32 - size.width as i32) / 2;
        let pos_y = wa.position.y + wa.size.height as i32 - size.height as i32 - (28.0 * scale) as i32;
        let _ = win.set_position(PhysicalPosition::new(pos_x, pos_y));
    }

    let payload = ToastPayload {
        message: message.to_string(),
        detail,
    };
    let _ = win.emit(events::TOAST_MESSAGE, payload);
    let _ = win.show();

    let gen = TOAST_GEN.fetch_add(1, Ordering::AcqRel) + 1;
    let handle = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        std::thread::sleep(Duration::from_millis(1400));
        if TOAST_GEN.load(Ordering::Acquire) == gen {
            if let Some(w) = handle.get_webview_window("toast") {
                let _ = w.hide();
            }
        }
    });
}

// ---------------------------------------------------------------------------
// Global hotkey
// ---------------------------------------------------------------------------

fn normalize_accelerator(acc: &str) -> String {
    acc.replace("CommandOrControl", "Ctrl")
}

pub fn register_global_hotkey(app: &AppHandle, accelerator: &str) -> bool {
    let normalized = normalize_accelerator(accelerator);
    let gs = app.global_shortcut();
    let _ = gs.unregister_all();

    let handle = app.clone();
    gs.on_shortcut(normalized.as_str(), move |_app, _shortcut, event| {
        if event.state == ShortcutState::Pressed {
            let h = handle.clone();
            tauri::async_runtime::spawn(async move {
                toggle_panel(&h);
            });
        }
    })
    .is_ok()
}

// ---------------------------------------------------------------------------
// System tray
// ---------------------------------------------------------------------------

fn tray_icon_image(paused: bool, theme: &str) -> Option<Image<'static>> {
    let bytes = if paused {
        TRAY_PAUSED_PNG
    } else if theme == "light" {
        TRAY_LIGHT_PNG
    } else {
        TRAY_DARK_PNG
    };
    Image::from_bytes(bytes).ok().map(|img| img.to_owned())
}

fn build_tray_menu(app: &AppHandle, hotkey: &str, paused: bool) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    let open_label = format!("Open Pebble ({})", hotkey.replace("CommandOrControl", "Ctrl"));
    let open_item = MenuItemBuilder::with_id("open", open_label).build(app)?;
    let settings_item = MenuItemBuilder::with_id("settings", "Settings...").build(app)?;
    let pause_label = if paused { "Resume recording" } else { "Pause recording" };
    let pause_item = CheckMenuItemBuilder::with_id("toggle-pause", pause_label)
        .checked(paused)
        .build(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", "Quit Pebble").build(app)?;

    MenuBuilder::new(app)
        .item(&open_item)
        .item(&settings_item)
        .separator()
        .item(&pause_item)
        .separator()
        .item(&quit_item)
        .build()
}

pub fn setup_tray(app: &AppHandle) {
    let (hotkey, paused, theme) = app
        .state::<AppState>()
        .settings
        .lock()
        .map(|s| (s.hotkey.clone(), s.paused, s.theme.clone()))
        .unwrap_or_else(|_| ("CommandOrControl+Shift+V".into(), false, "dark".into()));

    let Ok(menu) = build_tray_menu(app, &hotkey, paused) else {
        return;
    };

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .tooltip(if paused {
            "Pebble (Paused)"
        } else {
            "Pebble — Clipboard Manager"
        })
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "open" => {
                let h = app.clone();
                tauri::async_runtime::spawn(async move {
                    show_panel_near_cursor(&h);
                });
            }
            "settings" => {
                hide_panel(app);
                let handle = app.clone();
                tauri::async_runtime::spawn(async move {
                    open_settings_window(&handle);
                });
            }
            "toggle-pause" => {
                let state = app.state::<AppState>();
                let snapshot = {
                    let Ok(mut s) = state.settings.lock() else { return };
                    s.paused = !s.paused;
                    s.clone()
                };
                let data_dir = state.data_dir.clone();
                let to_save = snapshot.clone();
                tauri::async_runtime::spawn_blocking(move || save_settings(&data_dir, &to_save));
                refresh_tray(app);
                let _ = app.emit(events::SETTINGS_UPDATED, &snapshot);
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let h = tray.app_handle().clone();
                tauri::async_runtime::spawn(async move {
                    show_panel_near_cursor(&h);
                });
            }
        });

    if let Some(icon) = tray_icon_image(paused, &theme) {
        builder = builder.icon(icon);
    }

    let _ = builder.build(app);
}

pub fn refresh_tray(app: &AppHandle) {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return;
    };
    let (hotkey, paused, theme) = app
        .state::<AppState>()
        .settings
        .lock()
        .map(|s| (s.hotkey.clone(), s.paused, s.theme.clone()))
        .unwrap_or_else(|_| ("CommandOrControl+Shift+V".into(), false, "dark".into()));

    if let Ok(menu) = build_tray_menu(app, &hotkey, paused) {
        let _ = tray.set_menu(Some(menu));
    }
    if let Some(icon) = tray_icon_image(paused, &theme) {
        let _ = tray.set_icon(Some(icon));
    }
    let _ = tray.set_tooltip(Some(if paused {
        "Pebble (Paused)"
    } else {
        "Pebble — Clipboard Manager"
    }));
}

// ---------------------------------------------------------------------------
// Autostart (Start with Windows)
// ---------------------------------------------------------------------------

pub fn apply_autostart(app: &AppHandle, enabled: bool) {
    let manager = app.autolaunch();
    if enabled {
        let _ = manager.enable();
    } else {
        let _ = manager.disable();
    }
}
