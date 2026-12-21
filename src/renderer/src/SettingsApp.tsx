import React, { useEffect, useRef, useState } from 'react'
import {
  Ban,
  Check,
  ChevronsUpDown,
  Clock,
  Crown,
  KeyRound,
  Keyboard,
  Paintbrush,
  Palette,
  Plus,
  Settings,
  Trash2,
  X
} from 'lucide-react'
import { CODE_THEMES, DEFAULT_SETTINGS } from '@shared/constants'
import type { AppSettings, LicenseStatus } from '@shared/types'
import { applyAppTheme, applyCodeTheme, highlightCodeAsync } from './utils/format'

type SettingsTab =
  | 'general'
  | 'appearance'
  | 'colors'
  | 'history'
  | 'shortcuts'
  | 'exclusions'
  | 'license'

const SAMPLE_CODE = `function greet(): string {
  return "Hello, World!";
}`

const HOTKEY_PRESETS = [
  { label: 'Ctrl + Shift + V', value: 'CommandOrControl+Shift+V' },
  { label: 'Ctrl + Alt + V', value: 'CommandOrControl+Alt+V' },
  { label: 'Alt + Shift + V', value: 'Alt+Shift+V' },
  { label: 'Ctrl + Shift + C', value: 'CommandOrControl+Shift+C' },
  { label: 'Ctrl + Alt + C', value: 'CommandOrControl+Alt+C' }
]

const COLOR_FORMATS: Array<{ id: AppSettings['defaultColorFormat']; label: string; sample: string }> =
  [
    { id: 'hex', label: 'HEX', sample: '#22C55E' },
    { id: 'rgb', label: 'RGB', sample: 'rgb(34, 197, 94)' },
    { id: 'hsl', label: 'HSL', sample: 'hsl(142, 71%, 45%)' },
    { id: 'oklch', label: 'OKLCH', sample: 'oklch(0.72 0.19 150)' }
  ]

const TAB_ITEMS: Array<{
  id: SettingsTab
  label: string
  icon: React.FC<{ className?: string }>
}> = [
  { id: 'general', label: 'General', icon: Settings },
  { id: 'appearance', label: 'Appearance', icon: Paintbrush },
  { id: 'colors', label: 'Colors', icon: Palette },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
  { id: 'exclusions', label: 'Exclusions', icon: Ban },
  { id: 'license', label: 'License', icon: Crown }
]

