'use client'

import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  Code2,
  Copy,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Folder,
  Globe,
  Image as ImageIcon,
  Link2,
  Music,
  Palette,
  Pin,
  Play,
  Sparkles
} from 'lucide-react'
import { Reveal } from './Reveal'

type ColumnId = 'text' | 'code' | 'links' | 'files' | 'media' | 'colors'

interface ColumnMeta {
  id: ColumnId
  index: string
  title: string
  shortcut: string
  shortKey: string
  tagline: string
  description: string
  snippet: string
  reason: string
  pills: [string, string]
  icon: React.FC<{ className?: string }>
  iconTint: string
  accentDot: string
}

const COLUMNS: ColumnMeta[] = [
  {
    id: 'text',
    index: '01',
    title: 'Text',
    shortcut: 'Ctrl+1',
    shortKey: '^1',
    tagline: 'Instant recall for every note & snippet',
    description:
      'Plain text and rich HTML clips indexed locally for millisecond fuzzy search. Pin your go-to templates so they stay anchored at the top.',
    snippet: 'Ship checklist: verify NSIS installer...',
    reason: 'Plain text · 14 words · Indexed',
    pills: ['Typo-tolerant fuzzy search', 'Pin to top'],
    icon: FileText,
    iconTint: 'border-amber-500/25 bg-amber-500/10 text-amber-500 dark:text-amber-400',
    accentDot: 'bg-amber-400'
  },
  {
    id: 'code',
    index: '02',
    title: 'Code',
    shortcut: 'Ctrl+2',
    shortKey: '^2',
    tagline: 'Syntax-aware clipboard for developers',
    description:
      'Auto-detects 50+ programming languages offline with crisp syntax highlighting, language badges, and 30+ built-in editor themes.',
    snippet: 'export async function captureClipboard()',
    reason: 'TypeScript detected · Highlighted',
    pills: ['50+ languages offline', '30+ editor themes'],
    icon: Code2,
    iconTint: 'border-sky-500/25 bg-sky-500/10 text-sky-500 dark:text-sky-400',
    accentDot: 'bg-sky-400'
  },
  {
    id: 'links',
    index: '03',
    title: 'Links',
    shortcut: 'Ctrl+3',
    shortKey: '^3',
    tagline: 'Clean URLs with rich page context',
    description:
      'Automatically strips utm_*, fbclid, gclid, and igshid tracking parameters before saving, while showing clean page titles and favicons.',
    snippet: 'sqlite.org/wal.html?utm_source=x&fbclid=...',
    reason: '3 trackers stripped · Title fetched',
    pills: ['30+ trackers stripped', 'Page title & favicon'],
    icon: Link2,
    iconTint: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-500 dark:text-emerald-400',
    accentDot: 'bg-emerald-400'
  },
  {
    id: 'files',
    index: '04',
    title: 'Files',
    shortcut: 'Ctrl+4',
    shortKey: '^4',
    tagline: 'Single files or whole Explorer batches',
    description:
      'Copy one file, ten assets, or an entire project folder in File Explorer — Pebble groups them into a single card with real Windows file icons.',
    snippet: 'proposal.docx, invoice.pdf, assets/ (+4)',
    reason: '7 items grouped as 1 drop',
    pills: ['Native Windows drop list', 'Multi-file & folder batches'],
    icon: Folder,
    iconTint: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-500 dark:text-indigo-400',
    accentDot: 'bg-indigo-400'
  },
  {
    id: 'media',
    index: '05',
    title: 'Media',
    shortcut: 'Ctrl+5',
    shortKey: '^5',
    tagline: 'Visual gallery for captures & clips',
    description:
      'Screenshots saved as crisp local PNGs, videos rendered with instant first-frame thumbnails, and audio files displayed with clean metadata.',
    snippet: 'capture.png · 1920 × 1080',
    reason: 'Saved as crisp local PNG',
    pills: ['Lossless local PNGs', 'Video first-frame preview'],
    icon: ImageIcon,
    iconTint: 'border-rose-500/25 bg-rose-500/10 text-rose-500 dark:text-rose-400',
    accentDot: 'bg-rose-400'
  },
  {
    id: 'colors',
    index: '06',
    title: 'Colors',
    shortcut: 'Ctrl+6',
    shortKey: '^6',
    tagline: 'Live swatches & instant format conversion',
    description:
      'Copy any HEX, RGB, HSL, OKLCH, Lab, or CMYK token to get a live swatch and convert it into 20+ color formats with a single click.',
    snippet: '#FACC15',
    reason: 'HEX detected · 20+ formats ready',
    pills: ['20+ color spaces', 'One-click format copy'],
    icon: Palette,
    iconTint: 'border-primary-500/30 bg-primary-500/10 text-accent',
    accentDot: 'bg-primary-500'
  }
]

