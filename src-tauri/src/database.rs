//! SQLite storage (`rusqlite` bundled), disk image/thumbnail management,
//! and one-time non-destructive import from Electron's `userData` folder.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use base64::Engine;
use image::imageops::FilterType;
use image::ImageFormat;
use rusqlite::backup::Backup;
use rusqlite::{params, Connection, OpenFlags, OptionalExtension, Row};
use uuid::Uuid;

use crate::models::{ClipboardItem, ContentType, FileEntryMeta, ItemColumn};

const MAX_THUMB_WIDTH: u32 = 320;

pub struct NewItemInput {
    pub hash: String,
    pub column: ItemColumn,
    pub content_type: ContentType,
    pub text: Option<String>,
    pub html: Option<String>,
    pub image_bytes: Option<Vec<u8>>,
    pub thumbnail_source_file: Option<String>,
    pub file_paths: Option<Vec<String>>,
    pub file_meta: Option<Vec<FileEntryMeta>>,
    pub code_language: Option<String>,
    pub link_url: Option<String>,
    pub link_original_url: Option<String>,
    pub link_title: Option<String>,
    pub link_favicon: Option<String>,
    pub color_hex: Option<String>,
    pub color_format: Option<String>,
    pub color_original: Option<String>,
    pub source_app: Option<String>,
    pub source_app_path: Option<String>,
}

pub struct Database {
    conn: Mutex<Connection>,
    data_dir: PathBuf,
}

impl Database {
    pub fn open(data_dir: PathBuf) -> Result<Self, String> {
        Self::open_internal(data_dir, true)
    }

    fn open_internal(data_dir: PathBuf, auto_import: bool) -> Result<Self, String> {
        fs::create_dir_all(&data_dir).map_err(|e| format!("create data_dir failed: {e}"))?;
        fs::create_dir_all(data_dir.join("images")).ok();
        fs::create_dir_all(data_dir.join("thumbnails")).ok();

        if auto_import {
            import_electron_data_if_needed(&data_dir);
        }

        let db_path = data_dir.join("clipstack.db");
        let conn = Connection::open(&db_path).map_err(|e| format!("open sqlite failed: {e}"))?;

        conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;

            CREATE TABLE IF NOT EXISTS items (
              id TEXT PRIMARY KEY,
              hash TEXT NOT NULL UNIQUE,
              column_name TEXT NOT NULL,
              content_type TEXT NOT NULL,
              text_content TEXT,
              html_content TEXT,
              image_path TEXT,
              thumbnail_path TEXT,
              image_width INTEGER,
              image_height INTEGER,
              file_paths TEXT,
              file_meta TEXT,
              code_language TEXT,
              link_url TEXT,
              link_original_url TEXT,
              link_title TEXT,
              link_favicon TEXT,
              color_hex TEXT,
              color_format TEXT,
              color_original TEXT,
              source_app TEXT,
              source_app_path TEXT,
              pinned INTEGER NOT NULL DEFAULT 0,
              created_at INTEGER NOT NULL,
              updated_at INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_items_pinned_updated ON items(pinned DESC, updated_at DESC);
            CREATE INDEX IF NOT EXISTS idx_items_column ON items(column_name);
            CREATE INDEX IF NOT EXISTS idx_items_hash ON items(hash);
            ",
        )
        .map_err(|e| format!("init schema failed: {e}"))?;

        // Safe migration for older Electron databases missing `source_app_path`
        let _ = conn.execute("ALTER TABLE items ADD COLUMN source_app_path TEXT", []);

        Ok(Self {
            conn: Mutex::new(conn),
            data_dir,
        })
    }

    #[allow(dead_code)]
    pub fn data_dir(&self) -> &Path {
        &self.data_dir
    }

    pub fn get_all_items(&self, limit: u32) -> Vec<ClipboardItem> {
        let Ok(conn) = self.conn.lock() else {
            return Vec::new();
        };
        let Ok(mut stmt) = conn.prepare(
            "SELECT * FROM items ORDER BY pinned DESC, updated_at DESC LIMIT ?1",
        ) else {
            return Vec::new();
        };
        let Ok(rows) = stmt.query_map([limit], row_to_item) else {
            return Vec::new();
        };
        rows.filter_map(|r| r.ok()).collect()
    }

