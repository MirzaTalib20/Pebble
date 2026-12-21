'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Reveal } from './Reveal'

function PixelShieldIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 text-accent" aria-hidden="true">
      <rect x="20" y="4" width="8" height="4" fill="currentColor" />
      <rect x="12" y="8" width="24" height="4" fill="currentColor" />
      <rect x="8" y="12" width="8" height="16" fill="currentColor" />
      <rect x="32" y="12" width="8" height="16" fill="currentColor" />
      <rect x="12" y="28" width="8" height="6" fill="currentColor" />
      <rect x="28" y="28" width="8" height="6" fill="currentColor" />
      <rect x="16" y="34" width="16" height="4" fill="currentColor" />
      <rect x="20" y="38" width="8" height="4" fill="currentColor" />
      {/* Inner lock pixels */}
      <rect x="20" y="18" width="8" height="4" fill="currentColor" fillOpacity="0.45" />
      <rect x="18" y="22" width="12" height="8" fill="currentColor" fillOpacity="0.85" />
    </svg>
  )
}

function PixelKeyBlockIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 text-accent" aria-hidden="true">
      <rect x="10" y="14" width="12" height="4" fill="currentColor" />
      <rect x="6" y="18" width="4" height="10" fill="currentColor" />
      <rect x="22" y="18" width="4" height="10" fill="currentColor" />
      <rect x="10" y="28" width="12" height="4" fill="currentColor" />
      <rect x="26" y="22" width="16" height="4" fill="currentColor" />
      <rect x="34" y="26" width="4" height="6" fill="currentColor" />
      <rect x="40" y="26" width="4" height="4" fill="currentColor" />
      {/* Pixel slash */}
      <rect x="8" y="8" width="4" height="4" fill="currentColor" fillOpacity="0.55" />
      <rect x="12" y="12" width="4" height="4" fill="currentColor" fillOpacity="0.55" />
      <rect x="28" y="28" width="4" height="4" fill="currentColor" fillOpacity="0.55" />
      <rect x="32" y="32" width="4" height="4" fill="currentColor" fillOpacity="0.55" />
      <rect x="36" y="36" width="4" height="4" fill="currentColor" fillOpacity="0.55" />
    </svg>
  )
}

function PixelAppFilterIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 text-accent" aria-hidden="true">
      <rect x="6" y="8" width="36" height="4" fill="currentColor" />
      <rect x="6" y="12" width="4" height="24" fill="currentColor" />
      <rect x="38" y="12" width="4" height="24" fill="currentColor" />
      <rect x="6" y="36" width="36" height="4" fill="currentColor" />
      <rect x="12" y="14" width="4" height="4" fill="currentColor" fillOpacity="0.5" />
      <rect x="18" y="14" width="4" height="4" fill="currentColor" fillOpacity="0.5" />
      <rect x="14" y="24" width="20" height="4" fill="currentColor" />
      <rect x="18" y="20" width="4" height="12" fill="currentColor" fillOpacity="0.6" />
      <rect x="26" y="20" width="4" height="12" fill="currentColor" fillOpacity="0.6" />
    </svg>
  )
}

const PILLARS = [
  {
    icon: PixelShieldIcon,
    title: 'Local-first SQLite',
    description:
      'Your entire clipboard history lives in a local SQLite database on your Windows PC. Zero cloud sync, zero accounts, zero analytics, and zero background telemetry.'
  },
  {
    icon: PixelKeyBlockIcon,
    title: 'Passwords & API keys filtered',
    description:
      'Always skips AWS, OpenAI, Anthropic, GitHub, Stripe, Google, Slack keys, JWTs, and private keys—plus Windows password-manager markers from 1Password, Bitwarden, and KeePassXC.'
  },
  {
    icon: PixelAppFilterIcon,
    title: 'Excluded apps & instant pause',
    description:
      'Stop recording automatically whenever chosen apps are in focus or matching URLs are copied. Pause and resume anytime with one click from the Windows system tray.'
  }
]

export function Privacy() {
  return (
    <section id="privacy" aria-labelledby="privacy-heading" className="py-20 sm:py-28">
      <div className="mx-auto max-w-[1250px] px-4 sm:px-6">
        <Reveal className="mb-12 max-w-2xl">
          <span className="inline-flex rounded-full border border-primary-500/30 bg-primary-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
            Privacy by default
          </span>
          <h2
            id="privacy-heading"
            className="mt-4 font-display text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-text"
          >
            Your clipboard stays on your PC.
          </h2>
          <p className="mt-4 text-base text-muted">
            Every filter runs locally before anything is written to disk. Nothing ever leaves your
            machine.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {PILLARS.map((pillar, i) => {
            const Icon = pillar.icon
            return (
              <Reveal key={pillar.title} delay={i * 0.08}>
                <motion.div
                  whileHover={{ y: -5 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className="group flex h-full flex-col rounded-[28px] border border-border bg-surface p-7 pt-10 transition-colors hover:border-primary-500/40"
                >
                  <motion.div
                    whileHover={{ scale: 1.08, rotate: -3 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                    className="mb-7 w-fit"
                  >
                    <Icon />
                  </motion.div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-text">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{pillar.description}</p>
                </motion.div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