const CODE_SNIPPETS = [
  {
    id: 'ts',
    badge: 'TS',
    file: 'watcher.ts',
    lines: [
      <>
        <span className="text-purple-500 dark:text-purple-400">export async</span>{' '}
        <span className="text-sky-600 dark:text-sky-300">function</span>{' '}
        <span className="text-amber-600 dark:text-yellow-300">captureClipboard</span>
        <span className="text-subtle">() {'{'}</span>
      </>,
      <>
        <span className="pl-4 text-purple-500 dark:text-purple-400">const</span> hash ={' '}
        <span className="text-emerald-600 dark:text-emerald-400">sha256</span>(clipboard.readText())
      </>,
      <>
        <span className="pl-4 text-purple-500 dark:text-purple-400">return</span> sqlite.
        <span className="text-sky-600 dark:text-sky-300">upsert</span>(hash, {'{'} localOnly:{' '}
        <span className="text-amber-600 dark:text-yellow-300">true</span> {'}'})
      </>,
      <span className="text-subtle">{'}'}</span>
    ]
  },
  {
    id: 'py',
    badge: 'PY',
    file: 'route.py',
    lines: [
      <>
        <span className="text-purple-500 dark:text-purple-400">def</span>{' '}
        <span className="text-amber-600 dark:text-yellow-300">classify</span>(clip:{' '}
        <span className="text-sky-600 dark:text-sky-300">str</span>) -&gt; str:
      </>,
      <>
        <span className="pl-4 text-purple-500 dark:text-purple-400">if</span>{' '}
        <span className="text-emerald-600 dark:text-emerald-400">is_color_token</span>(clip):
      </>,
      <>
        <span className="pl-8 text-purple-500 dark:text-purple-400">return</span>{' '}
        <span className="text-amber-600 dark:text-yellow-300">&quot;colors&quot;</span>
      </>,
      <>
        <span className="pl-4 text-purple-500 dark:text-purple-400">return</span>{' '}
        <span className="text-sky-600 dark:text-sky-300">detect_language</span>(clip)
      </>
    ]
  },
  {
    id: 'sql',
    badge: 'SQL',
    file: 'pins.sql',
    lines: [
      <>
        <span className="text-purple-500 dark:text-purple-400">SELECT</span> id, column_name, preview
      </>,
      <>
        <span className="text-purple-500 dark:text-purple-400">FROM</span> clipboard_items
      </>,
      <>
        <span className="text-purple-500 dark:text-purple-400">ORDER BY</span> pinned{' '}
        <span className="text-sky-600 dark:text-sky-300">DESC</span>, updated_at DESC
      </>,
      <>
        <span className="text-purple-500 dark:text-purple-400">LIMIT</span>{' '}
        <span className="text-amber-600 dark:text-yellow-300">200</span>;
      </>
    ]
  }
]

const FILE_ITEMS = [
  { name: 'proposal.docx', meta: '2.8 MB · Word Document', icon: FileText, tint: 'bg-sky-500/15 text-sky-500' },
  { name: 'invoice.pdf', meta: '1.4 MB · PDF Document', icon: FileCode2, tint: 'bg-rose-500/15 text-rose-500' },
  { name: 'q4-sheet.xlsx', meta: '840 KB · Excel Workbook', icon: FileSpreadsheet, tint: 'bg-emerald-500/15 text-emerald-500' },
  { name: 'assets/', meta: '4 files · 9.2 MB · Folder', icon: Folder, tint: 'bg-amber-500/15 text-amber-500' }
]

const MEDIA_ITEMS = [
  { id: 'png', name: 'capture.png', tag: 'PNG', meta: '1920 × 1080 · 412 KB', kind: 'image' as const },
  { id: 'mp4', name: 'demo-clip.mp4', tag: '0:14', meta: 'First-frame · 60 fps', kind: 'video' as const },
  { id: 'mp3', name: 'voice-note.mp3', tag: '1:24', meta: 'Audio · 320 kbps', kind: 'audio' as const }
]

