'use client'

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Check,
  FileArchive,
  FileCode2,
  FileText,
  Folder,
  LayoutGrid,
  List,
  Music,
  PanelLeft,
  Search
} from 'lucide-react'
import { ClipStackLogo } from './ClipStackLogo'
import { HeroFlowLines } from './HeroFlowLines'
import { HeroPebbleLogo } from './PebbleMotion'
import { PixelButton } from './PixelButton'

interface HeroCycleItem {
  id: string
  kind: 'color' | 'code' | 'link' | 'text' | 'file'
  display: string
  swatch?: string
}

type MobileTabId = 'history' | 'text' | 'code' | 'links' | 'files' | 'media' | 'colors'
type ViewMode = 'list' | 'grid'

const MOBILE_TABS: Array<{ id: MobileTabId; label: string }> = [
  { id: 'history', label: 'History' },
  { id: 'text', label: 'Text' },
  { id: 'code', label: 'Code' },
  { id: 'links', label: 'Links' },
  { id: 'files', label: 'Files' },
  { id: 'media', label: 'Media' },
  { id: 'colors', label: 'Colors' }
]

const HERO_CYCLE: HeroCycleItem[] = [
  { id: 'h-color', kind: 'color', display: '#008AD6', swatch: '#008AD6' },
  { id: 'h-code', kind: 'code', display: 'font-size: 1rem;' },
  { id: 'h-link', kind: 'link', display: 'pebbleclip.app' },
  { id: 'h-file', kind: 'file', display: 'Europa-font.zip' },
  { id: 'h-text', kind: 'text', display: 'Clipboard done right.' }
]

const TEXT_ITEMS = [
  'Clipboard done right.',
  'from canvas to code and back',
  'The text-box-trim property specifies...',
  'Press Ctrl+Shift+V anywhere in Windows',
  'Local SQLite storage on your PC',
  'Rust + Tauri 2 native speed (3 MB)'
]

const LINK_ITEMS = [
  { title: 'Pebble: The local...', url: 'pebbleclip.app', bg: 'from-zinc-800 to-zinc-900', glyph: 'PB' },
  { title: 'Tauri 2 + Rust Native APIs', url: 'v2.tauri.app/docs', bg: 'from-amber-700/80 to-stone-900', glyph: 'RS' },
  { title: 'light-dark() | CSS-Tricks', url: 'css-tricks.com/almanac', bg: 'from-rose-700/75 to-zinc-950', glyph: 'CT' },
  { title: 'How software gets fast', url: 'sqlite.org/wal.html', bg: 'from-teal-700/75 to-slate-950', glyph: 'SQ' },
  { title: '25 Color Spaces in Rust', url: 'pebbleclip.app/colors', bg: 'from-fuchsia-600/75 to-indigo-950', glyph: 'CR' },
  { title: 'Highlight.js Languages', url: 'highlightjs.org/demo', bg: 'from-sky-600/75 to-slate-950', glyph: 'HL' }
]

const FILE_ITEMS = [
  { name: 'Europa-font.zip', kind: 'zip' as const, meta: '2.4 MB' },
  { name: '6 Items', kind: 'folder' as const, meta: 'Folder' },
  { name: 'VSCode.exe', kind: 'app' as const, meta: 'App' },
  { name: 'Pebble.sln', kind: 'project' as const, meta: '48 KB' },
  { name: 'particle-fx.blend', kind: 'blend' as const, meta: '18 MB' },
  { name: 'global.css', kind: 'code' as const, meta: '12 KB' }
]

