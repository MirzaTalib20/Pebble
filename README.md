# Pebble

**Pebble** is a local-first Windows desktop clipboard manager built with **Electron + React + TypeScript + Vite + Tailwind CSS** (`electron-vite`). All backend logic runs in Electron's main process with Node.js (no Rust), and all history stays locally on your PC in SQLite — no accounts, no cloud sync, no analytics.

## Direct Install (Windows 10 / 11)

Download and run the latest Windows installer from Releases:

- **Direct installer:** [Download Pebble-Setup-1.0.0.exe](https://github.com/MirzaTalib20/Pebble/releases/latest/download/Pebble-Setup-1.0.0.exe)
- **All releases:** [GitHub Releases](https://github.com/MirzaTalib20/Pebble/releases/latest)

## Features

- **Background System Tray & Global Hotkey**
  - Runs silently in the Windows system tray (`Open Pebble`, `Settings...`, `Pause recording` / `Resume recording`, `Quit Pebble`).
  - Press **Ctrl+Shift+V** (configurable) anywhere to open a frameless, always-on-top, resizable floating panel near your cursor. Loses focus → hides automatically, or pin the window to keep it open while working.
  - Optional **Start with Windows** toggle (`app.setLoginItemSettings`).
- **Automatic Clipboard Watcher (400 ms)**
  - Captures plain text, HTML, images (`clipboard.readImage`), and Windows files/folders (`FileNameW` / `.NET FileDropList`).
  - Deduplicates via SHA-256 hashing and bumps repeated copies to the top.
  - **No auto-paste**: picking an item writes it back to the system clipboard in its original format, shows a subtle **Copied** toast, and hides the panel so you paste manually with `Ctrl+V`. Self-writes are ignored by the watcher and simply bump the existing item to the top.
- **7-Column Multi-Column Board (History + 6 Auto-Classified Columns)**
  - **History** — Chronological stream of all recent clipboard items across every type.
  - **Text** — Plain text & rich HTML.
  - **Code** — Auto-detects 50+ languages via `highlight.js`, renders syntax highlighting with 45+ selectable offline themes, and displays language badges with `devicon` logos.
  - **Links** — URLs with async `<title>` & favicon preview (the only network call in the app) and toggleable tracking-parameter cleaning (`utm_*`, `fbclid`, `gclid`, `mc_eid`, `igshid`, etc.).
  - **Files** — Single files, multi-file selections, or folders saved as one item showing counts, names, real Windows File Explorer / Material Icon Theme icons, and sizes; copying restores the full file list to the Windows clipboard.
  - **Media** — Clipboard images (stored as PNG + thumbnails in `userData`) and image/video/audio files, including automatic first-frame video thumbnails extracted via `ffmpeg-static`.
  - **Colors** — Detects 20+ formats (HEX, HEX8, RGB/RGBA, HSL/HSLA, HWB, OKLCH, OKLAB, CIE Lab, CIE LCH, CMYK, Display P3, XYZ, CSS Named colors, etc.) using `culori` with live swatches, configurable default copy format, and right-click **Copy as...** conversion.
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

## Releases

Pushing a version tag matching `v*` (or running the workflow manually via `workflow_dispatch`) triggers [.github/workflows/release.yml](.github/workflows/release.yml) on `windows-latest`, which builds `dist/Pebble-Setup-*.exe` and publishes a GitHub Release automatically.

## License

MIT
