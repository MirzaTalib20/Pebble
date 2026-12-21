import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/constants'
import type { AppSettings, ClipboardItem, ClipStackAPI, LicenseStatus } from '../shared/types'

const api: ClipStackAPI = {
  getItems: () => ipcRenderer.invoke(IPC_CHANNELS.GET_ITEMS),
  copyItem: (id, options) => ipcRenderer.invoke(IPC_CHANNELS.COPY_ITEM, id, options),
  deleteItem: (id) => ipcRenderer.invoke(IPC_CHANNELS.DELETE_ITEM, id),
  togglePin: (id) => ipcRenderer.invoke(IPC_CHANNELS.TOGGLE_PIN, id),
  clearHistory: (includePinned = false) =>
    ipcRenderer.invoke(IPC_CHANNELS.CLEAR_HISTORY, includePinned),

  convertColor: (input) => ipcRenderer.invoke(IPC_CHANNELS.CONVERT_COLOR, input),

  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.GET_SETTINGS),
  updateSettings: (partial) => ipcRenderer.invoke(IPC_CHANNELS.UPDATE_SETTINGS, partial),
  getLicenseStatus: () => ipcRenderer.invoke(IPC_CHANNELS.GET_LICENSE),
  activateLicense: (key) => ipcRenderer.invoke(IPC_CHANNELS.ACTIVATE_LICENSE, key),
  deactivateLicense: () => ipcRenderer.invoke(IPC_CHANNELS.DEACTIVATE_LICENSE),

  hidePanel: () => ipcRenderer.invoke(IPC_CHANNELS.HIDE_PANEL),
  setPanelPinned: (pinned) => ipcRenderer.invoke(IPC_CHANNELS.SET_PANEL_PINNED, pinned),
  minimizePanel: () => ipcRenderer.invoke(IPC_CHANNELS.MINIMIZE_PANEL),
  toggleMaximizePanel: () => ipcRenderer.invoke(IPC_CHANNELS.TOGGLE_MAXIMIZE_PANEL),
  openSettings: () => ipcRenderer.invoke(IPC_CHANNELS.OPEN_SETTINGS),
  quitApp: () => ipcRenderer.invoke(IPC_CHANNELS.QUIT_APP),
  togglePause: () => ipcRenderer.invoke(IPC_CHANNELS.TOGGLE_PAUSE),
  getImageDataUrl: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.GET_IMAGE_DATA_URL, filePath),
  getFileIcon: (filePath, isDirectory) =>
    ipcRenderer.invoke(IPC_CHANNELS.GET_FILE_ICON, filePath, isDirectory),
  getLanguageIcon: (language) => ipcRenderer.invoke(IPC_CHANNELS.GET_LANGUAGE_ICON, language),

  onItemsUpdated: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, items: ClipboardItem[]) => callback(items)
    ipcRenderer.on(IPC_CHANNELS.ITEMS_UPDATED, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.ITEMS_UPDATED, listener)
  },
  onSettingsUpdated: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, settings: AppSettings) => callback(settings)
    ipcRenderer.on(IPC_CHANNELS.SETTINGS_UPDATED, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.SETTINGS_UPDATED, listener)
  },
  onLicenseUpdated: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, status: LicenseStatus) => callback(status)
    ipcRenderer.on(IPC_CHANNELS.LICENSE_UPDATED, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.LICENSE_UPDATED, listener)
  },
  onPanelShown: (callback) => {
    const listener = () => callback()
    ipcRenderer.on(IPC_CHANNELS.PANEL_SHOWN, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.PANEL_SHOWN, listener)
  },
  onMaximizeChanged: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, maximized: boolean) => callback(maximized)
    ipcRenderer.on(IPC_CHANNELS.MAXIMIZE_CHANGED, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.MAXIMIZE_CHANGED, listener)
  },
  onToastMessage: (callback) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: { message: string; detail?: string }
    ) => callback(payload)
    ipcRenderer.on(IPC_CHANNELS.TOAST_MESSAGE, listener)
    return () => ipcRenderer.removeListener(IPC_CHANNELS.TOAST_MESSAGE, listener)
  }
}

contextBridge.exposeInMainWorld('clipstack', api)
