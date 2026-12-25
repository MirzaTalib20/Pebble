import React from 'react'
import {
  ArrowUp,
  ArrowUpRight,
  Database,
  Monitor,
  ShieldCheck,
  WifiOff
} from 'lucide-react'
import { SITE_CONFIG } from '@/data/site'
import { ClipStackLogo } from './ClipStackLogo'

const GITHUB_URL = 'https://github.com/MirzaTalib20/Pebble'
const RELEASES_URL = `${GITHUB_URL}/releases`
const ISSUES_URL = `${GITHUB_URL}/issues`

const PRODUCT_LINKS = [
  { label: 'Features', href: '#features' },
  { label: '7 Columns', href: '#columns-heading' },
  { label: 'Privacy', href: '#privacy' },
  { label: 'FAQ', href: '#faq' }
]

const RESOURCE_LINKS = [
  { label: 'GitHub', href: GITHUB_URL, external: true },
  { label: 'Releases', href: RELEASES_URL, external: true },
  { label: 'Report a Bug', href: ISSUES_URL, external: true },
  { label: 'Contact', href: 'mailto:contact.wearefloo@gmail.com', external: false }
]

const GUARANTEES = [
  { icon: Database, label: 'Local SQLite storage' },
  { icon: WifiOff, label: '100% offline' },
  { icon: ShieldCheck, label: 'Zero accounts or telemetry' },
  { icon: Monitor, label: 'Windows 10 & 11' }
]

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="safe-bottom-pad relative mt-16 overflow-x-clip bg-bg pt-16 sm:mt-24 sm:pt-20">
      {/* Hairline gradient top divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border-strong to-transparent"
      />

      {/* Subtle ambient mint + warm-gold horizon glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-56 w-[min(920px,95vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(143,227,193,0.12)_0%,rgba(250,204,21,0.06)_45%,transparent_72%)] blur-2xl"
      />

      <div className="section-inner relative z-10">
        {/* Main layout: Brand on left, 2 clean link columns on right */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: Brand identity & hotkey reminder */}
          <div className="flex flex-col items-start lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#"
                className="group inline-flex min-h-[44px] items-center gap-2.5 rounded-full pr-1"
              >
                <span className="hover-scale-subtle inline-flex h-10 w-10 items-center justify-center rounded-[26%] border border-border bg-surface p-1.5 shadow-sm transition-colors group-hover:border-border-strong">
                  <ClipStackLogo className="h-full w-full shrink-0" />
                </span>
                <span className="font-display text-xl font-bold tracking-tight text-text">
                  {SITE_CONFIG.name}
                </span>
              </a>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-muted">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]"
                />
                v{SITE_CONFIG.version}
              </span>
            </div>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              {SITE_CONFIG.tagline} A fast, local-first clipboard manager crafted for Windows 10
              &amp; 11.
            </p>

            {/* Tactile hotkey reminder */}
            <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface/75 px-3.5 py-2 text-xs text-muted">
              <span className="font-mono text-[11px] uppercase tracking-wider text-subtle">
                Hotkey
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="kbd-key font-mono">Ctrl</kbd>
                <span className="text-subtle">+</span>
                <kbd className="kbd-key font-mono">Shift</kbd>
                <span className="text-subtle">+</span>
                <kbd className="kbd-key font-mono">V</kbd>
              </span>
            </div>
          </div>

          {/* Right: 2 clean navigation columns */}
          <div className="grid grid-cols-2 gap-8 lg:col-span-6 lg:pl-16">
            {/* PRODUCT */}
            <div>
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-subtle">
                Product
              </h3>
              <ul className="mt-3 space-y-0.5 text-sm text-muted">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="inline-flex min-h-[44px] items-center transition-colors hover:text-text"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* RESOURCES */}
            <div>
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-widest text-subtle">
                Resources
              </h3>
              <ul className="mt-3 space-y-0.5 text-sm text-muted">
                {RESOURCE_LINKS.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target={link.external ? '_blank' : undefined}
                      rel={link.external ? 'noopener noreferrer' : undefined}
                      className="group inline-flex min-h-[44px] items-center gap-1 transition-colors hover:text-text"
                    >
                      <span>{link.label}</span>
                      {link.external && (
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-subtle transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-text"
                          aria-hidden="true"
                        />
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Local-first guarantee strip */}
        <div className="mt-12 grid grid-cols-2 gap-2.5 rounded-2xl border border-border/80 bg-surface/60 p-3 sm:grid-cols-4 sm:gap-3 sm:p-3.5">
          {GUARANTEES.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-2 rounded-xl bg-surface-2/60 px-3 py-2 text-xs text-muted"
            >
              <Icon className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span className="truncate font-mono text-[11px]">{label}</span>
            </div>
          ))}
        </div>

        {/* Legal & Back-to-top bar */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-border/80 py-6 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-subtle">
            <span>© {year} {SITE_CONFIG.name}</span>
            <span aria-hidden="true" className="text-border-strong">
              /
            </span>
            <span>MIT License</span>
            <span aria-hidden="true" className="hidden text-border-strong sm:inline">
              /
            </span>
            <span className="hidden sm:inline">Built for Windows · Local-first</span>
          </div>

          <a
            href="#"
            className="press-feedback inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3.5 font-mono text-[11px] uppercase tracking-wider text-muted transition-colors hover:border-border-strong hover:text-text"
          >
            Back to top
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Monumental bottom-cropped outlined wordmark */}
      <div aria-hidden="true" className="mt-2 -mb-6 flex justify-center overflow-hidden px-2">
        <span className="footer-watermark font-display text-[clamp(5.25rem,17.5vw,20rem)] font-bold leading-[0.82] tracking-tighter opacity-55">
          PEBBLE
        </span>
      </div>
    </footer>
  )
}
