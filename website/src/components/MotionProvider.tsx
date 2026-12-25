'use client'

import React, { useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

export function MotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const prefersReduced = mediaQuery.matches

    let lenis: Lenis | null = null
    let tickerCallback: ((time: number) => void) | null = null

    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => 1 - Math.pow(1 - t, 4),
        smoothWheel: true,
        syncTouch: false
      })

      lenis.on('scroll', ScrollTrigger.update)

      tickerCallback = (time: number) => {
        lenis?.raf(time * 1000)
      }
      gsap.ticker.add(tickerCallback)
      gsap.ticker.lagSmoothing(0)
    }

    const refresh = () => {
      ScrollTrigger.refresh()
    }

    let resizeTimer: ReturnType<typeof setTimeout> | null = null
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(refresh, 160)
    }

    window.addEventListener('load', refresh)
    window.addEventListener('orientationchange', handleResize)
    window.addEventListener('resize', handleResize)

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(refresh)
    }

    return () => {
      window.removeEventListener('load', refresh)
      window.removeEventListener('orientationchange', handleResize)
      window.removeEventListener('resize', handleResize)
      if (resizeTimer) clearTimeout(resizeTimer)
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback)
      }
      lenis?.destroy()
    }
  }, [])

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
