'use client'

import React, { useState } from 'react'
import {
  Check,
  Code2,
  FileText,
  Folder,
  Image as ImageIcon,
  Link2,
  Palette,
  Search,
  ShieldCheck,
  Zap
} from 'lucide-react'
import { MobileCarousel } from './MobileCarousel'
import { Reveal } from './Reveal'

type ColumnId = 'text' | 'code' | 'links' | 'files' | 'media' | 'colors'

interface ColumnShowcaseItem {
  id: ColumnId
  title: string
  description: string
  image: string
  imageAlt: string
  pills: [string, string]
  pastelHeader: string
  stats: [string, string, string]
  formatTitle: string
  formatSub: string
  icon: React.FC<{ className?: string }>
  iconBg: string
}

const COLUMNS: ColumnShowcaseItem[] = [
  {
    id: 'text',
    title: 'Text & Notes',
    description:
      'Capture plain text and rich HTML snippets with instant typo-tolerant fuzzy search and top pins.',
    image: '/images/columns/text.jpg',
    imageAlt: '3D illustration of Pebble Text and Notes clipboard column',
    pills: ['Ctrl+1', 'Offline'],
    pastelHeader: 'from-[#c7f9e5] via-[#e4fcf2] to-[#ffffff]',
    stats: ['Instant', 'Fuzzy Search', 'Pinnable'],
    formatTitle: 'Plain & HTML',
    formatSub: 'Auto-indexed',
    icon: FileText,
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
  },
  {
    id: 'code',
    title: 'Code Snippets',
    description:
      'Auto-detects 50+ programming languages offline with crisp syntax highlighting and 45+ editor themes.',
    image: '/images/columns/code.jpg',
    imageAlt: '3D illustration of Pebble Code Snippets clipboard column',
    pills: ['Ctrl+2', '50+ Langs'],
    pastelHeader: 'from-[#dcf9b8] via-[#effcd9] to-[#ffffff]',
    stats: ['45+ Themes', 'Devicon', 'Local'],
    formatTitle: 'Highlight.js',
    formatSub: 'Auto-detected',
    icon: Code2,
    iconBg: 'bg-lime-500/15 text-lime-700 dark:text-lime-400'
  },
  {
    id: 'links',
    title: 'Clean Links',
    description:
      'Strips utm_*, fbclid, and gclid tracking parameters automatically while showing page titles and favicons.',
    image: '/images/columns/links.jpg',
    imageAlt: '3D illustration of Pebble Clean Links clipboard column',
    pills: ['Ctrl+3', 'Tracker-Free'],
    pastelHeader: 'from-[#ffe0c2] via-[#fff0e0] to-[#ffffff]',
    stats: ['30+ Trackers', 'Favicons', 'Clean URL'],
    formatTitle: 'URL Cleaner',
    formatSub: 'Toggleable',
    icon: Link2,
    iconBg: 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
  },
  {
    id: 'files',
    title: 'Files & Folders',
    description:
      'Copy one file or an entire File Explorer folder, grouped into one native drop with real Windows icons.',
    image: '/images/columns/files.jpg',
    imageAlt: '3D illustration of Pebble Files and Folders clipboard column',
    pills: ['Ctrl+4', 'Native Drop'],
    pastelHeader: 'from-[#ffd1e3] via-[#ffe8f1] to-[#ffffff]',
    stats: ['Multi-File', 'Win Icons', 'Folders'],
    formatTitle: 'FileDropList',
    formatSub: 'Windows native',
    icon: Folder,
    iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
  },
  {
    id: 'media',
    title: 'Media & Captures',
    description:
      'Screenshots saved as lossless local PNGs alongside video first-frame thumbnails and audio metadata.',
    image: '/images/columns/media.jpg',
    imageAlt: '3D illustration of Pebble Media and Captures clipboard column',
    pills: ['Ctrl+5', 'Lossless'],
    pastelHeader: 'from-[#cfe0ff] via-[#e8f0ff] to-[#ffffff]',
    stats: ['PNG + Grid', 'FFmpeg', 'Audio'],
    formatTitle: 'Visual Gallery',
    formatSub: 'List or Grid',
    icon: ImageIcon,
    iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
  },
  {
    id: 'colors',
    title: 'Colors & Swatches',
    description:
      'Copy HEX, RGB, HSL, OKLCH, Lab, or CMYK tokens to render live swatches and convert formats on the spot.',
    image: '/images/columns/colors.jpg',
    imageAlt: '3D illustration of Pebble Colors and Swatches clipboard column',
    pills: ['Ctrl+6', '20+ Formats'],
    pastelHeader: 'from-[#ebd1ff] via-[#f5e8ff] to-[#ffffff]',
    stats: ['HEX / OKLCH', 'Swatches', 'Copy As'],
    formatTitle: 'Culori Engine',
    formatSub: '1-click convert',
    icon: Palette,
    iconBg: 'bg-purple-500/15 text-purple-600 dark:text-purple-400'
  }
]