const MEDIA_ITEMS = [
  { name: 'asterisk.png', kind: 'flower' as const, meta: 'PNG · 1024×1024' },
  { name: 'syros.mp4', kind: 'sunset' as const, meta: 'MP4 · 0:14' },
  { name: 'garden.png', kind: 'leaves' as const, meta: 'PNG · 1920×1080' },
  { name: 'fish.mp4', kind: 'ocean' as const, meta: 'MP4 · 0:08' },
  { name: 'waves.png', kind: 'warm' as const, meta: 'PNG · 1600×900' },
  { name: 'papaya.png', kind: 'fruit' as const, meta: 'PNG · 1280×720' },
  { name: 'sustain.mp4', kind: 'forest' as const, meta: 'MP4 · 0:22' },
  { name: 'grain.png', kind: 'sand' as const, meta: 'PNG · 512×512' },
  { name: 'swarm.mp3', kind: 'audio' as const, meta: 'MP3 · 1:42' }
]

const COLOR_ITEMS = [
  { hex: '#F97316', label: 'rgb(249, 115, 22)' },
  { hex: '#14B8A6', label: 'hsl(173, 80%, 40%)' },
  { hex: '#A855F7', label: 'hwb(271 33% 3%)' },
  { hex: '#FACC15', label: 'oklab(0.86 -0.0058 0.1730)' },
  { hex: '#EC4899', label: 'oklch(0.66 0.2118 354.3)' },
  { hex: '#10B981', label: 'lab(66.8 -52.2 17.7)' }
]

function MediaThumb({
  kind,
  compact = false
}: {
  kind: (typeof MEDIA_ITEMS)[number]['kind']
  compact?: boolean
}) {
  const iconSize = compact ? 'h-3.5 w-3.5' : 'h-5 w-5'
  if (kind === 'audio') {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-border bg-surface-2 text-text">
        <Music className={iconSize} aria-hidden="true" />
      </div>
    )
  }
  if (kind === 'flower') {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-zinc-900">
        <svg viewBox="0 0 40 40" className={compact ? 'h-5 w-5' : 'h-8 w-8'} aria-hidden="true">
          <g fill="#facc15">
            <ellipse cx="20" cy="11" rx="4" ry="8" />
            <ellipse cx="20" cy="29" rx="4" ry="8" />
            <ellipse cx="11" cy="20" rx="8" ry="4" />
            <ellipse cx="29" cy="20" rx="8" ry="4" />
          </g>
          <circle cx="20" cy="20" r="4" fill="#fef08a" />
        </svg>
      </div>
    )
  }

  const gradients: Record<string, string> = {
    sunset: 'from-sky-900 via-rose-500/80 to-amber-300',
    leaves: 'from-emerald-900 via-lime-700 to-emerald-400',
    ocean: 'from-cyan-700 via-teal-600 to-slate-900',
    warm: 'from-amber-200 via-orange-300 to-stone-700',
    fruit: 'from-orange-500 via-red-500 to-amber-900',
    forest: 'from-emerald-950 via-green-700 to-lime-500',
    sand: 'from-amber-700 via-yellow-600 to-stone-800'
  }

  return (
    <div
      className={`aspect-square w-full rounded-xl bg-gradient-to-br ${gradients[kind] ?? 'from-zinc-700 to-zinc-900'} shadow-inner`}
      aria-hidden="true"
    />
  )
}

function FileIcon({
  kind,
  large = false
}: {
  kind: (typeof FILE_ITEMS)[number]['kind']
  large?: boolean
}) {
  const box = large ? 'h-10 w-10 rounded-xl' : 'h-8 w-8 rounded-lg xl:h-7 xl:w-7'
  if (kind === 'folder') {
    return (
      <span
        className={`flex ${box} shrink-0 items-center justify-center bg-sky-500/20 text-sky-500 dark:text-sky-400`}
      >
        <Folder
          className={large ? 'h-5 w-5 fill-current' : 'h-4 w-4 fill-current'}
          aria-hidden="true"
        />
      </span>
    )
  }
  if (kind === 'app') {
    return (
      <span
        className={`flex ${box} shrink-0 items-center justify-center bg-indigo-500 font-bold text-[10px] text-white`}
      >
        VS
      </span>
    )
  }
  if (kind === 'project') {
    return (
      <span
        className={`flex ${box} shrink-0 items-center justify-center bg-blue-500 font-bold text-[10px] text-white`}
      >
        SL
      </span>
    )
  }
  if (kind === 'blend') {
    return (
      <span
        className={`flex ${box} shrink-0 items-center justify-center bg-gradient-to-br from-yellow-400 to-amber-600 font-bold text-[10px] text-[#0a0a09]`}
      >
        3D
      </span>
    )
  }
  if (kind === 'code') {
    return (
      <span
        className={`flex ${box} shrink-0 items-center justify-center border border-border bg-surface-2 text-sky-600 dark:text-sky-400`}
      >
        <FileCode2 className={large ? 'h-5 w-5' : 'h-4 w-4'} aria-hidden="true" />
      </span>
    )
  }
  return (
    <span
      className={`flex ${box} shrink-0 items-center justify-center border border-border bg-surface-2 text-text`}
    >
      <FileArchive className={large ? 'h-5 w-5' : 'h-4 w-4'} aria-hidden="true" />
    </span>
  )
}

