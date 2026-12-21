import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { DEFAULT_SETTINGS } from '../shared/constants'
import type { AppSettings } from '../shared/types'

let cachedSettings: AppSettings | null = null

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json')
}

export function loadSettings(): AppSettings {
  if (cachedSettings) return cachedSettings
  const filePath = getSettingsPath()
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '')
      const parsed = JSON.parse(raw) as Partial<AppSettings>
      cachedSettings = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        panelBounds: {
          ...DEFAULT_SETTINGS.panelBounds,
          ...(parsed.panelBounds ?? {})
        },
        excludedApps: Array.isArray(parsed.excludedApps)
          ? parsed.excludedApps
          : DEFAULT_SETTINGS.excludedApps,
        excludedUrls: Array.isArray(parsed.excludedUrls)
          ? parsed.excludedUrls
          : DEFAULT_SETTINGS.excludedUrls
      }
      return cachedSettings
    }
  } catch (err) {
    console.error('[ClipStack] Failed to read settings.json, using defaults:', err)
  }
  cachedSettings = { ...DEFAULT_SETTINGS }
  saveSettings(cachedSettings)
  return cachedSettings
}

export function saveSettings(settings: AppSettings): AppSettings {
  cachedSettings = settings
  const filePath = getSettingsPath()
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, JSON.stringify(settings, null, 2), 'utf-8')
  } catch (err) {
    console.error('[ClipStack] Failed to write settings.json:', err)
  }
  return settings
}

export function updateSettings(partial: Partial<AppSettings>): AppSettings {
  const current = loadSettings()
  const next: AppSettings = {
    ...current,
    ...partial,
    panelBounds: partial.panelBounds
      ? { ...current.panelBounds, ...partial.panelBounds }
      : current.panelBounds
  }

  if (typeof partial.startWithWindows === 'boolean') {
    applyLoginItemSetting(partial.startWithWindows)
  }

  return saveSettings(next)
}

export function applyLoginItemSetting(enabled: boolean): void {
  try {
    if (process.platform === 'win32') {
      app.setLoginItemSettings({
        openAtLogin: enabled,
        path: process.execPath
      })
    }
  } catch (err) {
    console.warn('[ClipStack] Failed to update login item settings:', err)
  }
}
