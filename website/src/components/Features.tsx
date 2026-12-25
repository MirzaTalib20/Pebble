'use client'

import React, { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Check,
  Globe,
  Maximize2,
  Pause,
  Pin,
  Play,
  Search,
  Sparkles,
  Volume2,
  VolumeX
} from 'lucide-react'
import { FEATURES_DATA, type FeatureMockupId } from '@/data/features'
import { Reveal } from './Reveal'

function FeatureVideo({ src, label }: { src: string; label: string }) {
  const prefersReduced = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(!prefersReduced)
  const [isMuted, setIsMuted] = useState(true)

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      void video.play()
    } else {
      video.pause()
    }
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    const nextMuted = !video.muted
    video.muted = nextMuted
    setIsMuted(nextMuted)
  }

  const handleFullscreen = () => {
    const video = videoRef.current
    if (!video) return
    if (video.requestFullscreen) {
      void video.requestFullscreen()
    }
  }

  return (
    <div className="group relative overflow-hidden rounded-[20px] border border-border bg-bg shadow-2xl">
      <video
        ref={videoRef}
        src={src}
        autoPlay={!prefersReduced}
        loop
        muted={isMuted}
        playsInline
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onClick={togglePlay}
        aria-label={`Pebble ${label} demo video`}
        className="block aspect-video w-full cursor-pointer object-cover"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/15 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100" />

      <div
        className={`absolute bottom-3 right-3 flex items-center gap-1.5 transition-opacity duration-200 ${
          isPlaying
            ? 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
            : 'opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? `Pause ${label} video` : `Play ${label} video`}
          className="press-feedback inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-black/85"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? `Unmute ${label} video` : `Mute ${label} video`}
          title={isMuted ? 'Unmute' : 'Mute'}
          className="press-feedback inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white backdrop-blur-md transition-colors hover:bg-black/85"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={handleFullscreen}
          aria-label={`Watch ${label} video fullscreen`}
          title="Fullscreen"
          className="press-feedback inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white backdrop-blur-md transition-colors hover:bg-black/85"
        >
          <Maximize2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function SearchPinsMockup() {
  const allItems = [
    { id: '1', label: 'ssh deploy@prod.internal', tag: 'Code', pinned: true },
    { id: '2', label: 'Invoice #2025-104: Quarterly Summary', tag: 'Text', pinned: true },
    { id: '3', label: 'https://nextjs.org/docs/app', tag: 'Links', pinned: false },
    { id: '4', label: 'oklch(70.8% 0.157 56.14)', tag: 'Colors', pinned: false }
  ]
  const [filter, setFilter] = useState('deploy')
  const matched = allItems.filter((item) =>
    filter.trim() === ''
      ? true
      : item.label.toLowerCase().includes(filter.trim().toLowerCase()) ||
        item.tag.toLowerCase().includes(filter.trim().toLowerCase())
  )

  return (
    <div className="rounded-[24px] border border-border bg-surface p-5 shadow-2xl">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
          aria-hidden="true"
        />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Try fuzzy search demo"
          placeholder="Try typing 'deploy', 'docs', or clear..."
          className="min-h-[44px] w-full rounded-full border border-border bg-bg py-2.5 pl-10 pr-4 text-base text-text placeholder:text-subtle focus:border-primary-500 focus:outline-none sm:text-sm"
        />
      </div>

      <div className="mt-3 space-y-2">
        {matched.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2.5 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              {item.pinned && (
                <Pin className="h-3.5 w-3.5 shrink-0 fill-current text-accent" aria-hidden="true" />
              )}
              <span className="truncate font-mono text-text">{item.label}</span>
            </div>
            <span className="ml-2 shrink-0 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-subtle">
              {item.tag}
            </span>
          </div>
        ))}
        {matched.length === 0 && (
          <div className="py-4 text-center text-xs text-subtle">
            No matches. Clear the search box to see all items.
          </div>
        )}
      </div>
    </div>
  )
}

function LinkCleaningMockup() {
  const [cleaned, setCleaned] = useState(true)

  return (
    <div className="rounded-[24px] border border-border bg-surface p-5 shadow-2xl">
      <div className="mb-3.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-text">
          <Globe className="h-4 w-4 text-accent" aria-hidden="true" />
          Tracking Cleaner
        </span>
        <button
          type="button"
          onClick={() => setCleaned((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
            cleaned
              ? 'border-primary-500/35 bg-primary-500/15 text-accent'
              : 'border-border bg-surface-2 text-muted hover:text-text'
          }`}
        >
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {cleaned ? 'Clean URL (On)' : 'Original URL'}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-bg p-4 font-mono text-xs leading-relaxed">
        <span className="text-accent">https://example.com/blog/windows-clipboard</span>
        <AnimatePresence initial={false}>
          {!cleaned && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="break-all text-rose-400/90 line-through decoration-rose-500/60"
            >
              ?utm_source=newsletter&amp;utm_medium=email&amp;fbclid=IwAR3x9k2Q&amp;gclid=Cj0KCQ
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-3 text-xs text-subtle">
        {cleaned
          ? 'Stripped 4 tracking parameters automatically. Click the pill to compare.'
          : 'Raw URL contains utm_source, utm_medium, fbclid, and gclid.'}
      </p>
    </div>
  )
}

