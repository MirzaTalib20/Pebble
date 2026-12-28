//! Win32 clipboard write-back for text, HTML, PNG/DIB images, and `CF_HDROP` file lists.
//! Always calls `mark_self_write()` so our watcher ignores Pebble's own writes.

use std::fs;
use std::path::Path;

use crate::clipboard::mark_self_write;
use crate::models::{ClipboardItem, ContentType, CopyItemOptions};

/// Copies an existing `ClipboardItem` back to the system clipboard in its native format
/// (or custom/plain text when requested). Never simulates Ctrl+V keystrokes.
pub fn copy_item_to_clipboard(item: &ClipboardItem, options: Option<&CopyItemOptions>) -> bool {
    if let Some(opts) = options {
        if let Some(ref custom) = opts.custom_text {
            return write_unicode_text(custom);
        }
        if opts.plain_text == Some(true) {
            let plain = item
                .link_url
                .clone()
                .or_else(|| item.text.clone())
                .or_else(|| item.file_paths.as_ref().map(|p| p.join("\n")))
                .unwrap_or_default();
            return write_unicode_text(&plain);
        }
    }

    match item.content_type {
        ContentType::Files => {
            if let Some(ref paths) = item.file_paths {
                let existing: Vec<String> = paths
                    .iter()
                    .filter(|p| Path::new(p).exists())
                    .cloned()
                    .collect();
                if existing.is_empty() {
                    return false;
                }
                return write_file_drop_list(&existing);
            }
            false
        }
        ContentType::Image => {
            if let Some(ref img_path) = item.image_path {
                if let Ok(png_bytes) = fs::read(img_path) {
                    return write_png_and_dib(&png_bytes);
                }
            }
            false
        }
        ContentType::Html => {
            let text = item.text.as_deref().unwrap_or("");
            if let Some(ref html) = item.html {
                return write_html_and_text(text, html);
            }
            write_unicode_text(text)
        }
        ContentType::Text => {
            let text = item
                .link_url
                .as_deref()
                .or(item.text.as_deref())
                .unwrap_or("");
            write_unicode_text(text)
        }
    }
}

#[cfg(windows)]
mod win32_write {
    use std::ptr;
    use std::time::Duration;

    use windows::core::w;
    use windows::Win32::Foundation::{GlobalFree, HANDLE, HGLOBAL};
    use windows::Win32::System::DataExchange::{
        CloseClipboard, EmptyClipboard, OpenClipboard, RegisterClipboardFormatW, SetClipboardData,
    };
    use windows::Win32::System::Memory::{
        GlobalAlloc, GlobalLock, GlobalUnlock, GMEM_MOVEABLE, GMEM_ZEROINIT,
    };
    use windows::Win32::System::Ole::{CF_DIB, CF_HDROP, CF_UNICODETEXT};

    use super::mark_self_write;

    struct WriteClipboardGuard;
    impl Drop for WriteClipboardGuard {
        fn drop(&mut self) {
            unsafe {
                let _ = CloseClipboard();
            }
            mark_self_write();
        }
    }

    fn open_for_write() -> Option<WriteClipboardGuard> {
        for _ in 0..6 {
            if unsafe { OpenClipboard(None) }.is_ok() {
                if unsafe { EmptyClipboard() }.is_ok() {
                    return Some(WriteClipboardGuard);
                }
                unsafe {
                    let _ = CloseClipboard();
                }
            }
            std::thread::sleep(Duration::from_millis(15));
        }
        None
    }

    /// Allocates movable global memory, copies `bytes` into it, and hands ownership to Windows via `SetClipboardData`.
    unsafe fn set_clipboard_bytes(format: u32, bytes: &[u8]) -> bool {
        let Ok(hmem) = GlobalAlloc(GMEM_MOVEABLE | GMEM_ZEROINIT, bytes.len()) else {
            return false;
        };
        let ptr = GlobalLock(hmem) as *mut u8;
        if ptr.is_null() {
            let _ = GlobalFree(Some(hmem));
            return false;
        }
        ptr::copy_nonoverlapping(bytes.as_ptr(), ptr, bytes.len());
        let _ = GlobalUnlock(hmem);

        if SetClipboardData(format, Some(HANDLE(hmem.0))).is_err() {
            let _ = GlobalFree(Some(hmem));
            return false;
        }
        true
    }

    fn utf16_nul_bytes(text: &str) -> Vec<u8> {
        let mut bytes = Vec::with_capacity((text.len() + 1) * 2);
        for u in text.encode_utf16() {
            bytes.extend_from_slice(&u.to_le_bytes());
        }
        bytes.extend_from_slice(&0u16.to_le_bytes());
        bytes
    }

    pub fn write_unicode_text(text: &str) -> bool {
        let Some(_guard) = open_for_write() else {
            return false;
        };
        let bytes = utf16_nul_bytes(text);
        unsafe { set_clipboard_bytes(CF_UNICODETEXT.0 as u32, &bytes) }
    }

