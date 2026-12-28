export const DOWNLOAD_URL =
  'https://github.com/MirzaTalib20/Pebble/releases/latest/download/Pebble_1.0.0_x64-setup.exe'

const VERCEL_SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : undefined

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || VERCEL_SITE_URL || 'https://pebbleclip.app'

export const SITE_CONFIG = {
  name: 'Pebble',
  tagline: 'Everything you copy, sorted and ready.',
  description:
    'Pebble is a local-first Windows clipboard manager built with Rust & Tauri 2 (3 MB installer, 17 MB idle RAM). Automatically sorts everything you copy into Text, Code, Links, Files, Media, and Colors — 100% offline.',
  url: SITE_URL,
  version: '1.0.0',
  downloadUrl: DOWNLOAD_URL
} as const

export interface ColumnItem {
  id: string
  name: string
  description: string
  shortcut: string
  accent: string
}

export const COLUMNS_DATA: ColumnItem[] = [
  {
    id: 'text',
    name: 'Text',
    description: 'Plain text and rich snippets, always searchable in milliseconds.',
    shortcut: 'Ctrl+1',
    accent: 'text-zinc-200 bg-zinc-500/15 border-zinc-500/30'
  },
  {
    id: 'code',
    name: 'Code',
    description: 'Auto-detects 50+ languages with syntax highlighting and 30+ themes.',
    shortcut: 'Ctrl+2',
    accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30'
  },
  {
    id: 'links',
    name: 'Links',
    description: 'URLs with title previews, favicons, and automatic tracking removal.',
    shortcut: 'Ctrl+3',
    accent: 'text-sky-400 bg-sky-500/15 border-sky-500/30'
  },
  {
    id: 'files',
    name: 'Files',
    description: 'One file, twenty files, or a whole folder, saved as one clean card.',
    shortcut: 'Ctrl+4',
    accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30'
  },
  {
    id: 'media',
    name: 'Media',
    description: 'Screenshots, images, video, and audio files with crisp thumbnails.',
    shortcut: 'Ctrl+5',
    accent: 'text-pink-400 bg-pink-500/15 border-pink-500/30'
  },
  {
    id: 'colors',
    name: 'Colors',
    description: 'Swatches for 20+ formats. Convert HEX, RGB, OKLCH, or CMYK in one click.',
    shortcut: 'Ctrl+6',
    accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
  }
]

export const PRIVACY_POINTS = [
  {
    title: 'Local SQLite storage only',
    description: 'Your clipboard history lives in a local SQLite database on your PC. Nothing ever leaves your machine.'
  },
  {
    title: 'No account, no analytics',
    description: 'Install and start copying. Zero sign-up walls, zero telemetry pings, zero cloud sync.'
  },
  {
    title: 'Skips password managers',
    description: 'Honors Windows clipboard privacy markers from 1Password, Bitwarden, KeePassXC, and more.'
  },
  {
    title: 'Blocks API keys & secrets',
    description: 'Built-in pattern filters automatically skip AWS, OpenAI, GitHub, Stripe keys, JWTs, and private keys.'
  },
  {
    title: 'Excluded apps & URLs',
    description: 'Pause capture automatically whenever chosen apps are focused or sensitive URLs are copied.'
  }
] as const
