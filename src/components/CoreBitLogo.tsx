import React from 'react'

interface CoreBitLogoProps {
  className?: string
  variant?: 'on-dark' | 'on-light'
}

/**
 * CoreBit geometric brandmark — zero letters.
 * Twin precision-carved orbital arcs with a faceted central core
 * and a detached quantum bit nestled in the upper-right aperture.
 */
export const CoreBitLogo: React.FC<CoreBitLogoProps> = ({
  className = 'h-9 w-9',
  variant = 'on-light',
}) => {
  const isOnDark = variant === 'on-dark'

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cb-bg-dark" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#08214D" />
          <stop offset="100%" stopColor="#0C2E6B" />
        </linearGradient>
        <linearGradient id="cb-bg-light" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#164EC0" />
          <stop offset="100%" stopColor="#0A2760" />
        </linearGradient>
        <linearGradient id="cb-core-top" x1="18" y1="18" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id="cb-core-bot" x1="22" y1="22" x2="31" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      {/* Container squircle */}
      <rect
        x="1"
        y="1"
        width="46"
        height="46"
        rx="12"
        fill={isOnDark ? 'url(#cb-bg-dark)' : 'url(#cb-bg-light)'}
        stroke={isOnDark ? 'rgba(125,211,252,0.35)' : 'rgba(15,61,145,0.18)'}
        strokeWidth="1.5"
      />

      {/* Sculpted Upper-Left Orbital Arc */}
      <path
        d="M 10.48 33.46 A 16.5 16.5 0 0 1 32.25 9.71 L 29.60 14.30 A 11.2 11.2 0 0 0 14.83 30.42 Z"
        fill="#FFFFFF"
      />

      {/* Sculpted Lower-Right Orbital Arc */}
      <path
        d="M 40.25 21.14 A 16.5 16.5 0 0 1 14.54 37.52 L 17.58 33.17 A 11.2 11.2 0 0 0 35.03 22.06 Z"
        fill="#E0F2FE"
        fillOpacity="0.92"
      />

      {/* Central Faceted Core Prism */}
      <polygon points="24,17.2 30.8,24 24,24 17.2,24" fill="url(#cb-core-top)" />
      <polygon points="17.2,24 24,24 30.8,24 24,30.8" fill="url(#cb-core-bot)" />

      {/* Detached Quantum Bit in Upper-Right Aperture */}
      <rect
        x="32.7"
        y="12.95"
        width="5.9"
        height="5.9"
        rx="1.4"
        transform="rotate(45 35.65 15.9)"
        fill="#7DD3FC"
      />
    </svg>
  )
}
