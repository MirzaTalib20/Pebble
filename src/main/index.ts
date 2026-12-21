import { app, globalShortcut, ipcMain } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { IPC_CHANNELS } from '../shared/constants'
import type { AppSettings } from '../shared/types'
import { convertColorToFormats } from './classifier'
import {
  copyItemBackToClipboard,
  startClipboardWatcher,
  stopClipboardWatcher
} from './clipboard-watcher'
import {
  clearAllItems,
  closeDatabase,
  deleteItemById,
  getAllItems,
  getItemById,
  initDatabase,
  pruneHistory,
  toggleItemPin
} from './database'
import { getFileLogoDataUrl, getLanguageLogoDataUrl } from './file-icons'
import {
  activateLicense,
  deactivateLicense,
  getLicenseStatus,
  isPremiumActive
} from './license'
import { applyLoginItemSetting, loadSettings, updateSettings } from './settings'
import { createTray, destroyTray, refreshTrayMenu } from './tray'
import {
  broadcastToAllWindows,
  createPanelWindow,
  hidePanel,
  minimizePanel,
  openSettingsWindow,
  setPanelPinned,
  showCopiedToast,
  showPanelNearCursor,
  toggleMaximizePanel,
  togglePanel
} from './windows'

let registeredHotkey: string | null = null
let isQuitting = false