    #[allow(dead_code)]
    pub fn get_item_by_id(&self, id: &str) -> Option<ClipboardItem> {
        let conn = self.conn.lock().ok()?;
        conn.query_row("SELECT * FROM items WHERE id = ?1", [id], row_to_item)
            .optional()
            .ok()
            .flatten()
    }

    pub fn upsert_item(
        &self,
        input: NewItemInput,
        max_unpinned: u32,
    ) -> Result<ClipboardItem, String> {
        let now = now_ms();
        let conn = self.conn.lock().map_err(|_| "db lock poisoned".to_string())?;

        // Check for existing duplicate by hash
        if let Ok(Some(existing)) = conn
            .query_row(
                "SELECT * FROM items WHERE hash = ?1",
                [&input.hash],
                row_to_item,
            )
            .optional()
        {
            conn.execute(
                "UPDATE items
                 SET updated_at = ?1,
                     source_app = COALESCE(?2, source_app),
                     source_app_path = COALESCE(?3, source_app_path)
                 WHERE id = ?4",
                params![now, input.source_app, input.source_app_path, existing.id],
            )
            .map_err(|e| e.to_string())?;

            return conn
                .query_row("SELECT * FROM items WHERE id = ?1", [&existing.id], row_to_item)
                .map_err(|e| e.to_string());
        }

        let id = Uuid::new_v4().to_string();
        let mut image_path: Option<String> = None;
        let mut thumbnail_path: Option<String> = None;
        let mut image_width: Option<u32> = None;
        let mut image_height: Option<u32> = None;

        if let Some(ref png_bytes) = input.image_bytes {
            if let Some(saved) = save_image_and_thumbnail(&self.data_dir, &id, png_bytes) {
                image_path = Some(saved.image_path);
                thumbnail_path = Some(saved.thumbnail_path);
                image_width = Some(saved.width);
                image_height = Some(saved.height);
            }
        } else if let Some(ref src_file) = input.thumbnail_source_file {
            thumbnail_path = save_thumbnail_from_file(&self.data_dir, &id, src_file);
        }

        let file_paths_json = input
            .file_paths
            .as_ref()
            .and_then(|v| serde_json::to_string(v).ok());
        let file_meta_json = input
            .file_meta
            .as_ref()
            .and_then(|v| serde_json::to_string(v).ok());

        conn.execute(
            "INSERT INTO items (
                id, hash, column_name, content_type, text_content, html_content,
                image_path, thumbnail_path, image_width, image_height,
                file_paths, file_meta, code_language,
                link_url, link_original_url, link_title, link_favicon,
                color_hex, color_format, color_original, source_app, source_app_path,
                pinned, created_at, updated_at
            ) VALUES (
                ?1, ?2, ?3, ?4, ?5, ?6,
                ?7, ?8, ?9, ?10,
                ?11, ?12, ?13,
                ?14, ?15, ?16, ?17,
                ?18, ?19, ?20, ?21, ?22,
                0, ?23, ?24
            )",
            params![
                id,
                input.hash,
                column_to_str(&input.column),
                content_type_to_str(&input.content_type),
                input.text,
                input.html,
                image_path,
                thumbnail_path,
                image_width,
                image_height,
                file_paths_json,
                file_meta_json,
                input.code_language,
                input.link_url,
                input.link_original_url,
                input.link_title,
                input.link_favicon,
                input.color_hex,
                input.color_format,
                input.color_original,
                input.source_app,
                input.source_app_path,
                now,
                now
            ],
        )
        .map_err(|e| e.to_string())?;

        prune_history_locked(&conn, &self.data_dir, max_unpinned);

