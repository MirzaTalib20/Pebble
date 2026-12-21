'use client'

import React, { useEffect } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'

/**
 * Single large centerpiece Pebble logo for the Hero section with
 * gentle floating motion, soft mint glow, and subtle cursor-reactive parallax.
 */
export function HeroPebbleLogo() {
  const reduced = Boolean(useReducedMotion())
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const smoothX = useSpring(mouseX, { stiffness: 90, damping: 20, mass: 0.7 })
  const smoothY = useSpring(mouseY, { stiffness: 90, damping: 20, mass: 0.7 })

  const moveX = useTransform(smoothX, [-1, 1], [-12, 12])
  const moveY = useTransform(smoothY, [-1, 1], [-8, 8])
  const tilt = useTransform(smoothX, [-1, 1], [-5, 5])

  useEffect(() => {
    if (reduced) return
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1
      const ny = (e.clientY / window.innerHeight) * 2 - 1
      mouseX.set(nx)
      mouseY.set(ny)
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [mouseX, mouseY, reduced])

  return (
    <div className="mb-3 flex justify-center sm:mb-4">
      <motion.div
        style={reduced ? undefined : { x: moveX, y: moveY, rotate: tilt }}
        className="relative inline-flex items-center justify-center"
      >
        {/* Soft mint + sky ambient aura behind the single Pebble logo */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full bg-[#8FE3C1]/25 blur-2xl"
        />
        <motion.div
          animate={
            reduced
              ? undefined
              : {
                  y: [0, -8, 0],
                  scale: [1, 1.025, 1]
                }
          }
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          whileHover={reduced ? undefined : { scale: 1.08, rotate: -4 }}
          whileTap={reduced ? undefined : { scale: 0.94 }}
          className="relative flex h-20 w-20 cursor-pointer items-center justify-center rounded-[26%] border border-white/15 bg-surface/65 p-2 shadow-[0_20px_48px_-10px_rgba(0,0,0,0.45),0_0_32px_-4px_rgba(143,227,193,0.3)] backdrop-blur-md sm:h-24 sm:w-24 lg:h-28 lg:w-28"
        >
          <img
            src="/pebble-icon.svg"
            alt="Pebble"
            draggable={false}
            className="h-full w-full rounded-[20%] object-contain select-none"
          />
        </motion.div>
      </motion.div>
    </div>
  )
}

/**
 * Animated Pebble mascot badge for the Final CTA section.
 */
export function PebbleMascotBadge({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const reduced = Boolean(useReducedMotion())
  const dim = size === 'sm' ? 'h-14 w-14' : 'h-20 w-20'

  return (
    <motion.div
      animate={
        reduced
          ? undefined
          : {
              y: [0, -7, 0],
              rotate: [-2, 2, -2]
            }
      }
      transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
      whileHover={reduced ? undefined : { scale: 1.09, rotate: -5 }}
      whileTap={reduced ? undefined : { scale: 0.94 }}
      className="relative inline-flex items-center justify-center"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-full bg-[#8FE3C1]/25 blur-xl"
      />
      <img
        src="/mascot-512.png"
        alt="Pebble mascot"
        draggable={false}
        className={`relative ${dim} object-contain drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)] select-none`}
      />
    </motion.div>
  )
}
