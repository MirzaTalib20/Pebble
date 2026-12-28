//! File icons (`IShellItemImageFactory` + `material-icon-theme`), language badges (`devicon`),
//! and native Windows video thumbnails (`IShellItemImageFactory` — 0 MB extra binary size).

use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

use base64::Engine;
use sha2::{Digest, Sha256};

fn mem_cache() -> &'static Mutex<HashMap<String, String>> {
    static CACHE: OnceLock<Mutex<HashMap<String, String>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn lang_cache() -> &'static Mutex<HashMap<String, Option<String>>> {
    static CACHE: OnceLock<Mutex<HashMap<String, Option<String>>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

fn resolve_pkg_dir(resource_dir: Option<&Path>, pkg_name: &str) -> Option<PathBuf> {
    let mut candidates = Vec::new();
    if let Some(res) = resource_dir {
        candidates.push(res.join("resources").join("icons-pkg").join(pkg_name));
        candidates.push(res.join("icons-pkg").join(pkg_name));
        candidates.push(res.join("node_modules").join(pkg_name));
    }
    if let Ok(cwd) = std::env::current_dir() {
        candidates.push(cwd.join("node_modules").join(pkg_name));
        if let Some(parent) = cwd.parent() {
            candidates.push(parent.join("node_modules").join(pkg_name));
        }
    }
    candidates.into_iter().find(|p| p.is_dir())
}

fn read_svg_data_url(svg_path: &Path) -> Option<String> {
    let raw = fs::read(svg_path).ok()?;
    let b64 = base64::engine::general_purpose::STANDARD.encode(raw);
    Some(format!("data:image/svg+xml;base64,{b64}"))
}

fn get_material_icon(resource_dir: Option<&Path>, icon_name: &str) -> Option<String> {
    let key = format!("mat:{icon_name}");
    if let Ok(c) = mem_cache().lock() {
        if let Some(v) = c.get(&key) {
            return Some(v.clone());
        }
    }
    let pkg = resolve_pkg_dir(resource_dir, "material-icon-theme")?;
    let svg = pkg.join("icons").join(format!("{icon_name}.svg"));
    let url = read_svg_data_url(&svg)?;
    if let Ok(mut c) = mem_cache().lock() {
        c.insert(key, url.clone());
    }
    Some(url)
}

fn material_folder_name(base: &str) -> Option<&'static str> {
    match base {
        "src" | "source" => Some("folder-src"),
        "node_modules" => Some("folder-node"),
        ".git" => Some("folder-git"),
        ".github" => Some("folder-github"),
        ".vscode" => Some("folder-vscode"),
        "public" => Some("folder-public"),
        "assets" | "resources" => Some("folder-resource"),
        "images" | "img" | "icons" => Some("folder-images"),
        "dist" | "out" | "build" => Some("folder-dist"),
        "components" => Some("folder-components"),
        "hooks" => Some("folder-hook"),
        "utils" => Some("folder-utils"),
        "helpers" => Some("folder-helper"),
        "lib" => Some("folder-lib"),
        "styles" | "css" => Some("folder-css"),
        "scripts" => Some("folder-scripts"),
        "docs" => Some("folder-docs"),
        "test" | "tests" | "__tests__" => Some("folder-test"),
        "config" => Some("folder-config"),
        "app" => Some("folder-app"),
        "pages" => Some("folder-views"),
        "api" => Some("folder-api"),
        "shared" => Some("folder-shared"),
        "types" => Some("folder-typescript"),
        "database" | "db" => Some("folder-database"),
        _ => None,
    }
}

fn material_filename(base: &str) -> Option<&'static str> {
    match base {
        "package.json" | "package-lock.json" | ".nvmrc" => Some("nodejs"),
        "pnpm-lock.yaml" => Some("pnpm"),
        "yarn.lock" => Some("yarn"),
        "tsconfig.json" => Some("tsconfig"),
        "jsconfig.json" => Some("jsconfig"),
        "dockerfile" | "docker-compose.yml" | "docker-compose.yaml" | ".dockerignore" => Some("docker"),
        ".env" | ".env.local" | ".env.development" | ".env.production" => Some("tune"),
        ".gitignore" | ".gitattributes" | ".gitmodules" => Some("git"),
        ".npmrc" => Some("npm"),
        ".eslintrc" | ".eslintrc.js" | ".eslintrc.json" | "eslint.config.js" | "eslint.config.mjs" => Some("eslint"),
        ".prettierrc" | ".prettierrc.json" => Some("prettier"),
        "readme.md" => Some("readme"),
        "license" | "license.md" => Some("certificate"),
        "makefile" => Some("makefile"),
        "cargo.toml" | "cargo.lock" => Some("rust"),
        "go.mod" | "go.sum" => Some("go-mod"),
        "requirements.txt" | "pyproject.toml" => Some("python"),
        "vite.config.ts" | "vite.config.js" => Some("vite"),
        "next.config.ts" | "next.config.js" | "next.config.mjs" => Some("next"),
        "tailwind.config.ts" | "tailwind.config.js" => Some("tailwindcss"),
        "postcss.config.js" | "postcss.config.mjs" => Some("postcss"),
        "electron-builder.yml" => Some("electron"),
        _ => None,
    }
}

