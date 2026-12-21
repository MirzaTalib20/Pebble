import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Fuse from 'fuse.js'
import {
  Check,
  ChevronRight,
  Columns3,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Moon,
  MoreHorizontal,
  PanelLeft,
  PauseCircle,
  Pin,
  PlayCircle,
  Power,
  Search,
  Settings,
  Sun,
  Trash2,
  X
} from 'lucide-react'
import { DEFAULT_SETTINGS } from '@shared/constants'
import type { AppSettings, ClipboardItem, LicenseStatus } from '@shared/types'
import { CompactRow } from './components/CompactRow'
import { ContextMenu } from './components/ContextMenu'
import { PreviewOverlay } from './components/PreviewOverlay'
import { applyAppTheme, applyCodeTheme } from './utils/format'

type BoardColumnId = 'history' | 'text' | 'code' | 'links' | 'files' | 'media' | 'colors'

const BOARD_COLUMNS: Array<{
  id: BoardColumnId
  label: string
  hasPins: boolean
  hasViewToggle: boolean
}> = [
  { id: 'history', label: 'History', hasPins: false, hasViewToggle: false },
  { id: 'text', label: 'Text', hasPins: true, hasViewToggle: false },
  { id: 'code', label: 'Code', hasPins: true, hasViewToggle: false },
  { id: 'links', label: 'Links', hasPins: true, hasViewToggle: false },
  { id: 'files', label: 'Files', hasPins: true, hasViewToggle: true },
  { id: 'media', label: 'Media', hasPins: true, hasViewToggle: true },
  { id: 'colors', label: 'Colors', hasPins: true, hasViewToggle: true }
]

