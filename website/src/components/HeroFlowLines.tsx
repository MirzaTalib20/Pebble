'use client'

import React, { useEffect, useRef } from 'react'

interface WaveLayer {
  yRatio: number
  amplitude: number
  frequency: number
  speed: number
  phase: number
  rgbDark: string
  rgbLight: string
  alphaDark: number
  alphaLight: number
  strokeAlpha: number
}

const WAVE_LAYERS: WaveLayer[] = [
  {
    yRatio: 0.42,
    amplitude: 32,
    frequency: 0.00145,
    speed: 0.00052,
    phase: 0.6,
    rgbDark: '143, 227, 193', // Pebble Mint
    rgbLight: '16, 185, 129',
    alphaDark: 0.22,
    alphaLight: 0.24,
    strokeAlpha: 0.42
  },
  {
    yRatio: 0.54,
    amplitude: 38,
    frequency: 0.0012,
    speed: -0.00044,
    phase: 2.3,
    rgbDark: '140, 200, 255', // Pebble Sky
    rgbLight: '56, 189, 248',
    alphaDark: 0.2,
    alphaLight: 0.22,
    strokeAlpha: 0.36
  },
  {
    yRatio: 0.66,
    amplitude: 26,
    frequency: 0.00175,
    speed: 0.0006,
    phase: 4.1,
    rgbDark: '185, 167, 255', // Pebble Lilac
    rgbLight: '139, 92, 246',
    alphaDark: 0.18,
    alphaLight: 0.2,
    strokeAlpha: 0.32
  }
]

interface FlowRibbon {
  yRatio: number
  amplitude: number
  frequency: number
  speed: number
  phase: number
  width: number
  hue: 'yellow' | 'gold' | 'sky'
  alphaDark: number
  alphaLight: number
}

const RIBBONS: FlowRibbon[] = [
  { yRatio: 0.14, amplitude: 28, frequency: 0.0022, speed: 0.00055, phase: 0.4, width: 1.4, hue: 'yellow', alphaDark: 0.34, alphaLight: 0.45 },
  { yRatio: 0.22, amplitude: 36, frequency: 0.0018, speed: 0.00042, phase: 1.7, width: 1.8, hue: 'gold', alphaDark: 0.44, alphaLight: 0.55 },
  { yRatio: 0.31, amplitude: 24, frequency: 0.0026, speed: 0.00062, phase: 3.1, width: 1.15, hue: 'sky', alphaDark: 0.28, alphaLight: 0.35 },
  { yRatio: 0.40, amplitude: 42, frequency: 0.0016, speed: 0.00038, phase: 4.5, width: 2.0, hue: 'yellow', alphaDark: 0.4, alphaLight: 0.5 },
  { yRatio: 0.50, amplitude: 30, frequency: 0.0021, speed: 0.0005, phase: 2.2, width: 1.3, hue: 'gold', alphaDark: 0.3, alphaLight: 0.38 },
  { yRatio: 0.61, amplitude: 34, frequency: 0.0019, speed: 0.00046, phase: 5.4, width: 1.2, hue: 'sky', alphaDark: 0.22, alphaLight: 0.28 },
  { yRatio: 0.72, amplitude: 26, frequency: 0.0024, speed: 0.00058, phase: 0.9, width: 1.1, hue: 'yellow', alphaDark: 0.2, alphaLight: 0.26 }
]

