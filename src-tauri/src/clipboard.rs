//! Windows clipboard watcher using a hidden message-only window (`HWND_MESSAGE`)
//! and `AddClipboardFormatListener` (`WM_CLIPBOARDUPDATE`) on a dedicated OS thread.
//! Zero polling loop, zero PowerShell spawns.

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Arc, Mutex};

use sha2::{Digest, Sha256};
use tauri::{AppHandle, Emitter, Manager};

use crate::classifier::{detect_code, detect_color, detect_link, inspect_files};
use crate::database::{Database, NewItemInput};
use crate::models::{
    events, AppSettings, ContentType, FileKind, ItemColumn, LicenseStatus,
};
use crate::privacy::{detect_secret, get_foreground_app_info, is_app_excluded, is_url_excluded};

/// Shared runtime state held by Tauri (`app.manage(AppState::new(...))`).
pub struct AppState {
    pub db: Arc<Database>,
    pub data_dir: PathBuf,
    pub settings: Mutex<AppSettings>,
    pub license: Mutex<LicenseStatus>,
    pub panel_pinned: AtomicBool,
}

impl AppState {
    pub fn new(
        db: Arc<Database>,
        data_dir: PathBuf,
        settings: AppSettings,
        license: LicenseStatus,
    ) -> Self {
        Self {
            db,
            data_dir,
            settings: Mutex::new(settings),
            license: Mutex::new(license),
            panel_pinned: AtomicBool::new(false),
        }
    }

    pub fn is_premium_active(&self) -> bool {
        self.license
            .lock()
            .map(|l| l.effective_tier == "premium")
            .unwrap_or(true)
    }
}

/// Sequence number of the last clipboard write performed by Pebble itself.
static SELF_WRITE_SEQ: AtomicU32 = AtomicU32::new(0);
static LAST_SEEN_SEQ: AtomicU32 = AtomicU32::new(0);

/// Call right after Pebble writes to the system clipboard so the watcher skips our own write.
#[allow(dead_code)]
#[cfg(windows)]
pub fn mark_self_write() {
    use windows::Win32::System::DataExchange::GetClipboardSequenceNumber;
    let seq = unsafe { GetClipboardSequenceNumber() };
    SELF_WRITE_SEQ.store(seq, Ordering::Release);
}

#[allow(dead_code)]
#[cfg(not(windows))]
pub fn mark_self_write() {}

#[derive(Debug)]
enum CapturedClipboard {
    Files(Vec<String>),
    Image {
        png_bytes: Vec<u8>,
    },
    Text {
        text: String,
        html: Option<String>,
    },
}

fn sha256_hex(prefix: &[u8], body: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(prefix);
    hasher.update(body);
    hex::encode(hasher.finalize())
}

