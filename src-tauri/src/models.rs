//! Data models shared between the Rust backend and TypeScript frontend.
//! Single source of truth: `src/shared/types.ts`.
//! Every struct uses `#[serde(rename_all = "camelCase")]` so JSON keys match TypeScript 1:1.

#![allow(dead_code)]

use serde::{Deserialize, Serialize};

pub const FREE_HISTORY_LIMIT: u32 = 50;
pub const PREMIUM_HISTORY_LIMIT: u32 = 200;
pub const TRIAL_DURATION_DAYS: u32 = 30;

/// Event names emitted from Rust to the WebView frontend.
pub mod events {
    pub const CLIPBOARD_NEW: &str = "clipboard://new";
    pub const ITEMS_UPDATED: &str = "clipstack:items-updated";
    pub const SETTINGS_UPDATED: &str = "clipstack:settings-updated";
    pub const LICENSE_UPDATED: &str = "clipstack:license-updated";
    pub const PANEL_SHOWN: &str = "clipstack:panel-shown";
    pub const MAXIMIZE_CHANGED: &str = "clipstack:maximize-changed";
    pub const TOAST_MESSAGE: &str = "clipstack:toast-message";
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum ItemColumn {
    Text,
    Code,
    Links,
    Files,
    Media,
    Colors,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum ContentType {
    Text,
    Html,
    Image,
    Files,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum FileKind {
    File,
    Folder,
    Image,
    Video,
    Audio,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileEntryMeta {
    pub path: String,
    pub name: String,
    pub ext: String,
    pub is_directory: bool,
    pub size: u64,
    pub kind: FileKind,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipboardItem {
    pub id: String,
    pub hash: String,
    pub column: ItemColumn,
    pub content_type: ContentType,
    pub text: Option<String>,
    pub html: Option<String>,
    pub image_path: Option<String>,
    pub thumbnail_path: Option<String>,
    pub image_width: Option<u32>,
    pub image_height: Option<u32>,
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
    pub pinned: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PanelBounds {
    pub width: u32,
    pub height: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub y: Option<i32>,
}

impl Default for PanelBounds {
    fn default() -> Self {
        Self {
            width: 1360,
            height: 540,
            x: None,
            y: None,
        }
    }
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub hotkey: String,
    pub history_limit: u32,
    pub theme: String,
    pub code_theme: String,
    pub code_detection: bool,
    pub link_cleaning: bool,
    #[serde(default = "default_true")]
    pub fetch_link_titles: bool,
    pub password_exclusion: bool,
    pub filter_adult_content: bool,
    pub font_size: u8,
    pub liquid_glass: bool,
    pub default_color_format: String,
    pub start_with_windows: bool,
    pub excluded_apps: Vec<String>,
    pub excluded_urls: Vec<String>,
    pub view_mode: String,
    pub panel_bounds: PanelBounds,
    pub paused: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            hotkey: "CommandOrControl+Shift+V".to_string(),
            history_limit: PREMIUM_HISTORY_LIMIT,
            theme: "light".to_string(),
            code_theme: "github".to_string(),
            code_detection: true,
            link_cleaning: true,
            fetch_link_titles: true,
            password_exclusion: true,
            filter_adult_content: true,
            font_size: 2,
            liquid_glass: true,
            default_color_format: "hex".to_string(),
            start_with_windows: false,
            excluded_apps: vec![
                "1Password".into(),
                "KeePass".into(),
                "KeePassXC".into(),
                "Bitwarden".into(),
                "LastPass".into(),
                "Dashlane".into(),
            ],
            excluded_urls: Vec::new(),
            view_mode: "list".to_string(),
            panel_bounds: PanelBounds::default(),
            paused: false,
        }
    }
}

/// Partial update payload matching `Partial<AppSettings>` in TypeScript.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PartialAppSettings {
    pub hotkey: Option<String>,
    pub history_limit: Option<u32>,
    pub theme: Option<String>,
    pub code_theme: Option<String>,
    pub code_detection: Option<bool>,
    pub link_cleaning: Option<bool>,
    pub fetch_link_titles: Option<bool>,
    pub password_exclusion: Option<bool>,
    pub filter_adult_content: Option<bool>,
    pub font_size: Option<u8>,
    pub liquid_glass: Option<bool>,
    pub default_color_format: Option<String>,
    pub start_with_windows: Option<bool>,
    pub excluded_apps: Option<Vec<String>>,
    pub excluded_urls: Option<Vec<String>>,
    pub view_mode: Option<String>,
    pub panel_bounds: Option<PanelBounds>,
    pub paused: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LicenseStatus {
    pub tier: String,
    pub effective_tier: String,
    pub trial_started_at: i64,
    pub trial_days_remaining: u32,
    pub license_key: Option<String>,
    pub licensed_to: Option<String>,
    pub max_history_limit: u32,
}

impl Default for LicenseStatus {
    fn default() -> Self {
        Self {
            tier: "trial".to_string(),
            effective_tier: "premium".to_string(),
            trial_started_at: 0,
            trial_days_remaining: TRIAL_DURATION_DAYS,
            license_key: None,
            licensed_to: None,
            max_history_limit: PREMIUM_HISTORY_LIMIT,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ColorFormatOption {
    pub id: String,
    pub label: String,
    pub value: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub premium_only: Option<bool>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CopyItemOptions {
    pub plain_text: Option<bool>,
    pub custom_text: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TogglePinResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub item: Option<ClipboardItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ActivateLicenseResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    pub status: LicenseStatus,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToastPayload {
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}
