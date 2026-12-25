'use client'

import React, { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Eye,
  Keyboard,
  LayoutGrid,
  Link2,
  Palette,
  ShieldCheck
} from 'lucide-react'
import { Reveal } from './Reveal'

type MentionCategory = 'all' | 'workflow' | 'privacy' | 'visuals'

interface MentionItem {
  id: string
  index: string
  category: Exclude<MentionCategory, 'all'>
  tag: string
  icon: React.FC<{ className?: string }>
  title: string
  description: React.ReactNode
  imageSlug: string
  imageAlt: string
}

const CATEGORIES: Array<{ id: MentionCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'workflow', label: 'Workflow' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'visuals', label: 'Visuals' }
]

const MENTIONS: MentionItem[] = [
  {
    id: 'secrets',
    index: '01',
    category: 'privacy',
    tag: 'Privacy',
    icon: ShieldCheck,
    title: 'Passwords & API keys stay out',
    description: (
      <>
        Automatically skips AWS, OpenAI, GitHub, and Stripe keys, JWTs, PEM blocks, plus Windows
        password-manager markers and your excluded apps or URLs.
      </>
    ),
    imageSlug: '01-passwords-api-keys',
    imageAlt: 'Pebble Settings Privacy panel showing password manager, API key filtering, and excluded apps'
  },
  {
    id: 'shortcuts',
    index: '02',
    category: 'workflow',
    tag: 'Workflow',
    icon: Keyboard,
    title: 'Custom hotkey & keyboard flow',
    description: (
      <>
        Summon the panel near your cursor with{' '}
        <kbd className="kbd-key mx-0.5 font-mono text-[10.5px]">Ctrl+Shift+V</kbd>, jump columns
        with <kbd className="kbd-key mx-0.5 font-mono text-[10.5px]">Ctrl+1-6</kbd>, and hit Enter
        to copy back without auto-paste surprises.
      </>
    ),
    imageSlug: '02-hotkey',
    imageAlt: 'Pebble Settings Shortcuts panel showing custom global hotkey and keyboard shortcuts'
  },
  {
    id: 'view-modes',
    index: '03',
    category: 'visuals',
    tag: 'Visuals',
    icon: LayoutGrid,
    title: 'Compact List or visual Grid',
    description: (
      <>
        Flip between a dense scannable list for text and code or a visual grid for screenshots,
        colors, and media, in a resizable window that remembers its size.
      </>
    ),
    imageSlug: '03-list-grid',
    imageAlt: 'Pebble List and Grid layout view toggle preview'
  },
  {
    id: 'link-clean',
    index: '04',
    category: 'privacy',
    tag: 'Privacy',
    icon: Link2,
    title: 'Automatic tracker stripping',
    description: (
      <>
        Trims <code className="font-mono text-xs text-text">utm_*</code>,{' '}
        <code className="font-mono text-xs text-text">fbclid</code>,{' '}
        <code className="font-mono text-xs text-text">gclid</code>, and 30+ referral parameters on
        copy while keeping page titles and favicons readable.
      </>
    ),
    imageSlug: '04-tracker-stripping',
    imageAlt: 'Pebble Settings Links panel showing automatic URL tracker parameter stripping'
  },
  {
    id: 'alt-preview',
    index: '05',
    category: 'workflow',
    tag: 'Workflow',
    icon: Eye,
    title: 'Hold Alt to peek at full items',
    description: (
      <>
        Hold <kbd className="kbd-key mx-0.5 font-mono text-[10.5px]">Alt</kbd> while hovering any
        card to inspect a full code snippet, paragraph, color table, or high-res screenshot without
        clicking.
      </>
    ),
    imageSlug: '05-alt-peek',
    imageAlt: 'Pebble Alt plus hover full item preview overlay'
  },
  {
    id: 'code-themes',
    index: '06',
    category: 'visuals',
    tag: 'Visuals',
    icon: Palette,
    title: '45+ bundled syntax themes',
    description: (
      <>
        Pick from GitHub Dark, Tokyo Night, Nord, Monokai, Dracula, and dozens more. Every
        highlight.js stylesheet ships offline inside the app.
      </>
    ),
    imageSlug: '06-syntax-themes',
    imageAlt: 'Pebble Settings Code panel showing syntax highlighting color theme picker'
  }
]

const EASE_OUT = [0.23, 1, 0.32, 1] as const

function MentionPicture({
  slug,
  alt,
  className,
  loading = 'lazy'
}: {
  slug: string
  alt: string
  className?: string
  loading?: 'eager' | 'lazy'
}) {
  return (
    <picture>
      <source srcSet={`/images/worthy-mentions/webp/${slug}@2x.webp`} type="image/webp" />
      <img
        src={`/images/worthy-mentions/png/${slug}.png`}
        srcSet={`/images/worthy-mentions/png/${slug}.png 1x, /images/worthy-mentions/png/${slug}@2x.png 2x`}
        alt={alt}
        loading={loading}
        decoding="async"
        className={className}
      />
    </picture>
  )
}

