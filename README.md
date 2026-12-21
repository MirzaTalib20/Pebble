# Pebble

**Pebble** is a local-first Windows desktop clipboard manager built with **Electron + React + TypeScript + Vite + Tailwind CSS** (`electron-vite`). All backend logic runs in Electron's main process with Node.js (no Rust), and all history stays locally on your PC in SQLite — no accounts, no cloud sync, no analytics.

## Direct Install (Windows 10 / 11)

Download and run the latest Windows installer from Releases:

- **Direct installer:** [Download Pebble-Setup-1.0.0.exe](https://github.com/MirzaTalib20/Pebble/releases/latest/download/Pebble-Setup-1.0.0.exe)
- **All releases:** [GitHub Releases](https://github.com/MirzaTalib20/Pebble/releases/latest)

## Features

- **Background System Tray & Global Hotkey**
  - Runs silently in the Windows system tray (`Open ClipStack`, `Settings`, `Pause recording`, `Quit`).
  - Press **Ctrl+Shift+V** (configurable) anywhere to open a frameless, always-on-top, resizable floating panel near your cursor. Loses focus → hides automatically.
  - Optional **Start with Windows** toggle (`app.setLoginItemSettings`).
- **Automatic Clipboard Watcher (400 ms)**
  - Captures plain text, HTML, images (`clipboard.readImage`), and Windows files/folders (`FileNameW` / FileDropList).
  - Deduplicates via SHA-256 hashing and merges/moves repeats to the top.
  - **No auto-paste**: picking an item writes it back to the system clipboard in its original format, shows a subtle **Copied** toast, and hides the panel so you paste manually with `Ctrl+V`. Self-writes are ignored by the watcher and simply bump the existing item to the top.
- **Six Auto-Classified Columns**
  1. **Text** — Plain text & rich HTML.
  2. **Code** — Auto-detects 50+ languages via `highlight.js`, renders syntax highlighting with 45+ selectable offline themes, and shows a language badge.
  3. **Links** — URLs with async `<title>` & favicon preview (the only network call in the app) and toggleable tracking-parameter cleaning (`utm_*`, `fbclid`, `gclid`, `mc_eid`, `igshid`, etc.).
  4. **Files** — Single files, multi-file selections, or folders saved as one item showing counts, names, icons, and sizes; copying restores the full file list to the Windows clipboard.
  5. **Media** — Clipboard images (stored as PNG + thumbnails in `userData`) and image/video/audio files.
  6. **Colors** — Detects 20+ formats (HEX, HEX8, RGB/RGBA, HSL/HSLA, HWB, OKLCH, OKLAB, CIE Lab, CIE LCH, CMYK, Display P3, XYZ, CSS Named colors, etc.) using `culori` with live swatches and right-click **Copy as...** conversion.
- **Fast Keyboard-First UI**
  - Fuzzy search (`fuse.js`) — start typing anywhere in the panel.
  - **List** and **Grid** view toggle, resizable window with remembered dimensions.
  - **Alt + Hover** large preview overlay (full text, highlighted code, full image, color formats, file list).
  - **Pin** items to keep them at the top and protect them from auto-pruning.
  - Right-click context menu: Copy, Copy as plain text, Copy as (colors), Pin/Unpin, Delete.
- **Privacy Filters (run before saving)**
  - Always skips API keys, tokens, JWTs, PEM private keys, and credential URLs (AWS, OpenAI, Anthropic, GitHub, Stripe, Google, Slack, etc.).
  - Skips password-manager copies marked with `ExcludeClipboardContentFromMonitorProcessing`, `Clipboard Viewer Ignore`, or `CanIncludeInClipboardHistory`.
  - Excluded Apps list (via `get-windows`) and Excluded URLs filter.
  - One-click **Pause recording** from the tray.
- **Local-First Free vs Premium Tiers (30-Day Full Trial)**
  - Starts with a **30-day full trial** with all Premium features unlocked.
  - **Free**: 50 items, code as plain text, basic colors (HEX/RGB), files & media combined in Files.
  - **Premium**: 200 items, dedicated Code & Media columns, 20+ color formats, password-manager filtering, pinned items, excluded apps/URLs. Verified 100% offline.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+V` | Toggle ClipStack panel near cursor (configurable) |
| Type anything | Fuzzy search across clipboard items |
| `↑` / `↓` (and `←` / `→` in Grid) | Navigate items |
| `Enter` | Copy selected item back to clipboard & hide panel |
| `Ctrl+0` | Switch to **All** tab |
| `Ctrl+1` – `Ctrl+6` | Switch columns (Text, Code, Links, Files, Media, Colors) |
| `Alt` + Hover | Large item preview overlay |
| `Esc` | Close panel |

## Project Structure

```text
src/
├── main/
│   ├── index.ts              # App lifecycle, IPC handlers, global hotkey
│   ├── clipboard-watcher.ts  # 400ms poller, hashing, Windows FileNameW/FileDropList, copy-back
│   ├── classifier.ts         # Code (highlight.js), Colors (culori), Links, Files, Media
│   ├── database.ts           # SQLite (better-sqlite3) + PNG/thumbnail storage in userData
│   ├── privacy.ts            # Secret regexes, password-manager formats, excluded apps/URLs
│   ├── license.ts            # 30-day trial + offline HMAC license key verification
│   ├── settings.ts           # Persistent settings.json + Windows login item
│   ├── tray.ts               # System tray icon & menu
│   └── windows.ts            # Frameless panel, Settings window, floating Toast window
├── preload/
│   └── index.ts              # Secure contextBridge API (contextIsolation: true)
├── renderer/
│   ├── index.html            # Main floating panel entry
│   ├── settings.html         # Settings window entry
│   ├── toast.html            # Floating "Copied" toast entry
│   └── src/
│       ├── App.tsx           # Panel UI, column tabs, Fuse.js search, keyboard nav
│       ├── SettingsApp.tsx   # Settings window (General, Code Themes, Privacy, License)
│       ├── ToastApp.tsx      # Non-focusable toast notification
│       ├── components/       # ItemCard, ContextMenu, PreviewOverlay
│       └── utils/            # Theme loader, highlight.js helper, formatting
└── shared/
    ├── types.ts              # Shared TypeScript interfaces
    └── constants.ts          # Columns, 45+ code themes, tracking params, IPC channels
```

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

ClipStack will launch in the Windows system tray. Press **Ctrl+Shift+V** (or click the tray icon) to open the panel.

### Typecheck & Build

```bash
npm run typecheck
npm run build
```

### Generate a Local Test License Key (Optional)

To test offline Premium activation in **Settings → Plan & License**:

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