export function ColumnsStrip() {
  const [activeId, setActiveId] = useState<ColumnId>('code')

  return (
    <section
      aria-labelledby="columns-heading"
      className="section-shell relative"
    >
      {/* Soft ambient sky-to-surface atmospheric wash matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 top-1/4 bg-[radial-gradient(ellipse_85%_65%_at_50%_60%,rgba(56,189,248,0.12),transparent_72%)] dark:bg-[radial-gradient(ellipse_85%_65%_at_50%_60%,rgba(250,204,21,0.06),transparent_72%)]"
      />

      <div className="section-inner relative">
        {/* Centered Header with Torn Highlighter Ribbon */}
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium tracking-wide text-muted sm:text-sm">
            Six Auto-Sorted Columns
          </p>

          <h2
            id="columns-heading"
            className="mt-4 font-display text-[clamp(1.4rem,4.5vw,2.75rem)] font-bold leading-[1.12] tracking-[-0.03em] text-text"
          >
            <span className="relative inline-block px-3.5 py-0.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 460 68"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -inset-x-1 -inset-y-0.5 -z-10 h-[calc(100%+4px)] w-[calc(100%+8px)] text-sky-400/30 dark:text-primary-500/20"
              >
                <path
                  d="M4 10 L42 5 L92 11 L148 5 L208 9 L274 4 L342 10 L402 6 L456 9 L458 58 L412 63 L354 58 L292 64 L228 59 L160 63 L96 58 L38 63 L2 59 Z"
                  fill="currentColor"
                />
              </svg>
              <span>Columns Built for Your</span>
            </span>
            <br />
            <span>Real Workflow</span>
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            Everything you press <kbd className="kbd-key mx-0.5 font-mono text-[10.5px]">Ctrl+C</kbd>{' '}
            on lands in its own dedicated column, automatically sorted, searchable, and 100% local.
          </p>
        </Reveal>

        {/* 3×2 Pastel-Header Showcase Card Grid (Swipe Carousel on Mobile) */}
        <Reveal delay={0.05} staggerChildren className="mt-10 sm:mt-12">
          <MobileCarousel
            itemCount={COLUMNS.length}
            label="Six Pebble columns"
            desktopGridClassName="md:grid-cols-2 lg:grid-cols-3 md:gap-6"
          >
            {COLUMNS.map((col) => {
              const Icon = col.icon
              const isActive = col.id === activeId

              return (
                <div
                  key={col.id}
                  data-carousel-slide
                  data-reveal-item
                  onClick={() => setActiveId(col.id)}
                  className={`mobile-carousel-slide group flex cursor-pointer flex-col overflow-hidden rounded-[26px] border bg-surface transition-[transform,box-shadow,border-color] duration-200 ${
                    isActive
                      ? 'border-border-strong shadow-[0_24px_60px_-15px_rgba(0,0,0,0.22)] dark:border-primary-500/45 dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)]'
                      : 'border-border shadow-md hover:border-border-strong hover:shadow-xl'
                  }`}
                >
                  {/* Pastel Gradient Header with Floating Pills + 3D Illustration */}
                  <div
                    className={`relative bg-gradient-to-b ${col.pastelHeader} px-5 pt-4 pb-2`}
                  >
                    {/* Top-left floating pill tags */}
                    <div className="relative z-10 flex items-center gap-2">
                      {col.pills.map((pill) => (
                        <span
                          key={pill}
                          className="rounded-full bg-white/85 px-3 py-1 font-mono text-[11px] font-semibold text-zinc-800 shadow-sm backdrop-blur-sm"
                        >
                          {pill}
                        </span>
                      ))}
                    </div>

                    {/* Centered 3D Illustration seamlessly blended onto pastel header */}
                    <div className="relative mx-auto mt-1 flex aspect-[4/3] max-h-44 items-center justify-center">
                      <img
                        src={col.image}
                        alt={col.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="hover-scale-subtle aspect-square h-36 w-36 object-contain mix-blend-multiply sm:h-44 sm:w-44"
                      />
                    </div>
                  </div>

                  {/* Clean Card Body */}
                  <div className="flex flex-1 flex-col justify-between bg-surface px-5 pt-3 pb-5">
                    <div>
                      <h3 className="font-display text-xl font-bold tracking-tight text-text">
                        {col.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted sm:text-[13px]">
                        {col.description}
                      </p>

                      {/* 3-Item Compact Spec Meta Row */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5 text-[11px] text-subtle">
                        <span className="inline-flex items-center gap-1">
                          <Zap className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                          <span className="font-medium text-text">{col.stats[0]}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Search className="h-3.5 w-3.5 text-subtle" aria-hidden="true" />
                          <span>{col.stats[1]}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                          <span>{col.stats[2]}</span>
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row: Format Badge + Interactive Pill Button */}
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${col.iconBg}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-text">
                            {col.formatTitle}
                          </div>
                          <div className="truncate text-[11px] text-subtle">{col.formatSub}</div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveId(col.id)
                        }}
                        aria-pressed={isActive}
                        className={`press-feedback inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full px-4 text-xs font-semibold transition-colors duration-150 ${
                          isActive
                            ? 'bg-text text-bg shadow-lg'
                            : 'border border-border bg-surface text-text hover:border-border-strong hover:bg-surface-2'
                        }`}
                      >
                        {isActive ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Active
                          </span>
                        ) : (
                          'Preview'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </MobileCarousel>
        </Reveal>
      </div>
    </section>
  )
}
