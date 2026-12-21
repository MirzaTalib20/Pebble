import { app, BrowserWindow, screen } from 'electron'
import path from 'node:path'
import { IPC_CHANNELS } from '../shared/constants'
import { getAllItems } from './database'
import { loadSettings, updateSettings } from './settings'

let panelWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null
let toastWindow: BrowserWindow | null = null
let toastTimer: NodeJS.Timeout | null = null
let toastDestroyTimer: NodeJS.Timeout | null = null
let idleDestroyTimer: NodeJS.Timeout | null = null
let saveBoundsTimer: NodeJS.Timeout | null = null
let panelMaximized = false
let panelPinned = false
let panelRestoreBounds: Electron.Rectangle | null = null
let lastShownAt = 0

// Destroy the hidden panel webview after 3 minutes of inactivity to free renderer RAM
const PANEL_IDLE_DESTROY_MS = 3 * 60 * 1000
const TOAST_IDLE_DESTROY_MS = 30 * 1000

function cancelPanelIdleDestroy(): void {
  if (idleDestroyTimer) {
    clearTimeout(idleDestroyTimer)
    idleDestroyTimer = null
  }
}

function schedulePanelIdleDestroy(): void {
  cancelPanelIdleDestroy()
  idleDestroyTimer = setTimeout(() => {
    idleDestroyTimer = null
    if (panelWindow && !panelWindow.isDestroyed() && !panelWindow.isVisible()) {
      panelWindow.destroy()
      panelWindow = null
    }
  }, PANEL_IDLE_DESTROY_MS)
}

function getPreloadPath(): string {
  return path.join(__dirname, '../preload/index.js')
}

function getResourcePath(fileName: string): string {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'resources', fileName)
  }
  return path.join(app.getAppPath(), 'resources', fileName)
}

function loadRendererPage(win: BrowserWindow, htmlFile: string): void {
  if (process.env['ELECTRON_RENDERER_URL']) {
    const base = process.env['ELECTRON_RENDERER_URL'].replace(/\/$/, '')
    const url = htmlFile === 'index.html' ? base : `${base}/${htmlFile}`
    void win.loadURL(url)
  } else {
    void win.loadFile(path.join(__dirname, `../renderer/${htmlFile}`))
  }
}

export function createPanelWindow(): BrowserWindow {
  if (panelWindow && !panelWindow.isDestroyed()) return panelWindow

  const settings = loadSettings()
  const { width, height } = settings.panelBounds

  panelWindow = new BrowserWindow({
    width: Math.max(340, width || 1360),
    height: Math.max(360, height || 540),
    minWidth: 340,
    minHeight: 360,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: true,
    movable: true,
    minimizable: true,
    maximizable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    icon: getResourcePath('icon.png'),
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      enableWebSQL: false,
      backgroundThrottling: true,
      v8CacheOptions: 'code'
    }
  })

  panelWindow.setAlwaysOnTop(true, 'floating')

  const persistBounds = () => {
    if (!panelWindow || panelWindow.isDestroyed() || panelMaximized || panelWindow.isMinimized()) {
      return
    }
    if (saveBoundsTimer) clearTimeout(saveBoundsTimer)
    saveBoundsTimer = setTimeout(() => {
      if (!panelWindow || panelWindow.isDestroyed() || panelMaximized || panelWindow.isMinimized()) {
        return
      }
      const bounds = panelWindow.getBounds()
      updateSettings({
        panelBounds: {
          width: bounds.width,
          height: bounds.height,
          x: bounds.x,
          y: bounds.y
        }
      })
    }, 300)
  }

  panelWindow.on('resize', persistBounds)
  panelWindow.on('move', persistBounds)

  // Automatically hide when clicking anywhere on the background or another app (unless pinned)
  panelWindow.on('blur', () => {
    if (panelPinned) return
    if (Date.now() - lastShownAt < 180) return
    hidePanel()
  })

  panelWindow.on('hide', () => {
    schedulePanelIdleDestroy()
  })

  panelWindow.on('closed', () => {
    cancelPanelIdleDestroy()
    panelWindow = null
    panelMaximized = false
    panelRestoreBounds = null
  })

  loadRendererPage(panelWindow, 'index.html')
  return panelWindow
}

export function showPanelNearCursor(): void {
  cancelPanelIdleDestroy()
  const win = createPanelWindow()
  if (win.isMinimized()) {
    win.restore()
  }

  if (!panelMaximized) {
    const saved = loadSettings().panelBounds
    if (typeof saved.x === 'number' && typeof saved.y === 'number') {
      const display = screen.getDisplayNearestPoint({ x: saved.x, y: saved.y })
      const { x: waX, y: waY, width: waW, height: waH } = display.workArea
      const [winW, winH] = win.getSize()
      const clampedX = Math.max(waX, Math.min(saved.x, waX + waW - winW))
      const clampedY = Math.max(waY, Math.min(saved.y, waY + waH - winH))
      win.setPosition(clampedX, clampedY, false)
    } else {
      const cursor = screen.getCursorScreenPoint()
      const display = screen.getDisplayNearestPoint(cursor)
      const { x: waX, y: waY, width: waW, height: waH } = display.workArea
      const [winW, winH] = win.getSize()

      const margin = 12
      let targetX = Math.round(cursor.x - winW / 2)
      let targetY = Math.round(cursor.y - 48)

      if (targetX < waX + margin) targetX = waX + margin
      if (targetX + winW > waX + waW - margin) targetX = waX + waW - winW - margin
      if (targetY < waY + margin) targetY = waY + margin
      if (targetY + winH > waY + waH - margin) targetY = waY + waH - winH - margin

      win.setPosition(targetX, targetY, false)
    }
  }

  const present = () => {
    if (win.isDestroyed()) return
    lastShownAt = Date.now()
    win.show()
    win.focus()
    win.webContents.send(IPC_CHANNELS.ITEMS_UPDATED, getAllItems())
    win.webContents.send(IPC_CHANNELS.PANEL_SHOWN)
  }

  if (win.webContents.isLoading()) {
    win.webContents.once('did-finish-load', present)
  } else {
    present()
  }
}

