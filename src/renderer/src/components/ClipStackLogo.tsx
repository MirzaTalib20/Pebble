import React, { useId } from 'react'

interface ClipStackLogoProps {
  className?: string
}

/**
 * ClipStack brand mark matching the marketing website:
 * layered isometric clipboard stack with warm yellow-to-gold gradient.
 */
export function ClipStackLogo({ className = 'h-6 w-6' }: ClipStackLogoProps) {
  const uid = useId().replace(/:/g, '')
  const bgId = `cs-bg-${uid}`
  const cardGradId = `cs-card-${uid}`
  const clipGradId = `cs-clip-${uid}`

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1e1c" />
          <stop offset="100%" stopColor="#0b0b0a" />
        </linearGradient>
        <linearGradient id={cardGradId} x1="14" y1="22" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
        <linearGradient id={clipGradId} x1="22" y1="10" x2="42" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#facc15" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill={`url(#${bgId})`}
        stroke="#facc15"
        strokeOpacity="0.4"
        strokeWidth="2"
      />
      <rect x="17" y="14" width="30" height="14" rx="5" fill="#ca8a04" fillOpacity="0.55" />
      <rect x="13" y="21" width="38" height="18" rx="6" fill="#eab308" fillOpacity="0.85" />
      <rect x="10" y="28" width="44" height="24" rx="7" fill={`url(#${cardGradId})`} />
      <rect x="23" y="10" width="18" height="6" rx="3" fill={`url(#${clipGradId})`} />
      <rect x="17" y="36" width="22" height="3.5" rx="1.75" fill="#0a0a09" fillOpacity="0.85" />
      <rect x="17" y="43" width="14" height="3.5" rx="1.75" fill="#0a0a09" fillOpacity="0.45" />
      <circle cx="44.5" cy="41.25" r="3.25" fill="#0a0a09" fillOpacity="0.85" />
    </svg>
  )
}