export function WorthyMentions() {
  const prefersReduced = useReducedMotion()
  const [category, setCategory] = useState<MentionCategory>('all')
  const [activeId, setActiveId] = useState<string>(MENTIONS[0].id)

  const visibleItems =
    category === 'all' ? MENTIONS : MENTIONS.filter((item) => item.category === category)

  const activeItem =
    visibleItems.find((item) => item.id === activeId) ?? visibleItems[0] ?? MENTIONS[0]

  const handleCategoryChange = (next: MentionCategory) => {
    setCategory(next)
    const nextList = next === 'all' ? MENTIONS : MENTIONS.filter((item) => item.category === next)
    if (nextList.length > 0 && !nextList.some((i) => i.id === activeId)) {
      setActiveId(nextList[0].id)
    }
  }

  return (
    <section aria-labelledby="worthy-mentions-heading" className="section-shell">
      <div className="section-inner">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Editorial Intro + Live Full-Size Preview Stage */}
          <Reveal className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
                Small Details
              </span>

              <h2
                id="worthy-mentions-heading"
                className="mt-4 font-display text-[clamp(1.4rem,4.5vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-text"
              >
                Worthy mentions.
              </h2>

              <p className="mt-3.5 text-sm leading-relaxed text-muted sm:text-base">
                The quiet Windows-native touches you don&apos;t have to configure, built into
                Pebble so everyday copy-paste stays effortless.
              </p>

              {/* Horizontally Scrollable Single-Row Category Filter Pills (44px tall) */}
              <div
                role="tablist"
                aria-label="Filter worthy mentions by category"
                className="no-scrollbar mt-5 flex flex-nowrap items-center gap-2 overflow-x-auto pb-1"
              >
                {CATEGORIES.map((cat) => {
                  const active = category === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleCategoryChange(cat.id)}
                      className={`press-feedback min-h-[44px] shrink-0 rounded-full border px-4 text-xs font-semibold transition-[background-color,border-color,color] duration-150 ${
                        active
                          ? 'border-primary-500/50 bg-primary-500/15 text-accent'
                          : 'border-border bg-surface text-muted hover:border-border-strong hover:text-text'
                      }`}
                    >
                      {cat.label}
                    </button>
                  )
                })}
              </div>

              {/* Desktop Sticky Full-Size Image Preview Stage */}
              <div className="mt-7 hidden overflow-hidden rounded-[22px] border border-border bg-surface shadow-2xl lg:block">
                <div className="relative aspect-[3/2] w-full overflow-hidden bg-surface-2">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeItem.id}
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      className="h-full w-full"
                    >
                      <MentionPicture
                        slug={activeItem.imageSlug}
                        alt={activeItem.imageAlt}
                        loading="eager"
                        className="h-full w-full object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-2/60 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-accent">
                      {activeItem.index}
                    </span>
                    <span className="truncate text-xs font-semibold text-text">
                      {activeItem.title}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 font-mono text-[10px] text-subtle">
                    {activeItem.tag}
                  </span>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right Architectural Hairline-Divided Ledger with Inline Thumbnails */}
          <Reveal delay={0.06} className="lg:col-span-7">
            <div className="divide-y divide-border border-y border-border">
              <AnimatePresence mode="popLayout" initial={false}>
                {visibleItems.map((item) => {
                  const Icon = item.icon
                  const isActive = item.id === activeItem.id

                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      layout={!prefersReduced}
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      onMouseEnter={() => setActiveId(item.id)}
                      onFocus={() => setActiveId(item.id)}
                      onClick={() => setActiveId(item.id)}
                      aria-pressed={isActive}
                      className={`group relative flex w-full flex-col gap-4 py-5 text-left transition-colors duration-200 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-4 sm:py-6 ${
                        isActive ? 'bg-surface/75' : 'hover:bg-surface/40'
                      }`}
                    >
                      {/* Active left accent bar */}
                      <span
                        aria-hidden="true"
                        className={`bg-yellow-grad absolute bottom-4 left-0 top-4 w-[3px] rounded-full transition-opacity duration-200 ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      />

                      {/* Index + Icon + Copy */}
                      <div className="flex min-w-0 flex-1 items-start gap-3.5">
                        <div className="flex shrink-0 flex-col items-center gap-1.5 pt-0.5">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors duration-200 ${
                              isActive
                                ? 'border-primary-500/45 bg-primary-500/12 text-accent'
                                : 'border-border bg-surface text-muted group-hover:border-border-strong group-hover:text-text'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-subtle">
                            {item.index}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold tracking-tight text-text sm:text-lg">
                              {item.title}
                            </h3>
                            <span className="rounded-full border border-border bg-surface-2 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-subtle">
                              {item.tag}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-muted">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      {/* Inline Image Thumbnail (Full-width on mobile, crisp 3:2 thumb on sm+) */}
                      <div
                        className={`w-full shrink-0 overflow-hidden rounded-2xl border bg-surface-2 transition-[border-color,transform,box-shadow] duration-200 sm:w-36 sm:rounded-xl md:w-40 ${
                          isActive
                            ? 'border-primary-500/55 shadow-md ring-1 ring-primary-500/25'
                            : 'border-border group-hover:border-border-strong'
                        }`}
                      >
                        <div className="aspect-[3/2] w-full overflow-hidden">
                          <MentionPicture
                            slug={item.imageSlug}
                            alt={item.imageAlt}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      </div>
                    </motion.button>
                  )
                })}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
