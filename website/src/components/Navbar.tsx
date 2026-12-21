'use client'

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion'
import { Download, Menu, Moon, Sun, X } from 'lucide-react'
import { DOWNLOAD_URL } from '@/data/site'
import { ClipStackLogo } from './ClipStackLogo'

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Privacy', href: '#privacy' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' }
]

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isLight, setIsLight] = useState(false)
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })

  useEffect(() => {
    try {
      const saved = localStorage.getItem('clipstack-theme')
      if (saved === 'light') {
        setIsLight(true)
      }
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('light', isLight)
    root.classList.toggle('dark', !isLight)
    try {
      localStorage.setItem('clipstack-theme', isLight ? 'light' : 'dark')
    } catch {
      // Ignore storage errors
    }
  }, [isLight])

  return (
    <header className="fixed left-4 right-4 top-4 z-50 mx-auto max-w-[1440px]">
      <nav
        aria-label="Primary navigation"
        className="glass-nav relative flex h-16 items-center justify-between rounded-[36px] border border-border px-4 sm:px-5"
      >
        {/* Left: Logo */}
        <a href="#" className="group flex items-center gap-2.5 rounded-full py-1 pr-2">
          <motion.span
            whileHover={{ rotate: -6, scale: 1.07 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20 }}
            className="inline-flex"
          >
            <ClipStackLogo className="h-8 w-8 shrink-0 shadow-sm" />
          </motion.span>
          <span className="font-display text-base font-bold tracking-tight text-text">
            Pebble
          </span>
        </a>

        {/* Center: Navigation links */}
        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Right: Theme toggle + Inverted Download Pill */}
        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => setIsLight((v) => !v)}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/60 text-muted transition-colors hover:border-border-strong hover:text-text"
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <a
            href={DOWNLOAD_URL}
            download
            className="inline-flex h-10 items-center gap-2 rounded-[20px] bg-text px-4 text-xs font-semibold text-bg transition-all hover:opacity-90 active:scale-[0.96]"
          >
            <Download className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
            Download
          </a>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setIsLight((v) => !v)}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted"
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-text"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
        {/* Scroll progress bar hugging bottom of glass pill */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="bg-yellow-grad pointer-events-none absolute bottom-0 left-7 right-7 h-[2px] origin-left rounded-full opacity-80"
        />
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-2 rounded-[28px] border border-border bg-surface/95 p-4 shadow-2xl backdrop-blur-xl md:hidden"
          >
            <div className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-surface-2 hover:text-text"
                >
                  {link.label}
                </a>
              ))}
              <a
                href={DOWNLOAD_URL}
                download
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-[20px] bg-yellow-grad px-4 py-2.5 text-sm font-semibold text-[#0a0a09]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download for Windows
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
