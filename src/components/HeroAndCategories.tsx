'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, ShieldCheck } from 'lucide-react'
import { type SubscriptionCategory } from '@/data/subscriptions'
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
    title: { id: 'AI Assistant', en: 'AI Assistant' },
    subtitle: { id: 'Gemini, Claude, ChatGPT', en: 'Gemini, Claude, ChatGPT' },
    countLabel: { id: '14 Paket', en: '14 Plans' },
    logoIds: ['gemini-pro-1m', 'claude-pro-1m', 'chatgpt-plus-1m'],
  },
  {
    id: 'Design & Creative',
    title: { id: 'Design & Creative', en: 'Design & Creative' },
    subtitle: { id: 'Leonardo, CapCut, iCloud', en: 'Leonardo, CapCut, iCloud' },
    countLabel: { id: '6 Paket', en: '6 Plans' },
    logoIds: ['canva-pro-1m', 'capcut-pro-1m', 'icloud-1tb-1y'],
  },
  {
    id: 'Entertainment',
    title: { id: 'Hiburan & Streaming', en: 'Entertainment' },
    subtitle: { id: 'Netflix 4K, YouTube, Spotify', en: 'Netflix 4K, YouTube, Spotify' },
    countLabel: { id: '5 Paket', en: '5 Plans' },
    logoIds: ['netflix-4k-1m', 'spotify-ind-1m', 'youtube-prem-1m'],
  },
  {
    id: 'BUNDLE',
    title: { id: 'Bundle Hemat', en: 'Saver Bundles' },
    subtitle: { id: 'Paket gabungan lebih irit', en: 'Value combo packs' },
    countLabel: { id: '3 Bundle', en: '3 Bundles' },
    logoIds: ['gemini-pro-1m', 'canva-pro-1m', 'netflix-4k-1m'],
  },
]

