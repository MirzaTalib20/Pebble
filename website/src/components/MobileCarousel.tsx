'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface MobileCarouselProps {
  children: React.ReactNode
  itemCount: number
  label: string
  desktopGridClassName: string
}

export function MobileCarousel({
  children,
  itemCount,
  label,
  desktopGridClassName
}: MobileCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const updateActiveFromScroll = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const slides = track.querySelectorAll<HTMLElement>('[data-carousel-slide]')
    if (slides.length === 0) return

    const trackLeft = track.getBoundingClientRect().left
    let closestIdx = 0
    let closestDist = Infinity

    slides.forEach((slide, idx) => {
      const dist = Math.abs(slide.getBoundingClientRect().left - trackLeft)
      if (dist < closestDist) {
        closestDist = dist
        closestIdx = idx
      }
    })

    setActiveIndex(closestIdx)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    let rafId = 0
    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(updateActiveFromScroll)
    }

    track.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      track.removeEventListener('scroll', onScroll)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [updateActiveFromScroll])

  const scrollToIndex = (index: number) => {
    const track = trackRef.current
    if (!track) return
    const clamped = Math.max(0, Math.min(itemCount - 1, index))
    const slides = track.querySelectorAll<HTMLElement>('[data-carousel-slide]')
    const target = slides[clamped]
    if (!target) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      inline: 'start',
      block: 'nearest'
    })
    setActiveIndex(clamped)
  }

  return (
    <div role="region" aria-label={label}>
      <div
        ref={trackRef}
        className={`mobile-carousel-track ${desktopGridClassName}`}
      >
        {children}
      </div>

      {/* Mobile-only 44x44 Prev/Next controls + transform: scaleX pagination dots */}
      <div className="mt-4 flex items-center justify-between gap-4 md:hidden">
        <div className="flex items-center gap-1.5" role="tablist" aria-label={`${label} slides`}>
          {Array.from({ length: itemCount }).map((_, idx) => {
            const active = idx === activeIndex
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Go to slide ${idx + 1} of ${itemCount}`}
                onClick={() => scrollToIndex(idx)}
                className="flex h-11 w-7 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 w-5 origin-center rounded-full transition-[transform,background-color] duration-200 ${
                    active ? 'bg-primary-500' : 'bg-border-strong'
                  }`}
                  style={{
                    transform: active ? 'scaleX(1)' : 'scaleX(0.35)',
                    transitionTimingFunction: 'var(--ease-out)'
                  }}
                />
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label={`Previous ${label} slide`}
            className="press-feedback inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text transition-colors hover:border-border-strong disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex === itemCount - 1}
            aria-label={`Next ${label} slide`}
            className="press-feedback inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-text transition-colors hover:border-border-strong disabled:opacity-40"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