fn material_code_ext(ext: &str) -> Option<&'static str> {
    match ext {
        ".ts" | ".mts" | ".cts" => Some("typescript"),
        ".tsx" => Some("react_ts"),
        ".js" | ".mjs" | ".cjs" => Some("javascript"),
        ".jsx" => Some("react"),
        ".py" => Some("python"),
        ".rs" => Some("rust"),
        ".go" => Some("go"),
        ".java" => Some("java"),
        ".cs" => Some("csharp"),
        ".cpp" | ".cc" | ".cxx" | ".hpp" => Some("cpp"),
        ".c" | ".h" => Some("c"),
        ".rb" => Some("ruby"),
        ".php" => Some("php"),
        ".swift" => Some("swift"),
        ".kt" | ".kts" => Some("kotlin"),
        ".scala" => Some("scala"),
        ".dart" => Some("dart"),
        ".html" | ".htm" => Some("html"),
        ".xml" => Some("xml"),
        ".css" => Some("css"),
        ".scss" | ".sass" => Some("sass"),
        ".less" => Some("less"),
        ".json" | ".jsonc" => Some("json"),
        ".yaml" | ".yml" => Some("yaml"),
        ".toml" => Some("toml"),
        ".sql" | ".sqlite" | ".db" => Some("database"),
        ".md" => Some("markdown"),
        ".mdx" => Some("mdx"),
        ".sh" | ".bash" | ".zsh" | ".bat" | ".cmd" => Some("console"),
        ".ps1" => Some("powershell"),
        ".vue" => Some("vue"),
        ".svelte" => Some("svelte"),
        ".astro" => Some("astro"),
        ".graphql" | ".gql" => Some("graphql"),
        ".prisma" => Some("prisma"),
        ".lua" => Some("lua"),
        ".r" => Some("r"),
        ".ex" | ".exs" => Some("elixir"),
        ".hs" => Some("haskell"),
        ".zig" => Some("zig"),
        ".sol" => Some("solidity"),
        ".proto" => Some("proto"),
        ".tf" => Some("terraform"),
        ".ini" | ".cfg" | ".conf" => Some("settings"),
        ".env" => Some("tune"),
        ".diff" | ".patch" => Some("diff"),
        _ => None,
    }
}

fn material_fallback_ext(ext: &str) -> &'static str {
    if let Some(c) = material_code_ext(ext) {
        return c;
    }
    match ext {
        ".pdf" => "pdf",
        ".doc" | ".docx" => "word",
        ".xls" | ".xlsx" | ".csv" => "table",
        ".ppt" | ".pptx" => "powerpoint",
        ".zip" | ".rar" | ".7z" | ".tar" | ".gz" => "zip",
        ".png" | ".jpg" | ".jpeg" | ".gif" | ".webp" => "image",
        ".svg" => "svg",
        ".mp4" | ".mkv" | ".mov" | ".webm" | ".avi" => "video",
        ".mp3" | ".wav" | ".flac" | ".ogg" | ".m4a" => "audio",
        ".txt" => "document",
        ".log" => "log",
        ".exe" => "exe",
        _ => "file",
    }
}

fn devicon_slug(lang: &str) -> &str {
    match lang {
        "js" => "javascript",
        "ts" => "typescript",
        "py" => "python",
        "cs" => "csharp",
        "cpp" => "cplusplus",
        "golang" => "go",
        "sql" => "azuresqldatabase",
        "html" => "html5",
        "css" => "css3",
        "scss" => "sass",
        "yml" => "yaml",
        "shell" | "sh" => "bash",
        "dockerfile" => "docker",
        "nix" => "nixos",
        other => other,
    }
}

