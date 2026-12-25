'use client'

import React from 'react'
import { PebbleMascotBadge } from './PebbleMotion'
import { PixelButton } from './PixelButton'
import { Reveal } from './Reveal'

export function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="section-shell">
      <div className="section-inner">
        <Reveal>
          <div className="mesh-backdrop relative overflow-hidden rounded-[28px] border border-border px-5 py-12 text-center sm:rounded-[36px] sm:px-12 sm:py-24">
            <div className="relative z-10">
              <div className="mb-5 flex justify-center">
                <PebbleMascotBadge size="md" />
              </div>
              <h2
                id="cta-heading"
                className="font-display text-[clamp(1.75rem,5.5vw,3.25rem)] font-bold leading-[1.06] tracking-[-0.035em] text-text"
              >
                Never lose a copy again.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm text-muted sm:text-base">
                Install Pebble in seconds, keep everything local on your Windows PC, and press
                Ctrl+Shift+V whenever you need anything you copied.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:mt-9">
                <PixelButton label="Download for Windows" className="min-h-[48px] w-full sm:w-auto" />
                <span className="font-mono text-xs text-subtle">
                  Windows 10 &amp; 11 · Free 30-day Premium trial · Local SQLite
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