    pub fn write_html_and_text(text: &str, html_fragment: &str) -> bool {
        let Some(_guard) = open_for_write() else {
            return false;
        };

        let text_bytes = utf16_nul_bytes(text);
        let ok_text = unsafe { set_clipboard_bytes(CF_UNICODETEXT.0 as u32, &text_bytes) };

        // Build Windows CF_HTML v0.9 envelope
        let prefix = "<html><body><!--StartFragment-->";
        let suffix = "<!--EndFragment--></body></html>";
        let header_template = "Version:0.9\r\nStartHTML:0000000000\r\nEndHTML:0000000000\r\nStartFragment:0000000000\r\nEndFragment:0000000000\r\n";
        let start_html = header_template.len();
        let start_frag = start_html + prefix.len();
        let end_frag = start_frag + html_fragment.len();
        let end_html = end_frag + suffix.len();

        let payload = format!(
            "Version:0.9\r\nStartHTML:{start_html:010}\r\nEndHTML:{end_html:010}\r\nStartFragment:{start_frag:010}\r\nEndFragment:{end_frag:010}\r\n{prefix}{html_fragment}{suffix}\0"
        );

        let fmt_html = unsafe { RegisterClipboardFormatW(w!("HTML Format")) };
        if fmt_html != 0 {
            unsafe {
                let _ = set_clipboard_bytes(fmt_html, payload.as_bytes());
            }
        }
        ok_text
    }

    /// Writes `CF_HDROP` (`DROPFILES` + double-NUL-terminated UTF-16LE paths) so pasting
    /// in Windows File Explorer pastes real files.
    pub fn write_file_drop_list(paths: &[String]) -> bool {
        let Some(_guard) = open_for_write() else {
            return false;
        };

        // DROPFILES struct is 20 bytes:
        // pFiles: u32 (20), pt.x: i32 (0), pt.y: i32 (0), fNC: i32 (0), fWide: i32 (1)
        let mut buf: Vec<u8> = Vec::with_capacity(20 + paths.len() * 64);
        buf.extend_from_slice(&20u32.to_le_bytes()); // pFiles
        buf.extend_from_slice(&0i32.to_le_bytes()); // pt.x
        buf.extend_from_slice(&0i32.to_le_bytes()); // pt.y
        buf.extend_from_slice(&0i32.to_le_bytes()); // fNC
        buf.extend_from_slice(&1i32.to_le_bytes()); // fWide = TRUE (UTF-16)

        for p in paths {
            for u in p.encode_utf16() {
                buf.extend_from_slice(&u.to_le_bytes());
            }
            buf.extend_from_slice(&0u16.to_le_bytes()); // path NUL
        }
        buf.extend_from_slice(&0u16.to_le_bytes()); // double-NUL list terminator

        let _ = HGLOBAL::default(); // keep import clean
        unsafe { set_clipboard_bytes(CF_HDROP.0 as u32, &buf) }
    }

    /// Writes both registered `"PNG"` (preserving alpha) and 32-bit `CF_DIB` for universal Windows app support.
    pub fn write_png_and_dib(png_bytes: &[u8]) -> bool {
        let Ok(img) = image::load_from_memory(png_bytes) else {
            return false;
        };
        let rgba = img.to_rgba8();
        let (w, h) = rgba.dimensions();

        // Build 40-byte BITMAPINFOHEADER + bottom-up BGRA pixels
        let pixel_bytes = (w as usize) * (h as usize) * 4;
        let mut dib = Vec::with_capacity(40 + pixel_bytes);
        dib.extend_from_slice(&40u32.to_le_bytes()); // biSize
        dib.extend_from_slice(&(w as i32).to_le_bytes()); // biWidth
        dib.extend_from_slice(&(h as i32).to_le_bytes()); // biHeight (positive = bottom-up)
        dib.extend_from_slice(&1u16.to_le_bytes()); // biPlanes
        dib.extend_from_slice(&32u16.to_le_bytes()); // biBitCount
        dib.extend_from_slice(&0u32.to_le_bytes()); // biCompression = BI_RGB
        dib.extend_from_slice(&(pixel_bytes as u32).to_le_bytes()); // biSizeImage
        dib.extend_from_slice(&0i32.to_le_bytes()); // biXPelsPerMeter
        dib.extend_from_slice(&0i32.to_le_bytes()); // biYPelsPerMeter
        dib.extend_from_slice(&0u32.to_le_bytes()); // biClrUsed
        dib.extend_from_slice(&0u32.to_le_bytes()); // biClrImportant

        for y in (0..h).rev() {
            for x in 0..w {
                let p = rgba.get_pixel(x, y).0;
                dib.push(p[2]); // B
                dib.push(p[1]); // G
                dib.push(p[0]); // R
                dib.push(p[3]); // A
            }
        }

        let Some(_guard) = open_for_write() else {
            return false;
        };

        let ok_dib = unsafe { set_clipboard_bytes(CF_DIB.0 as u32, &dib) };
        let fmt_png = unsafe { RegisterClipboardFormatW(w!("PNG")) };
        if fmt_png != 0 {
            unsafe {
                let _ = set_clipboard_bytes(fmt_png, png_bytes);
            }
        }
        ok_dib
    }
}

#[cfg(windows)]
use win32_write::{write_file_drop_list, write_html_and_text, write_png_and_dib, write_unicode_text};

#[cfg(not(windows))]
fn write_unicode_text(_text: &str) -> bool { false }
#[cfg(not(windows))]
fn write_html_and_text(_text: &str, _html: &str) -> bool { false }
#[cfg(not(windows))]
fn write_file_drop_list(_paths: &[String]) -> bool { false }
#[cfg(not(windows))]
fn write_png_and_dib(_png: &[u8]) -> bool { false }