fn get_cached_win_icon(
    data_dir: &Path,
    file_path: &str,
    cache_key: &str,
    disk_name: &str,
) -> Option<String> {
    if let Ok(c) = mem_cache().lock() {
        if let Some(v) = c.get(cache_key) {
            return Some(v.clone());
        }
    }

    let cache_dir = data_dir.join("icon-cache");
    let disk_path = cache_dir.join(disk_name);
    if let Ok(bytes) = fs::read(&disk_path) {
        if !bytes.is_empty() {
            let b64 = base64::engine::general_purpose::STANDARD.encode(bytes);
            let url = format!("data:image/png;base64,{b64}");
            if let Ok(mut c) = mem_cache().lock() {
                c.insert(cache_key.to_string(), url.clone());
            }
            return Some(url);
        }
    }

    if !Path::new(file_path).exists() {
        return None;
    }

    let png_bytes = extract_shell_image_png(file_path, 48, 48, false)?;
    let _ = fs::create_dir_all(&cache_dir);
    let _ = fs::write(&disk_path, &png_bytes);
    let b64 = base64::engine::general_purpose::STANDARD.encode(png_bytes);
    let url = format!("data:image/png;base64,{b64}");
    if let Ok(mut c) = mem_cache().lock() {
        c.insert(cache_key.to_string(), url.clone());
    }
    Some(url)
}

pub fn get_file_icon_data_url(
    data_dir: &Path,
    resource_dir: Option<&Path>,
    file_path: &str,
    is_directory: Option<bool>,
) -> Option<String> {
    let p = Path::new(file_path);
    let base_name = p
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("")
        .to_lowercase();
    let ext = p
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| format!(".{}", e.to_lowercase()))
        .unwrap_or_default();

    let dir_flag = is_directory.unwrap_or_else(|| p.is_dir());

    if dir_flag {
        if let Some(icon) = material_folder_name(&base_name) {
            if let Some(svg) = get_material_icon(resource_dir, icon) {
                return Some(svg);
            }
        }
        if let Some(win) =
            get_cached_win_icon(data_dir, file_path, "win:folder-default", "folder-default.png")
        {
            return Some(win);
        }
        return get_material_icon(resource_dir, "folder-base");
    }

    if let Some(icon) = material_filename(&base_name) {
        if let Some(svg) = get_material_icon(resource_dir, icon) {
            return Some(svg);
        }
    }

    if let Some(icon) = material_code_ext(&ext) {
        if let Some(svg) = get_material_icon(resource_dir, icon) {
            return Some(svg);
        }
    }

    // Per-file Windows icon for .exe, .lnk, .ico; cached by extension for everything else
    if matches!(ext.as_str(), ".exe" | ".lnk" | ".ico") {
        let mut hasher = Sha256::new();
        hasher.update(file_path.to_lowercase().as_bytes());
        let short_hash = &hex::encode(hasher.finalize())[..16];
        if let Some(win) = get_cached_win_icon(
            data_dir,
            file_path,
            &format!("win:file:{short_hash}"),
            &format!("file-{short_hash}.png"),
        ) {
            return Some(win);
        }
    } else if !ext.is_empty() {
        let safe_ext: String = ext.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
        if !safe_ext.is_empty() {
            if let Some(win) = get_cached_win_icon(
                data_dir,
                file_path,
                &format!("win:ext:{safe_ext}"),
                &format!("{safe_ext}.png"),
            ) {
                return Some(win);
            }
        }
    }

    let fallback = material_fallback_ext(&ext);
    get_material_icon(resource_dir, fallback)
        .or_else(|| get_material_icon(resource_dir, "document"))
}

pub fn get_language_icon_data_url(
    resource_dir: Option<&Path>,
    language: &str,
) -> Option<String> {
    let key = language.trim().to_lowercase();
    if key.is_empty() {
        return None;
    }
    if let Ok(c) = lang_cache().lock() {
        if let Some(cached) = c.get(&key) {
            return cached.clone();
        }
    }

    let pkg = resolve_pkg_dir(resource_dir, "devicon");
    let result = pkg.and_then(|dir| {
        let slug = devicon_slug(&key);
        let icon_dir = dir.join("icons").join(slug);
        for suffix in ["original", "plain", "line"] {
            let candidate = icon_dir.join(format!("{slug}-{suffix}.svg"));
            if let Some(url) = read_svg_data_url(&candidate) {
                return Some(url);
            }
        }
        None
    });

    if let Ok(mut c) = lang_cache().lock() {
        c.insert(key, result.clone());
    }
    result
}