        conn.query_row("SELECT * FROM items WHERE id = ?1", [&id], row_to_item)
            .map_err(|e| e.to_string())
    }

    #[allow(dead_code)]
    pub fn update_link_metadata(&self, id: &str, title: Option<&str>, favicon: Option<&str>) {
        if let Ok(conn) = self.conn.lock() {
            let _ = conn.execute(
                "UPDATE items SET link_title = ?1, link_favicon = ?2 WHERE id = ?3",
                params![title, favicon, id],
            );
        }
    }

    #[allow(dead_code)]
    pub fn update_item_thumbnail(&self, id: &str, thumbnail_path: &str) {
        if let Ok(conn) = self.conn.lock() {
            let _ = conn.execute(
                "UPDATE items SET thumbnail_path = ?1 WHERE id = ?2",
                params![thumbnail_path, id],
            );
        }
    }

    #[allow(dead_code)]
    pub fn bump_item_to_top(&self, id: &str) -> Option<ClipboardItem> {
        let now = now_ms();
        let conn = self.conn.lock().ok()?;
        conn.execute("UPDATE items SET updated_at = ?1 WHERE id = ?2", params![now, id])
            .ok()?;
        conn.query_row("SELECT * FROM items WHERE id = ?1", [id], row_to_item)
            .optional()
            .ok()
            .flatten()
    }

    pub fn toggle_item_pin(&self, id: &str) -> Option<ClipboardItem> {
        let conn = self.conn.lock().ok()?;
        let current: i64 = conn
            .query_row("SELECT pinned FROM items WHERE id = ?1", [id], |r| r.get(0))
            .optional()
            .ok()
            .flatten()?;
        let next = if current == 1 { 0 } else { 1 };
        conn.execute("UPDATE items SET pinned = ?1 WHERE id = ?2", params![next, id])
            .ok()?;
        conn.query_row("SELECT * FROM items WHERE id = ?1", [id], row_to_item)
            .optional()
            .ok()
            .flatten()
    }

    pub fn delete_item_by_id(&self, id: &str) -> bool {
        let Ok(conn) = self.conn.lock() else {
            return false;
        };
        let paths: Option<(Option<String>, Option<String>)> = conn
            .query_row(
                "SELECT image_path, thumbnail_path FROM items WHERE id = ?1",
                [id],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()
            .ok()
            .flatten();

        let Some((img, thumb)) = paths else {
            return false;
        };

        if conn.execute("DELETE FROM items WHERE id = ?1", [id]).is_ok() {
            safe_unlink(&self.data_dir, img.as_deref());
            safe_unlink(&self.data_dir, thumb.as_deref());
            true
        } else {
            false
        }
    }

    pub fn clear_all_items(&self, include_pinned: bool) {
        let Ok(conn) = self.conn.lock() else {
            return;
        };
        let query = if include_pinned {
            "SELECT image_path, thumbnail_path FROM items"
        } else {
            "SELECT image_path, thumbnail_path FROM items WHERE pinned = 0"
        };

        let mut to_delete: Vec<(Option<String>, Option<String>)> = Vec::new();
        if let Ok(mut stmt) = conn.prepare(query) {
            if let Ok(rows) = stmt.query_map([], |r| Ok((r.get(0)?, r.get(1)?))) {
                for r in rows.flatten() {
                    to_delete.push(r);
                }
            }
        }

        if include_pinned {
            let _ = conn.execute("DELETE FROM items", []);
        } else {
            let _ = conn.execute("DELETE FROM items WHERE pinned = 0", []);
        }

        for (img, thumb) in to_delete {
            safe_unlink(&self.data_dir, img.as_deref());
            safe_unlink(&self.data_dir, thumb.as_deref());
        }
    }

    pub fn prune_history(&self, max_unpinned: u32) {
        if let Ok(conn) = self.conn.lock() {
            prune_history_locked(&conn, &self.data_dir, max_unpinned);
        }
    }
}

fn prune_history_locked(conn: &Connection, data_dir: &Path, max_unpinned: u32) {
    let limit = max_unpinned.max(1);
    let mut overflow: Vec<(String, Option<String>, Option<String>)> = Vec::new();
    if let Ok(mut stmt) = conn.prepare(
        "SELECT id, image_path, thumbnail_path FROM items
         WHERE pinned = 0
         ORDER BY updated_at DESC
         LIMIT -1 OFFSET ?1",
    ) {
        if let Ok(rows) = stmt.query_map([limit], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?))) {
            for r in rows.flatten() {
                overflow.push(r);
            }
        }
    }

    if overflow.is_empty() {
        return;
    }

    if let Ok(mut stmt) = conn.prepare("DELETE FROM items WHERE id = ?1") {
        for (id, _, _) in &overflow {
            let _ = stmt.execute([id]);
        }
    }

    for (_, img, thumb) in overflow {
        safe_unlink(data_dir, img.as_deref());
        safe_unlink(data_dir, thumb.as_deref());
    }
}

