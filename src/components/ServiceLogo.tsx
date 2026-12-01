'use client'

import React from 'react'
import {
  Adobe,
  CapCut,
  Claude,
  Cursor,
  Figma,
  Gemini,
  Midjourney,
  OpenAI,
  Perplexity,
} from '@lobehub/icons'
import { siNetflix, siSpotify, siYoutube } from 'simple-icons'

interface ServiceLogoProps {
  productId: string
  className?: string
  /** When true, fills 100% of the parent stage edge-to-edge with oversized centered brand mark */
  fillStage?: boolean
}

const SimpleIconTile: React.FC<{
  path: string
  color: string
  bg: string
  className: string
  fillStage?: boolean
}> = ({ path, color, bg, className, fillStage }) => (
  <span
    className={`inline-flex items-center justify-center overflow-hidden ${
      fillStage ? 'h-full w-full p-4' : `rounded-[24%] p-[10%] ${className}`
    }`}
    style={{ backgroundColor: bg }}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 24 24"
      className={fillStage ? 'h-[78%] w-[78%] max-h-full max-w-full' : 'h-full w-full'}
      fill={color}
    >
      <path d={path} />
    </svg>
  </span>
)

export const ServiceLogo: React.FC<ServiceLogoProps> = ({
  productId,
  className = 'h-10 w-10',
  fillStage = false,
}) => {
  const wrapClass = fillStage
    ? 'inline-flex h-full w-full items-center justify-center overflow-hidden p-3'
    : `inline-flex items-center justify-center overflow-hidden rounded-[24%] p-[10%] ${className}`

  const iconClass = fillStage ? 'h-[82%] w-[82%] max-h-full max-w-full' : 'h-full w-full'

  switch (productId) {
    case 'claude-pro-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#FCE9DE' }} aria-hidden="true">
          <Claude.Color className={iconClass} size="100%" />
        </span>
      )

    case 'chatgpt-plus-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#DFF7F0' }} aria-hidden="true">
          <OpenAI className={iconClass} size="100%" color="#0D9488" />
        </span>
      )

    case 'gemini-pro-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#E4EEFF' }} aria-hidden="true">
          <Gemini.Color className={iconClass} size="100%" />
        </span>
      )

    case 'cursor-pro-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#0B1220' }} aria-hidden="true">
          <Cursor className={iconClass} size="100%" color="#FFFFFF" />
        </span>
      )

    case 'perplexity-pro-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#DFF8FB' }} aria-hidden="true">
          <Perplexity.Color className={iconClass} size="100%" />
        </span>
      )

    case 'midjourney-std-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#0A1A38' }} aria-hidden="true">
          <Midjourney className={iconClass} size="100%" color="#FFFFFF" />
        </span>
      )

    case 'figma-pro-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#EEF2F8' }} aria-hidden="true">
          <Figma.Color className={iconClass} size="100%" />
        </span>
      )

    case 'adobe-cc-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#FEE2E2' }} aria-hidden="true">
          <Adobe.Color className={iconClass} size="100%" />
        </span>
      )

    case 'capcut-pro-1m':
      return (
        <span className={wrapClass} style={{ backgroundColor: '#E8EEF5' }} aria-hidden="true">
          <CapCut className={iconClass} size="100%" color="#0F172A" />
        </span>
      )

    case 'netflix-4k-1m':
      return (
        <SimpleIconTile
          path={siNetflix.path}
          color={`#${siNetflix.hex}`}
          bg="#111111"
          className={className}
          fillStage={fillStage}
        />
      )

    case 'spotify-ind-1m':
      return (
        <SimpleIconTile
          path={siSpotify.path}
          color={`#${siSpotify.hex}`}
          bg="#DEF9EA"
          className={className}
          fillStage={fillStage}
        />
      )

    case 'youtube-prem-1m':
      return (
        <SimpleIconTile
          path={siYoutube.path}
          color={`#${siYoutube.hex}`}
          bg="#FEE2E2"
          className={className}
          fillStage={fillStage}
        />
      )

    case 'canva-pro-1m':
      return (
        <span
          className={`inline-flex items-center justify-center overflow-hidden ${
            fillStage ? 'h-full w-full' : `rounded-[24%] ${className}`
          }`}
          style={{
            background: 'linear-gradient(135deg, #00C4CC 0%, #2B6DE9 55%, #7D2AE8 100%)',
          }}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 120 72"
            className={fillStage ? 'h-[76%] w-[84%]' : 'h-[74%] w-[82%]'}
            fill="none"
          >
            <text
              x="60"
              y="46"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="29"
              fontWeight="700"
              fontStyle="italic"
              fontFamily="Georgia, serif"
            >
              Canva
            </text>
          </svg>
        </span>
      )

    case 'disney-plus-1m':
      return (
        <span
          className={`inline-flex items-center justify-center overflow-hidden ${
            fillStage ? 'h-full w-full' : `rounded-[24%] ${className}`
          }`}
          style={{
            background: 'linear-gradient(135deg, #071A52 0%, #1245B5 100%)',
          }}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 120 72"
            className={fillStage ? 'h-[80%] w-[84%]' : 'h-[82%] w-[88%]'}
            fill="none"
          >
            <path
              d="M22 30C38 11 78 9 98 26"
              stroke="#7DD3FC"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <text
              x="60"
              y="55"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="34"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              D+
            </text>
          </svg>
        </span>
      )

    default:
      return (
        <span className={wrapClass} style={{ backgroundColor: '#0F3D91' }} aria-hidden="true">
          <span className="h-1/2 w-1/2 rounded-full bg-[#7DD3FC]" />
        </span>
      )
  }
}