export const HeroAndCategories: React.FC<HeroAndCategoriesProps> = ({
  activeCategory,
  onSelectCategory,
  onOpenAllCatalog,
}) => {
  const { locale } = useStore()
  const isEn = locale === 'en'

  const handleTileClick = (id: SubscriptionCategory | 'BUNDLE') => {
    if (id === 'BUNDLE') {
      document.getElementById('paket-bundle')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    onSelectCategory(id)
    onOpenAllCatalog()
  }

  return (
    <section id="top" className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10 lg:px-8">
      {/* Editorial Hero Section on Warm Alabaster Canvas */}
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#4B607F] uppercase">
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 shrink-0 text-[#0F3D91]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" />
            </svg>
            {isEn ? 'Trusted Digital Storefront' : 'Marketplace Produk Digital Terpercaya'}
          </p>

          <h1 className="font-display mt-4 text-[34px] font-bold leading-[1.05] tracking-[-0.03em] text-[#0B1E3D] uppercase sm:text-5xl lg:text-[56px]">
            {isEn ? (
              <>
                AI &amp; <span className="text-[#0F3D91]">PREMIUM APPS</span> AT SMARTER PRICES
              </>
            ) : (
              <>
                LANGGANAN AI &amp; <span className="text-[#0F3D91]">APLIKASI PREMIUM</span> HARGA HEMAT
              </>
            )}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#4B607F] sm:text-base">
            {isEn
              ? 'Get Gemini Ultra, Claude, ChatGPT, creative tools, and streaming plans with fast activation, easy checkout, and full warranty.'
              : 'Akses Gemini Ultra, Claude, ChatGPT, tools kreatif, hingga streaming favorit. Aktivasi cepat, pembayaran praktis, dan bergaransi.'}
          </p>

          {/* Clean Metrics + CTA Buttons in One Unified Row (No Divider Lines) */}
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-5">
            <div className="flex items-center gap-6 sm:gap-8">
              <div>
                <p className="font-display font-mono-num text-2xl font-bold leading-none text-[#0B1E3D]">
                  3K+
                </p>
                <p className="mt-1 text-xs font-medium text-[#4B607F]">
                  {isEn ? 'Customers' : 'Pelanggan'}
                </p>
              </div>
              <div>
                <p className="font-display font-mono-num text-2xl font-bold leading-none text-[#0B1E3D]">
                  2K+
                </p>
                <p className="mt-1 text-xs font-medium text-[#4B607F]">
                  {isEn ? 'Orders' : 'Transaksi'}
                </p>
              </div>
              <div>
                <p className="font-display font-mono-num text-2xl font-bold leading-none text-[#0B1E3D]">
                  4.9
                </p>
                <p className="mt-1 text-xs font-medium text-[#4B607F]">
                  {isEn ? 'Store Rating' : 'Rating Toko'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenAllCatalog}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-colors hover:bg-[#092966]"
              >
                <span>{isEn ? 'Shop Now' : 'Belanja Sekarang'}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </button>
              <a
                href="#cara-aktif"
                className="inline-flex min-h-[48px] items-center rounded-full border border-[#0B1E3D] bg-transparent px-6 text-sm font-bold text-[#0B1E3D] transition-colors hover:bg-[#0B1E3D] hover:text-white"
              >
                {isEn ? 'How to Order' : 'Cara Order'}
              </a>
            </div>
          </div>
        </div>

        {/* Right: Standalone Floating Gemini Chibi (No Box / No Card) */}
        <div className="relative flex items-center justify-center lg:col-span-5 lg:justify-end">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#38BDF8]/20 blur-3xl sm:h-80 sm:w-80"
          />
          <motion.img
            src="/images/chibi-gemini-cutout.png"
            alt="CoreBit Gemini AI Chibi Mascot"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: [0, -8, 0] }}
            transition={{
              opacity: { duration: 0.45 },
              scale: { duration: 0.45 },
              y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="relative z-10 max-h-[340px] w-auto select-none object-contain drop-shadow-[0_22px_32px_rgba(15,61,145,0.18)] sm:max-h-[400px]"
          />
        </div>
      </div>

      {/* Signature Deep Navy Trust Ribbon */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-2xl bg-[#0B1E3D] px-5 py-3.5 text-xs font-bold tracking-[0.06em] text-white uppercase">
        <span className="inline-flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          {isEn ? 'PRIVATE ACCOUNTS · NO SHARING' : 'AKUN PRIVATE · NO SHARING'}
        </span>
        <span className="hidden text-white/25 sm:inline">•</span>
        <span className="text-sky-100/85">
          {isEn ? 'FULL WARRANTY · INSTANT DELIVERY' : 'GARANSI PENUH · PROSES CEPAT'}
        </span>
        <span className="hidden text-white/25 sm:inline">•</span>
        <span className="text-[#7DD3FC]">QRIS &amp; BNB CHAIN (USDT)</span>
      </div>

      {/* Category Strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_1fr_1fr_132px]">
        {CATEGORY_TILES.map((tile) => {
          const selected = tile.id !== 'BUNDLE' && activeCategory === tile.id
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => handleTileClick(tile.id)}
              className={`group flex min-h-[104px] min-w-0 flex-col justify-between rounded-2xl border bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#0F3D91] ${
                selected ? 'border-[#0F3D91] ring-2 ring-[#0F3D91]/20' : 'border-[#0B1E3D]/12'
              }`}
            >
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-bold text-[#0B1E3D] uppercase">
                  {tile.title[locale]}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#4B607F]">{tile.subtitle[locale]}</p>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#EAF2FD] px-2.5 py-0.5 text-[10px] font-bold text-[#0F3D91]">
                  {tile.countLabel[locale]}
                </span>
                <div className="flex shrink-0 -space-x-2">
                  {tile.logoIds.map((id) => (
                    <span
                      key={id}
                      className="inline-flex rounded-xl border-2 border-white bg-white shadow-xs transition-transform group-hover:scale-105"
                    >
                      <ServiceLogo productId={id} className="h-7 w-7 sm:h-8 sm:w-8" />
                    </span>
                  ))}
                </div>
              </div>
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => {
            onSelectCategory('ALL')
            onOpenAllCatalog()
          }}
          className="col-span-2 flex min-h-[68px] flex-row items-center justify-center gap-3 rounded-2xl bg-[#38BDF8] px-4 py-3 text-center text-[#071A38] transition-colors hover:bg-[#7DD3FC] lg:col-span-1 lg:min-h-[104px] lg:flex-col lg:gap-2"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B1E3D] text-[#7DD3FC]">
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-xs font-bold uppercase">
            {isEn ? 'View All' : 'Lihat Semua'}
          </span>
        </button>
      </div>
    </section>
  )
}