const SWATCHES = [
  { hex: '#FACC15', rgb: 'rgb(250, 204, 21)', oklch: 'oklch(85.2% 0.199 92)', name: 'Solar Yellow' },
  { hex: '#38BDF8', rgb: 'rgb(56, 189, 248)', oklch: 'oklch(74.6% 0.160 232)', name: 'Sky Blue' },
  { hex: '#22C55E', rgb: 'rgb(34, 197, 94)', oklch: 'oklch(72.3% 0.219 149)', name: 'Signal Green' },
  { hex: '#F43F5E', rgb: 'rgb(244, 63, 94)', oklch: 'oklch(64.5% 0.246 16)', name: 'Coral Rose' },
  { hex: '#A855F7', rgb: 'rgb(168, 85, 247)', oklch: 'oklch(62.7% 0.265 304)', name: 'Electric Violet' }
]

type ColorFmt = 'hex' | 'oklch' | 'rgb'

const EASE_OUT = [0.23, 1, 0.32, 1] as const

export function ColumnsStrip() {
  const prefersReduced = useReducedMotion()
  const [activeId, setActiveId] = useState<ColumnId>('code')
  const [justRouted, setJustRouted] = useState(false)
  const routeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Interactive preview states
  const [textPinned, setTextPinned] = useState(true)
  const [codeIdx, setCodeIdx] = useState(0)
  const [linkCleaned, setLinkCleaned] = useState(true)
  const [selectedFile, setSelectedFile] = useState(0)
  const [selectedMedia, setSelectedMedia] = useState(0)
  const [activeSwatch, setActiveSwatch] = useState(0)
  const [colorFmt, setColorFmt] = useState<ColorFmt>('hex')
  const [copiedColor, setCopiedColor] = useState(false)

  const activeCol = COLUMNS.find((c) => c.id === activeId) ?? COLUMNS[1]
  const currentCode = CODE_SNIPPETS[codeIdx]
  const currentSwatch = SWATCHES[activeSwatch]

  const selectColumn = (id: ColumnId, fromSimulate = false) => {
    setActiveId(id)
    if (fromSimulate) {
      setJustRouted(true)
      if (routeTimerRef.current) clearTimeout(routeTimerRef.current)
      routeTimerRef.current = setTimeout(() => setJustRouted(false), 1500)
    } else {
      setJustRouted(false)
    }
  }

  const handleSimulateCopy = () => {
    const idx = COLUMNS.findIndex((c) => c.id === activeId)
    const next = COLUMNS[(idx + 1) % COLUMNS.length]
    selectColumn(next.id, true)
  }

  useEffect(() => {
    return () => {
      if (routeTimerRef.current) clearTimeout(routeTimerRef.current)
    }
  }, [])

  const handleCopyColor = () => {
    setCopiedColor(true)
    setTimeout(() => setCopiedColor(false), 1100)
  }

  const formattedColor =
    colorFmt === 'hex'
      ? currentSwatch.hex
      : colorFmt === 'oklch'
        ? currentSwatch.oklch
        : currentSwatch.rgb

  const renderPreview = (id: ColumnId) => {
    switch (id) {
      case 'text':
        return (
          <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setTextPinned((p) => !p)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] ${
                  textPinned
                    ? 'border-primary-500/35 bg-primary-500/15 text-accent'
                    : 'border-border bg-surface-2 text-subtle hover:text-text'
                }`}
              >
                <Pin className={`h-3.5 w-3.5 ${textPinned ? 'fill-current' : ''}`} aria-hidden="true" />
                {textPinned ? 'Pinned to top' : 'Pin snippet'}
              </button>
              <span className="font-mono text-[11px] text-subtle">Slack · 2m ago</span>
            </div>
            <p className="mt-3.5 text-sm leading-relaxed text-text">
              Ship checklist: verify{' '}
              <mark className="rounded bg-primary-500/25 px-1.5 py-0.5 text-text">NSIS installer</mark>,
              offline license verification, and zero-telemetry SQLite WAL storage.
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 font-mono text-[11px] text-subtle">
              <span>14 words · 94 chars</span>
              <span>Press Enter to copy back</span>
            </div>
          </div>
        )

      case 'code':
        return (
          <div className="overflow-hidden rounded-2xl border border-border bg-bg">
            <div className="flex items-center justify-between border-b border-border bg-surface-2/70 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                {CODE_SNIPPETS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setCodeIdx(idx)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.96] ${
                      idx === codeIdx
                        ? 'bg-primary-500/15 text-accent'
                        : 'text-subtle hover:bg-surface hover:text-text'
                    }`}
                  >
                    {s.badge}
                  </button>
                ))}
              </div>
              <span className="font-mono text-[11px] text-subtle">{currentCode.file}</span>
            </div>
            <div className="min-h-[126px] space-y-1.5 overflow-x-auto p-4 font-mono text-xs leading-relaxed">
              {currentCode.lines.map((line, i) => (
                <div key={`${currentCode.id}-${i}`} className="flex gap-3.5 whitespace-pre">
                  <span className="w-3 shrink-0 select-none text-right text-[11px] tabular-nums text-subtle">
                    {i + 1}
                  </span>
                  <span className="text-text">{line}</span>
                </div>
              ))}
            </div>
          </div>
        )

      case 'links':
        return (
          <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                  <Globe className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-text">
                    SQLite Write-Ahead Logging
                  </div>
                  <div className="font-mono text-[10.5px] text-subtle">sqlite.org</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLinkCleaned((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] ${
                  linkCleaned
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'border-border bg-surface-2 text-muted hover:text-text'
                }`}
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {linkCleaned ? 'Cleaned' : 'Raw URL'}
              </button>
            </div>
            <div className="mt-3.5 min-h-[52px] rounded-xl border border-border bg-surface-2/50 px-3.5 py-3 font-mono text-xs leading-relaxed">
              <span className="text-sky-600 dark:text-sky-400">https://sqlite.org/wal.html</span>
              {!linkCleaned && (
                <span className="break-all text-rose-500 line-through opacity-85">
                  ?utm_source=newsletter&amp;fbclid=IwAR3x9k2Q
                </span>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-subtle">
              <span>{linkCleaned ? '3 tracking parameters stripped' : 'Click pill to strip trackers'}</span>
              <span>Auto-clean on copy</span>
            </div>
          </div>
        )

      case 'files':
        return (
          <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-3">
              <div>
                <div className="text-sm font-semibold text-text">6 files, 1 folder</div>
                <div className="font-mono text-[11px] text-subtle">
                  {FILE_ITEMS[selectedFile].meta}
                </div>
              </div>
              <span className="rounded-full bg-yellow-grad px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0a0a09]">
                14.2 MB
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-2">
              {FILE_ITEMS.map((file, idx) => {
                const FileIcon = file.icon
                const isSelected = idx === selectedFile
                return (
                  <button
                    key={file.name}
                    type="button"
                    onClick={() => setSelectedFile(idx)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] ${
                      isSelected
                        ? 'border-primary-500/45 bg-surface-2'
                        : 'border-border/80 bg-surface-2/40 hover:border-border-strong'
                    }`}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${file.tint}`}>
                      <FileIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="truncate font-mono text-xs text-text">{file.name}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )

      case 'media':
        return (
          <div className="rounded-2xl border border-border bg-bg p-4">
            <div className="grid grid-cols-3 gap-3">
              {MEDIA_ITEMS.map((item, idx) => {
                const isSelected = idx === selectedMedia
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedMedia(idx)}
                    className={`overflow-hidden rounded-xl border text-left transition-[border-color,transform] duration-150 active:scale-[0.97] ${
                      isSelected
                        ? 'border-primary-500/60 ring-2 ring-primary-500/25'
                        : 'border-border hover:border-border-strong'
                    }`}
                  >
                    {item.kind === 'image' && (
                      <div className="relative h-20 bg-gradient-to-br from-yellow-300 via-amber-500 to-stone-900 p-2">
                        <span className="rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] text-white">
                          {item.tag}
                        </span>
                      </div>
                    )}
                    {item.kind === 'video' && (
                      <div className="relative flex h-20 items-center justify-center bg-gradient-to-br from-sky-500 via-indigo-600 to-slate-950">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white">
                          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        </span>
                        <span className="absolute bottom-1.5 right-1.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] text-white">
                          {item.tag}
                        </span>
                      </div>
                    )}
                    {item.kind === 'audio' && (
                      <div className="flex h-20 flex-col items-center justify-center gap-1.5 bg-surface-2">
                        <Music className="h-5 w-5 text-accent" aria-hidden="true" />
                        <div className="flex items-end gap-0.5" aria-hidden="true">
                          <span className="h-2 w-1 rounded-full bg-primary-500/60" />
                          <span className="h-4 w-1 rounded-full bg-primary-500" />
                          <span className="h-3 w-1 rounded-full bg-primary-500/80" />
                          <span className="h-5 w-1 rounded-full bg-primary-500" />
                        </div>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
            <div className="mt-3.5 flex items-center justify-between border-t border-border pt-3 font-mono text-xs">
              <span className="font-medium text-text">{MEDIA_ITEMS[selectedMedia].name}</span>
              <span className="text-subtle">{MEDIA_ITEMS[selectedMedia].meta}</span>
            </div>
          </div>
        )

      case 'colors':
        return (
          <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5">
            <div className="flex items-center gap-4">
              <div
                className="h-14 w-14 shrink-0 rounded-2xl border border-black/10 shadow-inner transition-colors duration-200 dark:border-white/15"
                style={{ backgroundColor: currentSwatch.hex }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-sm font-bold text-text">
                    {formattedColor}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyColor}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-surface-2 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-muted transition-[color,border-color,transform] duration-150 hover:border-border-strong hover:text-text active:scale-[0.96]"
                  >
                    {copiedColor ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                        <span className="text-emerald-500">Copied</span>
                      </>
                    ) : (
                      <span>Copy</span>
                    )}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  {(['hex', 'oklch', 'rgb'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setColorFmt(fmt)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase transition-[background-color,color,transform] duration-150 active:scale-[0.96] ${
                        colorFmt === fmt
                          ? 'bg-primary-500/15 text-accent'
                          : 'text-subtle hover:bg-surface-2 hover:text-text'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                  <span className="ml-auto hidden font-mono text-[10.5px] text-subtle sm:inline">
                    {currentSwatch.name}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              {SWATCHES.map((sw, idx) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => {
                    setActiveSwatch(idx)
                    handleCopyColor()
                  }}
                  aria-label={`Select color ${sw.name} (${sw.hex})`}
                  className={`h-8 flex-1 rounded-xl border transition-[transform,opacity] duration-150 active:scale-[0.95] ${
                    idx === activeSwatch
                      ? 'border-text ring-2 ring-primary-500/45'
                      : 'border-black/10 opacity-75 hover:opacity-100 dark:border-white/15'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </div>
        )
    }
  }

  return (
    <section aria-labelledby="columns-heading" className="py-20 sm:py-28">
      <div className="mx-auto max-w-[1250px] px-4 sm:px-6">
        {/* Editorial Section Header */}
        <Reveal className="mb-10 grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
              Intelligent Routing
            </span>
            <h2
              id="columns-heading"
              className="mt-4 font-display text-[clamp(2.1rem,4.8vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.035em] text-text"
            >
              Six columns. Sorted the instant you press Ctrl+C.
            </h2>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <p className="text-sm leading-relaxed text-muted">
              No folders to maintain, no tags to type. Jump straight to any column with{' '}
              <kbd className="kbd-key mx-0.5 font-mono">Ctrl+1</kbd>–
              <kbd className="kbd-key mx-0.5 font-mono">Ctrl+6</kbd>.
            </p>
          </div>
        </Reveal>

        {/* Single Unified 6-Column Expandable Dock Showcase */}
        <Reveal delay={0.05}>
          <div className="overflow-hidden rounded-[28px] border border-border bg-surface shadow-2xl">
            {/* Top Live Routing Command Strip */}
            <div className="flex flex-col gap-3 border-b border-border bg-surface-2/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <kbd className="kbd-key shrink-0 font-mono text-[10.5px]">Ctrl+C</kbd>
                <div className="flex min-w-0 items-center gap-2 text-xs">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeCol.id}
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                      className="flex min-w-0 items-center gap-2"
                    >
                      <span className="truncate font-mono text-[11.5px] text-muted">
                        {activeCol.snippet}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                      <span className="shrink-0 rounded-md bg-primary-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                        {activeCol.title}
                      </span>
                      <span className="hidden font-mono text-[11px] text-subtle md:inline">
                        · {activeCol.reason}
                      </span>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSimulateCopy}
                className="bg-yellow-grad inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#0a0a09] shadow-sm transition-transform duration-150 active:scale-[0.97] sm:self-auto"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Simulate Ctrl+C</span>
              </button>
            </div>

            {/* Mobile & Tablet Horizontal Column Dock (< lg) */}
            <div
              role="tablist"
              aria-label="Pebble clipboard columns"
              className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-surface-2/30 px-4 py-3 lg:hidden"
            >
              {COLUMNS.map((col) => {
                const Icon = col.icon
                const isActive = col.id === activeId
                return (
                  <button
                    key={col.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectColumn(col.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] ${
                      isActive
                        ? 'border-primary-500/50 bg-primary-500/12 text-text'
                        : 'border-border bg-surface text-muted hover:text-text'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{col.title}</span>
                    <span className="font-mono text-[10px] text-subtle">{col.shortKey}</span>
                  </button>
                )
              })}
            </div>

            {/* Mobile & Tablet Active Panel (< lg) */}
            <div className="p-5 sm:p-6 lg:hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${activeCol.iconTint}`}>
                    <activeCol.icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-bold tracking-tight text-text">
                      {activeCol.title}
                    </h3>
                    <p className="text-xs text-subtle">{activeCol.tagline}</p>
                  </div>
                </div>
                <kbd className="kbd-key font-mono text-[10.5px]">{activeCol.shortcut}</kbd>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">{activeCol.description}</p>
              <div className="mt-5">{renderPreview(activeCol.id)}</div>
            </div>

            {/* Desktop 6-Column Horizontal Accordion / Expandable Rails (lg+) */}
            <div
              role="tablist"
              aria-label="Pebble six clipboard columns"
              className="hidden h-[430px] divide-x divide-border lg:flex"
            >
              {COLUMNS.map((col) => {
                const Icon = col.icon
                const isActive = col.id === activeId

                if (!isActive) {
                  return (
                    <button
                      key={col.id}
                      type="button"
                      role="tab"
                      aria-selected={false}
                      onClick={() => selectColumn(col.id)}
                      className="group flex w-[84px] shrink-0 flex-col items-center justify-between bg-surface-2/25 py-6 transition-colors duration-200 hover:bg-surface-2/80 focus-visible:bg-surface-2"
                    >
                      <div className="flex flex-col items-center gap-2.5">
                        <span className="font-mono text-[10.5px] font-medium tabular-nums text-subtle">
                          {col.index}
                        </span>
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${col.iconTint}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>

                      <span className="rotate-180 font-display text-sm font-bold tracking-tight text-muted transition-colors group-hover:text-text [writing-mode:vertical-rl]">
                        {col.title}
                      </span>

                      <kbd className="kbd-key font-mono text-[10px]">{col.shortKey}</kbd>
                    </button>
                  )
                }

                return (
                  <div
                    key={col.id}
                    role="tabpanel"
                    aria-label={`${col.title} column`}
                    className="relative flex min-w-0 flex-1 flex-col justify-between bg-gradient-to-br from-primary-500/[0.045] via-transparent to-transparent p-7 xl:p-8"
                  >
                    {/* Active Column Header */}
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${col.iconTint}`}>
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs tabular-nums text-subtle">
                                {col.index}
                              </span>
                              <h3 className="font-display text-2xl font-bold tracking-tight text-text">
                                {col.title}
                              </h3>
                              <AnimatePresence>
                                {justRouted && (
                                  <motion.span
                                    initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.94 }}
                                    transition={{ duration: 0.18, ease: EASE_OUT }}
                                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400"
                                  >
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    Routed
                                  </motion.span>
                                )}
                              </AnimatePresence>
                            </div>
                            <p className="text-xs font-medium text-subtle">{col.tagline}</p>
                          </div>
                        </div>

                        <kbd className="kbd-key !border-primary-500/50 font-mono text-[11px] !text-accent">
                          {col.shortcut}
                        </kbd>
                      </div>

                      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                        {col.description}
                      </p>

                      <div className="mt-3.5 flex flex-wrap items-center gap-2">
                        {col.pills.map((pill) => (
                          <span
                            key={pill}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2/80 px-2.5 py-1 font-mono text-[10.5px] text-muted"
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${col.accentDot}`} />
                            {pill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Active Interactive Preview */}
                    <motion.div
                      key={col.id}
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: EASE_OUT }}
                      className="mt-6"
                    >
                      {renderPreview(col.id)}
                    </motion.div>
                  </div>
                )
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