function registerGlobalHotkey(accelerator: string): boolean {
  if (registeredHotkey) {
    globalShortcut.unregister(registeredHotkey)
    registeredHotkey = null
  }
  try {
    const ok = globalShortcut.register(accelerator, () => {
      togglePanel()
    })
    if (ok) {
      registeredHotkey = accelerator
    } else {
      console.warn(`[ClipStack] Failed to register global hotkey: ${accelerator}`)
    }
    return ok
  } catch (err) {
    console.warn(`[ClipStack] Invalid global hotkey "${accelerator}":`, err)
    return false
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.GET_ITEMS, () => {
    return getAllItems()
  })

  ipcMain.handle(
    IPC_CHANNELS.COPY_ITEM,
    async (_event, id: string, options?: { plainText?: boolean; customText?: string }) => {
      const item = getItemById(id)
      if (!item) return false
      const ok = await copyItemBackToClipboard(item, options)
      if (ok) {
        hidePanel()
        const detail = options?.customText
          ? options.customText.slice(0, 36)
          : options?.plainText
            ? 'Plain text'
            : item.column === 'files' && item.fileMeta
              ? `${item.fileMeta.length} item${item.fileMeta.length === 1 ? '' : 's'}`
              : item.column === 'media'
                ? 'Image / Media'
                : undefined
        showCopiedToast('Copied', detail)
      }
      return ok
    }
  )

  ipcMain.handle(IPC_CHANNELS.DELETE_ITEM, (_event, id: string) => {
    const ok = deleteItemById(id)
    if (ok) {
      broadcastToAllWindows(IPC_CHANNELS.ITEMS_UPDATED, getAllItems())
    }
    return ok
  })

  ipcMain.handle(IPC_CHANNELS.TOGGLE_PIN, (_event, id: string) => {
    if (!isPremiumActive()) {
      return { ok: false, error: 'Pinned items require Pebble Premium (or active 30-day trial).' }
    }
    const updated = toggleItemPin(id)
    if (!updated) return { ok: false, error: 'Item not found' }
    broadcastToAllWindows(IPC_CHANNELS.ITEMS_UPDATED, getAllItems())
    return { ok: true, item: updated }
  })

  ipcMain.handle(IPC_CHANNELS.CLEAR_HISTORY, (_event, includePinned = false) => {
    clearAllItems(includePinned)
    broadcastToAllWindows(IPC_CHANNELS.ITEMS_UPDATED, getAllItems())
    return true
  })

  ipcMain.handle(IPC_CHANNELS.CONVERT_COLOR, (_event, input: string) => {
    return convertColorToFormats(input, isPremiumActive())
  })

  ipcMain.handle(IPC_CHANNELS.GET_SETTINGS, () => {
    return loadSettings()
  })

  ipcMain.handle(IPC_CHANNELS.UPDATE_SETTINGS, (_event, partial: Partial<AppSettings>) => {
    const prev = loadSettings()
    const license = getLicenseStatus()
    const sanitized: Partial<AppSettings> = { ...partial }

    if (typeof sanitized.historyLimit === 'number') {
      sanitized.historyLimit = Math.max(10, Math.min(sanitized.historyLimit, license.maxHistoryLimit))
    }

    const updated = updateSettings(sanitized)

    if (sanitized.hotkey && sanitized.hotkey !== prev.hotkey) {
      const ok = registerGlobalHotkey(sanitized.hotkey)
      if (!ok) {
        // Revert to previous working hotkey if registration failed
        registerGlobalHotkey(prev.hotkey)
        const reverted = updateSettings({ hotkey: prev.hotkey })
        broadcastToAllWindows(IPC_CHANNELS.SETTINGS_UPDATED, reverted)
        refreshTrayMenu()
        return reverted
      }
    }

    if (typeof sanitized.historyLimit === 'number') {
      pruneHistory(updated.historyLimit)
      broadcastToAllWindows(IPC_CHANNELS.ITEMS_UPDATED, getAllItems())
    }

    refreshTrayMenu()
    broadcastToAllWindows(IPC_CHANNELS.SETTINGS_UPDATED, updated)
    return updated
  })

  ipcMain.handle(IPC_CHANNELS.GET_LICENSE, () => {
    return getLicenseStatus()
  })

  ipcMain.handle(IPC_CHANNELS.ACTIVATE_LICENSE, (_event, key: string) => {
    const result = activateLicense(key)
    if (result.ok) {
      broadcastToAllWindows(IPC_CHANNELS.LICENSE_UPDATED, result.status)
    }
    return result
  })

  ipcMain.handle(IPC_CHANNELS.DEACTIVATE_LICENSE, () => {
    const status = deactivateLicense()
    const settings = loadSettings()
    if (settings.historyLimit > status.maxHistoryLimit) {
      const next = updateSettings({ historyLimit: status.maxHistoryLimit })
      pruneHistory(next.historyLimit)
      broadcastToAllWindows(IPC_CHANNELS.SETTINGS_UPDATED, next)
      broadcastToAllWindows(IPC_CHANNELS.ITEMS_UPDATED, getAllItems())
    }
    broadcastToAllWindows(IPC_CHANNELS.LICENSE_UPDATED, status)
    return status
  })

  ipcMain.handle(IPC_CHANNELS.HIDE_PANEL, () => {
    hidePanel()
  })

  ipcMain.handle(IPC_CHANNELS.SET_PANEL_PINNED, (_event, pinned: boolean) => {
    return setPanelPinned(Boolean(pinned))
  })

  ipcMain.handle(IPC_CHANNELS.MINIMIZE_PANEL, () => {
    minimizePanel()
  })

  ipcMain.handle(IPC_CHANNELS.TOGGLE_MAXIMIZE_PANEL, () => {
    return toggleMaximizePanel()
  })

  ipcMain.handle(IPC_CHANNELS.OPEN_SETTINGS, () => {
    hidePanel()
    openSettingsWindow()
  })

  ipcMain.handle(IPC_CHANNELS.QUIT_APP, () => {
    isQuitting = true
    app.quit()
  })

  ipcMain.handle(IPC_CHANNELS.TOGGLE_PAUSE, () => {
    const current = loadSettings()
    const updated = updateSettings({ paused: !current.paused })
    refreshTrayMenu()
    broadcastToAllWindows(IPC_CHANNELS.SETTINGS_UPDATED, updated)
    return updated.paused
  })

  ipcMain.handle(IPC_CHANNELS.GET_IMAGE_DATA_URL, (_event, filePath: string) => {
    try {
      if (!filePath || !fs.existsSync(filePath)) return null
      const ext = path.extname(filePath).toLowerCase()
      const mimeMap: Record<string, string> = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.bmp': 'image/bmp',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon'
      }
      const mime = mimeMap[ext] ?? 'image/png'
      const data = fs.readFileSync(filePath)
      return `data:${mime};base64,${data.toString('base64')}`
    } catch {
      return null
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.GET_FILE_ICON,
    async (_event, filePath: string, isDirectory?: boolean) => {
      return getFileLogoDataUrl(filePath, isDirectory)
    }
  )

  ipcMain.handle(IPC_CHANNELS.GET_LANGUAGE_ICON, (_event, language: string) => {
    return getLanguageLogoDataUrl(language)
  })
}

// Lightweight Chromium flags to minimize idle RAM & background overhead
app.commandLine.appendSwitch('disable-http-cache')
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-renderer-backgrounding', 'false')
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=128')

// Single-instance lock so launching ClipStack twice opens the existing panel
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    showPanelNearCursor()
  })

  app.whenReady().then(() => {
    initDatabase()
    const settings = loadSettings()
    applyLoginItemSetting(settings.startWithWindows)

    registerIpcHandlers()
    createPanelWindow()
    registerGlobalHotkey(settings.hotkey)

    createTray({
      onOpen: () => showPanelNearCursor(),
      onSettings: () => openSettingsWindow(),
      onTogglePause: () => {
        const current = loadSettings()
        const updated = updateSettings({ paused: !current.paused })
        refreshTrayMenu()
        broadcastToAllWindows(IPC_CHANNELS.SETTINGS_UPDATED, updated)
      },
      onQuit: () => {
        isQuitting = true
        app.quit()
      }
    })

    startClipboardWatcher((items) => {
      broadcastToAllWindows(IPC_CHANNELS.ITEMS_UPDATED, items)
    })
  })

  app.on('window-all-closed', () => {
    // Stay running in system tray on Windows unless explicitly quitting
    if (isQuitting) {
      app.quit()
    }
  })

  app.on('will-quit', () => {
    stopClipboardWatcher()
    globalShortcut.unregisterAll()
    destroyTray()
    closeDatabase()
  })
}