export function togglePanel(): void {
  const win = createPanelWindow()
  if (win.isVisible() && !win.isMinimized()) {
    win.hide()
  } else {
    showPanelNearCursor()
  }
}

export function setPanelPinned(pinned: boolean): boolean {
  panelPinned = pinned
  return panelPinned
}

export function hidePanel(): void {
  if (panelWindow && !panelWindow.isDestroyed() && panelWindow.isVisible()) {
    panelWindow.hide()
  }
  schedulePanelIdleDestroy()
}

export function minimizePanel(): void {
  if (panelWindow && !panelWindow.isDestroyed()) {
    panelWindow.minimize()
  }
}

export function toggleMaximizePanel(): boolean {
  const win = createPanelWindow()
  if (panelMaximized) {
    panelMaximized = false
    if (panelRestoreBounds) {
      win.setBounds(panelRestoreBounds, true)
    } else {
      const saved = loadSettings().panelBounds
      win.setSize(Math.max(520, saved.width), Math.max(380, saved.height), true)
    }
  } else {
    panelRestoreBounds = win.getBounds()
    const display = screen.getDisplayMatching(panelRestoreBounds)
    panelMaximized = true
    win.setBounds(display.workArea, true)
  }
  win.webContents.send(IPC_CHANNELS.MAXIMIZE_CHANGED, panelMaximized)
  return panelMaximized
}

export function getPanelWindow(): BrowserWindow | null {
  return panelWindow && !panelWindow.isDestroyed() ? panelWindow : null
}

export function openSettingsWindow(): BrowserWindow {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore()
    settingsWindow.show()
    settingsWindow.focus()
    return settingsWindow
  }

  settingsWindow = new BrowserWindow({
    width: 580,
    height: 640,
    minWidth: 540,
    minHeight: 480,
    title: 'Pebble Settings',
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: true,
    autoHideMenuBar: true,
    icon: getResourcePath('icon.png'),
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      enableWebSQL: false,
      backgroundThrottling: true
    }
  })

  settingsWindow.on('closed', () => {
    settingsWindow = null
  })

  loadRendererPage(settingsWindow, 'settings.html')
  return settingsWindow
}

export function getSettingsWindow(): BrowserWindow | null {
  return settingsWindow && !settingsWindow.isDestroyed() ? settingsWindow : null
}

function ensureToastWindow(): BrowserWindow {
  if (toastWindow && !toastWindow.isDestroyed()) return toastWindow

  toastWindow = new BrowserWindow({
    width: 260,
    height: 64,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    focusable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: getPreloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      enableWebSQL: false,
      backgroundThrottling: true
    }
  })

  toastWindow.setIgnoreMouseEvents(true)
  toastWindow.setAlwaysOnTop(true, 'screen-saver')
  loadRendererPage(toastWindow, 'toast.html')

  toastWindow.on('closed', () => {
    toastWindow = null
  })

  return toastWindow
}

export function showCopiedToast(message = 'Copied to clipboard', detail?: string): void {
  const win = ensureToastWindow()
  const cursor = screen.getCursorScreenPoint()
  const display = screen.getDisplayNearestPoint(cursor)
  const { x: waX, y: waY, width: waW, height: waH } = display.workArea
  const [winW, winH] = win.getSize()

  const posX = Math.round(waX + (waW - winW) / 2)
  const posY = Math.round(waY + waH - winH - 28)
  win.setPosition(posX, posY, false)

  const sendAndShow = () => {
    if (win.isDestroyed()) return
    win.webContents.send(IPC_CHANNELS.TOAST_MESSAGE, { message, detail })
    win.showInactive()
  }

  if (win.webContents.isLoading()) {
    win.webContents.once('did-finish-load', sendAndShow)
  } else {
    sendAndShow()
  }

  if (toastTimer) clearTimeout(toastTimer)
  if (toastDestroyTimer) {
    clearTimeout(toastDestroyTimer)
    toastDestroyTimer = null
  }
  toastTimer = setTimeout(() => {
    if (toastWindow && !toastWindow.isDestroyed()) {
      toastWindow.hide()
    }
    toastDestroyTimer = setTimeout(() => {
      if (toastWindow && !toastWindow.isDestroyed() && !toastWindow.isVisible()) {
        toastWindow.destroy()
        toastWindow = null
      }
    }, TOAST_IDLE_DESTROY_MS)
  }, 1400)
}

export function broadcastToAllWindows(channel: string, payload: unknown): void {
  for (const win of [panelWindow, settingsWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload)
    }
  }
}
