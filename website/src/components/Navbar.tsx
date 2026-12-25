'use client'

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion'
import { Download, Menu, Moon, Sun, X } from 'lucide-react'
import { DOWNLOAD_URL } from '@/data/site'
import { ClipStackLogo } from './ClipStackLogo'

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Privacy', href: '#privacy' },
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

  // Escape-to-close + background scroll lock while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileOpen])

  return (
    <header className="safe-top-header fixed left-3 right-3 z-50 mx-auto max-w-[1440px] sm:left-4 sm:right-4">
      <nav
        aria-label="Primary navigation"
        className="glass-nav relative flex h-16 items-center justify-between rounded-[36px] border border-border px-3 sm:px-5"
      >
        {/* Left: Logo */}
        <a
          href="#"
          className="group flex min-h-[44px] items-center gap-2.5 rounded-full py-1 pr-2"
        >
          <span className="hover-scale-subtle inline-flex">
            <ClipStackLogo className="h-8 w-8 shrink-0 shadow-sm" />
          </span>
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
              className="inline-flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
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
            className="press-feedback flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface/60 text-muted transition-colors hover:border-border-strong hover:text-text"
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <a
            href={DOWNLOAD_URL}
            download
            className="press-feedback inline-flex min-h-[44px] items-center gap-2 rounded-[22px] bg-text px-4 text-xs font-semibold text-bg transition-opacity duration-150 hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5 stroke-[2.25]" aria-hidden="true" />
            Download
          </a>
        </div>

        {/* Mobile actions (strict 44x44 tap targets) */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setIsLight((v) => !v)}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            className="press-feedback flex h-11 w-11 items-center justify-center rounded-full border border-border text-muted"
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="press-feedback inline-flex h-11 w-11 items-center justify-center rounded-full border border-border text-text"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Scroll progress bar hugging bottom of glass pill */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX }}
          className="bg-yellow-grad pointer-events-none absolute bottom-0 left-7 right-7 h-[2px] origin-left rounded-full opacity-80"
        />
      </nav>

      {/* Mobile backdrop + accessible slide/fade drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 -z-10 bg-black/45 backdrop-blur-sm md:hidden"
            />
            <motion.div
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ opacity: 0, transform: 'translateY(-10px) scale(0.98)' }}
              animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
              exit={{ opacity: 0, transform: 'translateY(-8px) scale(0.98)' }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="safe-bottom-pad mt-2 rounded-[28px] border border-border bg-surface/95 p-4 shadow-2xl backdrop-blur-xl md:hidden"
            >
              <div className="flex flex-col gap-1.5">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-4 text-base font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
                  >
                    {link.label}
                  </a>
                ))}
                <a
                  href={DOWNLOAD_URL}
                  download
                  onClick={() => setMobileOpen(false)}
                  className="press-feedback bg-yellow-grad mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[20px] px-4 text-sm font-semibold text-[#0a0a09]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download for Windows
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
