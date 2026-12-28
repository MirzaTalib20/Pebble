//! Persistent settings storage (`<appData>/settings.json`).
//! Compatible with Electron's `settings.json` format (including UTF-8 BOM stripping).

use std::fs;
use std::path::{Path, PathBuf};

use crate::models::{AppSettings, PartialAppSettings};

pub fn settings_path(data_dir: &Path) -> PathBuf {
    data_dir.join("settings.json")
}

pub fn load_settings(data_dir: &Path) -> AppSettings {
    let path = settings_path(data_dir);
    if let Ok(raw) = fs::read_to_string(&path) {
        let cleaned = raw.strip_prefix('\u{feff}').unwrap_or(&raw);
        if let Ok(parsed) = serde_json::from_str::<AppSettings>(cleaned) {
            return parsed;
        }
        // Fallback: merge partial JSON over defaults so older Electron configs load cleanly
        if let Ok(partial) = serde_json::from_str::<PartialAppSettings>(cleaned) {
            let mut merged = AppSettings::default();
            apply_partial(&mut merged, partial);
            return merged;
        }
    }

    let defaults = AppSettings::default();
    save_settings(data_dir, &defaults);
    defaults
}

pub fn save_settings(data_dir: &Path, settings: &AppSettings) {
    let path = settings_path(data_dir);
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string_pretty(settings) {
        let _ = fs::write(path, json);
    }
}

pub fn apply_partial(target: &mut AppSettings, partial: PartialAppSettings) {
    if let Some(v) = partial.hotkey { target.hotkey = v; }
    if let Some(v) = partial.history_limit { target.history_limit = v.max(10); }
    if let Some(v) = partial.theme { target.theme = v; }
    if let Some(v) = partial.code_theme { target.code_theme = v; }
    if let Some(v) = partial.code_detection { target.code_detection = v; }
    if let Some(v) = partial.link_cleaning { target.link_cleaning = v; }
    if let Some(v) = partial.fetch_link_titles { target.fetch_link_titles = v; }
    if let Some(v) = partial.password_exclusion { target.password_exclusion = v; }
    if let Some(v) = partial.filter_adult_content { target.filter_adult_content = v; }
    if let Some(v) = partial.font_size { target.font_size = v; }
    if let Some(v) = partial.liquid_glass { target.liquid_glass = v; }
    if let Some(v) = partial.default_color_format { target.default_color_format = v; }
    if let Some(v) = partial.start_with_windows { target.start_with_windows = v; }
    if let Some(v) = partial.excluded_apps { target.excluded_apps = v; }
    if let Some(v) = partial.excluded_urls { target.excluded_urls = v; }
    if let Some(v) = partial.view_mode { target.view_mode = v; }
    if let Some(v) = partial.panel_bounds { target.panel_bounds = v; }
    if let Some(v) = partial.paused { target.paused = v; }
}