/// Extracts a native Windows video thumbnail (320px wide) via `IShellItemImageFactory`
/// and saves it to `<data_dir>/thumbnails/<id>.png`. Zero external binaries needed.
pub fn extract_video_thumbnail_to_disk(
    data_dir: &Path,
    id: &str,
    video_path: &str,
) -> Option<String> {
    let png_bytes = extract_shell_image_png(video_path, 320, 180, true)?;
    let thumbs_dir = data_dir.join("thumbnails");
    fs::create_dir_all(&thumbs_dir).ok()?;
    let thumb_path = thumbs_dir.join(format!("{id}.png"));
    fs::write(&thumb_path, png_bytes).ok()?;
    Some(thumb_path.to_string_lossy().to_string())
}

#[cfg(windows)]
fn extract_shell_image_png(
    file_path: &str,
    width: i32,
    height: i32,
    thumbnail_only: bool,
) -> Option<Vec<u8>> {
    use std::io::Cursor;

    use image::{ImageFormat, RgbaImage};
    use windows::core::PCWSTR;
    use windows::Win32::Foundation::SIZE;
    use windows::Win32::Graphics::Gdi::{
        CreateCompatibleDC, DeleteDC, DeleteObject, GetDIBits, GetObjectW, BITMAP, BITMAPINFO,
        BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS, HBITMAP, HGDIOBJ,
    };
    use windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_APARTMENTTHREADED};
    use windows::Win32::UI::Shell::{
        IShellItemImageFactory, SHCreateItemFromParsingName, SIIGBF_BIGGERSIZEOK,
        SIIGBF_ICONONLY, SIIGBF_THUMBNAILONLY,
    };

    let wide: Vec<u16> = file_path.encode_utf16().chain(std::iter::once(0)).collect();

    unsafe {
        let co_hr = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
        let did_init = co_hr.is_ok();

        let result = (|| -> Option<Vec<u8>> {
            let factory: IShellItemImageFactory =
                SHCreateItemFromParsingName(PCWSTR(wide.as_ptr()), None).ok()?;
            let flags = if thumbnail_only {
                SIIGBF_THUMBNAILONLY | SIIGBF_BIGGERSIZEOK
            } else {
                SIIGBF_ICONONLY | SIIGBF_BIGGERSIZEOK
            };
            let hbitmap: HBITMAP = factory.GetImage(SIZE { cx: width, cy: height }, flags).ok()?;

            let png = hbitmap_to_png(hbitmap);
            let _ = DeleteObject(HGDIOBJ(hbitmap.0));
            png
        })();

        if did_init {
            CoUninitialize();
        }
        return result;
    }

    unsafe fn hbitmap_to_png(hbitmap: HBITMAP) -> Option<Vec<u8>> {
        let mut bm = BITMAP::default();
        if GetObjectW(
            HGDIOBJ(hbitmap.0),
            std::mem::size_of::<BITMAP>() as i32,
            Some(&mut bm as *mut _ as *mut _),
        ) == 0
        {
            return None;
        }
        let w = bm.bmWidth as u32;
        let h = bm.bmHeight.unsigned_abs();
        if w == 0 || h == 0 {
            return None;
        }

        let hdc = CreateCompatibleDC(None);
        if hdc.is_invalid() {
            return None;
        }

        let mut bmi = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: w as i32,
                biHeight: -(h as i32), // top-down
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };

        let mut pixels = vec![0u8; (w * h * 4) as usize];
        let lines = GetDIBits(
            hdc,
            hbitmap,
            0,
            h,
            Some(pixels.as_mut_ptr() as *mut _),
            &mut bmi,
            DIB_RGB_COLORS,
        );
        let _ = DeleteDC(hdc);

        if lines == 0 {
            return None;
        }

        // Convert BGRA -> RGBA (and handle opaque bitmaps where all alpha bytes are 0)
        let mut any_alpha = false;
        for chunk in pixels.chunks_exact_mut(4) {
            chunk.swap(0, 2);
            if chunk[3] != 0 {
                any_alpha = true;
            }
        }
        if !any_alpha {
            for chunk in pixels.chunks_exact_mut(4) {
                chunk[3] = 255;
            }
        }

        let img = RgbaImage::from_raw(w, h, pixels)?;
        let mut out = Vec::new();
        img.write_to(&mut Cursor::new(&mut out), ImageFormat::Png).ok()?;
        Some(out)
    }
}

#[cfg(not(windows))]
fn extract_shell_image_png(
    _file_path: &str,
    _width: i32,
    _height: i32,
    _thumbnail_only: bool,
) -> Option<Vec<u8>> {
    None
}
