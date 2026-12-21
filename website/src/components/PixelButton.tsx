import React from 'react'
import { Download } from 'lucide-react'
import { DOWNLOAD_URL } from '@/data/site'

interface PixelButtonProps {
  label?: string
  href?: string
  className?: string
}

/**
 * Signature warm amber-orange CTA button with crisp pixel-dithered side accents
 * inspired by CopyHaste's tactile primary button.
 */
export function PixelButton({
  label = 'Download for Windows',
  href = DOWNLOAD_URL,
  className = ''
}: PixelButtonProps) {
  return (
    <a
      href={href}
      download
      className={`btn-sheen group relative inline-flex items-center justify-center gap-2.5 rounded-[20px] bg-yellow-grad px-6 py-3.5 text-sm font-semibold text-[#0a0a09] shadow-[0_10px_32px_-8px_rgba(250,204,21,0.45)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_38px_-8px_rgba(250,204,21,0.6)] active:translate-y-0 active:scale-[0.96] ${className}`}
    >
      {/* Left pixel accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 8 24"
        className="pointer-events-none h-5 w-2 opacity-40 transition-opacity group-hover:opacity-75"
      >
        <rect x="0" y="2" width="3" height="3" fill="currentColor" />
        <rect x="4" y="6" width="3" height="3" fill="currentColor" />
        <rect x="0" y="10" width="3" height="3" fill="currentColor" />
        <rect x="4" y="14" width="3" height="3" fill="currentColor" />
        <rect x="0" y="18" width="3" height="3" fill="currentColor" />
      </svg>

      <Download className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
      <span>{label}</span>

      {/* Right pixel accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 8 24"
        className="pointer-events-none h-5 w-2 opacity-40 transition-opacity group-hover:opacity-75"
      >
        <rect x="5" y="2" width="3" height="3" fill="currentColor" />
        <rect x="1" y="6" width="3" height="3" fill="currentColor" />
        <rect x="5" y="10" width="3" height="3" fill="currentColor" />
        <rect x="1" y="14" width="3" height="3" fill="currentColor" />
        <rect x="5" y="18" width="3" height="3" fill="currentColor" />
      </svg>
    </a>
  )
}