function AltPreviewMockup() {
  const [previewOpen, setPreviewOpen] = useState(true)

  return (
    <div className="rounded-[24px] border border-border bg-surface p-5 shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs text-muted">
          Hold <kbd className="kbd-key mx-0.5 font-mono">Alt</kbd> + Hover
        </span>
        <button
          type="button"
          onClick={() => setPreviewOpen((v) => !v)}
          className="rounded-full border border-primary-500/30 bg-primary-500/10 px-3 py-1 text-[11px] font-semibold text-accent hover:bg-primary-500/20"
        >
          {previewOpen ? 'Hide preview' : 'Simulate Alt+Hover'}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-surface-2 p-3 text-xs text-muted">
        <div className="truncate font-mono text-text">
          function debounce&lt;T extends (...args: unknown[]) =&gt; void&gt;(fn: T, ms = 250) ...
        </div>
        <div className="mt-1 font-mono text-[10.5px] text-subtle">VS Code · 2m ago</div>
      </div>

      <AnimatePresence>
        {previewOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="mt-3 rounded-2xl border border-primary-500/45 bg-bg p-3.5 shadow-xl"
          >
            <div className="mb-2 flex items-center justify-between font-mono text-[10.5px]">
              <span className="uppercase text-accent">Full Preview · TypeScript</span>
              <span className="text-subtle">Release Alt to close</span>
            </div>
            <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-muted">
{`function debounce<T extends (...args: unknown[]) => void>(
  fn: T,
  ms = 250
) {
  let timer: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}`}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function KeyboardMockup() {
  const shortcuts = [
    { keys: ['Ctrl', 'Shift', 'V'], label: 'Open panel near cursor' },
    { keys: ['Ctrl', '1-6'], label: 'Switch columns instantly' },
    { keys: ['↑', '↓'], label: 'Move through history' },
    { keys: ['Enter'], label: 'Copy item back & hide' },
    { keys: ['Alt', 'Hover'], label: 'Large item preview' },
    { keys: ['Esc'], label: 'Close panel' }
  ]

  return (
    <div className="rounded-[24px] border border-border bg-surface p-5 shadow-2xl">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {shortcuts.map((sc) => (
          <div
            key={sc.label}
            className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface-2 px-3.5 py-2.5"
          >
            <span className="text-xs text-muted">{sc.label}</span>
            <span className="flex shrink-0 items-center gap-1">
              {sc.keys.map((k) => (
                <kbd key={k} className="kbd-key font-mono">
                  {k}
                </kbd>
              ))}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function FeatureVisual({ id }: { id: FeatureMockupId }) {
  switch (id) {
    case 'code':
      return (
        <FeatureVideo
          src="/videos/Pebble%20code%20detection.mp4"
          label="automatic code detection"
        />
      )
    case 'colors-files':
      return (
        <FeatureVideo
          src="/videos/Pebble%20colours%20and%20files.mp4"
          label="colors and files"
        />
      )
    case 'search-pins':
      return <SearchPinsMockup />
    case 'link-cleaning':
      return <LinkCleaningMockup />
    case 'alt-preview':
      return <AltPreviewMockup />
    case 'keyboard':
      return <KeyboardMockup />
  }
}

export function Features() {
  const primaryFeatures = FEATURES_DATA.slice(0, 2)
  const additionalFeatures = FEATURES_DATA.slice(2)
  const [activeTabId, setActiveTabId] = useState<FeatureMockupId>(additionalFeatures[0].id)

  return (
    <section id="features" aria-labelledby="features-heading" className="section-shell">
      <div className="section-inner">
        {/* Primary Stacked Showcase Blocks */}
        <div className="space-y-16 sm:space-y-28">
          {primaryFeatures.map((feature, index) => {
            const reversed = index % 2 === 1
            return (
              <Reveal key={feature.id}>
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-14">
                  <div className={`lg:col-span-5 ${reversed ? 'lg:order-2' : 'lg:order-1'}`}>
                    <span className="inline-flex rounded-full border border-primary-500/30 bg-primary-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                      {feature.badge}
                    </span>
                    <h2
                      id={index === 0 ? 'features-heading' : undefined}
                      className="mt-4 font-display text-[clamp(1.4rem,4.5vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-text"
                    >
                      {feature.title}
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
                      {feature.description}
                    </p>
                    <ul className="mt-6 space-y-2.5 text-sm text-muted">
                      {feature.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2.5">
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Mesh-framed showcase card */}
                  <div className={`lg:col-span-7 ${reversed ? 'lg:order-1' : 'lg:order-2'}`}>
                    <div className="mesh-backdrop rounded-[28px] border border-border p-4 sm:p-7">
                      <FeatureVisual id={feature.id} />
                    </div>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>

        {/* CopyHaste-style 2-Column Interactive Split Tablist ("Additional features") */}
        <Reveal className="mt-20 sm:mt-32">
          <div className="mb-8 sm:mb-10">
            <h2 className="font-display text-[clamp(1.4rem,4.5vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-text">
              Additional features
            </h2>
            <p className="mt-3 max-w-xl text-base text-muted">
              Fuzzy search, link cleaning, Alt-hover preview, and keyboard-first shortcuts, built in
              without clutter.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left vertical tablist */}
            <div
              role="tablist"
              aria-label="Additional Pebble features"
              className="divide-y divide-border border-y border-border lg:col-span-5"
            >
              {additionalFeatures.map((feat) => {
                const active = feat.id === activeTabId
                return (
                  <button
                    key={feat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTabId(feat.id)}
                    className="relative w-full py-5 pl-4 text-left transition-colors"
                  >
                    {active && (
                      <motion.span
                        layoutId="activeFeatureBar"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="bg-yellow-grad absolute bottom-4 left-0 top-4 w-[3px] rounded-full"
                        aria-hidden="true"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`font-display text-lg font-bold tracking-tight transition-colors ${
                          active ? 'text-text' : 'text-subtle hover:text-muted'
                        }`}
                      >
                        {feat.badge}
                      </h3>
                      {active && (
                        <motion.span
                          layoutId="activeFeatureDot"
                          className="h-2 w-2 rounded-full bg-primary-500"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p
                      className={`mt-1.5 text-sm leading-relaxed transition-colors ${
                        active ? 'text-muted' : 'text-subtle/80'
                      }`}
                    >
                      {feat.description}
                    </p>
                  </button>
                )
              })}
            </div>

            {/* Right mesh-framed interactive preview viewport */}
            <div className="mesh-backdrop rounded-[28px] border border-border p-4 sm:p-7 lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTabId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <FeatureVisual id={activeTabId} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