/// Processes a captured clipboard snapshot: enforces privacy filters, classifies content,
/// deduplicates by SHA-256 hash, persists to SQLite + disk, and emits `clipboard://new` + `items-updated`.
fn process_captured(app: &AppHandle, captured: CapturedClipboard) {
    let state = app.state::<AppState>();
    let settings = state.settings.lock().map(|s| s.clone()).unwrap_or_default();
    if settings.paused {
        return;
    }

    let premium = state.is_premium_active();
    let max_limit = state
        .license
        .lock()
        .map(|l| settings.history_limit.min(l.max_history_limit))
        .unwrap_or(settings.history_limit);

    let (source_app, source_app_path) = get_foreground_app_info();
    if premium && is_app_excluded(source_app.as_deref(), &settings) {
        return;
    }

    let input = match captured {
        CapturedClipboard::Files(file_paths) => {
            if file_paths.is_empty() {
                return;
            }
            let joined = file_paths.join("\n");
            let hash = sha256_hex(b"files:", joined.as_bytes());
            let (file_meta, detected_col) = inspect_files(&file_paths);
            let column = if !premium && detected_col == ItemColumn::Media {
                ItemColumn::Files
            } else {
                detected_col
            };
            let display_text = file_meta
                .iter()
                .map(|f| f.name.as_str())
                .collect::<Vec<_>>()
                .join(", ");
            let first_image = file_meta
                .iter()
                .find(|f| f.kind == FileKind::Image)
                .map(|f| f.path.clone());

            NewItemInput {
                hash,
                column,
                content_type: ContentType::Files,
                text: Some(display_text),
                html: None,
                image_bytes: None,
                thumbnail_source_file: first_image,
                file_paths: Some(file_paths),
                file_meta: Some(file_meta),
                code_language: None,
                link_url: None,
                link_original_url: None,
                link_title: None,
                link_favicon: None,
                color_hex: None,
                color_format: None,
                color_original: None,
                source_app,
                source_app_path,
            }
        }
        CapturedClipboard::Image { png_bytes } => {
            if png_bytes.is_empty() {
                return;
            }
            let hash = sha256_hex(b"img:", &png_bytes);
            let column = if premium {
                ItemColumn::Media
            } else {
                ItemColumn::Files
            };
            NewItemInput {
                hash,
                column,
                content_type: ContentType::Image,
                text: None,
                html: None,
                image_bytes: Some(png_bytes),
                thumbnail_source_file: None,
                file_paths: None,
                file_meta: None,
                code_language: None,
                link_url: None,
                link_original_url: None,
                link_title: None,
                link_favicon: None,
                color_hex: None,
                color_format: None,
                color_original: None,
                source_app,
                source_app_path,
            }
        }
        CapturedClipboard::Text { text, html } => {
            if text.trim().is_empty() {
                return;
            }
            // Secret filter ALWAYS runs regardless of Free/Premium tier
            if detect_secret(&text).is_some() {
                return;
            }

            let has_html = html.as_ref().is_some_and(|h| !h.trim().is_empty());
            let content_type = if has_html {
                ContentType::Html
            } else {
                ContentType::Text
            };
            let prefix = if has_html { b"html:" as &[u8] } else { b"text:" };
            let hash = sha256_hex(prefix, text.as_bytes());

            // Auto-classify: Color -> Link -> Code -> Text
            if let Some(color) = detect_color(&text) {
                NewItemInput {
                    hash,
                    column: ItemColumn::Colors,
                    content_type: ContentType::Text,
                    text: Some(text.trim().to_string()),
                    html: None,
                    image_bytes: None,
                    thumbnail_source_file: None,
                    file_paths: None,
                    file_meta: None,
                    code_language: None,
                    link_url: None,
                    link_original_url: None,
                    link_title: None,
                    link_favicon: None,
                    color_hex: Some(color.hex),
                    color_format: Some(color.format),
                    color_original: Some(color.original),
                    source_app,
                    source_app_path,
                }
            } else if let Some(link) = detect_link(&text, settings.link_cleaning) {
                if premium && is_url_excluded(Some(&link.original_url), &settings) {
                    return;
                }
                NewItemInput {
                    hash,
                    column: ItemColumn::Links,
                    content_type: ContentType::Text,
                    text: Some(link.url.clone()),
                    html: None,
                    image_bytes: None,
                    thumbnail_source_file: None,
                    file_paths: None,
                    file_meta: None,
                    code_language: None,
                    link_url: Some(link.url),
                    link_original_url: Some(link.original_url),
                    link_title: None,
                    link_favicon: None,
                    color_hex: None,
                    color_format: None,
                    color_original: None,
                    source_app,
                    source_app_path,
                }
            } else if premium && settings.code_detection {
                if let Some(lang) = detect_code(&text) {
                    NewItemInput {
                        hash,
                        column: ItemColumn::Code,
                        content_type: ContentType::Text,
                        text: Some(text),
                        html: None,
                        image_bytes: None,
                        thumbnail_source_file: None,
                        file_paths: None,
                        file_meta: None,
                        code_language: Some(lang),
                        link_url: None,
                        link_original_url: None,
                        link_title: None,
                        link_favicon: None,
                        color_hex: None,
                        color_format: None,
                        color_original: None,
                        source_app,
                        source_app_path,
                    }
                } else {
                    make_text_input(hash, content_type, text, html, source_app, source_app_path)
                }
            } else {
                make_text_input(hash, content_type, text, html, source_app, source_app_path)
            }
        }
    };

    // Persist to SQLite (already running on the dedicated clipboard watcher thread, off UI thread)
    let first_video = input
        .file_meta
        .as_ref()
        .and_then(|meta| meta.iter().find(|f| f.kind == FileKind::Video))
        .map(|f| f.path.clone());
    let link_to_fetch = if settings.fetch_link_titles {
        input.link_url.clone()
    } else {
        None
    };

    if let Ok(saved_item) = state.db.upsert_item(input, max_limit) {
        let all_items = state.db.get_all_items(500);
        let _ = app.emit(events::CLIPBOARD_NEW, &saved_item);
        let _ = app.emit(events::ITEMS_UPDATED, &all_items);

        // Async video thumbnail extraction via Windows IShellItemImageFactory (0 MB overhead)
        if let Some(video_path) = first_video {
            if saved_item.thumbnail_path.is_none() {
                let db = Arc::clone(&state.db);
                let data_dir = state.data_dir.clone();
                let item_id = saved_item.id.clone();
                let handle = app.clone();
                tauri::async_runtime::spawn_blocking(move || {
                    if let Some(thumb) =
                        crate::icons::extract_video_thumbnail_to_disk(&data_dir, &item_id, &video_path)
                    {
                        db.update_item_thumbnail(&item_id, &thumb);
                        let updated = db.get_all_items(500);
                        let _ = handle.emit(events::ITEMS_UPDATED, updated);
                    }
                });
            }
        }

        // Async link title & favicon fetch (ONLY when fetch_link_titles is enabled + Cargo feature on)
        if let Some(url) = link_to_fetch {
            if saved_item.link_title.is_none() {
                let db = Arc::clone(&state.db);
                let item_id = saved_item.id.clone();
                let handle = app.clone();
                tauri::async_runtime::spawn(async move {
                    let (title, favicon) = crate::link_preview::fetch_link_preview(&url).await;
                    if title.is_some() || favicon.is_some() {
                        let items = tauri::async_runtime::spawn_blocking(move || {
                            db.update_link_metadata(&item_id, title.as_deref(), favicon.as_deref());
                            db.get_all_items(500)
                        })
                        .await
                        .ok();
                        if let Some(all) = items {
                            let _ = handle.emit(events::ITEMS_UPDATED, all);
                        }
                    }
                });
            }
        }
    }
}

