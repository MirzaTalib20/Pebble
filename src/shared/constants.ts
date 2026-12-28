import type { AppSettings, ItemColumn } from './types'

export const DEFAULT_SETTINGS: AppSettings = {
  hotkey: 'CommandOrControl+Shift+V',
  historyLimit: 200,
  theme: 'light',
  codeTheme: 'github',
  codeDetection: true,
  linkCleaning: true,
  fetchLinkTitles: true,
  passwordExclusion: true,
  filterAdultContent: true,
  fontSize: 2,
  liquidGlass: true,
  defaultColorFormat: 'hex',
  startWithWindows: false,
  excludedApps: ['1Password', 'KeePass', 'KeePassXC', 'Bitwarden', 'LastPass', 'Dashlane'],
  excludedUrls: [],
  viewMode: 'list',
  panelBounds: {
    width: 1360,
    height: 540
  },
  paused: false
}

export const FREE_HISTORY_LIMIT = 50
export const PREMIUM_HISTORY_LIMIT = 200
export const TRIAL_DURATION_DAYS = 30

export const COLUMNS: Array<{ id: ItemColumn; label: string; shortcut: string }> = [
  { id: 'text', label: 'Text', shortcut: 'Ctrl+1' },
  { id: 'code', label: 'Code', shortcut: 'Ctrl+2' },
  { id: 'links', label: 'Links', shortcut: 'Ctrl+3' },
  { id: 'files', label: 'Files', shortcut: 'Ctrl+4' },
  { id: 'media', label: 'Media', shortcut: 'Ctrl+5' },
  { id: 'colors', label: 'Colors', shortcut: 'Ctrl+6' }
]

export interface CodeThemeInfo {
  id: string
  name: string
  dark: boolean
}

export const CODE_THEMES: CodeThemeInfo[] = [
  { id: 'github-dark', name: 'GitHub Dark', dark: true },
  { id: 'github-dark-dimmed', name: 'GitHub Dark Dimmed', dark: true },
  { id: 'github', name: 'GitHub Light', dark: false },
  { id: 'atom-one-dark', name: 'Atom One Dark', dark: true },
  { id: 'atom-one-light', name: 'Atom One Light', dark: false },
  { id: 'tokyo-night-dark', name: 'Tokyo Night Dark', dark: true },
  { id: 'tokyo-night-light', name: 'Tokyo Night Light', dark: false },
  { id: 'vs2015', name: 'VS 2015 Dark', dark: true },
  { id: 'vs', name: 'Visual Studio Light', dark: false },
  { id: 'monokai', name: 'Monokai', dark: true },
  { id: 'monokai-sublime', name: 'Monokai Sublime', dark: true },
  { id: 'nord', name: 'Nord', dark: true },
  { id: 'night-owl', name: 'Night Owl', dark: true },
  { id: 'obsidian', name: 'Obsidian', dark: true },
  { id: 'a11y-dark', name: 'A11y Dark', dark: true },
  { id: 'a11y-light', name: 'A11y Light', dark: false },
  { id: 'agate', name: 'Agate', dark: true },
  { id: 'an-old-hope', name: 'An Old Hope', dark: true },
  { id: 'androidstudio', name: 'Android Studio', dark: true },
  { id: 'arduino-light', name: 'Arduino Light', dark: false },
  { id: 'arta', name: 'Arta', dark: true },
  { id: 'ascetic', name: 'Ascetic', dark: false },
  { id: 'cybertopia-cherry', name: 'Cybertopia Cherry', dark: true },
  { id: 'cybertopia-dimmer', name: 'Cybertopia Dimmer', dark: true },
  { id: 'cybertopia-icecap', name: 'Cybertopia Icecap', dark: true },
  { id: 'dark', name: 'Dark', dark: true },
  { id: 'devibeans', name: 'Devibeans', dark: true },
  { id: 'docco', name: 'Docco', dark: false },
  { id: 'far', name: 'Far', dark: true },
  { id: 'felipec', name: 'Felipec', dark: true },
  { id: 'gradient-dark', name: 'Gradient Dark', dark: true },
  { id: 'hybrid', name: 'Hybrid', dark: true },
  { id: 'ir-black', name: 'IR Black', dark: true },
  { id: 'kimbie-dark', name: 'Kimbie Dark', dark: true },
  { id: 'lioshi', name: 'Lioshi', dark: true },
  { id: 'nnfx-dark', name: 'NNFX Dark', dark: true },
  { id: 'panda-syntax-dark', name: 'Panda Syntax Dark', dark: true },
  { id: 'paraiso-dark', name: 'Paraiso Dark', dark: true },
  { id: 'pojoaque', name: 'Pojoaque', dark: true },
  { id: 'qtcreator-dark', name: 'Qt Creator Dark', dark: true },
  { id: 'rainbow', name: 'Rainbow', dark: true },
  { id: 'shades-of-purple', name: 'Shades of Purple', dark: true },
  { id: 'srcery', name: 'Srcery', dark: true },
  { id: 'stackoverflow-dark', name: 'StackOverflow Dark', dark: true },
  { id: 'stackoverflow-light', name: 'StackOverflow Light', dark: false },
  { id: 'sunburst', name: 'Sunburst', dark: true },
  { id: 'tomorrow-night-blue', name: 'Tomorrow Night Blue', dark: true },
  { id: 'tomorrow-night-bright', name: 'Tomorrow Night Bright', dark: true },
  { id: 'xt256', name: 'XT256', dark: true }
]

