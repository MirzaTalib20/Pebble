'use client'

import React from 'react'
import { PebbleMascotBadge } from './PebbleMotion'
import { PixelButton } from './PixelButton'
import { Reveal } from './Reveal'

export function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="py-16 sm:py-24">
      <div className="mx-auto max-w-[1250px] px-4 sm:px-6">
        <Reveal>
          <div className="mesh-backdrop relative overflow-hidden rounded-[36px] border border-border px-6 py-16 text-center sm:px-12 sm:py-24">
            <div className="relative z-10">
              <div className="mb-5 flex justify-center">
                <PebbleMascotBadge size="md" />
              </div>
              <h2
                id="cta-heading"
                className="font-display text-[clamp(2.25rem,5.5vw,4rem)] font-bold leading-[1.02] tracking-[-0.04em] text-text"
              >
                Never lose a copy again.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted">
                Install Pebble in seconds, keep everything local on your Windows PC, and press
                Ctrl+Shift+V whenever you need anything you copied.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3">
                <PixelButton label="Download for Windows" />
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