fn make_text_input(
    hash: String,
    content_type: ContentType,
    text: String,
    html: Option<String>,
    source_app: Option<String>,
    source_app_path: Option<String>,
) -> NewItemInput {
    let html_field = if content_type == ContentType::Html {
        html
    } else {
        None
    };
    NewItemInput {
        hash,
        column: ItemColumn::Text,
        content_type,
        text: Some(text),
        html: html_field,
        image_bytes: None,
        thumbnail_source_file: None,
        file_paths: None,
        file_meta: None,
        code_language: None,
        link_url: None,
        link_original_url: None,
        link_title: None,
        link_favicon: None,
        color_hex: None,
        color_format: None,
        color_original: None,
        source_app,
        source_app_path,
    }
}

// ---------------------------------------------------------------------------
// Win32 message-only clipboard listener
// ---------------------------------------------------------------------------

#[cfg(windows)]
pub fn start_watcher(app: AppHandle) {
    std::thread::Builder::new()
        .name("pebble-clipboard-watcher".to_string())
        .spawn(move || {
            win32_impl::run_message_loop(app);
        })
        .expect("failed to spawn clipboard watcher thread");
}

#[cfg(not(windows))]
pub fn start_watcher(_app: AppHandle) {}

#[cfg(windows)]
mod win32_impl {
    use std::cell::RefCell;
    use std::io::Cursor;
    use std::slice;
    use std::sync::atomic::Ordering;
    use std::time::Duration;

