<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/public/logo-horizontal-dark-bg.png" />
  <source media="(prefers-color-scheme: light)" srcset="website/public/logo-horizontal.png" />
  <img alt="Pebble" src="website/public/logo-horizontal.png" width="320" />
</picture>

### Everything you copy, sorted and ready.

A local-first Windows desktop clipboard manager built with **Electron, React, TypeScript, and SQLite**.  
No accounts. No cloud sync. No analytics.

<p>
  <a href="https://github.com/MirzaTalib20/Pebble/releases/latest">
    <img src="https://img.shields.io/github/v/release/MirzaTalib20/Pebble?style=for-the-badge&color=34d399&label=Release" alt="Latest Release" />
  </a>
  <a href="https://github.com/MirzaTalib20/Pebble/releases">
    <img src="https://img.shields.io/github/downloads/MirzaTalib20/Pebble/total?style=for-the-badge&color=38bdf8&label=Downloads" alt="Total Downloads" />
  </a>
  <img src="https://img.shields.io/badge/Windows-10%20%2F%2011-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Windows 10 / 11" />
  <a href="#license">
    <img src="https://img.shields.io/badge/License-MIT-a78bfa?style=for-the-badge" alt="MIT License" />
  </a>
</p>

<p>
  <a href="https://github.com/MirzaTalib20/Pebble/releases/latest/download/Pebble-Setup-1.0.0.exe"><strong>Download for Windows</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/MirzaTalib20/Pebble/releases/latest">All Releases</a>
  &nbsp;&middot;&nbsp;
  <a href="#highlights">Highlights</a>
  &nbsp;&middot;&nbsp;
  <a href="#features">Features</a>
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

Download and run the latest Windows installer from GitHub Releases:

- **Direct installer:** [Download Pebble-Setup-1.0.0.exe](https://github.com/MirzaTalib20/Pebble/releases/latest/download/Pebble-Setup-1.0.0.exe)
- **All releases:** [GitHub Releases](https://github.com/MirzaTalib20/Pebble/releases/latest)

All backend logic runs in Electron's main process with Node.js (no Rust), and all clipboard history stays locally on your PC in SQLite.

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
      <sub>Automatic language detection with syntax highlighting and Devicon badges.</sub>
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
| **Text** | Plain text and rich HTML snippets, searchable in milliseconds. |
| **Code** | Auto-detects 50+ languages via `highlight.js`, renders syntax highlighting with 45+ selectable offline themes, and shows `devicon` language badges. |
| **Links** | URLs with async `<title>` & favicon previews (the only network call in the app) and toggleable tracking-parameter cleaning (`utm_*`, `fbclid`, `gclid`, `mc_eid`, `igshid`, etc.). |
| **Files** | Single files, multi-file selections, or folders saved as one card showing counts, names, real Windows File Explorer / Material Icon Theme icons, and sizes; copying restores the full file list to the Windows clipboard. |
| **Media** | Clipboard images (stored as PNG + thumbnails in `userData`) and image/video/audio files, including automatic first-frame video thumbnails extracted via `ffmpeg-static`. |
| **Colors** | Detects 20+ formats (HEX, HEX8, RGB/RGBA, HSL/HSLA, HWB, OKLCH, OKLAB, CIE Lab, CIE LCH, CMYK, Display P3, XYZ, CSS Named colors, etc.) using `culori` with live swatches, configurable default copy format, and right-click **Copy as...** conversion. |

---

## Features

- **Background System Tray & Global Hotkey**
  - Runs silently in the Windows system tray (`Open Pebble`, `Settings...`, `Pause recording` / `Resume recording`, `Quit Pebble`).
  - Press **Ctrl+Shift+V** (configurable) anywhere to open a frameless, always-on-top, resizable floating panel near your cursor. Loses focus → hides automatically, or pin the window to keep it open while working.
  - Optional **Start with Windows** toggle (`app.setLoginItemSettings`).
- **Automatic Clipboard Watcher (400 ms)**
  - Captures plain text, HTML, images (`clipboard.readImage`), and Windows files/folders (`FileNameW` / `.NET FileDropList`).
  - Deduplicates via SHA-256 hashing and bumps repeated copies to the top.
  - **No auto-paste**: picking an item writes it back to the system clipboard in its original format, shows a subtle **Copied** toast, and hides the panel so you paste manually with `Ctrl+V`. Self-writes are ignored by the watcher and simply bump the existing item to the top.
- **Fast, Customizable Keyboard-First UI**
  - Fuzzy search (`fuse.js`) across text, filenames, URLs, titles, code languages, colors, and source apps — start typing anywhere in the panel.
  - Show, hide, or solo individual columns, with responsive layout adaptation and per-column **List / Grid** toggles for Files, Media, and Colors.
  - Light, Dark, and System themes, optional **Liquid Glass** styling, and adjustable font size.
  - Smooth hover-intent (or instant **Alt + Hover**) large preview overlay for full text, highlighted code, full images, color formats, and file lists.
  - **Pin** items to keep them at the top of their column and protect them from auto-pruning.
  - Right-click context menu: Copy, Copy as plain text, Copy as (colors), Pin/Unpin, Delete.
- **Privacy Filters (run before saving)**
  - Always skips API keys, tokens, JWTs, PEM/OpenSSH/PGP private keys, and database credential URLs (AWS, OpenAI, Anthropic, GitHub, Stripe, Google, Slack, SendGrid, npm, HuggingFace, PyPI, DigitalOcean, etc.).
  - Skips password-manager copies marked with `ExcludeClipboardContentFromMonitorProcessing`, `Clipboard Viewer Ignore`, or `CanIncludeInClipboardHistory` (`0`).
  - Excluded Apps list (via `get-windows`, pre-populated with common password managers) and Excluded URLs filter with wildcard support.
  - One-click **Pause recording** from the tray or panel menu.
- **Local-First Free vs Premium Tiers (30-Day Full Trial)**
  - Starts with a **30-day full trial** with all Premium features unlocked.
  - **Free**: 50 items, code as plain text, basic colors (HEX/RGB), files & media combined in Files.
  - **Premium**: 200 items, dedicated Code & Media columns, 20+ color formats, password-manager filtering, pinned items, excluded apps/URLs. Verified 100% offline.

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

## Tech Stack

- **Desktop & Build:** Electron, `electron-vite`, `electron-builder` (NSIS Windows installer)
- **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Storage & Processing:** SQLite (`better-sqlite3`), `fuse.js`, `highlight.js`, `culori`, `ffmpeg-static`, `get-windows`, `devicon`, `material-icon-theme`
- **Landing Page:** Next.js 15 (`website/`)

---

## Project Structure

```text
.
├── .github/workflows/
│   └── release.yml               # Automated Windows NSIS installer build & GitHub Release
├── scripts/
│   ├── generate-icons.mjs        # App & tray icon generator
│   └── generate-license-key.mjs  # Local offline HMAC license key generator
├── src/
│   ├── main/
│   │   ├── index.ts              # App lifecycle, IPC handlers, global hotkey
│   │   ├── clipboard-watcher.ts  # 400ms poller, hashing, Windows FileNameW/FileDropList, copy-back
│   │   ├── classifier.ts         # Code (highlight.js), Colors (culori), Links, Files, Media
│   │   ├── database.ts           # SQLite (better-sqlite3), PNG/video thumbnails (ffmpeg-static)
│   │   ├── file-icons.ts         # Windows system icons, Material Icon Theme, Devicon logos
│   │   ├── privacy.ts            # Secret regexes, password-manager formats, excluded apps/URLs
│   │   ├── license.ts            # 30-day trial + offline HMAC license key verification
│   │   ├── settings.ts           # Persistent settings.json + Windows login item
│   │   ├── tray.ts               # System tray icon & context menu
│   │   └── windows.ts            # Frameless panel, Settings window, floating Toast window
│   ├── preload/
│   │   └── index.ts              # Secure contextBridge API (contextIsolation: true)
│   ├── renderer/
│   │   ├── index.html            # Main floating panel entry
│   │   ├── settings.html         # Settings window entry
│   │   ├── toast.html            # Floating "Copied" toast entry
│   │   └── src/
│   │       ├── App.tsx           # 7-column board UI, Fuse.js search, keyboard navigation
│   │       ├── SettingsApp.tsx   # Settings (General, Appearance, Colors, History, Shortcuts, Exclusions, License)
│   │       ├── ToastApp.tsx      # Non-focusable toast notification
│   │       ├── components/       # CompactRow, ItemCard, ContextMenu, PreviewOverlay
│   │       └── utils/            # Theme loader, highlight.js helper, formatting
│   └── shared/
│       ├── types.ts              # Shared TypeScript interfaces
│       └── constants.ts          # Columns, 45+ code themes, tracking params, IPC channels
└── website/                      # Next.js 15 landing page for Pebble
```

---

## Setup & Development

### Prerequisites

- **Windows 10 / 11** (64-bit)
- **Node.js 20+** (includes `npm`)

### Install Dependencies

```bash
npm install
```

### Run in Development Mode

```bash
npm run dev
```

Pebble will launch in the Windows system tray. Press **Ctrl+Shift+V** (or click the tray icon) to open the panel.

### Typecheck & Build

```bash
npm run typecheck
npm run build
```

### Generate a Local Test License Key (Optional)

To test offline Premium activation in **Settings → License**:

```bash
node scripts/generate-license-key.mjs
```

### Build Windows Installer (NSIS `.exe`)

```bash
npm run dist
```

The installer will be output to `dist/Pebble-Setup-1.0.0.exe`.

To build an unpacked directory for quick local testing without packaging the NSIS installer:

```bash
npm run dist:dir
```

### Landing Page (`website/`)

```bash
cd website
npm install
npm run dev
```

---

## Releases

Pushing a version tag matching `v*` (or running the workflow manually via `workflow_dispatch`) triggers [.github/workflows/release.yml](.github/workflows/release.yml) on `windows-latest`, which builds `dist/Pebble-Setup-*.exe` and publishes a GitHub Release automatically.

## License

MIT