/** macOS-style blue pill switch */
const MacSwitch: React.FC<{
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
  ariaLabel?: string
}> = ({ checked, disabled, onChange, ariaLabel }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full transition-colors duration-150 focus:outline-none ${
      disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
    } ${checked ? 'bg-[#22C55E]' : 'bg-black/[0.16] dark:bg-white/[0.16]'}`}
  >
    <span
      className={`inline-block h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)] transition-transform duration-150 ${
        checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
      }`}
    />
  </button>
)

/** macOS-style inset grouped card */
const SettingsGroup: React.FC<{
  title: string
  caption?: string
  children: React.ReactNode
}> = ({ title, caption, children }) => (
  <div>
    <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-zinc-900 dark:text-[#f5f5f7] mb-2">
      {title}
    </h2>
    <div className="rounded-[12px] bg-white dark:bg-white/[0.045] border border-black/[0.07] dark:border-white/[0.07] divide-y divide-black/[0.06] dark:divide-white/[0.06]">
      {children}
    </div>
    {caption && (
      <p className="mt-2 text-[11.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
        {caption}
      </p>
    )}
  </div>
)

const SettingsRow: React.FC<{
  label: string
  sublabel?: string
  children: React.ReactNode
}> = ({ label, sublabel, children }) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3">
    <div className="min-w-0">
      <div className="text-[13px] text-zinc-900 dark:text-[#f5f5f7]">{label}</div>
      {sublabel && (
        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{sublabel}</div>
      )}
    </div>
    <div className="shrink-0 flex items-center gap-2">{children}</div>
  </div>
)

/** macOS-style custom frosted popup picker (matches Image 4) */
const MacSelect: React.FC<{
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
  menuWidthClass?: string
}> = ({ value, options, onChange, menuWidthClass = 'w-56' }) => {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = options.find((o) => o.value === value) ?? options[0]

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-[7px] px-2.5 py-1 text-[13px] text-zinc-900 dark:text-[#f5f5f7] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
      >
        <span className="truncate max-w-[170px]">{current?.label ?? value}</span>
        <span className="inline-flex items-center justify-center w-[18px] h-[18px] rounded-[5px] bg-black/[0.08] dark:bg-white/[0.12] text-zinc-600 dark:text-zinc-200">
          <ChevronsUpDown className="w-3 h-3" />
        </span>
      </button>

      {open && (
        <div
          className={`macos-menu animate-popover-in absolute right-0 top-8 z-50 ${menuWidthClass} max-h-72 overflow-y-auto rounded-[11px] p-1.5 text-[13px]`}
        >
          {options.map((opt) => {
            const active = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] text-left transition-colors ${
                  active
                    ? 'bg-[#22C55E] text-white font-medium'
                    : 'text-zinc-800 dark:text-[#f5f5f7] hover:bg-black/[0.06] dark:hover:bg-white/[0.1]'
                }`}
              >
                <span className="w-3.5 shrink-0 flex items-center justify-center">
                  {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </span>
                <span className="truncate">{opt.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export const SettingsApp: React.FC = () => {
  const [tab, setTab] = useState<SettingsTab>('general')
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [license, setLicense] = useState<LicenseStatus | null>(null)
  const [highlightedSample, setHighlightedSample] = useState<string>('')
  const [activationMode, setActivationMode] = useState<'shortcut' | 'double-tap'>('shortcut')
  const [newApp, setNewApp] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [licenseInput, setLicenseInput] = useState('')
  const [licenseMsg, setLicenseMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [clearedMsg, setClearedMsg] = useState<string | null>(null)

  const isPremium = license ? license.effectiveTier === 'premium' : true
  const activeTabLabel = TAB_ITEMS.find((t) => t.id === tab)?.label ?? 'Settings'

  useEffect(() => {
    window.clipstack.getSettings().then((s) => {
      setSettings(s)
      applyAppTheme(s.theme)
      void applyCodeTheme(s.codeTheme)
    })
    window.clipstack.getLicenseStatus().then(setLicense)

    const unsubSettings = window.clipstack.onSettingsUpdated((s) => {
      setSettings(s)
      applyAppTheme(s.theme)
      void applyCodeTheme(s.codeTheme)
    })
    const unsubLicense = window.clipstack.onLicenseUpdated(setLicense)
    return () => {
      unsubSettings()
      unsubLicense()
    }
  }, [])

  useEffect(() => {
    let alive = true
    void highlightCodeAsync(SAMPLE_CODE, 'typescript').then((html) => {
      if (alive) setHighlightedSample(html)
    })
    return () => {
      alive = false
    }
  }, [settings.codeTheme])

  const patch = async (partial: Partial<AppSettings>) => {
    const next = await window.clipstack.updateSettings(partial)
    setSettings(next)
  }

  const addExcludedApp = () => {
    const trimmed = newApp.trim()
    if (!trimmed) return
    if (!settings.excludedApps.includes(trimmed)) {
      void patch({ excludedApps: [...settings.excludedApps, trimmed] })
    }
    setNewApp('')
  }

  const removeExcludedApp = (appName: string) => {
    void patch({ excludedApps: settings.excludedApps.filter((a) => a !== appName) })
  }

  const addExcludedUrl = () => {
    const trimmed = newUrl.trim()
    if (!trimmed) return
    if (!settings.excludedUrls.includes(trimmed)) {
      void patch({ excludedUrls: [...settings.excludedUrls, trimmed] })
    }
    setNewUrl('')
  }

  const removeExcludedUrl = (urlRule: string) => {
    void patch({ excludedUrls: settings.excludedUrls.filter((u) => u !== urlRule) })
  }

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLicenseMsg(null)
    const res = await window.clipstack.activateLicense(licenseInput)
    setLicense(res.status)
    if (res.ok) {
      setLicenseInput('')
      setLicenseMsg({ ok: true, text: 'Pebble Premium activated offline!' })
    } else {
      setLicenseMsg({ ok: false, text: res.error ?? 'Invalid key' })
    }
  }

  const handleDeactivate = async () => {
    const status = await window.clipstack.deactivateLicense()
    setLicense(status)
    setLicenseMsg({ ok: true, text: 'License deactivated on this device.' })
  }

  const handleClear = async (includePinned: boolean) => {
    await window.clipstack.clearHistory(includePinned)
    setClearedMsg(includePinned ? 'All history cleared.' : 'Unpinned history cleared.')
    setTimeout(() => setClearedMsg(null), 2500)
  }

  const fontSizeVal = typeof settings.fontSize === 'number' ? settings.fontSize : 2
  const fontSizePercent = (fontSizeVal / 4) * 100
  const maxLimit = license?.maxHistoryLimit ?? 200
  const clampedHistory = Math.min(settings.historyLimit, maxLimit)
  const historyPercent = ((clampedHistory - 10) / Math.max(1, maxLimit - 10)) * 100

  return (
    <div className="h-screen w-screen bg-transparent p-0 overflow-hidden">
      <div className="h-full w-full flex flex-col rounded-[14px] overflow-hidden bg-[#f2f2f7] dark:bg-[#1c1c1e] text-zinc-900 dark:text-[#f5f5f7] border border-black/[0.12] dark:border-white/[0.13] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
        {/* Top macOS Preferences Titlebar + Icon Toolbar */}
        <header className="shrink-0 bg-white/75 dark:bg-[#232325]/95 border-b border-black/[0.08] dark:border-white/[0.08]">
          {/* Title Row (Draggable) */}
          <div className="app-drag relative h-9 flex items-center justify-center px-4">
            <div className="app-no-drag absolute left-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.close()}
                title="Close Settings"
                aria-label="Close Settings"
                className="group w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 flex items-center justify-center transition-all"
              >
                <X className="w-2 h-2 text-[#4d0000] opacity-0 group-hover:opacity-100 stroke-[3]" />
              </button>
              <span className="w-3 h-3 rounded-full bg-black/[0.12] dark:bg-white/[0.15]" />
              <span className="w-3 h-3 rounded-full bg-black/[0.12] dark:bg-white/[0.15]" />
            </div>

            <span className="text-[13px] font-semibold tracking-[-0.01em] text-zinc-800 dark:text-[#e5e5ea]">
              {activeTabLabel}
            </span>
          </div>

          {/* Horizontal Icon Toolbar */}
          <nav
            aria-label="Settings sections"
            className="app-no-drag flex items-center justify-center gap-1 px-3 pb-2.5 pt-0.5"
          >
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 min-w-[66px] px-2.5 py-1.5 rounded-[10px] border transition-colors duration-150 ${
                    active
                      ? 'bg-black/[0.06] dark:bg-white/[0.07] border-black/[0.09] dark:border-white/[0.12] text-[#16A34A] dark:text-[#4ADE80]'
                      : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-black/[0.035] dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-[20px] h-[20px] stroke-[1.75]" />
                  <span className="text-[11px] font-medium leading-none">{item.label}</span>
                </button>
              )
            })}
          </nav>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* GENERAL TAB */}
          {tab === 'general' && (
            <>
              <SettingsGroup
                title="Startup"
                caption="Launch Pebble automatically in the system tray when you sign in to Windows."
              >
                <SettingsRow label="Start with Windows">
                  <MacSwitch
                    checked={settings.startWithWindows}
                    onChange={(v) => void patch({ startWithWindows: v })}
                    ariaLabel="Start with Windows"
                  />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup
                title="Code Detection"
                caption="Adds detected code snippets to the Code column."
              >
                <SettingsRow label="Auto-detect programming languages">
                  <MacSwitch
                    checked={settings.codeDetection}
                    disabled={!isPremium}
                    onChange={(v) => void patch({ codeDetection: v })}
                    ariaLabel="Auto-detect programming languages"
                  />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup
                title="Link Cleaning"
                caption="Automatically strips tracking parameters (fbclid, utm_, gclid...) from copied links."
              >
                <SettingsRow label="Remove tracking parameters">
                  <MacSwitch
                    checked={settings.linkCleaning}
                    onChange={(v) => void patch({ linkCleaning: v })}
                    ariaLabel="Remove tracking parameters"
                  />
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* APPEARANCE TAB */}
          {tab === 'appearance' && (
            <>
              <SettingsGroup title="App Window">
                <SettingsRow label="Theme">
                  <div className="inline-flex items-center rounded-[8px] bg-black/[0.07] dark:bg-white/[0.08] p-0.5 text-[12px] font-medium">
                    {(['dark', 'light', 'system'] as const).map((mode) => {
                      const active = settings.theme === mode
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => void patch({ theme: mode })}
                          className={`px-3 py-1 rounded-[6px] capitalize transition-colors ${
                            active
                              ? 'bg-[#22C55E] text-white shadow-sm'
                              : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                          }`}
                        >
                          {mode}
                        </button>
                      )
                    })}
                  </div>
                </SettingsRow>

                <SettingsRow label="Font size">
                  <div className="w-56 flex flex-col gap-1.5">
                    <input
                      type="range"
                      min={0}
                      max={4}
                      step={1}
                      value={fontSizeVal}
                      onChange={(e) => void patch({ fontSize: Number(e.target.value) })}
                      aria-label="Font size"
                      className="macos-slider w-full"
                      style={{
                        background: `linear-gradient(to right, #22C55E 0%, #22C55E ${fontSizePercent}%, rgba(120,120,128,0.32) ${fontSizePercent}%, rgba(120,120,128,0.32) 100%)`
                      }}
                    />
                    <div className="flex items-center justify-between px-1">
                      {[0, 1, 2, 3, 4].map((tick) => (
                        <span
                          key={tick}
                          className="w-[3px] h-[3px] rounded-full bg-zinc-400/60 dark:bg-white/25"
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 -mt-0.5">
                      <span>Small</span>
                      <span>Large</span>
                    </div>
                  </div>
                </SettingsRow>

                <SettingsRow label="Liquid Glass">
                  <MacSwitch
                    checked={settings.liquidGlass}
                    onChange={(v) => void patch({ liquidGlass: v })}
                    ariaLabel="Liquid Glass"
                  />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup title="Code Preview">
                <SettingsRow label="Code color theme">
                  <MacSelect
                    value={settings.codeTheme}
                    options={CODE_THEMES.map((t) => ({ value: t.id, label: t.name }))}
                    onChange={(val) => void patch({ codeTheme: val })}
                  />
                </SettingsRow>

                <div className="p-3.5">
                  <div className="clipstack-code rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-zinc-100/80 dark:bg-black/25 px-3.5 py-3">
                    <pre className="text-[12.5px] leading-relaxed overflow-x-auto">
                      <code
                        className="hljs language-typescript"
                        dangerouslySetInnerHTML={{
                          __html: highlightedSample || SAMPLE_CODE
                        }}
                      />
                    </pre>
                  </div>
                </div>
              </SettingsGroup>
            </>
          )}

          {/* COLORS TAB */}
          {tab === 'colors' && (
            <>
              <SettingsGroup
                title="Color Format"
                caption="Preferred format when copying detected colors. Right-click any color in Pebble to convert across 20+ formats."
              >
                <SettingsRow label="Default copy format">
                  <MacSelect
                    value={settings.defaultColorFormat}
                    options={COLOR_FORMATS.map((f) => ({ value: f.id, label: f.label }))}
                    onChange={(val) =>
                      void patch({ defaultColorFormat: val as AppSettings['defaultColorFormat'] })
                    }
                    menuWidthClass="w-36"
                  />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup title="Live Color Formats">
                <div className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-[10px] bg-[#22C55E] border border-white/20 shadow-inner shrink-0" />
                  <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 flex-1 text-[12px]">
                    {COLOR_FORMATS.map((fmt) => (
                      <div key={fmt.id} className="flex items-center justify-between gap-2">
                        <span className="text-zinc-500 dark:text-zinc-400">{fmt.label}</span>
                        <span
                          className={`font-mono ${
                            settings.defaultColorFormat === fmt.id
                              ? 'text-[#16A34A] dark:text-[#4ADE80] font-semibold'
                              : 'text-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {fmt.sample}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </SettingsGroup>
            </>
          )}

          {/* HISTORY TAB */}
          {tab === 'history' && (
            <>
              <SettingsGroup
                title="Retention"
                caption="Pinned items are never auto-deleted. Free: up to 50 items · Premium/Trial: up to 200 items."
              >
                <SettingsRow label="History limit">
                  <div className="flex items-center gap-3 w-64">
                    <input
                      type="range"
                      min={10}
                      max={maxLimit}
                      step={10}
                      value={clampedHistory}
                      onChange={(e) => void patch({ historyLimit: Number(e.target.value) })}
                      aria-label="History limit"
                      className="macos-slider flex-1"
                      style={{
                        background: `linear-gradient(to right, #22C55E 0%, #22C55E ${historyPercent}%, rgba(120,120,128,0.32) ${historyPercent}%, rgba(120,120,128,0.32) 100%)`
                      }}
                    />
                    <span className="w-16 text-right font-mono text-[12px] font-medium text-[#16A34A] dark:text-[#4ADE80]">
                      {clampedHistory} items
                    </span>
                  </div>
                </SettingsRow>
                <SettingsRow label="Pause clipboard recording">
                  <MacSwitch
                    checked={settings.paused}
                    onChange={(v) => void patch({ paused: v })}
                    ariaLabel="Pause clipboard recording"
                  />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup
                title="Manage History"
                caption={clearedMsg ?? 'Cleared items are permanently removed from the local SQLite database.'}
              >
                <SettingsRow label="Clear unpinned items">
                  <button
                    type="button"
                    onClick={() => void handleClear(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.11] dark:hover:bg-white/[0.14] text-zinc-800 dark:text-zinc-100 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear unpinned
                  </button>
                </SettingsRow>
                <SettingsRow label="Clear all history (including pinned)">
                  <button
                    type="button"
                    onClick={() => void handleClear(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[12px] font-medium bg-red-500/15 hover:bg-red-500/25 text-red-600 dark:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear all
                  </button>
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* SHORTCUTS TAB */}
          {tab === 'shortcuts' && (
            <>
              <SettingsGroup
                title="Quick access"
                caption={
                  activationMode === 'shortcut'
                    ? 'Press this shortcut anywhere to open Pebble near your cursor.'
                    : 'Use a global shortcut on Windows for instant, conflict-free activation.'
                }
              >
                <SettingsRow label="Activation method">
                  <div className="inline-flex items-center rounded-[8px] bg-black/[0.07] dark:bg-white/[0.08] p-0.5 text-[12.5px] font-medium">
                    <button
                      type="button"
                      onClick={() => setActivationMode('double-tap')}
                      className={`px-3 py-1 rounded-[6px] transition-colors ${
                        activationMode === 'double-tap'
                          ? 'bg-[#22C55E] text-white shadow-sm'
                          : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      Double tap
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivationMode('shortcut')}
                      className={`px-3 py-1 rounded-[6px] transition-colors ${
                        activationMode === 'shortcut'
                          ? 'bg-[#22C55E] text-white shadow-sm'
                          : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      Shortcut
                    </button>
                  </div>
                </SettingsRow>

                <SettingsRow label={activationMode === 'shortcut' ? 'Global shortcut' : 'Fallback shortcut'}>
                  <MacSelect
                    value={settings.hotkey}
                    options={HOTKEY_PRESETS}
                    onChange={(val) => void patch({ hotkey: val })}
                    menuWidthClass="w-48"
                  />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup title="Keyboard Shortcuts">
                {[
                  ['Switch columns', '← / → or Ctrl + 1–7'],
                  ['Navigate items', '↑ / ↓'],
                  ['Copy selected item', 'Enter'],
                  ['Instant item preview', 'Alt + Hover'],
                  ['Dismiss panel', 'Esc']
                ].map(([action, keys]) => (
                  <SettingsRow key={action} label={action}>
                    <span className="px-2 py-0.5 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] font-mono text-[11.5px] text-zinc-700 dark:text-zinc-200">
                      {keys}
                    </span>
                  </SettingsRow>
                ))}
              </SettingsGroup>
            </>
          )}

          {/* EXCLUSIONS TAB */}
          {tab === 'exclusions' && (
            <>
              <SettingsGroup
                title="Privacy"
                caption="Prevents content from password managers and adult websites from appearing in clipboard history. API keys, JWTs, and private keys are always excluded automatically."
              >
                <SettingsRow label="Filter adult content">
                  <MacSwitch
                    checked={settings.filterAdultContent}
                    onChange={(v) => void patch({ filterAdultContent: v })}
                    ariaLabel="Filter adult content"
                  />
                </SettingsRow>
                <SettingsRow label="Password exclusion">
                  <MacSwitch
                    checked={settings.passwordExclusion}
                    disabled={!isPremium}
                    onChange={(v) => void patch({ passwordExclusion: v })}
                    ariaLabel="Password exclusion"
                  />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup title="Excluded Applications">
                <div className="p-3.5 space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newApp}
                      onChange={(e) => setNewApp(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addExcludedApp()}
                      placeholder="e.g. 1Password, KeePassXC, Signal"
                      disabled={!isPremium}
                      className="flex-1 px-3 py-1.5 rounded-[8px] text-[12.5px] bg-black/[0.04] dark:bg-black/25 border border-black/[0.08] dark:border-white/[0.09] focus:outline-none focus:border-[#22C55E] disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={addExcludedApp}
                      disabled={!isPremium}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-[12px] font-medium bg-[#22C55E] text-white hover:brightness-110 disabled:opacity-50 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {settings.excludedApps.map((appName) => (
                      <span
                        key={appName}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[12px] bg-black/[0.06] dark:bg-white/[0.08] text-zinc-800 dark:text-zinc-200"
                      >
                        {appName}
                        <button
                          type="button"
                          onClick={() => removeExcludedApp(appName)}
                          className="text-zinc-400 hover:text-red-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </SettingsGroup>

              <SettingsGroup title="Excluded URLs / Domains">
                <div className="p-3.5 space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addExcludedUrl()}
                      placeholder="e.g. bank.example.com or *internal*"
                      disabled={!isPremium}
                      className="flex-1 px-3 py-1.5 rounded-[8px] text-[12.5px] bg-black/[0.04] dark:bg-black/25 border border-black/[0.08] dark:border-white/[0.09] focus:outline-none focus:border-[#22C55E] disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={addExcludedUrl}
                      disabled={!isPremium}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-[12px] font-medium bg-[#22C55E] text-white hover:brightness-110 disabled:opacity-50 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  </div>
                  {settings.excludedUrls.length === 0 ? (
                    <p className="text-[11.5px] text-zinc-400">No excluded URLs configured.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {settings.excludedUrls.map((rule) => (
                        <span
                          key={rule}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[12px] font-mono bg-black/[0.06] dark:bg-white/[0.08] text-zinc-800 dark:text-zinc-200"
                        >
                          {rule}
                          <button
                            type="button"
                            onClick={() => removeExcludedUrl(rule)}
                            className="text-zinc-400 hover:text-red-400"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </SettingsGroup>
            </>
          )}

          {/* LICENSE TAB */}
          {tab === 'license' && (
            <>
              <SettingsGroup
                title="Plan Status"
                caption="Pebble verifies license keys 100% offline. No account, no cloud check."
              >
                <SettingsRow
                  label={
                    license?.tier === 'premium'
                      ? 'Pebble Premium'
                      : license?.tier === 'trial'
                        ? `30-Day Full Trial (${license.trialDaysRemaining}d left)`
                        : 'Pebble Free'
                  }
                  sublabel={
                    license?.tier === 'premium'
                      ? `Activated key: ${license.licenseKey}`
                      : `Max history: ${license?.maxHistoryLimit ?? 200} items`
                  }
                >
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#22C55E] text-white font-medium">
                    {license?.effectiveTier === 'premium' ? 'All Features' : 'Free Tier'}
                  </span>
                </SettingsRow>

                {license?.tier === 'premium' ? (
                  <SettingsRow label="Manage license on this device">
                    <button
                      type="button"
                      onClick={() => void handleDeactivate()}
                      className="px-3 py-1.5 rounded-[7px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.11] dark:hover:bg-white/[0.14] transition-colors"
                    >
                      Deactivate Key
                    </button>
                  </SettingsRow>
                ) : (
                  <form onSubmit={handleActivate} className="p-3.5 space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={licenseInput}
                          onChange={(e) => setLicenseInput(e.target.value)}
                          placeholder="CLIP-XXXX-XXXX-XXXX-XXXX"
                          className="w-full pl-8 pr-3 py-1.5 rounded-[8px] text-[12px] font-mono uppercase bg-black/[0.04] dark:bg-black/25 border border-black/[0.08] dark:border-white/[0.09] focus:outline-none focus:border-[#22C55E]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-[8px] text-[12px] font-medium bg-[#22C55E] text-white hover:brightness-110 transition-all"
                      >
                        Activate
                      </button>
                    </div>
                    {licenseMsg && (
                      <p className={`text-[11.5px] ${licenseMsg.ok ? 'text-emerald-500' : 'text-red-500'}`}>
                        {licenseMsg.text}
                      </p>
                    )}
                  </form>
                )}
              </SettingsGroup>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
