export type ItemColumn = 'text' | 'code' | 'links' | 'files' | 'media' | 'colors'
export type ColumnFilter = 'all' | ItemColumn

export type ContentType = 'text' | 'html' | 'image' | 'files'

export interface FileEntryMeta {
  path: string
  name: string
  ext: string
  isDirectory: boolean
  size: number
  kind: 'file' | 'folder' | 'image' | 'video' | 'audio'
}

export interface ClipboardItem {
  id: string
  hash: string
  column: ItemColumn
  contentType: ContentType
  text: string | null
  html: string | null
  imagePath: string | null
  thumbnailPath: string | null
  imageWidth: number | null
  imageHeight: number | null
  filePaths: string[] | null
  fileMeta: FileEntryMeta[] | null
  codeLanguage: string | null
  linkUrl: string | null
  linkOriginalUrl: string | null
  linkTitle: string | null
  linkFavicon: string | null
  colorHex: string | null
  colorFormat: string | null
  colorOriginal: string | null
  sourceApp: string | null
  sourceAppPath?: string | null
  pinned: boolean
  createdAt: number
  updatedAt: number
}

export interface ColumnCounts {
  all: number
  text: number
  code: number
  links: number
  files: number
  media: number
  colors: number
}

export interface PanelBounds {
  width: number
  height: number
  x?: number
  y?: number
}

export interface AppSettings {
  hotkey: string
  historyLimit: number
  theme: 'dark' | 'light' | 'system'
  codeTheme: string
  codeDetection: boolean
  linkCleaning: boolean
  fetchLinkTitles?: boolean
  passwordExclusion: boolean
  filterAdultContent: boolean
  fontSize: number
  liquidGlass: boolean
  defaultColorFormat: 'hex' | 'rgb' | 'hsl' | 'oklch'
  startWithWindows: boolean
  excludedApps: string[]
  excludedUrls: string[]
  viewMode: 'list' | 'grid'
  panelBounds: PanelBounds
  paused: boolean
}

export interface LicenseStatus {
  tier: 'free' | 'trial' | 'premium'
  effectiveTier: 'free' | 'premium'
  trialStartedAt: number
  trialDaysRemaining: number
  licenseKey: string | null
  licensedTo: string | null
  maxHistoryLimit: number
}

export interface ColorFormatOption {
  id: string
  label: string
  value: string
  premiumOnly?: boolean
}

export interface ClipStackAPI {
  // Items
  getItems: () => Promise<ClipboardItem[]>
  copyItem: (id: string, options?: { plainText?: boolean; customText?: string }) => Promise<boolean>
  deleteItem: (id: string) => Promise<boolean>
  togglePin: (id: string) => Promise<{ ok: boolean; error?: string; item?: ClipboardItem }>
  clearHistory: (includePinned?: boolean) => Promise<boolean>

  // Colors
  convertColor: (input: string) => Promise<ColorFormatOption[]>

  // Settings & License
  getSettings: () => Promise<AppSettings>
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>
  getLicenseStatus: () => Promise<LicenseStatus>
  activateLicense: (key: string) => Promise<{ ok: boolean; error?: string; status: LicenseStatus }>
  deactivateLicense: () => Promise<LicenseStatus>

  // Window & App actions
  hidePanel: () => Promise<void>
  setPanelPinned: (pinned: boolean) => Promise<boolean>
  minimizePanel: () => Promise<void>
  toggleMaximizePanel: () => Promise<boolean>
  openSettings: () => Promise<void>
  quitApp: () => Promise<void>
  togglePause: () => Promise<boolean>
  getImageDataUrl: (filePath: string) => Promise<string | null>
  getFileIcon: (filePath: string, isDirectory?: boolean) => Promise<string | null>
  getLanguageIcon: (language: string) => Promise<string | null>

  // Events from main
  onItemsUpdated: (callback: (items: ClipboardItem[]) => void) => () => void
  onSettingsUpdated: (callback: (settings: AppSettings) => void) => () => void
  onLicenseUpdated: (callback: (status: LicenseStatus) => void) => () => void
  onPanelShown: (callback: () => void) => () => void
  onMaximizeChanged: (callback: (isMaximized: boolean) => void) => () => void
  onToastMessage: (callback: (payload: { message: string; detail?: string }) => void) => () => void
}

declare global {
  interface Window {
    clipstack: ClipStackAPI
  }
}