// ---------------------------------------------------------------------------
// Disk image & thumbnail helpers
// ---------------------------------------------------------------------------

struct SavedImage {
    image_path: String,
    thumbnail_path: String,
    width: u32,
    height: u32,
}

fn save_image_and_thumbnail(data_dir: &Path, id: &str, png_bytes: &[u8]) -> Option<SavedImage> {
    let images_dir = data_dir.join("images");
    let thumbs_dir = data_dir.join("thumbnails");
    fs::create_dir_all(&images_dir).ok()?;
    fs::create_dir_all(&thumbs_dir).ok()?;

    let img_path = images_dir.join(format!("{id}.png"));
    let thumb_path = thumbs_dir.join(format!("{id}.png"));

    fs::write(&img_path, png_bytes).ok()?;

    let img = image::load_from_memory(png_bytes).ok()?;
    let (width, height) = (img.width(), img.height());

    if width > MAX_THUMB_WIDTH {
        let new_h = ((height as f64) * (MAX_THUMB_WIDTH as f64 / width as f64)).round().max(1.0) as u32;
        let thumb = img.resize(MAX_THUMB_WIDTH, new_h, FilterType::Triangle);
        thumb.save_with_format(&thumb_path, ImageFormat::Png).ok()?;
    } else {
        fs::write(&thumb_path, png_bytes).ok()?;
    }

    Some(SavedImage {
        image_path: img_path.to_string_lossy().to_string(),
        thumbnail_path: thumb_path.to_string_lossy().to_string(),
        width,
        height,
    })
}

fn save_thumbnail_from_file(data_dir: &Path, id: &str, source_file: &str) -> Option<String> {
    let thumbs_dir = data_dir.join("thumbnails");
    fs::create_dir_all(&thumbs_dir).ok()?;

    let img = image::open(source_file).ok()?;
    let (width, height) = (img.width(), img.height());
    let thumb_path = thumbs_dir.join(format!("{id}.png"));

    if width > MAX_THUMB_WIDTH {
        let new_h = ((height as f64) * (MAX_THUMB_WIDTH as f64 / width as f64)).round().max(1.0) as u32;
        let thumb = img.resize(MAX_THUMB_WIDTH, new_h, FilterType::Triangle);
        thumb.save_with_format(&thumb_path, ImageFormat::Png).ok()?;
    } else {
        img.save_with_format(&thumb_path, ImageFormat::Png).ok()?;
    }

    Some(thumb_path.to_string_lossy().to_string())
}

/// Reads an image file on disk and returns a `data:<mime>;base64,...` string.
pub fn read_image_data_url(file_path: &str) -> Option<String> {
    if file_path.is_empty() {
        return None;
    }
    let path = Path::new(file_path);
    if !path.is_file() {
        return None;
    }
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_lowercase())
        .unwrap_or_default();
    let mime = match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "bmp" => "image/bmp",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        _ => "image/png",
    };
    let bytes = fs::read(path).ok()?;
    let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
    Some(format!("data:{mime};base64,{b64}"))
}

/// Deletes a file ONLY if it resides inside Pebble's own `data_dir`.
fn safe_unlink(data_dir: &Path, file_path: Option<&str>) {
    let Some(fp) = file_path else { return };
    let p = Path::new(fp);
    if p.starts_with(data_dir) && p.exists() {
        let _ = fs::remove_file(p);
    }
}

// ---------------------------------------------------------------------------
// One-time non-destructive import from Electron userData
// ---------------------------------------------------------------------------

fn import_electron_data_if_needed(target_dir: &Path) {
    let sentinel = target_dir.join(".electron-migrated");
    let target_db = target_dir.join("clipstack.db");
    if sentinel.exists() || target_db.exists() {
        return;
    }

    let Some(roaming) = dirs::config_dir() else {
        return;
    };

    // Electron stores userData under %APPDATA%\<package.json name or productName>
    let candidates = [
        roaming.join("pebble"),
        roaming.join("Pebble"),
        roaming.join("clipstack"),
    ];

    for source_dir in candidates {
        if source_dir == target_dir {
            continue;
        }
        if source_dir.join("clipstack.db").is_file() {
            if import_from_electron_dir(&source_dir, target_dir).is_ok() {
                let _ = fs::write(
                    &sentinel,
                    format!("imported_from={}\nat={}\n", source_dir.display(), now_ms()),
                );
                return;
            }
        }
    }
}