export const App: React.FC = () => {
  const [items, setItems] = useState<ClipboardItem[]>([])
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [license, setLicense] = useState<LicenseStatus | null>(null)
  const [query, setQuery] = useState('')
  const [activeColIndex, setActiveColIndex] = useState(0)
  const [selectedRowByCol, setSelectedRowByCol] = useState<Record<BoardColumnId, number>>({
    history: 0,
    text: 0,
    code: 0,
    links: 0,
    files: 0,
    media: 0,
    colors: 0
  })
  // Media is Grid view by default; Files & Colors are List view by default (matches reference)
  const [colGridMode, setColGridMode] = useState<Record<BoardColumnId, boolean>>({
    history: false,
    text: false,
    code: false,
    links: false,
    files: false,
    media: true,
    colors: false
  })
  const [hoveredItem, setHoveredItem] = useState<ClipboardItem | null>(null)
  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null)
  const [hoverPreviewReady, setHoverPreviewReady] = useState(false)
  const [altHeld, setAltHeld] = useState(false)
  const hoverTimerRef = useRef<number | null>(null)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [columnsExpanded, setColumnsExpanded] = useState(false)
  const [visibleCols, setVisibleCols] = useState<Record<BoardColumnId, boolean>>(() => {
    const defaults: Record<BoardColumnId, boolean> = {
      history: true,
      text: true,
      code: true,
      links: true,
      files: true,
      media: true,
      colors: true
    }
    try {
      const raw = localStorage.getItem('pebble-visible-cols')
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<BoardColumnId, boolean>>
        const merged = { ...defaults, ...parsed }
        if (Object.values(merged).some(Boolean)) return merged
      }
    } catch {
      // Ignore storage errors
    }
    return defaults
  })
  const [isMaximized, setIsMaximized] = useState(false)
  const [isPinnedWindow, setIsPinnedWindow] = useState(false)
  const [windowWidth, setWindowWidth] = useState(() => window.innerWidth)
  const [notice, setNotice] = useState<string | null>(null)
  const [contextMenu, setContextMenu] = useState<{
    item: ClipboardItem
    x: number
    y: number
  } | null>(null)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const colRefs = useRef<Record<string, HTMLElement | null>>({})

  const isPremium = license ? license.effectiveTier === 'premium' : true
  const visibleColumns = useMemo(
    () => BOARD_COLUMNS.filter((c) => visibleCols[c.id]),
    [visibleCols]
  )
  const safeActiveColIndex = Math.min(activeColIndex, Math.max(0, visibleColumns.length - 1))
  const activeColId = visibleColumns[safeActiveColIndex]?.id ?? 'history'
  const isCompactMode = windowWidth < 640
  const hiddenCount = BOARD_COLUMNS.length - visibleColumns.length
  const isAllGrid = colGridMode.files && colGridMode.media && colGridMode.colors

  useEffect(() => {
    try {
      localStorage.setItem('pebble-visible-cols', JSON.stringify(visibleCols))
    } catch {
      // Ignore storage errors
    }
  }, [visibleCols])

  const toggleColumnVisibility = (id: BoardColumnId) => {
    setVisibleCols((prev) => {
      const currentlyOn = prev[id]
      const onCount = Object.values(prev).filter(Boolean).length
      // Keep at least one column visible
      if (currentlyOn && onCount <= 1) return prev
      return { ...prev, [id]: !currentlyOn }
    })
  }

  const showOnlyColumn = (id: BoardColumnId) => {
    setVisibleCols({
      history: id === 'history',
      text: id === 'text',
      code: id === 'code',
      links: id === 'links',
      files: id === 'files',
      media: id === 'media',
      colors: id === 'colors'
    })
    setActiveColIndex(0)
    setMoreMenuOpen(false)
    setColumnsExpanded(false)
  }

  const showAllColumns = () => {
    setVisibleCols({
      history: true,
      text: true,
      code: true,
      links: true,
      files: true,
      media: true,
      colors: true
    })
  }
  const isDarkTheme =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const displayHotkey = settings.hotkey.replace('CommandOrControl', 'Ctrl')

  // Track window width for seamless compact / 3-col / 7-col responsiveness
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    applyAppTheme(DEFAULT_SETTINGS.theme)
    window.clipstack.getItems().then(setItems)
    window.clipstack.getSettings().then((s) => {
      setSettings(s)
      applyAppTheme(s.theme)
      void applyCodeTheme(s.codeTheme)
    })
    window.clipstack.getLicenseStatus().then(setLicense)

    const unsubItems = window.clipstack.onItemsUpdated(setItems)
    const unsubSettings = window.clipstack.onSettingsUpdated((s) => {
      setSettings(s)
      applyAppTheme(s.theme)
      void applyCodeTheme(s.codeTheme)
    })
    const unsubLicense = window.clipstack.onLicenseUpdated(setLicense)
    const unsubMax = window.clipstack.onMaximizeChanged(setIsMaximized)
    const unsubShown = window.clipstack.onPanelShown(() => {
      setQuery('')
      setContextMenu(null)
      setMoreMenuOpen(false)
      setColumnsExpanded(false)
      setAltHeld(false)
      setHoveredItem(null)
      setHoveredRect(null)
      setHoverPreviewReady(false)
      setTimeout(() => searchInputRef.current?.focus(), 30)
    })

    return () => {
      unsubItems()
      unsubSettings()
      unsubLicense()
      unsubMax()
      unsubShown()
    }
  }, [])

  // Track Alt key for Alt+Hover preview popover
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(true)
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setAltHeld(false)
    }
    const onBlur = () => setAltHeld(false)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  // Close menu on outside click
  useEffect(() => {
    if (!moreMenuOpen) return
    const close = () => {
      setMoreMenuOpen(false)
      setColumnsExpanded(false)
    }
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [moreMenuOpen])

  // Fuzzy search across all items
  const fuse = useMemo(() => {
    return new Fuse(items, {
      keys: [
        { name: 'text', weight: 0.45 },
        { name: 'linkTitle', weight: 0.2 },
        { name: 'linkUrl', weight: 0.15 },
        { name: 'codeLanguage', weight: 0.1 },
        { name: 'colorHex', weight: 0.1 },
        { name: 'colorOriginal', weight: 0.1 },
        { name: 'sourceApp', weight: 0.1 },
        { name: 'fileMeta.name', weight: 0.25 }
      ],
      threshold: 0.38,
      ignoreLocation: true
    })
  }, [items])

  const filteredItems = useMemo(() => {
    const trimmed = query.trim()
    return trimmed ? fuse.search(trimmed).map((r) => r.item) : items
  }, [fuse, items, query])

  // Bucket into the 7 columns: History | Text | Code | Links | Files | Media | Colors
  const itemsByCol = useMemo(() => {
    const buckets: Record<BoardColumnId, ClipboardItem[]> = {
      history: [...filteredItems].sort((a, b) => b.updatedAt - a.updatedAt),
      text: [],
      code: [],
      links: [],
      files: [],
      media: [],
      colors: []
    }
    for (const item of filteredItems) {
      if (item.column === 'text') {
        buckets.text.push(item)
      } else if (item.column === 'code') {
        if (isPremium) buckets.code.push(item)
        else buckets.text.push(item)
      } else if (item.column === 'links') {
        buckets.links.push(item)
      } else if (item.column === 'files') {
        buckets.files.push(item)
      } else if (item.column === 'media') {
        if (isPremium) buckets.media.push(item)
        else buckets.files.push(item)
      } else if (item.column === 'colors') {
        buckets.colors.push(item)
      }
    }
    return buckets
  }, [filteredItems, isPremium])

  const showTempNotice = useCallback((msg: string) => {
    setNotice(msg)
    setTimeout(() => setNotice(null), 2400)
  }, [])

  const handleCopy = useCallback((item: ClipboardItem) => {
    void window.clipstack.copyItem(item.id)
  }, [])

  const handleCopyPlainText = useCallback((item: ClipboardItem) => {
    void window.clipstack.copyItem(item.id, { plainText: true })
  }, [])

  const handleCopyCustomText = useCallback((item: ClipboardItem, customText: string) => {
    void window.clipstack.copyItem(item.id, { customText })
  }, [])

  const handleTogglePin = useCallback(
    async (item: ClipboardItem) => {
      const res = await window.clipstack.togglePin(item.id)
      if (!res.ok && res.error) showTempNotice(res.error)
    },
    [showTempNotice]
  )

  const handleHoverChange = useCallback(
    (item: ClipboardItem | null, rect?: DOMRect | null) => {
      if (hoverTimerRef.current) {
        window.clearTimeout(hoverTimerRef.current)
        hoverTimerRef.current = null
      }
      if (!item) {
        setHoveredItem(null)
        setHoveredRect(null)
        setHoverPreviewReady(false)
        return
      }
      setHoveredItem(item)
      setHoveredRect(rect ?? null)
      setHoverPreviewReady(false)
      // Smooth CopyHaste-style hover-intent delay (instant when holding Alt)
      hoverTimerRef.current = window.setTimeout(() => {
        setHoverPreviewReady(true)
      }, 260)
    },
    []
  )

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current)
    }
  }, [])

  const handleDelete = useCallback((item: ClipboardItem) => {
    void window.clipstack.deleteItem(item.id)
  }, [])

  const toggleAllViews = (grid: boolean) => {
    setColGridMode((prev) => ({
      ...prev,
      files: grid,
      media: grid,
      colors: grid
    }))
  }

  const toggleThemeQuick = () => {
    const nextTheme = isDarkTheme ? 'light' : 'dark'
    applyAppTheme(nextTheme)
    setSettings((prev) => ({ ...prev, theme: nextTheme }))
    void window.clipstack.updateSettings({
      theme: nextTheme,
      codeTheme: nextTheme === 'dark' ? 'github-dark' : 'github'
    })
  }

  // Keyboard navigation: Left/Right switches columns, Up/Down moves items, Enter copies, Esc closes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (contextMenu) {
          setContextMenu(null)
        } else if (moreMenuOpen) {
          setMoreMenuOpen(false)
          setColumnsExpanded(false)
        } else {
          void window.clipstack.hidePanel()
        }
        return
      }

      if (e.ctrlKey && !e.shiftKey && !e.altKey) {
        const num = parseInt(e.key, 10)
        if (num >= 1 && num <= visibleColumns.length) {
          e.preventDefault()
          const targetIdx = num - 1
          setActiveColIndex(targetIdx)
          const colEl = colRefs.current[visibleColumns[targetIdx].id]
          colEl?.scrollIntoView({ behavior: 'smooth', inline: 'nearest' })
          return
        }
      }

      const inSearch = document.activeElement === searchInputRef.current
      const searchHasText = query.length > 0

      if (e.key === 'ArrowRight' && (!inSearch || !searchHasText)) {
        e.preventDefault()
        setActiveColIndex((prev) => {
          const next = Math.min(visibleColumns.length - 1, prev + 1)
          colRefs.current[visibleColumns[next]?.id]?.scrollIntoView({
            behavior: 'smooth',
            inline: 'nearest'
          })
          return next
        })
        return
      }

      if (e.key === 'ArrowLeft' && (!inSearch || !searchHasText)) {
        e.preventDefault()
        setActiveColIndex((prev) => {
          const next = Math.max(0, prev - 1)
          colRefs.current[visibleColumns[next]?.id]?.scrollIntoView({
            behavior: 'smooth',
            inline: 'nearest'
          })
          return next
        })
        return
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const list = itemsByCol[activeColId]
        if (list.length === 0) return
        const step = colGridMode[activeColId] ? 3 : 1
        setSelectedRowByCol((prev) => {
          const cur = prev[activeColId] ?? 0
          const next =
            e.key === 'ArrowDown'
              ? Math.min(list.length - 1, cur + step)
              : Math.max(0, cur - step)
          return { ...prev, [activeColId]: next }
        })
        return
      }

      if (e.key === 'Enter') {
        e.preventDefault()
        const list = itemsByCol[activeColId]
        const idx = Math.min(selectedRowByCol[activeColId] ?? 0, Math.max(0, list.length - 1))
        const target = list[idx]
        if (target) handleCopy(target)
        return
      }

      if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        e.key.length === 1 &&
        document.activeElement !== searchInputRef.current
      ) {
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeColId, colGridMode, contextMenu, handleCopy, itemsByCol, moreMenuOpen, query.length, selectedRowByCol, visibleColumns])

  return (
    <div className="h-screen w-screen bg-transparent overflow-hidden">
      <div
        className={`glass-panel h-full w-full flex flex-col overflow-hidden ${
          isMaximized ? 'rounded-none' : 'rounded-[18px]'
        }`}
      >
        {/* Top 56px Search & Drag Bar (drag anywhere outside the input/buttons; double-click to maximize) */}
        <div
          onDoubleClick={() => void window.clipstack.toggleMaximizePanel()}
          className="app-drag relative z-30 h-[56px] shrink-0 flex items-center gap-3 px-5 mt-[3px] border-b border-black/[0.07] dark:border-white/[0.09] cursor-grab active:cursor-grabbing"
        >
          <Search className="w-[19px] h-[19px] text-zinc-500 dark:text-white/55 shrink-0 pointer-events-none" />

          <div className="flex items-center flex-1 min-w-0">
            <input
              ref={searchInputRef}
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search clipboard history"
              className="app-no-drag w-full max-w-[280px] bg-transparent text-[20px] font-normal tracking-[-0.01em] leading-none text-zinc-900 dark:text-white placeholder:text-zinc-500/80 dark:placeholder:text-white/45 focus:outline-none cursor-text"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  searchInputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="app-no-drag p-1 rounded-full text-zinc-500 hover:text-zinc-900 dark:text-white/55 dark:hover:text-white transition-colors duration-150"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {settings.paused && (
            <span className="app-no-drag inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[11px] font-medium">
              <PauseCircle className="w-3.5 h-3.5" />
              Paused
            </span>
          )}

          {/* Right Control: Unified Menu */}
          <div className="app-no-drag flex items-center gap-2 shrink-0">
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen((v) => {
                    if (v) setColumnsExpanded(false)
                    return !v
                  })
                }}
                title="Options"
                aria-label="Options"
                aria-expanded={moreMenuOpen}
                className={`relative w-7 h-7 rounded-full border flex items-center justify-center transition-colors duration-150 ${
                  moreMenuOpen || isPinnedWindow || hiddenCount > 0
                    ? 'border-green-500/45 bg-green-500/12 text-green-600 dark:text-[#4ade80]'
                    : 'border-black/15 dark:border-white/25 hover:border-black/30 dark:hover:border-white/50 hover:bg-black/[0.05] dark:hover:bg-white/10 text-zinc-600 dark:text-white/80 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <MoreHorizontal className="w-4 h-4" />
                {(isPinnedWindow || hiddenCount > 0) && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-500 ring-2 ring-white dark:ring-zinc-900" />
                )}
              </button>

              {moreMenuOpen && (
                <div className="app-no-drag glass-popover animate-popover-in absolute right-0 top-9 z-50 w-60 rounded-[14px] p-1.5 text-[12.5px] text-zinc-800 dark:text-white">
                  {/* View Mode: List | Grid */}
                  <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                    <span className="text-[12px] text-zinc-500 dark:text-white/60">View</span>
                    <div
                      role="group"
                      aria-label="View mode"
                      className="inline-flex items-center rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-black/[0.04] dark:bg-white/[0.07] p-0.5 text-[11.5px] font-medium"
                    >
                      <button
                        type="button"
                        onClick={() => toggleAllViews(false)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-all duration-150 ${
                          !isAllGrid
                            ? 'bg-white dark:bg-white/15 text-zinc-900 dark:text-white shadow-sm'
                            : 'text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        <List className="w-3 h-3" />
                        <span>List</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAllViews(true)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-all duration-150 ${
                          isAllGrid
                            ? 'bg-white dark:bg-white/15 text-zinc-900 dark:text-white shadow-sm'
                            : 'text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="w-3 h-3" />
                        <span>Grid</span>
                      </button>
                    </div>
                  </div>

                  {/* Columns Expandable Section */}
                  <button
                    type="button"
                    onClick={() => setColumnsExpanded((v) => !v)}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-black/[0.06] dark:hover:bg-white/10 text-left transition-colors duration-150"
                  >
                    <Columns3 className="w-4 h-4 text-zinc-500 dark:text-white/65" />
                    <span className="flex-1">Columns</span>
                    <span className="tabular-nums text-[11px] text-zinc-400 dark:text-white/45">
                      {visibleColumns.length}/{BOARD_COLUMNS.length}
                    </span>
                    <ChevronRight
                      className={`w-3.5 h-3.5 text-zinc-400 dark:text-white/45 transition-transform duration-150 ${
                        columnsExpanded ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {columnsExpanded && (
                    <div className="my-1 mx-1 rounded-[10px] bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.06] p-1">
                      {hiddenCount > 0 && (
                        <div className="flex justify-end px-1.5 pb-1">
                          <button
                            type="button"
                            onClick={showAllColumns}
                            className="text-[11px] font-medium text-green-600 dark:text-[#4ade80] hover:underline"
                          >
                            Show all
                          </button>
                        </div>
                      )}
                      {BOARD_COLUMNS.map((col) => {
                        const shown = visibleCols[col.id]
                        const isOnly = shown && visibleColumns.length === 1
                        return (
                          <div
                            key={col.id}
                            className="group flex items-center justify-between gap-1 rounded-[7px] px-1.5 py-1 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => toggleColumnVisibility(col.id)}
                              disabled={isOnly}
                              className="flex items-center gap-2 flex-1 min-w-0 text-left disabled:opacity-60"
                            >
                              <span
                                className={`w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border transition-colors ${
                                  shown
                                    ? 'bg-green-500 border-green-500 text-white'
                                    : 'border-zinc-300 dark:border-white/25 bg-transparent'
                                }`}
                              >
                                {shown && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                              <span className={shown ? 'font-medium' : 'text-zinc-400 dark:text-white/45'}>
                                {col.label}
                              </span>
                              {shown ? (
                                <Eye className="w-3 h-3 text-zinc-400 dark:text-white/35 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                              ) : (
                                <EyeOff className="w-3 h-3 text-zinc-400 dark:text-white/35 ml-auto" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => showOnlyColumn(col.id)}
                              title={`Show only ${col.label}`}
                              className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-white/55 hover:bg-green-500/15 hover:text-green-600 dark:hover:text-[#4ade80] opacity-0 group-hover:opacity-100 transition-all"
                            >
                              Only
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Theme Toggle */}
                  <button
                    type="button"
                    onClick={toggleThemeQuick}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-black/[0.06] dark:hover:bg-white/10 text-left transition-colors duration-150"
                  >
                    {isDarkTheme ? (
                      <Sun className="w-4 h-4 text-zinc-500 dark:text-white/65" />
                    ) : (
                      <Moon className="w-4 h-4 text-zinc-500 dark:text-white/65" />
                    )}
                    <span className="flex-1">{isDarkTheme ? 'Light mode' : 'Dark mode'}</span>
                  </button>

                  {/* Pin Window Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isPinnedWindow
                      setIsPinnedWindow(next)
                      void window.clipstack.setPanelPinned(next)
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-black/[0.06] dark:hover:bg-white/10 text-left transition-colors duration-150"
                  >
                    <Pin
                      className={`w-4 h-4 ${
                        isPinnedWindow
                          ? 'text-green-500 dark:text-[#4ade80] fill-current'
                          : 'text-zinc-500 dark:text-white/65'
                      }`}
                    />
                    <span className="flex-1">{isPinnedWindow ? 'Unpin window' : 'Pin window'}</span>
                    {isPinnedWindow && (
                      <span className="text-[10.5px] font-medium text-green-600 dark:text-[#4ade80]">
                        On
                      </span>
                    )}
                  </button>

                  <div className="my-1 border-t border-black/[0.08] dark:border-white/10" />

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false)
                      setColumnsExpanded(false)
                      void window.clipstack.openSettings()
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-black/[0.06] dark:hover:bg-white/10 text-left transition-colors duration-150"
                  >
                    <Settings className="w-4 h-4 text-zinc-500 dark:text-white/65" />
                    <span className="flex-1">Settings</span>
                    <span className="font-mono text-[10.5px] text-zinc-400 dark:text-white/40">
                      {displayHotkey}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false)
                      setColumnsExpanded(false)
                      void window.clipstack.togglePause()
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-black/[0.06] dark:hover:bg-white/10 text-left transition-colors duration-150"
                  >
                    {settings.paused ? (
                      <>
                        <PlayCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                        <span>Resume recording</span>
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                        <span>Pause recording</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false)
                      setColumnsExpanded(false)
                      void window.clipstack.clearHistory(false)
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-black/[0.06] dark:hover:bg-white/10 text-left transition-colors duration-150"
                  >
                    <Trash2 className="w-4 h-4 text-zinc-500 dark:text-white/65" />
                    <span>Clear history</span>
                  </button>

                  <div className="my-1 border-t border-black/[0.08] dark:border-white/10" />

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false)
                      setColumnsExpanded(false)
                      void window.clipstack.quitApp()
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] hover:bg-red-500/15 text-red-600 dark:text-red-400 text-left transition-colors duration-150"
                  >
                    <Power className="w-4 h-4" />
                    <span>Quit</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline notice */}
        {notice && (
          <div className="mx-4 mt-2 px-3 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-200 text-xs">
            {notice}
          </div>
        )}

        {/* Compact Narrow Mode (< 640px): Single-Column Tabbed Layout */}
        {isCompactMode ? (
          (() => {
            const col = visibleColumns[safeActiveColIndex] ?? visibleColumns[0]
            const isGrid = colGridMode[col.id]
            const colItems = itemsByCol[col.id]
            const pinnedItems = col.hasPins ? colItems.filter((i) => i.pinned) : []
            const regularItems = col.hasPins ? colItems.filter((i) => !i.pinned) : colItems
            const orderedItems = col.hasPins ? [...pinnedItems, ...regularItems] : colItems
            const selectedIdx = Math.min(
              selectedRowByCol[col.id] ?? 0,
              Math.max(0, orderedItems.length - 1)
            )

            const renderCompactItems = (list: ClipboardItem[], indexOffset: number) => (
              <div className={isGrid ? 'grid grid-cols-3 gap-2' : 'flex flex-col gap-1.5'}>
                {list.map((item, idx) => {
                  const flatIndex = indexOffset + idx
                  return (
                    <CompactRow
                      key={`compact-${col.id}-${item.id}`}
                      item={item}
                      columnId={col.id}
                      isFirstInHistory={col.id === 'history' && flatIndex === 0}
                      selected={selectedIdx === flatIndex}
                      gridTile={isGrid}
                      onSelect={() =>
                        setSelectedRowByCol((prev) => ({ ...prev, [col.id]: flatIndex }))
                      }
                      onCopy={handleCopy}
                      onDelete={handleDelete}
                      onContextMenu={(e, it) => {
                        e.preventDefault()
                        setContextMenu({ item: it, x: e.clientX, y: e.clientY })
                      }}
                      onHoverChange={handleHoverChange}
                    />
                  )
                })}
              </div>
            )

            return (
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="flex items-center justify-between gap-2 px-3.5 pt-3 pb-2 shrink-0">
                  <div className="no-scrollbar flex items-center gap-1 overflow-x-auto min-w-0">
                    {visibleColumns.map((tab, idx) => {
                      const active = idx === safeActiveColIndex
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveColIndex(idx)}
                          className={`shrink-0 px-2.5 py-1 rounded-[7px] text-[13px] font-medium transition-colors duration-150 ${
                            active
                              ? 'bg-black/[0.08] dark:bg-white/[0.13] text-zinc-900 dark:text-white'
                              : 'text-zinc-500 dark:text-white/55 hover:text-zinc-900 dark:hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      )
                    })}
                  </div>

                  {col.hasViewToggle && (
                    <button
                      type="button"
                      onClick={() =>
                        setColGridMode((prev) => ({ ...prev, [col.id]: !prev[col.id] }))
                      }
                      title={isGrid ? 'Switch to List view' : 'Switch to Grid view'}
                      aria-label={`Toggle ${col.label} view`}
                      className="shrink-0 p-1.5 rounded-md text-zinc-500 dark:text-white/50 hover:text-zinc-900 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors duration-150"
                    >
                      {isGrid ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
                    </button>
                  )}
                </div>

                <div className="col-scroll col-fade-mask flex-1 min-h-0 px-3 pb-14">
                  {col.hasPins && pinnedItems.length > 0 && (
                    <div className="mb-2.5">
                      <div className="w-full rounded-[8px] bg-black/[0.04] dark:bg-white/[0.055] border border-black/[0.05] dark:border-white/[0.05] px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-white/45 flex items-center justify-between">
                        <span>PINS</span>
                        <span className="text-[10px] tabular-nums">{pinnedItems.length}</span>
                      </div>
                      <div className="mt-1.5">{renderCompactItems(pinnedItems, 0)}</div>
                    </div>
                  )}

                  {orderedItems.length === 0 ? (
                    <div className="py-10 text-center text-[13px] text-zinc-400 dark:text-white/35">
                      {query.trim() ? 'No results' : 'Empty'}
                    </div>
                  ) : (
                    renderCompactItems(regularItems, pinnedItems.length)
                  )}
                </div>
              </div>
            )
          })()
        ) : (
          /* Equal-Width Side-by-Side Visible Columns */
          <div className="columns-strip divide-x divide-black/[0.06] dark:divide-white/[0.07]">
            {visibleColumns.map((col, colIdx) => {
              const isActiveCol = colIdx === safeActiveColIndex
              const isGrid = colGridMode[col.id]
              const colItems = itemsByCol[col.id]
              const pinnedItems = col.hasPins ? colItems.filter((i) => i.pinned) : []
              const regularItems = col.hasPins ? colItems.filter((i) => !i.pinned) : colItems
              const orderedItems = col.hasPins ? [...pinnedItems, ...regularItems] : colItems
              const selectedIdx = Math.min(
                selectedRowByCol[col.id] ?? 0,
                Math.max(0, orderedItems.length - 1)
              )

              const renderItems = (list: ClipboardItem[], indexOffset: number) => (
                <div className={isGrid ? 'grid grid-cols-3 gap-2' : 'flex flex-col gap-1.5'}>
                  {list.map((item, idx) => {
                    const flatIndex = indexOffset + idx
                    return (
                      <CompactRow
                        key={`${col.id}-${item.id}`}
                        item={item}
                        columnId={col.id}
                        isFirstInHistory={col.id === 'history' && flatIndex === 0}
                        selected={isActiveCol && selectedIdx === flatIndex}
                        gridTile={isGrid}
                        onSelect={() => {
                          setActiveColIndex(colIdx)
                          setSelectedRowByCol((prev) => ({ ...prev, [col.id]: flatIndex }))
                        }}
                        onCopy={handleCopy}
                        onDelete={handleDelete}
                        onContextMenu={(e, it) => {
                          e.preventDefault()
                          setContextMenu({ item: it, x: e.clientX, y: e.clientY })
                        }}
                        onHoverChange={handleHoverChange}
                      />
                    )
                  })}
                </div>
              )

              return (
                <section
                  key={col.id}
                  ref={(el) => {
                    colRefs.current[col.id] = el
                  }}
                  onMouseEnter={() => setActiveColIndex(colIdx)}
                  className="column-pane"
                >
                  {/* Column Header (empty space is also draggable!) */}
                  <div
                    className={`${
                      moreMenuOpen ? 'app-no-drag' : 'app-drag'
                    } flex items-center justify-between px-3.5 pt-3.5 pb-2.5 shrink-0`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveColIndex(colIdx)}
                      className={`app-no-drag flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-150 ${
                        isActiveCol
                          ? 'text-zinc-900 dark:text-[#4ade80] font-semibold'
                          : 'text-zinc-500 dark:text-white/55 hover:text-zinc-800 dark:hover:text-white/85'
                      }`}
                    >
                      {col.id === 'history' && <PanelLeft className="w-3.5 h-3.5 opacity-75" />}
                      <span>{col.label}</span>
                    </button>

                    {col.hasViewToggle && (
                      <button
                        type="button"
                        onClick={() =>
                          setColGridMode((prev) => ({ ...prev, [col.id]: !prev[col.id] }))
                        }
                        title={isGrid ? 'Switch to List view' : 'Switch to Grid view'}
                        aria-label={`Toggle ${col.label} view`}
                        className="app-no-drag p-1 rounded-md text-zinc-400 dark:text-white/45 hover:text-zinc-800 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors duration-150"
                      >
                        {isGrid ? <List className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  {/* Scrollable Column Body */}
                  <div className="col-scroll col-fade-mask flex-1 min-h-0 px-2.5 pb-14">
                    {col.hasPins && pinnedItems.length > 0 && (
                      <div className="mb-2">
                        <div className="w-full rounded-[8px] bg-black/[0.04] dark:bg-white/[0.055] border border-black/[0.05] dark:border-white/[0.05] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-white/45 flex items-center justify-between">
                          <span>PINS</span>
                          <span className="tabular-nums">{pinnedItems.length}</span>
                        </div>
                        <div className="mt-1.5">{renderItems(pinnedItems, 0)}</div>
                      </div>
                    )}

                    {orderedItems.length === 0 ? (
                      <div className="py-8 text-center text-[12.5px] text-zinc-400 dark:text-white/35">
                        {query.trim() ? 'No results' : 'Empty'}
                      </div>
                    ) : (
                      renderItems(regularItems, pinnedItems.length)
                    )}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </div>

      {/* CopyHaste-style anchored Hover Preview (smooth 260ms hover delay, or instant with Alt) */}
      {(hoverPreviewReady || altHeld) && hoveredItem && !contextMenu && !moreMenuOpen && (
        <PreviewOverlay item={hoveredItem} anchorRect={hoveredRect} isPremium={isPremium} />
      )}

      {/* Right-click Context Menu */}
      {contextMenu && (
        <ContextMenu
          item={contextMenu.item}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onCopy={handleCopy}
          onCopyPlainText={handleCopyPlainText}
          onCopyCustomText={handleCopyCustomText}
          onTogglePin={(it) => void handleTogglePin(it)}
          onDelete={handleDelete}
        />
      )}
    </div>
  )
}
