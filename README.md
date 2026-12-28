<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/public/logo-horizontal-dark-bg.png" />
  <source media="(prefers-color-scheme: light)" srcset="website/public/logo-horizontal.png" />
  <img alt="Pebble" src="website/public/logo-horizontal.png" width="320" />
</picture>

### Everything you copy, sorted and ready.

A local-first Windows desktop clipboard manager built with **Tauri 2 (Rust), React, TypeScript, and SQLite**.  
**3 MB installer · 17 MB idle RAM · 0.5s cold start · No accounts · No cloud sync · No telemetry.**

<p>
  <a href="https://github.com/MirzaTalib20/Pebble/releases/latest">
    <img src="https://img.shields.io/github/v/release/MirzaTalib20/Pebble?style=for-the-badge&color=34d399&label=Release" alt="Latest Release" />
  </a>
  <a href="https://github.com/MirzaTalib20/Pebble/releases">
    <img src="https://img.shields.io/github/downloads/MirzaTalib20/Pebble/total?style=for-the-badge&color=38bdf8&label=Downloads" alt="Total Downloads" />
  </a>
  <img src="https://img.shields.io/badge/Tauri_2-Rust-f97316?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri 2 + Rust" />
  <img src="https://img.shields.io/badge/Windows-10%20%2F%2011-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Windows 10 / 11" />
  <a href="#license">
    <img src="https://img.shields.io/badge/License-MIT-a78bfa?style=for-the-badge" alt="MIT License" />
  </a>
</p>

<p>
  <a href="https://github.com/MirzaTalib20/Pebble/releases/latest"><strong>Download for Windows</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#highlights">Highlights</a>
  &nbsp;&middot;&nbsp;
  <a href="#features">Features</a>
  &nbsp;&middot;&nbsp;
  <a href="#tech-stack">Tech Stack</a>
  &nbsp;&middot;&nbsp;
  <a href="#keyboard-shortcuts">Shortcuts</a>
  &nbsp;&middot;&nbsp;
  <a href="#setup--development">Development</a>
</p>

<br />

<img src="website/public/og-image-1200x630.png" alt="Pebble — Everything you copy, sorted. Clipboard manager for Windows" width="840" />

</div>

---

## Direct Install (Windows 10 / 11)

Download and run the latest Windows installer (NSIS `.exe` or `.msi`) from GitHub Releases:

- **All releases:** [GitHub Releases](https://github.com/MirzaTalib20/Pebble/releases/latest)
- Uses Windows' built-in **Microsoft Edge WebView2** (no bundled Chromium) and a native **Rust** backend.
- Upgrading from an older Electron build? Pebble automatically performs a **one-time, non-destructive import** of your existing `clipstack.db`, settings, license, and images on first launch.

---

## Performance (Tauri 2 / Rust vs. Legacy Electron)

Measured identically on Windows 11, counting all processes (including Chromium / WebView2):

| Metric | Legacy Electron | Tauri 2 (Rust) | Improvement |
| --- | ---: | ---: | --- |
| **NSIS Installer** | 159.10 MiB | **3.03 MiB** | **98.1% smaller (52.5×)** |
| **MSI Installer** | — | **3.99 MiB** | — |
| **Unpacked Disk Size** | 529.27 MiB | **7.40 MiB** | **98.6% smaller (71.5×)** |
| **Cold Start Time** | 6,019 ms | **511 ms** | **11.8× faster** |
| **Idle RAM (Working Set)** | 582.4 MiB | **17.0 MiB** | **97.1% less** |
| **Idle RAM (Private Bytes)** | 408.1 MiB | **5.2 MiB** | **98.7% less** |

---

## Highlights

<table>
  <tr>
    <td width="50%" align="center">
      <img src="website/public/images/worthy-mentions/png/02-hotkey.png" alt="Global Hotkey and Keyboard Shortcuts" />
      <br />
      <strong>Instant Global Hotkey</strong>
      <br />
      <sub>Press <code>Ctrl+Shift+V</code> anywhere to summon Pebble right beside your cursor.</sub>
    </td>
    <td width="50%" align="center">
      <img src="website/public/images/worthy-mentions/png/06-syntax-themes.png" alt="Syntax Highlighting and Offline Themes" />
      <br />
      <strong>50+ Languages &amp; 45+ Offline Themes</strong>
      <br />
      <sub>Fast Rust language detection with syntax highlighting and Devicon badges.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="website/public/images/worthy-mentions/png/03-list-grid.png" alt="List and Grid Views for Media, Files and Colors" />
      <br />
      <strong>Flexible List &amp; Grid Views</strong>
      <br />
      <sub>Switch between compact lists and visual grids for Media, Files, and Colors.</sub>
    </td>
    <td width="50%" align="center">
      <img src="website/public/images/worthy-mentions/png/05-alt-peek.png" alt="Alt plus Hover Preview Overlay" />
      <br />
      <strong>Instant <code>Alt + Hover</code> Peek</strong>
      <br />
      <sub>Inspect full images, code snippets, file lists, and color formats without leaving the board.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="website/public/images/worthy-mentions/png/04-tracker-stripping.png" alt="Automatic Link Tracker Stripping" />
      <br />
      <strong>Clean Links Automatically</strong>
      <br />
      <sub>Strips <code>utm_*</code>, <code>fbclid</code>, <code>gclid</code>, and other tracking parameters on copy.</sub>
    </td>
    <td width="50%" align="center">
      <img src="website/public/images/worthy-mentions/png/01-passwords-api-keys.png" alt="Privacy Filters for Passwords and API Keys" />
      <br />
      <strong>Privacy-First Filtering</strong>
      <br />
      <sub>Never saves password-manager copies, API keys, JWTs, private keys, or excluded apps.</sub>
    </td>
  </tr>
</table>

---

## 7-Column Auto-Classified Board

Everything you copy lands in **History** and is automatically sorted into its own dedicated column:

| Column | What it captures |
| --- | --- |
| **History** | Chronological stream of all recent clipboard items across every type. |
| **Text** | Plain text and rich HTML fragments (`CF_UNICODETEXT` + `HTML Format`), searchable in milliseconds. |
| **Code** | Fast Rust heuristic & syntax scorer across major languages, rendered with `highlight.js` (45+ offline themes) and `devicon` language badges. |
| **Links** | URLs with optional async `<title>` & favicon previews (behind a Cargo feature + runtime setting, zero network calls in offline mode) and automatic tracking-parameter stripping (`utm_*`, `fbclid`, `gclid`, `mc_eid`, `igshid`, etc.). |
| **Files** | Single files, multi-file selections, or folders (`CF_HDROP`) showing counts, names, real Windows File Explorer icons (`IShellItemImageFactory`) & Material Icon Theme SVGs, and sizes; copying restores real `CF_HDROP` files to Explorer. |
| **Media** | Clipboard images (`PNG` / `CF_DIBV5` / `CF_DIB`, stored on disk with 320px PNG thumbnails) and image/video/audio files, with native Windows video thumbnails via `IShellItemImageFactory` (0 MB extra binary overhead). |
| **Colors** | Detects and converts across 25 formats (HEX, HEX8, RGB/RGBA, HSL/HSLA, HWB, HSV, OKLCH, OKLAB, CIE Lab, CIE LCH, CMYK, Display P3, A98 RGB, ProPhoto RGB, Rec.2020, XYZ-D65/D50, Linear sRGB, Tailwind, SwiftUI, Android ARGB) in pure Rust with live swatches and right-click **Copy as...**. |

---

## Features

- **Native Event-Driven Clipboard Watcher (Zero Polling)**
  - Uses a hidden Win32 message-only window (`HWND_MESSAGE`) with `AddClipboardFormatListener` (`WM_CLIPBOARDUPDATE`) on a dedicated Rust thread — 0% CPU when idle, instant capture when you copy.
  - Captures `CF_UNICODETEXT`, `HTML Format`, `PNG` / `CF_DIBV5` / `CF_DIB` images, and `CF_HDROP` multi-file lists natively without spawning PowerShell.
  - Deduplicates via SHA-256 hashing and skips Pebble's own writes using `GetClipboardSequenceNumber`.
  - **No auto-paste**: picking an item writes it back to the system clipboard in its native format, shows a subtle **Copied** toast, and hides the panel so you paste manually with `Ctrl+V`.
- **Background System Tray, Global Hotkey & Ultra-Low Idle RAM**
  - Runs silently in the Windows system tray (`Open Pebble`, `Settings...`, `Pause recording` / `Resume recording`, `Quit Pebble`) with single-instance protection and optional **Start with Windows** (`tauri-plugin-autostart`).
  - Press **Ctrl+Shift+V** (configurable) anywhere to open a frameless, transparent, always-on-top panel near your cursor. Hides on blur or `Esc`, or pin the window to keep it open.
  - Lazy WebView2 creation + automatic 3-minute idle destroy keeps background idle RAM at **~17 MiB Working Set (~5.2 MiB private)**.
- **Fast, Customizable Keyboard-First UI**
  - Fuzzy search (`fuse.js`) across text, filenames, URLs, titles, code languages, colors, and source apps — start typing anywhere in the panel.
  - Show, hide, or solo columns, with per-column **List / Grid** toggles for Files, Media, and Colors.
  - Light, Dark, and System themes, optional **Liquid Glass** styling, adjustable font size, and **Alt + Hover** instant preview overlay.
  - **Pin** items to keep them at the top and protect them from auto-pruning.
- **Privacy Filters (Run Before Saving)**
  - Always skips API keys, tokens, JWTs, PEM/OpenSSH/PGP private keys, and database credential URLs (AWS, OpenAI, Anthropic, GitHub, Stripe, Google, Slack, SendGrid, npm, HuggingFace, PyPI, DigitalOcean, etc.).
  - Skips Windows password-manager & sensitive markers: `ExcludeClipboardContentFromMonitorProcessing`, `Clipboard Viewer Ignore`, `CanIncludeInClipboardHistory = 0`, and `CanUploadToCloudClipboard = 0`.
  - Excluded Apps list (via direct Win32 `GetForegroundWindow` + `QueryFullProcessImageNameW`) and Excluded URLs filter with wildcard support.
- **Local-First Free vs Premium Tiers (30-Day Full Trial)**
  - Starts with a **30-day full trial** with all Premium features unlocked.
  - **Free**: 50 items, code as plain text, basic colors (HEX/RGB), files & media combined in Files.
  - **Premium**: 200 items, dedicated Code & Media columns, 25 color formats, password-manager filtering, pinned items, excluded apps/URLs. Verified 100% offline via HMAC-SHA256.

---

## Tech Stack

### Desktop Backend (Rust / Tauri 2)
- **Framework:** [Tauri 2](https://v2.tauri.app/) (Rust + Windows native Edge WebView2, locked-down capabilities)
- **Tauri Plugins:** `tauri-plugin-global-shortcut`, `tauri-plugin-autostart`, `tauri-plugin-single-instance`, built-in `tray-icon`
- **Windows Native APIs (`windows` crate 0.62):**
  - `AddClipboardFormatListener` / `WM_CLIPBOARDUPDATE` / `GetClipboardSequenceNumber` (event-driven clipboard watching & self-write guard)
  - `OpenClipboard` / `SetClipboardData` / `CF_HDROP` / `CF_DIB` / `CF_UNICODETEXT` / `HTML Format` (native clipboard read & write-back)
  - `IShellItemImageFactory` (real Windows file/folder icons & native video thumbnails with 0 MB external binaries)
  - `GetForegroundWindow` / `QueryFullProcessImageNameW` (foreground source-app detection)
- **Storage & Processing:**
  - `rusqlite` (bundled SQLite in WAL mode, running off the UI thread via `spawn_blocking`, plus SQLite Online Backup API for one-time Electron DB import)
  - `image` (PNG/BMP/JPEG/GIF/WebP decoding, DIB-to-PNG conversion, 320px thumbnail generation)
  - `csscolorparser` + pure Rust color-space math (25 color formats)
  - `sha2`, `hmac`, `regex`, `url`, `uuid`
  - Optional `reqwest` (Windows Schannel `native-tls`, gated behind Cargo feature `link-preview`)

### Frontend (TypeScript / React)
- **UI:** React 19, TypeScript, Vite 6, Tailwind CSS, Lucide Icons
- **Client Utilities:** `fuse.js` (fuzzy search), `highlight.js` (45+ offline syntax themes), `material-icon-theme` & `devicon` (minimal staged SVG subset — 212 KB total)
- **Bridge:** Single typed IPC module (`src/lib/native.ts`) powered by `@tauri-apps/api`

### Landing Page
- **Website:** Next.js 15 (`website/`)

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+V` | Toggle Pebble panel near cursor (configurable) |
| Type anything | Fuzzy search across clipboard items |
| `←` / `→` | Switch active column |
| `↑` / `↓` | Navigate items in the active column |
| `Enter` | Copy selected item back to clipboard & hide panel |
| `Ctrl+1` – `Ctrl+7` | Jump directly to a visible column |
| Hover / `Alt` + Hover | Large item preview overlay (instant when holding `Alt`) |
| `Esc` | Close open menu or hide panel |

---

## Project Structure

```text
.
├── .github/workflows/
│   └── release.yml               # Automated Windows NSIS + MSI build & GitHub Release
├── scripts/
│   ├── generate-icons.mjs        # App & tray icon generator
│   ├── generate-license-key.mjs  # Local offline HMAC license key generator
│   └── stage-tauri-icons.mjs     # Stages only the ~156 SVGs Pebble uses (212 KB)
├── src-tauri/
│   ├── Cargo.toml                # Rust dependencies, link-preview feature, size-tuned release profile
│   ├── tauri.conf.json           # Tauri 2 config, NSIS/MSI bundling, WebView2 bootstrapper
│   ├── capabilities/
│   │   └── default.json          # Minimal locked-down window & event permissions
│   └── src/
│       ├── main.rs / lib.rs      # App entrypoint, plugins, tray-resident lifecycle
│       ├── models.rs             # Serde structs synced 1:1 with src/shared/types.ts
│       ├── commands.rs           # Async Tauri IPC commands (off-UI-thread SQLite & I/O)
│       ├── clipboard.rs          # Win32 HWND_MESSAGE + AddClipboardFormatListener thread
│       ├── clipboard_write.rs    # Win32 write-back (text, HTML, PNG/DIB, CF_HDROP)
│       ├── classifier.rs         # Code scorer, 25-format color converter, URL cleaner, file meta
│       ├── privacy.rs            # 19 secret regexes, excluded apps/URLs, Win32 foreground app
│       ├── database.rs           # Bundled rusqlite, disk thumbnails, non-destructive Electron import
│       ├── icons.rs              # Win32 IShellItemImageFactory icons/video thumbs + SVG packs
│       ├── desktop.rs            # Lazy panel window, 3m idle-destroy, Settings, Toast, tray, hotkey
│       ├── license.rs            # 30-day trial + offline HMAC-SHA256 license verification
│       ├── link_preview.rs       # Feature-gated HTML title & favicon fetcher
│       └── settings.rs           # Persistent settings.json
├── src/
│   ├── lib/
│   │   └── native.ts             # Single typed Tauri invoke()/listen() bridge
│   ├── renderer/                 # React UI (index.html, settings.html, toast.html)
│   └── shared/                   # Shared TypeScript types & constants
└── website/                      # Next.js 15 landing page for Pebble
```

---

## Setup & Development

### Prerequisites

- **Windows 10 / 11** (64-bit)
- **Node.js 20+** (includes `npm`)
- **Rust stable** (`rustup`)
- **Visual Studio C++ Build Tools** (*Desktop development with C++* workload)

### Install Dependencies

```bash
npm install
```

### Run in Development Mode

```bash
npm run dev
```

Pebble launches silently in the Windows system tray. Press **Ctrl+Shift+V** (or click the tray icon) to open the panel.

### Typecheck & Unit Tests

```bash
npm run typecheck
cargo test --manifest-path src-tauri/Cargo.toml
```

### Build Windows Installers (NSIS `.exe` & `.msi`)

```bash
npm run build
```

Installers are generated in:
- `src-tauri/target/release/bundle/nsis/Pebble_1.0.0_x64-setup.exe` (~3 MB)
- `src-tauri/target/release/bundle/msi/Pebble_1.0.0_x64_en-US.msi` (~4 MB)

To compile a 100% offline binary with the HTTP link-preview client omitted completely:

```bash
cargo build --release --no-default-features --manifest-path src-tauri/Cargo.toml
```

### Generate a Local Test License Key (Optional)

```bash
node scripts/generate-license-key.mjs
```

### Landing Page (`website/`)

```bash
cd website
npm install
npm run dev
```

---

## Releases

Pushing a version tag matching `v*` (or running the workflow manually via `workflow_dispatch`) triggers [.github/workflows/release.yml](.github/workflows/release.yml) on `windows-latest`, which builds the NSIS `.exe` and `.msi` installers and publishes a GitHub Release automatically.

## License

MIT