    use image::ImageFormat;
    use tauri::{AppHandle, Manager};
    use windows::core::{w, PCWSTR};
    use windows::Win32::Foundation::{HGLOBAL, HINSTANCE, HWND, LPARAM, LRESULT, WPARAM};
    use windows::Win32::System::DataExchange::{
        AddClipboardFormatListener, CloseClipboard, GetClipboardData, GetClipboardSequenceNumber,
        IsClipboardFormatAvailable, OpenClipboard, RegisterClipboardFormatW,
    };
    use windows::Win32::System::LibraryLoader::GetModuleHandleW;
    use windows::Win32::System::Memory::{GlobalLock, GlobalSize, GlobalUnlock};
    use windows::Win32::System::Ole::{CF_DIB, CF_DIBV5, CF_HDROP, CF_UNICODETEXT};
    use windows::Win32::UI::Shell::{DragQueryFileW, HDROP};
    use windows::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DispatchMessageW, GetMessageW, RegisterClassW,
        TranslateMessage, HWND_MESSAGE, MSG, WM_CLIPBOARDUPDATE, WNDCLASSW,
    };

    use super::{process_captured, AppState, CapturedClipboard, LAST_SEEN_SEQ, SELF_WRITE_SEQ};

    thread_local! {
        static WATCHER_APP: RefCell<Option<AppHandle>> = const { RefCell::new(None) };
    }

    struct ClipboardGuard;
    impl Drop for ClipboardGuard {
        fn drop(&mut self) {
            unsafe {
                let _ = CloseClipboard();
            }
        }
    }

    struct GlobalLockGuard {
        hglobal: HGLOBAL,
        ptr: *const u8,
        len: usize,
    }

    impl GlobalLockGuard {
        unsafe fn lock(hglobal: HGLOBAL) -> Option<Self> {
            let len = GlobalSize(hglobal);
            if len == 0 {
                return None;
            }
            let ptr = GlobalLock(hglobal) as *const u8;
            if ptr.is_null() {
                return None;
            }
            Some(Self { hglobal, ptr, len })
        }

        fn as_bytes(&self) -> &[u8] {
            unsafe { slice::from_raw_parts(self.ptr, self.len) }
        }
    }

    impl Drop for GlobalLockGuard {
        fn drop(&mut self) {
            unsafe {
                let _ = GlobalUnlock(self.hglobal);
            }
        }
    }

    fn open_clipboard_with_retry(hwnd: HWND) -> Option<ClipboardGuard> {
        for _ in 0..6 {
            if unsafe { OpenClipboard(Some(hwnd)) }.is_ok() {
                return Some(ClipboardGuard);
            }
            std::thread::sleep(Duration::from_millis(15));
        }
        None
    }

    fn read_format_bytes(fmt: u32) -> Option<Vec<u8>> {
        unsafe {
            if IsClipboardFormatAvailable(fmt).is_err() {
                return None;
            }
            let handle = GetClipboardData(fmt).ok()?;
            let hglobal = HGLOBAL(handle.0);
            let guard = GlobalLockGuard::lock(hglobal)?;
            Some(guard.as_bytes().to_vec())
        }
    }

    fn read_dword_format(fmt: u32) -> Option<u32> {
        let bytes = read_format_bytes(fmt)?;
        if bytes.len() >= 4 {
            Some(u32::from_le_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]))
        } else {
            None
        }
    }

    fn is_excluded_by_clipboard_markers() -> bool {
        unsafe {
            let fmt_exclude =
                RegisterClipboardFormatW(w!("ExcludeClipboardContentFromMonitorProcessing"));
            if fmt_exclude != 0 && IsClipboardFormatAvailable(fmt_exclude).is_ok() {
                return true;
            }

            let fmt_ignore = RegisterClipboardFormatW(w!("Clipboard Viewer Ignore"));
            if fmt_ignore != 0 && IsClipboardFormatAvailable(fmt_ignore).is_ok() {
                return true;
            }

            let fmt_history = RegisterClipboardFormatW(w!("CanIncludeInClipboardHistory"));
            if fmt_history != 0 && read_dword_format(fmt_history) == Some(0) {
                return true;
            }

            let fmt_cloud = RegisterClipboardFormatW(w!("CanUploadToCloudClipboard"));
            if fmt_cloud != 0 && read_dword_format(fmt_cloud) == Some(0) {
                return true;
            }
        }
        false
    }

    fn read_hdrop_files() -> Option<Vec<String>> {
        unsafe {
            if IsClipboardFormatAvailable(CF_HDROP.0 as u32).is_err() {
                return None;
            }
            let handle = GetClipboardData(CF_HDROP.0 as u32).ok()?;
            let hdrop = HDROP(handle.0);
            let count = DragQueryFileW(hdrop, 0xFFFF_FFFF, None);
            if count == 0 {
                return None;
            }

            let mut paths = Vec::with_capacity(count as usize);
            for i in 0..count {
                let len = DragQueryFileW(hdrop, i, None);
                if len == 0 {
                    continue;
                }
                let mut buf = vec![0u16; (len + 1) as usize];
                let copied = DragQueryFileW(hdrop, i, Some(&mut buf));
                if copied > 0 {
                    paths.push(String::from_utf16_lossy(&buf[..copied as usize]));
                }
            }
            if paths.is_empty() { None } else { Some(paths) }
        }
    }

    fn dib_to_png(dib: &[u8]) -> Option<Vec<u8>> {
        if dib.len() < 40 {
            return None;
        }
        let header_size = u32::from_le_bytes(dib[0..4].try_into().ok()?);
        let bit_count = u16::from_le_bytes(dib[14..16].try_into().ok()?);
        let compression = u32::from_le_bytes(dib[16..20].try_into().ok()?);
        let clr_used = u32::from_le_bytes(dib[32..36].try_into().ok()?);

        let palette_entries = if clr_used > 0 {
            clr_used
        } else if bit_count <= 8 {
            1u32 << bit_count
        } else {
            0
        };
        let masks_size = if header_size == 40 && compression == 3 { 12 } else { 0 };
        let pixel_offset = 14u32
            .checked_add(header_size)?
            .checked_add(masks_size)?
            .checked_add(palette_entries.checked_mul(4)?)?;
        let file_size = 14u32.checked_add(dib.len() as u32)?;

        let mut bmp = Vec::with_capacity(file_size as usize);
        bmp.extend_from_slice(b"BM");
        bmp.extend_from_slice(&file_size.to_le_bytes());
        bmp.extend_from_slice(&0u32.to_le_bytes());
        bmp.extend_from_slice(&pixel_offset.to_le_bytes());
        bmp.extend_from_slice(dib);

        let img = image::load_from_memory_with_format(&bmp, ImageFormat::Bmp).ok()?;
        let mut png_out = Vec::new();
        img.write_to(&mut Cursor::new(&mut png_out), ImageFormat::Png).ok()?;
        Some(png_out)
    }

    fn read_clipboard_image() -> Option<Vec<u8>> {
        let fmt_png = unsafe { RegisterClipboardFormatW(w!("PNG")) };
        if fmt_png != 0 {
            if let Some(raw_png) = read_format_bytes(fmt_png) {
                if image::load_from_memory_with_format(&raw_png, ImageFormat::Png).is_ok() {
                    return Some(raw_png);
                }
            }
        }
        if let Some(dib5) = read_format_bytes(CF_DIBV5.0 as u32) {
            if let Some(png) = dib_to_png(&dib5) {
                return Some(png);
            }
        }
        if let Some(dib) = read_format_bytes(CF_DIB.0 as u32) {
            if let Some(png) = dib_to_png(&dib) {
                return Some(png);
            }
        }
        None
    }

    fn read_unicode_text() -> Option<String> {
        let bytes = read_format_bytes(CF_UNICODETEXT.0 as u32)?;
        if bytes.len() < 2 {
            return None;
        }
        let u16s: Vec<u16> = bytes
            .chunks_exact(2)
            .map(|c| u16::from_le_bytes([c[0], c[1]]))
            .take_while(|&ch| ch != 0)
            .collect();
        if u16s.is_empty() {
            None
        } else {
            Some(String::from_utf16_lossy(&u16s))
        }
    }

    fn read_html_format() -> Option<String> {
        let fmt_html = unsafe { RegisterClipboardFormatW(w!("HTML Format")) };
        if fmt_html == 0 {
            return None;
        }
        let bytes = read_format_bytes(fmt_html)?;
        let raw = String::from_utf8_lossy(&bytes);
        let trimmed = raw.trim_end_matches('\0');

        if let (Some(start), Some(end)) = (
            trimmed.find("<!--StartFragment-->"),
            trimmed.find("<!--EndFragment-->"),
        ) {
            let frag_start = start + "<!--StartFragment-->".len();
            if frag_start < end {
                return Some(trimmed[frag_start..end].to_string());
            }
        }
        if trimmed.is_empty() {
            None
        } else {
            Some(trimmed.to_string())
        }
    }

    fn read_snapshot(hwnd: HWND, check_password_markers: bool) -> Option<CapturedClipboard> {
        let _guard = open_clipboard_with_retry(hwnd)?;

        if check_password_markers && is_excluded_by_clipboard_markers() {
            return None;
        }

        if let Some(files) = read_hdrop_files() {
            return Some(CapturedClipboard::Files(files));
        }

        if let Some(png_bytes) = read_clipboard_image() {
            return Some(CapturedClipboard::Image { png_bytes });
        }

        if let Some(text) = read_unicode_text() {
            let html = read_html_format();
            return Some(CapturedClipboard::Text { text, html });
        }

        None
    }

    unsafe extern "system" fn wnd_proc(
        hwnd: HWND,
        msg: u32,
        wparam: WPARAM,
        lparam: LPARAM,
    ) -> LRESULT {
        if msg == WM_CLIPBOARDUPDATE {
            let seq = GetClipboardSequenceNumber();
            let prev = LAST_SEEN_SEQ.swap(seq, Ordering::AcqRel);
            if seq != 0 && seq == prev {
                return LRESULT(0);
            }
            if seq != 0 && seq == SELF_WRITE_SEQ.load(Ordering::Acquire) {
                return LRESULT(0);
            }

            let app_opt = WATCHER_APP.with(|cell| cell.borrow().clone());
            if let Some(app) = app_opt {
                let check_markers = {
                    let state = app.state::<AppState>();
                    let paused = state.settings.lock().map(|s| s.paused).unwrap_or(false);
                    if paused {
                        return LRESULT(0);
                    }
                    state
                        .settings
                        .lock()
                        .map(|s| s.password_exclusion)
                        .unwrap_or(true)
                };

                if let Some(captured) = read_snapshot(hwnd, check_markers) {
                    process_captured(&app, captured);
                }
            }
            return LRESULT(0);
        }

        DefWindowProcW(hwnd, msg, wparam, lparam)
    }

    pub fn run_message_loop(app: AppHandle) {
        WATCHER_APP.with(|cell| {
            *cell.borrow_mut() = Some(app);
        });

        unsafe {
            let hmodule = match GetModuleHandleW(None) {
                Ok(h) => HINSTANCE(h.0),
                Err(_) => return,
            };

            let class_name = w!("PebbleClipboardWatcherClass");
            let wc = WNDCLASSW {
                lpfnWndProc: Some(wnd_proc),
                hInstance: hmodule,
                lpszClassName: class_name,
                ..Default::default()
            };
            RegisterClassW(&wc);

            let Ok(hwnd) = CreateWindowExW(
                Default::default(),
                class_name,
                PCWSTR::null(),
                Default::default(),
                0,
                0,
                0,
                0,
                Some(HWND_MESSAGE),
                None,
                Some(hmodule),
                None,
            ) else {
                return;
            };

            LAST_SEEN_SEQ.store(GetClipboardSequenceNumber(), Ordering::Release);

            if AddClipboardFormatListener(hwnd).is_err() {
                return;
            }

            let mut msg = MSG::default();
            while GetMessageW(&mut msg, None, 0, 0).as_bool() {
                let _ = TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        }
    }
}