/// Copies Electron's `clipstack.db`, `settings.json`, `license.json`, `images/`,
/// and `thumbnails/` into `target_dir` without ever modifying or deleting the originals.
pub fn import_from_electron_dir(source_dir: &Path, target_dir: &Path) -> Result<(), String> {
    let src_db_path = source_dir.join("clipstack.db");
    if !src_db_path.is_file() {
        return Err("source clipstack.db not found".into());
    }

    fs::create_dir_all(target_dir).map_err(|e| e.to_string())?;
    let dst_db_path = target_dir.join("clipstack.db");

    // Use SQLite Online Backup API (read-only on source) so WAL state is captured safely
    {
        let src_conn = Connection::open_with_flags(
            &src_db_path,
            OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
        )
        .map_err(|e| format!("open source db: {e}"))?;
        let mut dst_conn = Connection::open(&dst_db_path).map_err(|e| format!("open target db: {e}"))?;
        let backup = Backup::new(&src_conn, &mut dst_conn).map_err(|e| format!("backup init: {e}"))?;
        backup
            .run_to_completion(100, Duration::from_millis(5), None)
            .map_err(|e| format!("backup run: {e}"))?;
    }

    // Copy settings.json and license.json if not already present
    for file_name in ["settings.json", "license.json"] {
        let src = source_dir.join(file_name);
        let dst = target_dir.join(file_name);
        if src.is_file() && !dst.exists() {
            let _ = fs::copy(&src, &dst);
        }
    }

    // Copy images/ and thumbnails/ folders non-destructively
    for sub in ["images", "thumbnails"] {
        copy_dir_files(&source_dir.join(sub), &target_dir.join(sub));
    }

    // Rewrite image_path & thumbnail_path in the copied DB to point to target_dir
    if let Ok(conn) = Connection::open(&dst_db_path) {
        let src_prefix = source_dir.to_string_lossy().to_string();
        let dst_prefix = target_dir.to_string_lossy().to_string();
        let _ = conn.execute(
            "UPDATE items
             SET image_path = REPLACE(image_path, ?1, ?2)
             WHERE image_path IS NOT NULL",
            params![src_prefix, dst_prefix],
        );
        let _ = conn.execute(
            "UPDATE items
             SET thumbnail_path = REPLACE(thumbnail_path, ?1, ?2)
             WHERE thumbnail_path IS NOT NULL",
            params![src_prefix, dst_prefix],
        );
    }

    Ok(())
}

