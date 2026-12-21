'use client'

import React from 'react'
import { Check } from 'lucide-react'
import { PRICING_TIERS } from '@/data/pricing'
import { PixelButton } from './PixelButton'
import { Reveal } from './Reveal'

export function Pricing() {
  const freeTier = PRICING_TIERS[0]
  const premiumTier = PRICING_TIERS[1]

  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="py-20 sm:py-28">
      <div className="mx-auto max-w-[1250px] px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2
            id="pricing-heading"
            className="font-display text-[clamp(2.25rem,5vw,3.6rem)] font-bold leading-[1.05] tracking-[-0.03em] text-text"
          >
            Pay once, yours forever.
          </h2>
          <p className="mt-4 text-base text-muted">
            Try every Premium feature free for 30 days. No subscription.
          </p>

          {/* Mono pill badges */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/30 bg-primary-500/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-accent">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              30-DAY TRIAL
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/30 bg-primary-500/10 px-3.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-accent">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              NO SUBSCRIPTION
            </span>
          </div>
        </Reveal>

        {/* Single Unified Split Comparison Container (CopyHaste signature layout) */}
        <Reveal delay={0.08} className="mx-auto mt-12 max-w-4xl">
          <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-[36px] border border-border bg-surface md:grid-cols-2 md:divide-x md:divide-y-0">
            {/* FREE column */}
            <div className="flex flex-col p-8 sm:p-10">
              <h3 className="font-display text-xl font-bold uppercase tracking-wider text-muted">
                {freeTier.name}
              </h3>
              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="font-display text-6xl font-medium tracking-tight text-text sm:text-7xl">
                  {freeTier.price}
                </span>
                <span className="font-mono text-sm text-subtle">/ {freeTier.altPrice} forever</span>
              </div>
              <p className="mt-3 text-sm text-subtle">{freeTier.description}</p>

              <ul className="mt-8 space-y-3.5 border-t border-border pt-7 text-sm text-muted">
                {freeTier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-3">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-subtle"
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* PREMIUM column */}
            <div className="flex flex-col bg-surface-2/40 p-8 sm:p-10">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xl font-bold uppercase tracking-wider text-text">
                  {premiumTier.name}
                </h3>
                <span className="rounded-full border border-primary-500/35 bg-primary-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-accent">
                  One-time
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-2.5">
                <span className="font-display text-6xl font-medium tracking-tight text-text sm:text-7xl">
                  {premiumTier.price}
                </span>
                <span className="font-mono text-sm text-subtle">one-time</span>
              </div>
              <p className="mt-3 text-sm text-muted">{premiumTier.description}</p>

              <ul className="mt-8 space-y-3.5 border-t border-border pt-7 text-sm text-text">
                {premiumTier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-3">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Centered CTA underneath comparison table */}
          <div className="mt-10 flex flex-col items-center text-center">
            <PixelButton label="Download, free 30-day trial" />
            <p className="mt-3.5 text-xs text-subtle">
              Unlock Premium later, once, from inside the app. Verified 100% offline.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
