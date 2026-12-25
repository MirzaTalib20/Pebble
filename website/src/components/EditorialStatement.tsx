'use client'

import React from 'react'
import { Code2, FileArchive, Palette, Sparkles, ThumbsUp } from 'lucide-react'
import { Reveal } from './Reveal'

const STATS = [
  {
    value: '8×',
    label: 'More History',
    description:
      'Keep up to 200 items in local SQLite instead of losing clips to Windows Win+V’s 25-item cap.'
  },
  {
    value: '100%',
    label: 'Local & Private',
    description:
      'Zero cloud sync, zero accounts, and automatic filtering for API keys and password managers.'
  }
]

export function EditorialStatement() {
  return (
    <section
      aria-labelledby="editorial-statement-heading"
      className="section-shell relative"
    >
      <div className="section-inner">
        <div className="relative overflow-hidden rounded-[28px] border border-border bg-surface px-5 py-12 shadow-2xl sm:rounded-[36px] sm:px-12 sm:py-20 lg:px-16 lg:py-24">
          {/* Subtle top ambient highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-primary-500/[0.06] to-transparent"
          />

          {/* Top Editorial Quote Headline with Inline Sticker Badges */}
          <Reveal className="relative mx-auto max-w-4xl text-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-2 -top-8 select-none font-display text-6xl font-bold leading-none text-subtle/35 sm:-left-6 sm:-top-10 sm:text-7xl"
            >
              &ldquo;
            </span>

            <h2
              id="editorial-statement-heading"
              className="font-display text-[clamp(1.75rem,5.2vw,3.5rem)] font-bold leading-[1.18] tracking-[-0.03em] text-text"
            >
              <span>Clipboard that </span>

              {/* Overlapping 3-badge cluster */}
              <span
                aria-hidden="true"
                className="mx-1.5 inline-flex -space-x-2.5 align-middle sm:mx-2.5"
              >
                <span className="hover-scale-subtle inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-surface bg-amber-400 text-[#0a0a09] shadow-md sm:h-12 sm:w-12">
                  <Code2 className="h-5 w-5 sm:h-6 sm:w-6" />
                </span>
                <span className="hover-scale-subtle inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-surface bg-sky-500 text-white shadow-md sm:h-12 sm:w-12">
                  <FileArchive className="h-5 w-5 sm:h-6 sm:w-6" />
                </span>
                <span className="hover-scale-subtle inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-surface bg-rose-500 text-white shadow-md sm:h-12 sm:w-12">
                  <Palette className="h-5 w-5 sm:h-6 sm:w-6" />
                </span>
              </span>

              <span> helps</span>
              <br className="hidden sm:inline" />
              <span> focused </span>

              {/* Sparkle sticker badge */}
              <span
                aria-hidden="true"
                className="hover-scale-subtle mx-1.5 inline-flex h-10 w-10 -rotate-6 items-center justify-center rounded-2xl border-2 border-surface bg-yellow-grad text-[#0a0a09] shadow-lg align-middle sm:mx-2 sm:h-12 sm:w-12"
              >
                <Sparkles className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
              </span>

              <span> minds copy</span>
              <br className="hidden sm:inline" />
              <span> faster, stay sorted, and</span>
              <br className="hidden sm:inline" />
              <span> paste </span>

              {/* Thumbs-up sticker badge */}
              <span
                aria-hidden="true"
                className="hover-scale-subtle mx-1.5 inline-flex h-10 w-10 rotate-6 items-center justify-center rounded-2xl border-2 border-border-strong bg-surface-2 text-text shadow-lg align-middle sm:mx-2 sm:h-12 sm:w-12"
              >
                <ThumbsUp className="h-5 w-5 sm:h-6 sm:w-6" />
              </span>

              <span> anywhere.</span>
            </h2>
          </Reveal>

          {/* Bottom Asymmetric Split: Metrics Left + Mascot & CTA Right */}
          <Reveal
            delay={0.08}
            className="mt-16 grid grid-cols-1 items-end gap-12 border-t border-border/70 pt-14 lg:mt-20 lg:grid-cols-12 lg:gap-10"
          >
            {/* Left: 2 Stacked Metric Rows */}
            <div className="space-y-9 lg:col-span-6">
              {STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="grid grid-cols-1 items-start gap-3 sm:grid-cols-12 sm:gap-6"
                >
                  <div className="sm:col-span-4">
                    <div className="font-display text-4xl font-semibold tracking-tight text-text sm:text-[2.75rem] sm:leading-none">
                      {stat.value}
                    </div>
                    <div className="mt-1.5 text-xs font-medium text-subtle">{stat.label}</div>
                  </div>
                  <p className="text-sm leading-relaxed text-muted sm:col-span-8 sm:pt-1">
                    {stat.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Right: Mascot Card with Dashed Flight Trail + Copy + Pill CTA */}
            <div className="flex flex-col items-start gap-7 sm:flex-row sm:items-end lg:col-span-6 lg:justify-end">
              {/* Mascot Showcase Card */}
              <div className="relative mx-auto shrink-0 sm:mx-0">
                {/* Curved dashed flight path + paper plane */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 76"
                  fill="none"
                  className="pointer-events-none absolute -right-12 -top-14 hidden h-16 w-28 sm:block"
                >
                  <path
                    d="M6 68 C 28 66, 52 52, 46 38 C 40 26, 26 38, 38 48 C 52 58, 78 44, 92 22"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                    className="text-subtle/70"
                  />
                  {/* Minimal crisp paper plane */}
                  <path
                    d="M86 16 L114 8 L99 31 L95 21 Z"
                    fill="#FACC15"
                    stroke="#0a0a09"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M114 8 L95 21"
                    stroke="#0a0a09"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>

                <div className="relative flex h-48 w-44 items-end justify-center rounded-[28px] border border-primary-500/25 bg-gradient-to-b from-primary-500/15 via-emerald-400/15 to-sky-400/15 px-4 pb-3 pt-4 shadow-inner">
                  <img
                    src="/mascot-512.png"
                    alt="Pebble clipboard mascot"
                    loading="lazy"
                    decoding="async"
                    className="hover-scale-subtle -mt-8 aspect-square h-40 w-40 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.28)]"
                  />
                </div>
              </div>

              {/* Supporting Copy */}
              <div className="max-w-xs space-y-4">
                <p className="text-sm leading-relaxed text-muted">
                  Built for developers, designers, and everyday Windows workflows where losing a
                  snippet breaks your flow.
                </p>
                <p className="text-sm leading-relaxed text-muted">
                  Press <kbd className="kbd-key mx-0.5 font-mono text-[10.5px]">Ctrl+Shift+V</kbd>{' '}
                  anywhere to find what you copied, even after a restart.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
