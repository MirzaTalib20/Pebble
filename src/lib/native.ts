import { invoke } from '@tauri-apps/api/core'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { IPC_CHANNELS } from '../shared/constants'
import type {
  AppSettings,
  ClipboardItem,
  ClipStackAPI,
  ColorFormatOption,
  LicenseStatus
} from '../shared/types'

/**
 * Wraps Tauri's async `listen()` into the synchronous unsubscribe
 * signature (`() => void`) expected by React `useEffect` hooks.
 */
function subscribeTauriEvent<T>(eventName: string, callback: (payload: T) => void): () => void {
  let cancelled = false
  let unlisten: UnlistenFn | null = null

  void listen<T>(eventName, (event) => {
    if (!cancelled) {
      callback(event.payload)
    }
  }).then((fn) => {
    if (cancelled) {
      fn()
    } else {
      unlisten = fn
    }
  })

  return () => {
    cancelled = true
    if (unlisten) {
      unlisten()
      unlisten = null
    }
  }
}

/**
 * WebView2 ignores `-webkit-app-region: drag`. This single listener preserves
 * Pebble's existing `.app-drag` / `.app-no-drag` regions via `startDragging()`.
 */
let dragHandlerInstalled = false
function ensureTauriDragHandler(): void {
  if (dragHandlerInstalled || typeof document === 'undefined') return
  dragHandlerInstalled = true

  document.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || e.detail > 1) return
    const target = e.target as HTMLElement | null
    if (!target) return
    if (target.closest('.app-no-drag, input, textarea, button, a, select, [role="button"]')) {
      return
    }
    if (target.closest('.app-drag')) {
      void getCurrentWindow().startDragging()
    }
  })
}

ensureTauriDragHandler()

export interface NativeBridge extends ClipStackAPI {
  closeCurrentWindow: () => Promise<void>
  onClipboardNew: (callback: (item: ClipboardItem) => void) => () => void
}

export const native: NativeBridge = {
  // Items
  getItems: () => invoke<ClipboardItem[]>('get_items'),
  copyItem: (id, options) => invoke<boolean>('copy_item', { id, options: options ?? null }),
  deleteItem: (id) => invoke<boolean>('delete_item', { id }),
  togglePin: (id) =>
    invoke<{ ok: boolean; error?: string; item?: ClipboardItem }>('toggle_pin', { id }),
  clearHistory: (includePinned = false) => invoke<boolean>('clear_history', { includePinned }),

  // Colors
  convertColor: (input) => invoke<ColorFormatOption[]>('convert_color', { input }),

  // Settings & License
  getSettings: () => invoke<AppSettings>('get_settings'),
  updateSettings: (partial) => invoke<AppSettings>('update_settings', { partial }),
  getLicenseStatus: () => invoke<LicenseStatus>('get_license_status'),
  activateLicense: (key) =>
    invoke<{ ok: boolean; error?: string; status: LicenseStatus }>('activate_license', { key }),
  deactivateLicense: () => invoke<LicenseStatus>('deactivate_license'),

  // Window & App actions
  hidePanel: () => invoke<void>('hide_panel'),
  setPanelPinned: (pinned) => invoke<boolean>('set_panel_pinned', { pinned }),
  minimizePanel: () => invoke<void>('minimize_panel'),
  toggleMaximizePanel: () => invoke<boolean>('toggle_maximize_panel'),
  openSettings: () => invoke<void>('open_settings'),
  quitApp: () => invoke<void>('quit_app'),
  togglePause: () => invoke<boolean>('toggle_pause'),
  getImageDataUrl: (filePath) => invoke<string | null>('get_image_data_url', { filePath }),
  getFileIcon: (filePath, isDirectory) =>
    invoke<string | null>('get_file_icon', { filePath, isDirectory: isDirectory ?? null }),
  getLanguageIcon: (language) => invoke<string | null>('get_language_icon', { language }),
  closeCurrentWindow: () => getCurrentWindow().close(),

  // Events from Rust backend
  onItemsUpdated: (callback) =>
    subscribeTauriEvent<ClipboardItem[]>(IPC_CHANNELS.ITEMS_UPDATED, callback),
  onSettingsUpdated: (callback) =>
    subscribeTauriEvent<AppSettings>(IPC_CHANNELS.SETTINGS_UPDATED, callback),
  onLicenseUpdated: (callback) =>
    subscribeTauriEvent<LicenseStatus>(IPC_CHANNELS.LICENSE_UPDATED, callback),
  onPanelShown: (callback) =>
    subscribeTauriEvent<void>(IPC_CHANNELS.PANEL_SHOWN, () => callback()),
  onMaximizeChanged: (callback) =>
    subscribeTauriEvent<boolean>(IPC_CHANNELS.MAXIMIZE_CHANGED, callback),
  onToastMessage: (callback) =>
    subscribeTauriEvent<{ message: string; detail?: string }>(
      IPC_CHANNELS.TOAST_MESSAGE,
      callback
    ),
  onClipboardNew: (callback) => subscribeTauriEvent<ClipboardItem>('clipboard://new', callback)
}