fn copy_dir_files(src: &Path, dst: &Path) {
    let Ok(entries) = fs::read_dir(src) else {
        return;
    };
    let _ = fs::create_dir_all(dst);
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_file() {
            if let Some(name) = path.file_name() {
                let target = dst.join(name);
                if !target.exists() {
                    let _ = fs::copy(&path, &target);
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Row mapping helpers
// ---------------------------------------------------------------------------

fn column_to_str(col: &ItemColumn) -> &'static str {
    match col {
        ItemColumn::Text => "text",
        ItemColumn::Code => "code",
        ItemColumn::Links => "links",
        ItemColumn::Files => "files",
        ItemColumn::Media => "media",
        ItemColumn::Colors => "colors",
    }
}

fn str_to_column(s: &str) -> ItemColumn {
    match s {
        "code" => ItemColumn::Code,
        "links" => ItemColumn::Links,
        "files" => ItemColumn::Files,
        "media" => ItemColumn::Media,
        "colors" => ItemColumn::Colors,
        _ => ItemColumn::Text,
    }
}

fn content_type_to_str(ct: &ContentType) -> &'static str {
    match ct {
        ContentType::Text => "text",
        ContentType::Html => "html",
        ContentType::Image => "image",
        ContentType::Files => "files",
    }
}

fn str_to_content_type(s: &str) -> ContentType {
    match s {
        "html" => ContentType::Html,
        "image" => ContentType::Image,
        "files" => ContentType::Files,
        _ => ContentType::Text,
    }
}

fn row_to_item(row: &Row<'_>) -> rusqlite::Result<ClipboardItem> {
    let col_str: String = row.get("column_name")?;
    let ct_str: String = row.get("content_type")?;
    let file_paths_str: Option<String> = row.get("file_paths")?;
    let file_meta_str: Option<String> = row.get("file_meta")?;
    let pinned_int: i64 = row.get("pinned")?;

    Ok(ClipboardItem {
        id: row.get("id")?,
        hash: row.get("hash")?,
        column: str_to_column(&col_str),
        content_type: str_to_content_type(&ct_str),
        text: row.get("text_content")?,
        html: row.get("html_content")?,
        image_path: row.get("image_path")?,
        thumbnail_path: row.get("thumbnail_path")?,
        image_width: row.get("image_width")?,
        image_height: row.get("image_height")?,
        file_paths: file_paths_str
            .as_deref()
            .and_then(|s| serde_json::from_str(s).ok()),
        file_meta: file_meta_str
            .as_deref()
            .and_then(|s| serde_json::from_str(s).ok()),
        code_language: row.get("code_language")?,
        link_url: row.get("link_url")?,
        link_original_url: row.get("link_original_url")?,
        link_title: row.get("link_title")?,
        link_favicon: row.get("link_favicon")?,
        color_hex: row.get("color_hex")?,
        color_format: row.get("color_format")?,
        color_original: row.get("color_original")?,
        source_app: row.get("source_app")?,
        source_app_path: row.get("source_app_path")?,
        pinned: pinned_int == 1,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
    })
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("pebble-test-{label}-{}", Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn make_text_input(hash: &str, text: &str) -> NewItemInput {
        NewItemInput {
            hash: hash.to_string(),
            column: ItemColumn::Text,
            content_type: ContentType::Text,
            text: Some(text.to_string()),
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
            color_hex: None,
            color_format: None,
            color_original: None,
            source_app: Some("Code".to_string()),
            source_app_path: None,
        }
    }

    #[test]
    fn upsert_dedupe_pin_and_prune() {
        let dir = temp_dir("crud");
        let db = Database::open_internal(dir.clone(), false).unwrap();

        let first = db.upsert_item(make_text_input("h1", "hello"), 2).unwrap();
        let dup = db.upsert_item(make_text_input("h1", "hello"), 2).unwrap();
        assert_eq!(first.id, dup.id);

        let pinned = db.toggle_item_pin(&first.id).unwrap();
        assert!(pinned.pinned);

        db.upsert_item(make_text_input("h2", "second"), 2).unwrap();
        db.upsert_item(make_text_input("h3", "third"), 2).unwrap();
        db.upsert_item(make_text_input("h4", "fourth"), 2).unwrap();

        // Pinned item survives pruning; unpinned capped at 2 => total 3
        let items = db.get_all_items(50);
        assert_eq!(items.len(), 3);
        assert!(items[0].pinned);
        assert_eq!(items[0].id, first.id);

        assert!(db.delete_item_by_id(&first.id));
        assert_eq!(db.get_all_items(50).len(), 2);

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn imports_electron_db_non_destructively() {
        let electron_dir = temp_dir("electron-src");
        let tauri_dir = temp_dir("tauri-dst");

        // Create a realistic Electron DB + settings.json
        {
            let edb = Database::open_internal(electron_dir.clone(), false).unwrap();
            let item = edb.upsert_item(make_text_input("eh1", "from electron"), 50).unwrap();
            edb.toggle_item_pin(&item.id).unwrap();
            fs::write(electron_dir.join("settings.json"), r#"{"theme":"dark"}"#).unwrap();
        }

        import_from_electron_dir(&electron_dir, &tauri_dir).unwrap();

        // Original Electron DB must still exist untouched
        assert!(electron_dir.join("clipstack.db").is_file());
        assert!(electron_dir.join("settings.json").is_file());

        // Tauri DB must have the imported pinned item
        let tdb = Database::open_internal(tauri_dir.clone(), false).unwrap();
        let items = tdb.get_all_items(50);
        assert_eq!(items.len(), 1);
        assert_eq!(items[0].text.as_deref(), Some("from electron"));
        assert!(items[0].pinned);
        assert!(tauri_dir.join("settings.json").is_file());

        let _ = fs::remove_dir_all(&electron_dir);
        let _ = fs::remove_dir_all(&tauri_dir);
    }
}
