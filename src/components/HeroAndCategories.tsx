'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import {
  SUBSCRIPTIONS,
  type SubscriptionCategory,
} from '@/data/subscriptions'
import { formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { ServiceLogo } from './ServiceLogo'

interface HeroAndCategoriesProps {
  activeCategory: SubscriptionCategory | 'ALL'
  onSelectCategory: (cat: SubscriptionCategory | 'ALL') => void
  onOpenAllCatalog: () => void
}

const CATEGORY_TILES: Array<{
  id: SubscriptionCategory | 'BUNDLE'
  title: { id: string; en: string }
  subtitle: { id: string; en: string }
  countLabel: { id: string; en: string }
  logoIds: string[]
}> = [
  {
    id: 'AI Tools',
    title: { id: 'AI Tools', en: 'AI Tools' },
    subtitle: { id: 'Claude, ChatGPT, Gemini', en: 'Claude, ChatGPT, Gemini' },
    countLabel: { id: '5 Paket', en: '5 Plans' },
    logoIds: ['claude-pro-1m', 'chatgpt-plus-1m', 'gemini-pro-1m'],
  },
  {
    id: 'Design & Creative',
    title: { id: 'Design & Creative', en: 'Design & Creative' },
    subtitle: { id: 'Canva, CapCut, Figma', en: 'Canva, CapCut, Figma' },
    countLabel: { id: '5 Paket', en: '5 Plans' },
    logoIds: ['canva-pro-1m', 'capcut-pro-1m', 'figma-pro-1m'],
  },
  {
    id: 'Entertainment',
    title: { id: 'Entertainment', en: 'Entertainment' },
    subtitle: { id: 'Netflix, Spotify, YouTube', en: 'Netflix, Spotify, YouTube' },
    countLabel: { id: '4 Paket', en: '4 Plans' },
    logoIds: ['netflix-4k-1m', 'spotify-ind-1m', 'youtube-prem-1m'],
  },
  {
    id: 'BUNDLE',
    title: { id: 'Bundle Hemat', en: 'Saver Bundles' },
    subtitle: { id: 'Gabungan paket irit', en: 'Value combo packs' },
    countLabel: { id: '3 Bundle', en: '3 Bundles' },
    logoIds: ['claude-pro-1m', 'canva-pro-1m', 'netflix-4k-1m'],
  },
]

export const HeroAndCategories: React.FC<HeroAndCategoriesProps> = ({
  activeCategory,
  onSelectCategory,
  onOpenAllCatalog,
}) => {
  const { locale } = useStore()
  const isEn = locale === 'en'

  const claude = SUBSCRIPTIONS[0]
  const chatgpt = SUBSCRIPTIONS[1]
  const gemini = SUBSCRIPTIONS[2]

  const handleTileClick = (id: SubscriptionCategory | 'BUNDLE') => {
    if (id === 'BUNDLE') {
      document.getElementById('paket-bundle')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    onSelectCategory(id)
    onOpenAllCatalog()
  }

  return (
    <section id="top" className="mx-auto max-w-7xl px-3.5 pt-4 sm:px-6 sm:pt-5 lg:px-8">
      {/* Deep Cobalt Hero with Curved Arch Bottom */}
      <div className="relative overflow-hidden rounded-t-3xl bg-[#0F3D91] px-5 pb-12 pt-8 text-white sm:px-10 sm:pb-14 sm:pt-11 lg:px-12 lg:pb-16 lg:pt-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-80 w-80 rounded-full bg-[#38BDF8]/20 blur-3xl sm:h-96 sm:w-96"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="text-[28px] font-extrabold leading-[1.12] tracking-[-0.03em] text-white sm:text-4xl lg:text-[46px]">
              {isEn
                ? 'AI & Pro App Subscriptions, Ready Fast'
                : 'Langganan AI & Aplikasi Pro, Langsung Aktif'}
            </h1>
            <p className="mt-3.5 max-w-md text-xs leading-relaxed text-sky-100/90 sm:mt-4 sm:text-sm">
              {isEn
                ? 'Get Claude Pro, ChatGPT Plus, Gemini Pro, Canva, and Netflix 4K in one place. Activate on your own email or get a ready-to-use account.'
                : 'Dapatkan Claude Pro, ChatGPT Plus, Gemini Pro, Canva, hingga Netflix 4K dalam satu tempat. Bisa pakai email sendiri atau dibuatkan akun baru siap pakai.'}
            </p>

            <div className="mt-6 sm:mt-7">
              <button
                type="button"
                onClick={onOpenAllCatalog}
                className="min-h-[46px] rounded-full bg-[#7DD3FC] px-8 text-sm font-extrabold text-[#08214D] shadow-sm transition-transform hover:scale-[1.02] hover:bg-[#BAE6FD] sm:min-h-[48px]"
              >
                {isEn ? 'Browse Plans' : 'Lihat Paket'}
              </button>
            </div>
          </div>

          {/* Right: 3-Card Floating Brand Showcase */}
          <div className="flex items-end justify-center pt-1 lg:col-span-6 lg:justify-end">
            <div className="grid w-full max-w-[430px] grid-cols-3 items-end gap-2.5 sm:gap-3.5">
              {/* Left: ChatGPT Plus */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08 }}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white text-center text-[#0B1E3D] shadow-lg"
              >
                <div className="h-18 w-full overflow-hidden sm:h-24">
                  <ServiceLogo productId={chatgpt.id} fillStage />
                </div>
                <div className="px-1.5 py-2 sm:px-2.5 sm:py-2.5">
                  <p className="truncate text-[11px] font-extrabold leading-tight sm:text-xs">
                    {chatgpt.name}
                  </p>
                  <p className="font-mono-num mt-0.5 whitespace-nowrap text-[11px] font-extrabold text-[#0F3D91] sm:text-xs">
                    {formatPrice(chatgpt.price, locale)}
                  </p>
                </div>
              </motion.div>

              {/* Center Elevated: Claude Pro */}
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: -10, scale: 1 }}
                transition={{ duration: 0.45 }}
                className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 border-[#7DD3FC] bg-white text-center text-[#0B1E3D] shadow-xl"
              >
                <span className="absolute left-1/2 top-1.5 z-10 -translate-x-1/2 rounded-full bg-[#0F3D91] px-2.5 py-0.5 text-[9px] font-extrabold text-white shadow-xs sm:top-2 sm:text-[10px]">
                  {isEn ? 'Popular' : 'Favorit'}
                </span>
                <div className="h-24 w-full overflow-hidden bg-[#FCE9DE] pt-4 sm:h-30 sm:pt-5">
                  <ServiceLogo productId={claude.id} fillStage />
                </div>
                <div className="px-1.5 py-2 sm:px-2.5 sm:py-2.5">
                  <p className="truncate text-xs font-extrabold leading-tight sm:text-sm">
                    {claude.name}
                  </p>
                  <p className="font-mono-num mt-0.5 whitespace-nowrap text-xs font-extrabold text-[#0F3D91] sm:text-sm">
                    {formatPrice(claude.price, locale)}
                  </p>
                </div>
              </motion.div>

              {/* Right: Gemini Pro */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14 }}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white text-center text-[#0B1E3D] shadow-lg"
              >
                <div className="h-18 w-full overflow-hidden sm:h-24">
                  <ServiceLogo productId={gemini.id} fillStage />
                </div>
                <div className="px-1.5 py-2 sm:px-2.5 sm:py-2.5">
                  <p className="truncate text-[11px] font-extrabold leading-tight sm:text-xs">
                    {gemini.name}
                  </p>
                  <p className="font-mono-num mt-0.5 whitespace-nowrap text-[11px] font-extrabold text-[#0F3D91] sm:text-xs">
                    {formatPrice(gemini.price, locale)}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Concave Bottom Curve */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 54"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 h-6 w-full sm:h-9"
        >
          <path d="M0,0 Q720,54 1440,0 L1440,54 L0,54 Z" fill="#F7F8FA" />
        </svg>
      </div>

      {/* Category Strip */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-3 lg:grid-cols-[1fr_1fr_1fr_1fr_126px]">
        {CATEGORY_TILES.map((tile) => {
          const selected = tile.id !== 'BUNDLE' && activeCategory === tile.id
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => handleTileClick(tile.id)}
              className={`group flex min-h-[106px] min-w-0 flex-col justify-between rounded-2xl bg-white p-3.5 text-left shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-12px_rgba(15,61,145,0.18)] sm:min-h-[112px] sm:p-4 ${
                selected ? 'ring-2 ring-[#0F3D91]' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#0B1E3D] sm:text-sm">
                  {tile.title[locale]}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#64748B]">{tile.subtitle[locale]}</p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold text-[#0F3D91] sm:text-[11px]">
                  {tile.countLabel[locale]}
                </span>
                <div className="flex shrink-0 -space-x-2">
                  {tile.logoIds.map((id) => (
                    <span
                      key={id}
                      className="inline-flex rounded-xl border-2 border-white bg-white shadow-xs transition-transform group-hover:scale-105"
                    >
                      <ServiceLogo productId={id} className="h-8 w-8 sm:h-9 sm:w-9" />
                    </span>
                  ))}
                </div>
              </div>
            </button>
          )
        })}

        {/* Compact Bright Accent "View All" Tile */}
        <button
          type="button"
          onClick={() => {
            onSelectCategory('ALL')
            onOpenAllCatalog()
          }}
          className="col-span-2 flex min-h-[72px] flex-row items-center justify-center gap-3 rounded-2xl bg-[#7DD3FC] px-4 py-3 text-center text-[#08214D] shadow-[0_6px_18px_-8px_rgba(2,132,199,0.45)] transition-colors hover:bg-[#BAE6FD] sm:min-h-[112px] lg:col-span-1 lg:flex-col lg:gap-2"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0F3D91] shadow-xs sm:h-10 sm:w-10">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-xs font-extrabold">{isEn ? 'View All' : 'Lihat Semua'}</span>
        </button>
      </div>
    </section>
  )
}
