import { app, Menu, nativeImage, nativeTheme, Tray } from 'electron'
import path from 'node:path'
import { loadSettings } from './settings'

let tray: Tray | null = null

export interface TrayActions {
  onOpen: () => void
  onSettings: () => void
  onTogglePause: () => void
  onQuit: () => void
}

let cachedActions: TrayActions | null = null

function getTrayIconPath(paused: boolean): string {
  const fileName = paused
    ? 'tray-paused.png'
    : nativeTheme.shouldUseDarkColors
      ? 'tray-dark.png'
      : 'tray-light.png'
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'resources', fileName)
  }
  return path.join(app.getAppPath(), 'resources', fileName)
}

export function createTray(actions: TrayActions): Tray {
  cachedActions = actions
  const settings = loadSettings()
  const icon = nativeImage.createFromPath(getTrayIconPath(settings.paused))
  tray = new Tray(icon.resize({ width: 16, height: 16 }))
  tray.setToolTip(settings.paused ? 'Pebble (Paused)' : 'Pebble — Clipboard Manager')

  tray.on('click', () => {
    actions.onOpen()
  })

  nativeTheme.on('updated', () => {
    refreshTrayMenu()
  })

  refreshTrayMenu()
  return tray
}

export function refreshTrayMenu(): void {
  if (!tray || !cachedActions) return
  const settings = loadSettings()
  const icon = nativeImage.createFromPath(getTrayIconPath(settings.paused))
  tray.setImage(icon.resize({ width: 16, height: 16 }))
  tray.setToolTip(settings.paused ? 'Pebble (Paused)' : 'Pebble — Clipboard Manager')

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Pebble',
      accelerator: settings.hotkey.replace('CommandOrControl', 'Ctrl'),
      click: () => cachedActions?.onOpen()
    },
    {
      label: 'Settings...',
      click: () => cachedActions?.onSettings()
    },
    { type: 'separator' },
    {
      label: settings.paused ? 'Resume recording' : 'Pause recording',
      type: 'checkbox',
      checked: settings.paused,
      click: () => cachedActions?.onTogglePause()
    },
    { type: 'separator' },
    {
      label: 'Quit Pebble',
      click: () => cachedActions?.onQuit()
    }
  ])

  tray.setContextMenu(contextMenu)
}

export function destroyTray(): void {
  if (tray) {
    tray.destroy()
    tray = null
  }
}
