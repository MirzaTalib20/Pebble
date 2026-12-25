'use client'

import React from 'react'
import { Layers, Search, ShieldCheck, Zap } from 'lucide-react'
import { MobileCarousel } from './MobileCarousel'
import { Reveal } from './Reveal'

interface PillarCard {
  id: string
  index: string
  kicker: string
  title: string
  description: string
  icon: React.FC<{ className?: string }>
  preview: React.ReactNode
}

const PILLAR_CARDS: PillarCard[] = [
  {
    id: 'auto-sort',
    index: '01',
    kicker: 'Capture effortlessly',
    title: 'Auto-Sort',
    description:
      'Every copy is automatically classified into Text, Code, Links, Files, Media, or Colors with no manual folders needed.',
    icon: Layers,
    preview: (
      <div className="flex flex-wrap gap-1.5">
        {[
          { name: 'Text', dot: 'bg-zinc-400' },
          { name: 'Code', dot: 'bg-blue-400' },
          { name: 'Links', dot: 'bg-sky-400' },
          { name: 'Files', dot: 'bg-amber-400' },
          { name: 'Media', dot: 'bg-pink-400' },
          { name: 'Colors', dot: 'bg-emerald-400' }
        ].map((col) => (
          <span
            key={col.name}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[10.5px] text-muted"
          >
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${col.dot}`} />
            {col.name}
          </span>
        ))}
      </div>
    )
  },
  {
    id: 'instant-search',
    index: '02',
    kicker: 'Find in a keystroke',
    title: 'Instant Search',
    description:
      'Start typing anywhere in the panel to fuzzy-search text, filenames, URLs, code languages, and color values.',
    icon: Search,
    preview: (
      <div className="rounded-xl border border-border bg-surface px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] text-text">
            <Search className="h-3 w-3 text-accent" aria-hidden="true" />
            <span>tailwind config</span>
          </span>
          <span className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-subtle">
            &lt;5ms
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2 font-mono text-[10px] text-subtle">
          <span>3 matches across Code &amp; Files</span>
          <span className="text-emerald-400">↵ Copy</span>
        </div>
      </div>
    )
  },
  {
    id: 'zero-leaks',
    index: '03',
    kicker: 'Stay in control',
    title: 'Zero Leaks',
    description:
      'Built-in privacy filters skip password managers, API keys, JWTs, and private keys before anything touches disk.',
    icon: ShieldCheck,
    preview: (
      <div className="space-y-1.5 rounded-xl border border-border bg-surface px-3 py-2.5 font-mono text-[10.5px]">
        <div className="flex items-center justify-between text-muted">
          <span>Secrets &amp; tokens</span>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-400">
            Skipped
          </span>
        </div>
        <div className="flex items-center justify-between text-muted">
          <span>Storage</span>
          <span className="text-text">Local SQLite</span>
        </div>
      </div>
    )
  },
  {
    id: 'built-for-speed',
    index: '04',
    kicker: 'Work without limits',
    title: 'Built for Speed',
    description:
      'Lives quietly in your Windows system tray and opens near your cursor on demand, even completely offline.',
    icon: Zap,
    preview: (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2.5">
        <span className="inline-flex items-center gap-1">
          <kbd className="kbd-key font-mono text-[10px]">Ctrl</kbd>
          <span className="text-[10px] text-subtle">+</span>
          <kbd className="kbd-key font-mono text-[10px]">Shift</kbd>
          <span className="text-[10px] text-subtle">+</span>
          <kbd className="kbd-key font-mono text-[10px]">V</kbd>
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
          Offline
        </span>
      </div>
    )
  }
]

export function WhyPebbleMatters() {
  return (
    <section
      aria-labelledby="why-pebble-heading"
      className="section-shell relative"
    >
      <div className="section-inner">
        <div className="relative overflow-hidden rounded-[28px] border border-border bg-surface px-5 py-12 shadow-2xl sm:rounded-[36px] sm:px-10 sm:py-16">
          {/* Subtle ambient glow at bottom edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/2 h-56 w-[min(960px,110%)] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(143,227,193,0.14)_0%,rgba(250,204,21,0.08)_45%,transparent_72%)] blur-2xl"
          />

          {/* Centered Header */}
          <Reveal className="relative z-10 mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center rounded-full border border-border bg-surface-2/80 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
              Why does it matter?
            </span>

            <h2
              id="why-pebble-heading"
              className="mt-5 font-display text-[clamp(1.6rem,4.5vw,2.85rem)] font-bold leading-[1.1] tracking-[-0.03em] text-text"
            >
              A Clipboard Built for{' '}
              <span className="relative inline-block whitespace-nowrap px-2.5 py-0.5">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 64"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute -inset-x-0.5 inset-y-0 -z-10 h-full w-[calc(100%+4px)] text-primary-500/25 dark:text-primary-500/20"
                >
                  <path
                    d="M4 10 L38 6 L84 11 L136 5 L192 9 L254 5 L316 9 L318 55 L264 60 L204 56 L142 60 L82 55 L28 59 L2 55 Z"
                    fill="currentColor"
                  />
                </svg>
                <span>Real Workflows</span>
              </span>
            </h2>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Pebble keeps every snippet, file, link, and color you copy organized locally, ready the
              instant you need it.
            </p>
          </Reveal>

          {/* 4-Column Pillar Grid (Swipe Carousel on Mobile) */}
          <Reveal delay={0.05} staggerChildren className="relative z-10 mt-10 sm:mt-12">
            <MobileCarousel
              itemCount={PILLAR_CARDS.length}
              label="Why Pebble matters"
              desktopGridClassName="md:grid-cols-2 lg:grid-cols-4 md:gap-4"
            >
              {PILLAR_CARDS.map((card) => {
                const Icon = card.icon
                return (
                  <div
                    key={card.id}
                    data-carousel-slide
                    data-reveal-item
                    className="mobile-carousel-slide group flex flex-col justify-between rounded-[24px] border border-border bg-surface-2/65 p-5 shadow-sm transition-colors duration-200 hover:border-border-strong hover:bg-surface-2"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-accent transition-colors group-hover:border-border-strong">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-[11px] font-medium text-subtle">
                          {card.index}
                        </span>
                      </div>

                      <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-subtle">
                        {card.kicker}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-text">
                        {card.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {card.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-2">{card.preview}</div>
                  </div>
                )
              })}
            </MobileCarousel>
          </Reveal>

          {/* Balanced Bottom Note with Mascot */}
          <Reveal
            delay={0.1}
            className="relative z-10 mt-10 flex flex-col items-center justify-center gap-3 border-t border-border/70 pt-8 text-center sm:flex-row sm:gap-4 sm:text-left"
          >
            <img
              src="/mascot-512.png"
              alt="Pebble mascot"
              loading="lazy"
              decoding="async"
              className="hover-scale-subtle aspect-square h-12 w-12 shrink-0 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.28)]"
            />
            <p className="text-sm text-muted">
              <span className="font-semibold text-text">Local-first by design.</span> No accounts,
              no cloud sync, and zero telemetry. Everything stays on your Windows PC.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
