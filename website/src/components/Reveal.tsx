'use client'

import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

// Exact cubic-bezier(0.23, 1, 0.32, 1) solver for GSAP
function cubicBezierEase(x1: number, y1: number, x2: number, y2: number) {
  const sampleCurveX = (t: number) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t
  const sampleCurveY = (t: number) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t
  const sampleCurveDerivativeX = (t: number) =>
    (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1

  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 6; i++) {
      const dx = sampleCurveX(t) - x
      if (Math.abs(dx) < 1e-5) break
      const d = sampleCurveDerivativeX(t)
      if (Math.abs(d) < 1e-6) break
      t -= dx / d
    }
    return sampleCurveY(Math.max(0, Math.min(1, t)))
  }
}

const EMIL_EASE_OUT = cubicBezierEase(0.23, 1, 0.32, 1)

interface RevealProps {
  children: React.ReactNode
  delay?: number
  className?: string
  staggerChildren?: boolean
}

export function Reveal({
  children,
  delay = 0,
  className,
  staggerChildren = false
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      gsap.set(el, { opacity: 1, y: 0 })
      return
    }

    const ctx = gsap.context(() => {
      const targets = staggerChildren
        ? el.querySelectorAll<HTMLElement>('[data-reveal-item]')
        : null

      if (targets && targets.length > 0) {
        gsap.fromTo(
          targets,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            delay,
            stagger: 0.075,
            ease: EMIL_EASE_OUT,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              once: true
            }
          }
        )
      } else {
        gsap.fromTo(
          el,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            delay,
            ease: EMIL_EASE_OUT,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              once: true
            }
          }
        )
      }
    }, el)

    return () => ctx.revert()
  }, [delay, staggerChildren])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
