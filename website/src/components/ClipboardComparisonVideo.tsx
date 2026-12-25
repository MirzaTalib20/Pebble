'use client'

import React, { useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { ArrowRight, Maximize2, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { Reveal } from './Reveal'

const HIGHLIGHTS = [
  {
    before: '25-item cap',
    after: 'Up to 200 items',
    detail: 'Keep your full working day without old copies getting pushed out.'
  },
  {
    before: 'Wiped on restart',
    after: 'Persists locally',
    detail: 'Saved in a local SQLite database so your history survives every reboot.'
  },
  {
    before: 'Flat list, no search',
    after: '7 columns + search',
    detail: 'Files, code, links, media, and colors sorted and found in a keystroke.'
  }
]

export function ClipboardComparisonVideo() {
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
    <section
      id="comparison"
      aria-labelledby="comparison-heading"
      className="section-shell"
    >
      <div className="section-inner">
        <Reveal className="mb-10 grid grid-cols-1 items-end gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
              Pebble vs. Win+V
            </span>
            <h2
              id="comparison-heading"
              className="mt-4 font-display text-[clamp(1.4rem,4.5vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-text"
            >
              Outgrow the built-in Windows clipboard.
            </h2>
          </div>
          <div className="lg:col-span-4 lg:text-right">
            <p className="text-sm leading-relaxed text-muted">
              <kbd className="kbd-key mx-0.5 font-mono">Win+V</kbd> stops at 25 items and forgets
              everything on restart. Pebble keeps it all sorted and searchable.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.05}>
          <div className="mesh-backdrop rounded-[28px] border border-border p-4 sm:p-7">
            <div className="group relative overflow-hidden rounded-[20px] border border-border bg-bg shadow-2xl">
              <video
                ref={videoRef}
                src="/videos/Pebble%20vs%20the%20built-in%20clipboard.mp4"
                autoPlay={!prefersReduced}
                loop
                muted={isMuted}
                playsInline
                preload="metadata"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onClick={togglePlay}
                aria-label="Pebble versus the built-in Windows clipboard demo video"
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
                  aria-label={isPlaying ? 'Pause comparison video' : 'Play comparison video'}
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
                  aria-label={isMuted ? 'Unmute comparison video' : 'Mute comparison video'}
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
                  aria-label="Watch comparison video fullscreen"
                  title="Fullscreen"
                  className="press-feedback inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white backdrop-blur-md transition-colors hover:bg-black/85"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.after}
                className="rounded-2xl border border-border bg-surface px-5 py-4"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="text-subtle line-through">{item.before}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <span className="font-semibold text-accent">{item.after}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{item.detail}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