export function HeroFlowLines() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let rafId = 0
    let startTime = -1

    // Smoothed pointer state relative to canvas
    const pointer = { x: -9999, y: -9999, active: false }
    const smooth = { x: -9999, y: -9999, strength: 0 }

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      width = rect.width
      height = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const rx = e.clientX - rect.left
      const ry = e.clientY - rect.top
      if (rx >= -120 && rx <= rect.width + 120 && ry >= -120 && ry <= rect.height + 120) {
        pointer.x = rx
        pointer.y = ry
        pointer.active = true
        if (smooth.x < -1000) {
          smooth.x = rx
          smooth.y = ry
        }
      } else {
        pointer.active = false
      }
    }

    const onPointerLeave = () => {
      pointer.active = false
    }

    const getStrokeGradient = (hue: FlowRibbon['hue'], alpha: number, isLight: boolean) => {
      const grad = ctx.createLinearGradient(0, 0, width, 0)
      if (hue === 'yellow') {
        const rgb = isLight ? '202, 138, 4' : '250, 204, 21'
        grad.addColorStop(0, `rgba(${rgb}, 0)`)
        grad.addColorStop(0.22, `rgba(${rgb}, ${alpha * 0.75})`)
        grad.addColorStop(0.5, `rgba(${rgb}, ${alpha})`)
        grad.addColorStop(0.78, `rgba(${rgb}, ${alpha * 0.75})`)
        grad.addColorStop(1, `rgba(${rgb}, 0)`)
      } else if (hue === 'gold') {
        const rgb = isLight ? '180, 120, 8' : '253, 224, 71'
        grad.addColorStop(0, `rgba(${rgb}, 0)`)
        grad.addColorStop(0.2, `rgba(${rgb}, ${alpha * 0.8})`)
        grad.addColorStop(0.55, `rgba(${rgb}, ${alpha})`)
        grad.addColorStop(0.85, `rgba(${rgb}, ${alpha * 0.7})`)
        grad.addColorStop(1, `rgba(${rgb}, 0)`)
      } else {
        const rgb = isLight ? '2, 132, 199' : '56, 189, 248'
        grad.addColorStop(0, `rgba(${rgb}, 0)`)
        grad.addColorStop(0.25, `rgba(${rgb}, ${alpha * 0.7})`)
        grad.addColorStop(0.6, `rgba(${rgb}, ${alpha})`)
        grad.addColorStop(1, `rgba(${rgb}, 0)`)
      }
      return grad
    }

    const draw = (time: number) => {
      if (startTime < 0) startTime = time
      const elapsed = time - startTime

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const isLight = document.documentElement.classList.contains('light')

      // Smoothly interpolate cursor position & influence strength
      if (pointer.active) {
        smooth.x += (pointer.x - smooth.x) * 0.085
        smooth.y += (pointer.y - smooth.y) * 0.085
        smooth.strength += (1 - smooth.strength) * 0.08
      } else {
        smooth.strength += (0 - smooth.strength) * 0.05
      }

      const step = width < 640 ? 18 : 22
      const influenceRadius = width < 640 ? 180 : 280

      // 1. Layered liquid waves that smoothly rise to fill the Hero, then gently breathe/slosh
      WAVE_LAYERS.forEach((w, idx) => {
        // Staggered ease-out cubic rise from bottom (1.06) up to target yRatio
        const staggerMs = idx * 240
        const fillDurationMs = 2200
        const rawProgress = prefersReduced
          ? 1
          : Math.max(0, Math.min(1, (elapsed - staggerMs) / fillDurationMs))
        const easedFill = 1 - Math.pow(1 - rawProgress, 3)

        // Subtle continuous liquid tide rise & fall once filled
        const tide = prefersReduced ? 0 : Math.sin(elapsed * 0.00075 + idx * 1.3) * 18
        const currentRatio = 1.06 + (w.yRatio - 1.06) * easedFill
        const baseY = height * currentRatio + tide

        const rgb = isLight ? w.rgbLight : w.rgbDark
        const fillAlpha = isLight ? w.alphaLight : w.alphaDark
        const t = prefersReduced ? 0 : time * w.speed

        ctx.beginPath()
        let prevX = -step
        let prevY = baseY

        for (let x = -step; x <= width + step; x += step) {
          const primary = Math.sin(x * w.frequency + t + w.phase) * w.amplitude
          const secondary =
            Math.cos(x * w.frequency * 0.62 - t * 1.25 + w.phase * 1.4) * (w.amplitude * 0.42)
          let y = baseY + primary + secondary

          if (smooth.strength > 0.005) {
            const dx = x - smooth.x
            const dy = y - smooth.y
            const dist = Math.hypot(dx, dy)
            if (dist < influenceRadius * 1.15) {
              const falloff = Math.cos((dist / (influenceRadius * 1.15)) * (Math.PI / 2))
              const force = falloff * falloff * smooth.strength
              y += Math.sin(dx * 0.014 - t * 2.4) * force * 26
            }
          }

          if (x === -step) {
            ctx.moveTo(x, y)
          } else {
            const midX = (prevX + x) / 2
            const midY = (prevY + y) / 2
            ctx.quadraticCurveTo(prevX, prevY, midX, midY)
          }
          prevX = x
          prevY = y
        }

        // Crisp luminous liquid surface crest
        ctx.strokeStyle = `rgba(${rgb}, ${w.strokeAlpha})`
        ctx.lineWidth = 1.8
        ctx.stroke()

        // Rich liquid gradient fill from the wave crest down to the bottom of the Hero
        ctx.lineTo(width + step, height)
        ctx.lineTo(-step, height)
        ctx.closePath()
        const waveGrad = ctx.createLinearGradient(0, Math.max(0, baseY - w.amplitude), 0, height)
        waveGrad.addColorStop(0, `rgba(${rgb}, ${fillAlpha})`)
        waveGrad.addColorStop(0.5, `rgba(${rgb}, ${fillAlpha * 0.62})`)
        waveGrad.addColorStop(1, `rgba(${rgb}, ${fillAlpha * 0.14})`)
        ctx.fillStyle = waveGrad
        ctx.fill()
      })

      // 2. Fine cursor-reactive curvy flow ribbons
      for (const r of RIBBONS) {
        const baseY = height * r.yRatio
        const alpha = isLight ? r.alphaLight : r.alphaDark

        ctx.beginPath()
        let prevX = -step
        let prevY = baseY

        for (let x = -step; x <= width + step; x += step) {
          // Layered organic wave motion
          const t = prefersReduced ? 0 : time * r.speed
          const wave1 = Math.sin(x * r.frequency + t + r.phase) * r.amplitude
          const wave2 = Math.cos(x * r.frequency * 0.55 - t * 1.3 + r.phase) * (r.amplitude * 0.45)
          let y = baseY + wave1 + wave2

          // Smooth cursor magnetic bend + ripple
          if (smooth.strength > 0.005) {
            const dx = x - smooth.x
            const dy = y - smooth.y
            const dist = Math.hypot(dx, dy)
            if (dist < influenceRadius) {
              const falloff = Math.cos((dist / influenceRadius) * (Math.PI / 2))
              const force = falloff * falloff * smooth.strength
              // Gently deflect away/around cursor with a subtle flowing curl
              const pushDir = dy >= 0 ? 1 : -1
              y += pushDir * force * 56 + Math.sin(dx * 0.018 - t * 3) * force * 12
            }
          }

          if (x === -step) {
            ctx.moveTo(x, y)
          } else {
            const midX = (prevX + x) / 2
            const midY = (prevY + y) / 2
            ctx.quadraticCurveTo(prevX, prevY, midX, midY)
          }
          prevX = x
          prevY = y
        }

        ctx.strokeStyle = getStrokeGradient(r.hue, alpha, isLight)
        ctx.lineWidth = r.width
        ctx.lineCap = 'round'
        ctx.stroke()
      }

      // Subtle warm glow halo following cursor across the curves
      if (smooth.strength > 0.02 && !prefersReduced) {
        const glow = ctx.createRadialGradient(
          smooth.x,
          smooth.y,
          0,
          smooth.x,
          smooth.y,
          170
        )
        const glowRgb = isLight ? '234, 179, 8' : '250, 204, 21'
        glow.addColorStop(0, `rgba(${glowRgb}, ${0.14 * smooth.strength})`)
        glow.addColorStop(1, `rgba(${glowRgb}, 0)`)
        ctx.fillStyle = glow
        ctx.fillRect(smooth.x - 170, smooth.y - 170, 340, 340)
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw)
      }
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)

    rafId = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}