export const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'utm_source_platform',
  'utm_creative_format',
  'utm_marketing_tactic',
  'fbclid',
  'gclid',
  'gclsrc',
  'dclid',
  'gbraid',
  'wbraid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'igshid',
  'igsh',
  'si',
  'ref_src',
  'ref_url',
  's_kwcid',
  'yclid',
  '_hsenc',
  '_hsmi',
  'mkt_tok',
  'vero_conv',
  'vero_id',
  'oly_enc_id',
  'oly_anon_id',
  'twclid',
  'ttclid',
  'li_fat_id',
  'epik',
  'pp',
  'feature'
])

export const IMAGE_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.ico', '.avif', '.tiff', '.tif', '.heic'
])

export const VIDEO_EXTENSIONS = new Set([
  '.mp4', '.mkv', '.mov', '.avi', '.webm', '.wmv', '.flv', '.m4v', '.mpeg', '.mpg'
])

export const AUDIO_EXTENSIONS = new Set([
  '.mp3', '.wav', '.flac', '.aac', '.ogg', '.m4a', '.wma', '.opus', '.aiff'
])

export const IPC_CHANNELS = {
  GET_ITEMS: 'clipstack:get-items',
  COPY_ITEM: 'clipstack:copy-item',
  DELETE_ITEM: 'clipstack:delete-item',
  TOGGLE_PIN: 'clipstack:toggle-pin',
  CLEAR_HISTORY: 'clipstack:clear-history',
  CONVERT_COLOR: 'clipstack:convert-color',
  GET_SETTINGS: 'clipstack:get-settings',
  UPDATE_SETTINGS: 'clipstack:update-settings',
  GET_LICENSE: 'clipstack:get-license',
  ACTIVATE_LICENSE: 'clipstack:activate-license',
  DEACTIVATE_LICENSE: 'clipstack:deactivate-license',
  HIDE_PANEL: 'clipstack:hide-panel',
  SET_PANEL_PINNED: 'clipstack:set-panel-pinned',
  MINIMIZE_PANEL: 'clipstack:minimize-panel',
  TOGGLE_MAXIMIZE_PANEL: 'clipstack:toggle-maximize-panel',
  OPEN_SETTINGS: 'clipstack:open-settings',
  QUIT_APP: 'clipstack:quit-app',
  TOGGLE_PAUSE: 'clipstack:toggle-pause',
  GET_IMAGE_DATA_URL: 'clipstack:get-image-data-url',
  GET_FILE_ICON: 'clipstack:get-file-icon',
  GET_LANGUAGE_ICON: 'clipstack:get-language-icon',
  // Events
  ITEMS_UPDATED: 'clipstack:items-updated',
  SETTINGS_UPDATED: 'clipstack:settings-updated',
  LICENSE_UPDATED: 'clipstack:license-updated',
  PANEL_SHOWN: 'clipstack:panel-shown',
  MAXIMIZE_CHANGED: 'clipstack:maximize-changed',
  TOAST_MESSAGE: 'clipstack:toast-message'
} as const
