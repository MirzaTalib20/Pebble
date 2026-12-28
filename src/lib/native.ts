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

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

/**
 * Helper to wrap Tauri's async `listen()` into the synchronous unsubscribe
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
 * Pebble's existing `.app-drag` / `.app-no-drag` regions in Tauri without
 * modifying component markup or CSS.
 */
let dragHandlerInstalled = false
function ensureTauriDragHandler(): void {
  if (dragHandlerInstalled || !isTauri() || typeof document === 'undefined') return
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

function getElectronApi(): ClipStackAPI {
  return window.clipstack
}

export interface NativeBridge extends ClipStackAPI {
  closeCurrentWindow: () => Promise<void>
  onClipboardNew: (callback: (item: ClipboardItem) => void) => () => void
}

export const native: NativeBridge = {
  // Items
  getItems: () =>
    isTauri() ? invoke<ClipboardItem[]>('get_items') : getElectronApi().getItems(),

  copyItem: (id, options) =>
    isTauri()
      ? invoke<boolean>('copy_item', { id, options: options ?? null })
      : getElectronApi().copyItem(id, options),

  deleteItem: (id) =>
    isTauri() ? invoke<boolean>('delete_item', { id }) : getElectronApi().deleteItem(id),

  togglePin: (id) =>
    isTauri()
      ? invoke<{ ok: boolean; error?: string; item?: ClipboardItem }>('toggle_pin', { id })
      : getElectronApi().togglePin(id),

  clearHistory: (includePinned = false) =>
    isTauri()
      ? invoke<boolean>('clear_history', { includePinned })
      : getElectronApi().clearHistory(includePinned),

  // Colors
  convertColor: (input) =>
    isTauri()
      ? invoke<ColorFormatOption[]>('convert_color', { input })
      : getElectronApi().convertColor(input),

  // Settings & License
  getSettings: () =>
    isTauri() ? invoke<AppSettings>('get_settings') : getElectronApi().getSettings(),

  updateSettings: (partial) =>
    isTauri()
      ? invoke<AppSettings>('update_settings', { partial })
      : getElectronApi().updateSettings(partial),

  getLicenseStatus: () =>
    isTauri() ? invoke<LicenseStatus>('get_license_status') : getElectronApi().getLicenseStatus(),

  activateLicense: (key) =>
    isTauri()
      ? invoke<{ ok: boolean; error?: string; status: LicenseStatus }>('activate_license', { key })
      : getElectronApi().activateLicense(key),

  deactivateLicense: () =>
    isTauri()
      ? invoke<LicenseStatus>('deactivate_license')
      : getElectronApi().deactivateLicense(),

  // Window & App actions
  hidePanel: () =>
    isTauri() ? invoke<void>('hide_panel') : getElectronApi().hidePanel(),

  setPanelPinned: (pinned) =>
    isTauri()
      ? invoke<boolean>('set_panel_pinned', { pinned })
      : getElectronApi().setPanelPinned(pinned),

  minimizePanel: () =>
    isTauri() ? invoke<void>('minimize_panel') : getElectronApi().minimizePanel(),

  toggleMaximizePanel: () =>
    isTauri()
      ? invoke<boolean>('toggle_maximize_panel')
      : getElectronApi().toggleMaximizePanel(),

  openSettings: () =>
    isTauri() ? invoke<void>('open_settings') : getElectronApi().openSettings(),

  quitApp: () =>
    isTauri() ? invoke<void>('quit_app') : getElectronApi().quitApp(),

  togglePause: () =>
    isTauri() ? invoke<boolean>('toggle_pause') : getElectronApi().togglePause(),

  getImageDataUrl: (filePath) =>
    isTauri()
      ? invoke<string | null>('get_image_data_url', { filePath })
      : getElectronApi().getImageDataUrl(filePath),

  getFileIcon: (filePath, isDirectory) =>
    isTauri()
      ? invoke<string | null>('get_file_icon', { filePath, isDirectory: isDirectory ?? null })
      : getElectronApi().getFileIcon(filePath, isDirectory),

  getLanguageIcon: (language) =>
    isTauri()
      ? invoke<string | null>('get_language_icon', { language })
      : getElectronApi().getLanguageIcon(language),

  closeCurrentWindow: async () => {
    if (isTauri()) {
      await getCurrentWindow().close()
    } else {
      window.close()
    }
  },

  // Events from backend
  onItemsUpdated: (callback) =>
    isTauri()
      ? subscribeTauriEvent<ClipboardItem[]>(IPC_CHANNELS.ITEMS_UPDATED, callback)
      : getElectronApi().onItemsUpdated(callback),

  onSettingsUpdated: (callback) =>
    isTauri()
      ? subscribeTauriEvent<AppSettings>(IPC_CHANNELS.SETTINGS_UPDATED, callback)
      : getElectronApi().onSettingsUpdated(callback),

  onLicenseUpdated: (callback) =>
    isTauri()
      ? subscribeTauriEvent<LicenseStatus>(IPC_CHANNELS.LICENSE_UPDATED, callback)
      : getElectronApi().onLicenseUpdated(callback),

  onPanelShown: (callback) =>
    isTauri()
      ? subscribeTauriEvent<void>(IPC_CHANNELS.PANEL_SHOWN, () => callback())
      : getElectronApi().onPanelShown(callback),

  onMaximizeChanged: (callback) =>
    isTauri()
      ? subscribeTauriEvent<boolean>(IPC_CHANNELS.MAXIMIZE_CHANGED, callback)
      : getElectronApi().onMaximizeChanged(callback),

  onToastMessage: (callback) =>
    isTauri()
      ? subscribeTauriEvent<{ message: string; detail?: string }>(
          IPC_CHANNELS.TOAST_MESSAGE,
          callback
        )
      : getElectronApi().onToastMessage(callback),

  onClipboardNew: (callback) =>
    isTauri()
      ? subscribeTauriEvent<ClipboardItem>('clipboard://new', callback)
      : () => {}
}
