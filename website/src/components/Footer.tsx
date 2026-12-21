import React from 'react'
import { DOWNLOAD_URL } from '@/data/site'
import { ClipStackLogo } from './ClipStackLogo'

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="relative mt-24 overflow-hidden border-t border-border bg-bg pt-16">
      <div className="mx-auto max-w-[1250px] px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <a href="#" className="inline-flex items-center gap-2.5">
              <ClipStackLogo className="h-8 w-8 shrink-0" />
              <span className="font-display text-lg font-bold tracking-tight text-text">
                Pebble
              </span>
            </a>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
              Local-first clipboard manager for Windows 10 &amp; 11. Everything you copy, sorted and
              ready.
            </p>
          </div>

          {/* PRODUCT */}
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-subtle">
              Product
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <a href="#features" className="transition-colors hover:text-text">
                  Features
                </a>
              </li>
              <li>
                <a href="#privacy" className="transition-colors hover:text-text">
                  Privacy
                </a>
              </li>
              <li>
                <a href="#pricing" className="transition-colors hover:text-text">
                  Pricing
                </a>
              </li>
              <li>
                <a href={DOWNLOAD_URL} download className="transition-colors hover:text-text">
                  Download for Windows
                </a>
              </li>
            </ul>
          </div>

          {/* RESOURCES */}
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-subtle">
              Resources
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <a href="#privacy" className="transition-colors hover:text-text">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#pricing" className="transition-colors hover:text-text">
                  Terms
                </a>
              </li>
              <li>
                <a href="mailto:hello@pebbleclip.app" className="transition-colors hover:text-text">
                  Contact
                </a>
              </li>
              <li>
                <a href="#faq" className="transition-colors hover:text-text">
                  Changelog
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal Row */}
        <div className="mt-14 flex flex-col items-start justify-between gap-2 border-t border-border py-6 font-mono text-[11px] uppercase tracking-wider text-subtle sm:flex-row sm:items-center">
          <span>© {year} PEBBLE</span>
          <span>BUILT FOR WINDOWS · LOCAL-FIRST</span>
        </div>
      </div>

      {/* Giant Bottom-Cropped Outlined Watermark */}
      <div aria-hidden="true" className="mt-2 -mb-6 flex justify-center overflow-hidden px-2">
        <span className="footer-watermark font-display text-[clamp(5.5rem,17vw,20rem)] font-bold leading-[0.82] tracking-tighter opacity-40">
          PEBBLE
        </span>
      </div>
    </footer>
  )
}
