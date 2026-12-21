import React from 'react'

interface ClipStackLogoProps {
  className?: string
}

/**
 * Pebble brand mark icon used across the website navbar, footer, and hero.
 */
export function ClipStackLogo({ className = 'h-8 w-8' }: ClipStackLogoProps) {
  return (
    <img
      src="/pebble-icon.svg"
      alt="Pebble logo"
      className={`${className} rounded-[22%] object-contain select-none`}
      draggable={false}
    />
  )
}