export function Hero() {
  const prefersReduced = useReducedMotion()
  const [cycleIndex, setCycleIndex] = useState(0)
  const [mobileTab, setMobileTab] = useState<MobileTabId>('history')
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedToast, setCopiedToast] = useState<string | null>(null)
  const [cursorClicking, setCursorClicking] = useState(false)

  const [filesView, setFilesView] = useState<ViewMode>('list')
  const [mediaView, setMediaView] = useState<ViewMode>('grid')
  const [colorsView, setColorsView] = useState<ViewMode>('list')

  const isAnyGrid = filesView === 'grid' && mediaView === 'grid' && colorsView === 'grid'

  const toggleAllViews = (mode: ViewMode) => {
    setFilesView(mode)
    setMediaView(mode)
    setColorsView(mode)
  }

  useEffect(() => {
    if (prefersReduced) return
    const interval = setInterval(() => {
      setCursorClicking(true)
      setTimeout(() => setCursorClicking(false), 240)
      setCycleIndex((prev) => (prev + 1) % HERO_CYCLE.length)
    }, 3200)
    return () => clearInterval(interval)
  }, [prefersReduced])

  const activeHero = HERO_CYCLE[cycleIndex]
  const q = searchQuery.trim().toLowerCase()

  const triggerCopy = (label: string) => {
    setCopiedToast(label)
    setTimeout(() => setCopiedToast((curr) => (curr === label ? null : curr)), 1400)
  }

  const colClass = (id: MobileTabId) =>
    `${mobileTab === id ? 'flex' : 'hidden'} xl:flex flex-col gap-2.5 p-4 xl:p-3.5`

  return (
    <section className="hero-prism-bg relative flex min-h-[100svh] flex-col justify-center overflow-x-clip pt-[calc(5.5rem+env(safe-area-inset-top,0px))] pb-14 transition-colors duration-300 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24">
      {/* Crisp fine-grain dithered dot matrix + cursor-reactive curvy flow lines */}
      <div aria-hidden="true" className="hero-dither-overlay pointer-events-none absolute inset-0" />
      <HeroFlowLines />
      {/* Smooth bottom blend into page canvas (dark or light) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-bg via-bg/85 to-transparent sm:h-44"
      />

      <div className="relative mx-auto w-full min-w-0 max-w-[1440px] px-3 sm:px-6">
        {/* Single Large Animated Pebble Centerpiece Logo */}
        <HeroPebbleLogo />

        {/* Giant CopyHaste-style Cycling Interactive Headline + Animated Pointer Cursor */}
        <div className="flex min-h-[116px] items-center justify-center py-4 sm:min-h-[170px] sm:py-8 lg:min-h-[210px] lg:py-10">
          <button
            type="button"
            onClick={() => {
              setCursorClicking(true)
              setTimeout(() => setCursorClicking(false), 200)
              triggerCopy(activeHero.display)
            }}
            aria-label={`Interactive clipboard example: ${activeHero.display}. Click to copy.`}
            className="group relative inline-flex max-w-full items-center gap-3 rounded-2xl px-3 py-2 text-center focus-visible:outline-none sm:gap-5 sm:px-4"
          >
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 28 32"
              animate={
                prefersReduced
                  ? undefined
                  : {
                      x: cursorClicking ? 3 : 0,
                      y: cursorClicking ? 3 : 0,
                      scale: cursorClicking ? 0.9 : 1
                    }
              }
              transition={{ duration: 0.16 }}
              className="pointer-events-none absolute -top-1 left-2 z-20 h-7 w-6 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] sm:-top-2 sm:left-5 sm:h-10 sm:w-9 lg:h-11 lg:w-10"
            >
              <path
                d="M2 2 L2 25 L8.5 19.5 L13.5 29 L17.5 27 L12.5 17.5 L21 17.5 Z"
                fill="#0b0b0c"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </motion.svg>

            <AnimatePresence mode="wait">
              <motion.h1
                key={activeHero.id}
                initial={prefersReduced ? false : { opacity: 0, y: 12, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -12, filter: 'blur(8px)' }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="flex max-w-full flex-wrap items-center justify-center gap-3 font-display text-[clamp(1.75rem,6vw,5.25rem)] font-bold leading-[1.05] tracking-[-0.04em] text-text sm:flex-nowrap sm:gap-5"
              >
                {activeHero.swatch && (
                  <span
                    className="inline-block h-[0.92em] w-[0.92em] shrink-0 rounded-[10px] shadow-lg shadow-sky-500/30 sm:rounded-[16px]"
                    style={{ backgroundColor: activeHero.swatch }}
                    aria-hidden="true"
                  />
                )}
                <span className={`break-words ${activeHero.kind === 'code' ? 'font-mono' : ''}`}>
                  {activeHero.display}
                </span>
              </motion.h1>
            </AnimatePresence>
          </button>
        </div>

        {/* Full-Width CopyHaste-Style 7-Column Frosted Glass Table */}
        <motion.div
          role="region"
          aria-label="Interactive Pebble 7-column clipboard panel preview"
          initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="glass-table relative w-full min-w-0 overflow-hidden rounded-[24px] transition-colors duration-300 sm:rounded-[32px] lg:rounded-[40px]"
        >
          {/* Subtle top specular glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.08] to-transparent dark:from-white/[0.06]"
          />

          {/* Top Search Row + Global List/Grid Switcher */}
          <div className="relative flex items-center gap-2.5 border-b border-black/[0.08] px-4 py-3 dark:border-white/[0.1] sm:gap-3 sm:px-6 sm:py-4">
            <Search className="h-4 w-4 shrink-0 text-subtle sm:h-5 sm:w-5" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search interactive Pebble mockup"
              placeholder="Search"
              className="min-h-[44px] min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-subtle focus:outline-none sm:text-base lg:text-lg"
            />

            <div
              role="group"
              aria-label="Toggle List or Grid view"
              className="flex shrink-0 items-center rounded-xl border border-border bg-surface-2 p-0.5"
            >
              <button
                type="button"
                onClick={() => toggleAllViews('list')}
                aria-pressed={!isAnyGrid}
                title="List view"
                className={`press-feedback inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors sm:min-h-[36px] sm:min-w-0 sm:px-2.5 sm:text-[11px] ${
                  !isAnyGrid ? 'bg-surface text-text shadow-sm' : 'text-subtle hover:text-text'
                }`}
              >
                <List className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">List</span>
              </button>
              <button
                type="button"
                onClick={() => toggleAllViews('grid')}
                aria-pressed={isAnyGrid}
                title="Grid view"
                className={`press-feedback inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors sm:min-h-[36px] sm:min-w-0 sm:px-2.5 sm:text-[11px] ${
                  isAnyGrid ? 'bg-surface text-text shadow-sm' : 'text-subtle hover:text-text'
                }`}
              >
                <LayoutGrid className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Grid</span>
              </button>
            </div>

            <span className="hidden shrink-0 font-mono text-[11px] text-subtle md:inline">
              Ctrl+Shift+V
            </span>
          </div>

          {/* Mobile & Tablet Column Switcher Tabs (< xl) */}
          <div
            role="tablist"
            aria-label="Preview clipboard columns"
            className="no-scrollbar flex w-full min-w-0 items-center gap-1.5 overflow-x-auto border-b border-border px-3 py-2 sm:gap-2 xl:hidden"
          >
            {MOBILE_TABS.map((tab) => {
              const active = mobileTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileTab(tab.id)}
                  className={`press-feedback min-h-[44px] shrink-0 rounded-full px-4 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-yellow-grad text-[#0a0a09]'
                      : 'bg-surface-2 text-muted hover:text-text'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* 7 Columns Grid with Hairline Glass Vertical Dividers + Bottom Fade */}
          <div className="relative min-h-[320px] xl:hero-fade-mask xl:grid xl:grid-cols-7 xl:divide-x xl:divide-black/[0.07] dark:xl:divide-white/[0.08]">
            {/* 1. History Column */}
            <div className={colClass('history')}>
              <div className="mb-1 hidden items-center gap-1.5 text-xs font-medium text-subtle xl:flex">
                <PanelLeft className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
                <span>History</span>
              </div>

              <AnimatePresence mode="popLayout">
                <motion.button
                  key={activeHero.id}
                  type="button"
                  layout
                  initial={prefersReduced ? false : { opacity: 0, y: -10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => triggerCopy(activeHero.display)}
                  className="flex items-center gap-2.5 rounded-xl border border-primary-500/35 bg-primary-500/10 px-2 py-2 text-left transition-colors hover:bg-primary-500/15 xl:py-1.5"
                >
                  {activeHero.swatch ? (
                    <span
                      className="h-7 w-7 shrink-0 rounded-lg border border-white/20"
                      style={{ backgroundColor: activeHero.swatch }}
                      aria-hidden="true"
                    />
                  ) : (
                    <ClipStackLogo className="h-7 w-7 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs font-semibold text-text">
                      {activeHero.display}
                    </div>
                    <div className="text-[10px] font-medium text-accent">Just copied</div>
                  </div>
                </motion.button>
              </AnimatePresence>

              <button
                type="button"
                onClick={() => triggerCopy('asterisk.png')}
                className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:py-1.5"
              >
                <div className="h-8 w-8 shrink-0 xl:h-7 xl:w-7">
                  <MediaThumb kind="flower" compact />
                </div>
                <span className="truncate text-sm font-medium text-text xl:text-xs">
                  asterisk.png
                </span>
              </button>

              <button
                type="button"
                onClick={() => triggerCopy('Europa-font.zip')}
                className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:py-1.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-text xl:h-7 xl:w-7">
                  <FileArchive className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="truncate text-sm font-medium text-text xl:text-xs">
                  Europa-font.zip
                </span>
              </button>

              <button
                type="button"
                onClick={() => triggerCopy('https://pebbleclip.app')}
                className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:py-1.5"
              >
                <ClipStackLogo className="h-8 w-8 shrink-0 xl:h-7 xl:w-7" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-text xl:text-xs">
                    Pebble: The nat...
                  </div>
                  <div className="truncate text-xs text-sky-500 dark:text-sky-400 xl:text-[11px]">
                    pebbleclip.app
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => triggerCopy('font-size: 1rem;')}
                className="rounded-xl border border-border bg-surface-2/80 px-3 py-2.5 text-left font-mono text-xs transition-colors hover:border-border-strong xl:px-2.5 xl:py-2 xl:text-[11px]"
              >
                <span className="text-sky-600 dark:text-sky-300">font-size</span>
                <span className="text-subtle">: </span>
                <span className="text-amber-600 dark:text-yellow-400">1rem</span>
                <span className="text-subtle">;</span>
              </button>

              <button
                type="button"
                onClick={() => triggerCopy('Clipboard done right.')}
                className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:py-1.5"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-subtle xl:h-7 xl:w-7">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="line-clamp-2 text-sm font-medium text-text xl:text-xs">
                  Clipboard done right.
                </span>
              </button>
            </div>

            {/* 2. Text Column */}
            <div className={colClass('text')}>
              <div className="mb-1 hidden text-xs font-medium text-subtle xl:block">Text</div>
              {TEXT_ITEMS.filter((t) => !q || t.toLowerCase().includes(q)).map((line) => (
                <button
                  key={line}
                  type="button"
                  onClick={() => triggerCopy(line)}
                  className="flex items-start gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:px-1.5 xl:py-1.5"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-subtle">
                    <List className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="line-clamp-2 text-sm leading-snug text-text xl:text-xs">
                    {line}
                  </span>
                </button>
              ))}
            </div>

            {/* 3. Code Column */}
            <div className={colClass('code')}>
              <div className="mb-1 hidden text-xs font-medium text-subtle xl:block">Code</div>

              <button
                type="button"
                onClick={() => triggerCopy('font-size: 1rem;')}
                className="rounded-xl border border-border bg-surface-2/80 p-3 text-left font-mono text-xs transition-colors hover:border-border-strong xl:p-2.5 xl:text-[11px]"
              >
                <span className="text-sky-600 dark:text-sky-300">font-size</span>
                <span className="text-subtle">: </span>
                <span className="text-amber-600 dark:text-yellow-400">1rem</span>
                <span className="text-subtle">;</span>
              </button>

              <button
                type="button"
                onClick={() => triggerCopy('function detectEnv()')}
                className="rounded-xl border border-border bg-surface-2/80 p-3 text-left font-mono text-xs leading-relaxed transition-colors hover:border-border-strong xl:p-2.5 xl:text-[10.5px]"
              >
                <div>
                  <span className="text-purple-600 dark:text-purple-400">function</span>{' '}
                  <span className="text-amber-600 dark:text-yellow-300">detectEnv</span>
                  <span className="text-subtle">(...</span>
                </div>
                <div className="pl-3">
                  <span className="text-sky-600 dark:text-sky-300">return</span>{' '}
                  <span className="text-emerald-600 dark:text-emerald-300">getLocal</span>
                  <span className="text-subtle">...</span>
                </div>
                <div className="text-subtle">{'}'}</div>
              </button>

              <button
                type="button"
                onClick={() => triggerCopy('body { font-family }')}
                className="rounded-xl border border-border bg-surface-2/80 p-3 text-left font-mono text-xs leading-relaxed transition-colors hover:border-border-strong xl:p-2.5 xl:text-[10.5px]"
              >
                <div>
                  <span className="text-emerald-600 dark:text-emerald-400">body</span>{' '}
                  <span className="text-subtle">{'{'}</span>
                </div>
                <div className="pl-3">
                  <span className="text-sky-600 dark:text-sky-300">font-family</span>:{' '}
                  <span className="text-amber-600 dark:text-yellow-300">var</span>...
                </div>
                <div className="pl-3">
                  <span className="text-sky-600 dark:text-sky-300">background</span>:{' '}
                  <span className="text-amber-600 dark:text-yellow-300">var</span>...
                </div>
                <div className="pl-3">
                  <span className="text-sky-600 dark:text-sky-300">color</span>:{' '}
                  <span className="text-amber-600 dark:text-yellow-300">var</span>(--co...
                </div>
                <div className="text-subtle">{'}'}</div>
              </button>

              <button
                type="button"
                onClick={() => triggerCopy('interface ClipItem')}
                className="rounded-xl border border-border bg-surface-2/80 p-3 text-left font-mono text-xs leading-relaxed transition-colors hover:border-border-strong xl:p-2.5 xl:text-[10.5px]"
              >
                <div>
                  <span className="text-purple-600 dark:text-purple-400">interface</span>{' '}
                  <span className="text-sky-600 dark:text-sky-300">ClipItem</span>{' '}
                  <span className="text-subtle">{'{'}</span>
                </div>
                <div className="pl-3">
                  <span className="text-text">hash</span>:{' '}
                  <span className="text-emerald-600 dark:text-emerald-300">string</span>;
                </div>
                <div className="pl-3">
                  <span className="text-text">pinned</span>:{' '}
                  <span className="text-amber-600 dark:text-yellow-300">boolean</span>;
                </div>
                <div className="text-subtle">{'}'}</div>
              </button>
            </div>

            {/* 4. Links Column */}
            <div className={colClass('links')}>
              <div className="mb-1 hidden text-xs font-medium text-subtle xl:block">Links</div>
              {LINK_ITEMS.filter(
                (l) => !q || l.title.toLowerCase().includes(q) || l.url.toLowerCase().includes(q)
              ).map((link) => (
                <button
                  key={link.url}
                  type="button"
                  onClick={() => triggerCopy(`https://${link.url}`)}
                  className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:px-1.5 xl:py-1.5"
                >
                  {link.glyph === 'CS' ? (
                    <ClipStackLogo className="h-8 w-8 shrink-0 xl:h-7 xl:w-7" />
                  ) : (
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/10 bg-gradient-to-br dark:border-white/10 xl:h-7 xl:w-7 ${link.bg} font-mono text-[10px] font-bold text-white`}
                    >
                      {link.glyph}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-text xl:text-xs">
                      {link.title}
                    </div>
                    <div className="truncate text-xs text-sky-600 dark:text-sky-400 xl:text-[11px]">
                      {link.url}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* 5. Files Column (Interactive List / Grid) */}
            <div className={colClass('files')}>
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-subtle">
                <span>Files</span>
                <button
                  type="button"
                  onClick={() => setFilesView((v) => (v === 'list' ? 'grid' : 'list'))}
                  aria-label={filesView === 'list' ? 'Switch Files to grid view' : 'Switch Files to list view'}
                  title={filesView === 'list' ? 'Grid view' : 'List view'}
                  className="rounded-md p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-text"
                >
                  {filesView === 'list' ? (
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {filesView === 'grid' ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
                  {FILE_ITEMS.filter((f) => !q || f.name.toLowerCase().includes(q)).map((file) => (
                    <button
                      key={file.name}
                      type="button"
                      onClick={() => triggerCopy(file.name)}
                      className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-surface-2/60 p-2.5 text-center transition-colors hover:border-border-strong hover:bg-surface-2"
                    >
                      <FileIcon kind={file.kind} large />
                      <span className="w-full truncate text-[11px] font-medium text-text">
                        {file.name}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                FILE_ITEMS.filter((f) => !q || f.name.toLowerCase().includes(q)).map((file) => (
                  <button
                    key={file.name}
                    type="button"
                    onClick={() => triggerCopy(file.name)}
                    className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:px-1.5 xl:py-1.5"
                  >
                    <FileIcon kind={file.kind} />
                    <span className="truncate text-sm font-medium text-text xl:text-xs">
                      {file.name}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* 6. Media Column (Interactive Grid / List) */}
            <div className={colClass('media')}>
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-subtle">
                <span>Media</span>
                <button
                  type="button"
                  onClick={() => setMediaView((v) => (v === 'grid' ? 'list' : 'grid'))}
                  aria-label={mediaView === 'grid' ? 'Switch Media to list view' : 'Switch Media to grid view'}
                  title={mediaView === 'grid' ? 'List view' : 'Grid view'}
                  className="rounded-md p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-text"
                >
                  {mediaView === 'grid' ? (
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {mediaView === 'grid' ? (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-3 xl:gap-2">
                  {MEDIA_ITEMS.filter((m) => !q || m.name.toLowerCase().includes(q)).map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => triggerCopy(item.name)}
                      className="group flex flex-col items-center gap-1 rounded-xl p-1 text-center transition-colors hover:bg-surface-2"
                    >
                      <MediaThumb kind={item.kind} />
                      <span className="w-full truncate text-[10.5px] text-subtle group-hover:text-text xl:text-[10px]">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                MEDIA_ITEMS.slice(0, 6)
                  .filter((m) => !q || m.name.toLowerCase().includes(q))
                  .map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => triggerCopy(item.name)}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-surface-2 xl:px-1.5"
                    >
                      <div className="h-8 w-8 shrink-0 xl:h-7 xl:w-7">
                        <MediaThumb kind={item.kind} compact />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-text xl:text-xs">
                          {item.name}
                        </div>
                        <div className="truncate font-mono text-[10px] text-subtle">{item.meta}</div>
                      </div>
                    </button>
                  ))
              )}
            </div>

            {/* 7. Colors Column (Interactive List / Grid) */}
            <div className={colClass('colors')}>
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-subtle">
                <span>Colors</span>
                <button
                  type="button"
                  onClick={() => setColorsView((v) => (v === 'list' ? 'grid' : 'list'))}
                  aria-label={colorsView === 'list' ? 'Switch Colors to grid view' : 'Switch Colors to list view'}
                  title={colorsView === 'list' ? 'Grid view' : 'List view'}
                  className="rounded-md p-1 text-subtle transition-colors hover:bg-surface-2 hover:text-text"
                >
                  {colorsView === 'list' ? (
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {colorsView === 'grid' ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
                  {COLOR_ITEMS.filter(
                    (c) => !q || c.label.toLowerCase().includes(q) || c.hex.toLowerCase().includes(q)
                  ).map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => triggerCopy(c.label)}
                      className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface-2/60 p-2 text-left transition-colors hover:border-border-strong hover:bg-surface-2"
                    >
                      <span
                        className="h-10 w-full rounded-[7px] border border-black/10 shadow-sm dark:border-white/15"
                        style={{ backgroundColor: c.hex }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-mono text-[10.5px] font-medium text-text">
                        {c.hex}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                COLOR_ITEMS.filter(
                  (c) => !q || c.label.toLowerCase().includes(q) || c.hex.toLowerCase().includes(q)
                ).map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => triggerCopy(c.label)}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-2 xl:gap-2.5 xl:px-1.5 xl:py-1.5"
                  >
                    <span
                      className="h-8 w-8 shrink-0 rounded-[8px] border border-black/10 shadow-sm dark:border-white/15 xl:h-7 xl:w-7 xl:rounded-[7px]"
                      style={{ backgroundColor: c.hex }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-mono text-xs text-text xl:text-[11px]">
                      {c.label}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Floating Copied Toast */}
          <AnimatePresence>
            {copiedToast && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-4 left-1/2 z-30 flex max-w-[90%] -translate-x-1/2 items-center gap-2 rounded-full border border-border-strong bg-surface/95 px-4 py-2 text-xs font-semibold text-text shadow-2xl backdrop-blur-xl sm:bottom-5"
              >
                <Check
                  className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span className="truncate">Copied {copiedToast}. Paste with Ctrl+V</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Clean Download CTA bar directly under the Hero panel */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 px-2 text-center sm:mt-10">
          <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Everything you copy on Windows, sorted into Text, Code, Links, Files, Media and Colors.
            Press <kbd className="kbd-key mx-0.5 font-mono">Ctrl+Shift+V</kbd> and find it fast.
          </p>
          <div className="mt-2 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
            <PixelButton label="Download for Windows" className="min-h-[48px] w-full sm:w-auto" />
            <a
              href="#features"
              className="press-feedback inline-flex min-h-[48px] w-full items-center justify-center rounded-[20px] border border-border bg-surface px-5 py-3 text-sm font-semibold text-text transition-colors hover:border-border-strong hover:bg-surface-2 sm:w-auto"
            >
              See features
            </a>
          </div>
          <span className="font-mono text-[11px] text-subtle sm:text-xs">
            Windows 10 &amp; 11 · Free to start · 100% local-first
          </span>
        </div>
      </div>
    </section>
  )
}
