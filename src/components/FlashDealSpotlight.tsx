'use client'

import React, { useEffect, useState } from 'react'
import { Clock, Heart, ShoppingBag } from 'lucide-react'
import { SUBSCRIPTIONS, type SubscriptionProduct } from '@/data/subscriptions'
import { formatDurationLabel, formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { ServiceLogo } from './ServiceLogo'

const PROMO_PRODUCT_IDS = ['claude-pro-1m', 'chatgpt-plus-1m', 'gemini-pro-1m'] as const

const PromoCard: React.FC<{ product: SubscriptionProduct }> = ({ product }) => {
  const { locale, addToCart, wishlist, toggleWishlist, setCheckoutOpen } = useStore()
  const isEn = locale === 'en'

  const durations = product.durations ?? [
    {
      label: '3 Bulan',
      months: 3,
      price: product.price * 3,
      originalPrice: product.originalPrice * 3,
    },
  ]
  const [selectedIdx, setSelectedIdx] = useState(0)
  const current = durations[selectedIdx] ?? durations[0]
  const discountPct = Math.round(
    ((current.originalPrice - current.price) / current.originalPrice) * 100,
  )
  const isWishlisted = wishlist.includes(product.id)
  const currentLabel = formatDurationLabel(current.label, locale)

  const handleBuyNow = () => {
    addToCart(product, {
      durationLabel: current.label,
      customPrice: current.price,
    })
    setCheckoutOpen(true)
  }

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[#E6EEF8] bg-white p-4 shadow-[0_6px_22px_-12px_rgba(15,23,42,0.08)] transition-colors hover:border-[#BAE6FD] sm:p-5">
      <div>
        {/* Top Row: Crisp Logo + Product Name + Discount Badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <ServiceLogo productId={product.id} className="h-11 w-11 shrink-0" />
            <div className="min-w-0">
              <h3 className="truncate text-base font-extrabold tracking-tight text-[#0B1E3D]">
                {product.name}
              </h3>
              <p className="text-[11px] font-medium text-[#64748B]">
                {product.accessType} · {currentLabel}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-[#E0F2FE] px-2.5 py-1 text-[10px] font-extrabold text-[#0369A1]">
            -{discountPct}%
          </span>
        </div>

        {/* Compact 3 / 6 / 12 Months Selector */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-[#F4F7FB] p-1">
          {durations.map((opt, idx) => {
            const active = idx === selectedIdx
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`min-h-[34px] rounded-lg px-2 text-xs font-bold transition-all ${
                  active
                    ? 'bg-[#0F3D91] text-white shadow-xs'
                    : 'text-[#475569] hover:bg-white hover:text-[#0B1E3D]'
                }`}
              >
                {formatDurationLabel(opt.label, locale)}
              </button>
            )
          })}
        </div>

        {/* Compact Price Row */}
        <div className="mt-4 flex flex-wrap items-baseline gap-2">
          <span className="font-mono-num text-xl font-extrabold tracking-tight text-[#0B1E3D] sm:text-2xl">
            {formatPrice(current.price, locale)}
          </span>
          <span className="font-mono-num text-xs text-[#94A3B8] line-through">
            {formatPrice(current.originalPrice, locale)}
          </span>
        </div>
      </div>

      {/* Compact Action Row */}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={handleBuyNow}
          className="flex min-h-[40px] flex-1 items-center justify-center rounded-full bg-[#7DD3FC] px-4 text-xs font-extrabold text-[#08214D] transition-colors hover:bg-[#BAE6FD]"
        >
          {isEn ? 'Buy Now' : 'Beli Sekarang'}
        </button>
        <button
          type="button"
          onClick={() =>
            addToCart(product, {
              durationLabel: current.label,
              customPrice: current.price,
            })
          }
          aria-label={
            isEn
              ? `Add ${product.name} (${currentLabel}) to cart`
              : `Tambah ${product.name} (${currentLabel}) ke keranjang`
          }
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#CBD5E1] bg-white text-[#0B1E3D] transition-colors hover:border-[#0F3D91] hover:text-[#0F3D91]"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? isEn
                ? `Remove ${product.name} from favorites`
                : `Hapus ${product.name} dari favorit`
              : isEn
                ? `Save ${product.name} to favorites`
                : `Simpan ${product.name} ke favorit`
          }
          aria-pressed={isWishlisted}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
            isWishlisted
              ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
              : 'border-[#E2E8F0] bg-white text-[#52637A] hover:border-[#7DD3FC] hover:text-[#0F3D91]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

export const FlashDealSpotlight: React.FC = () => {
  const { locale } = useStore()
  const isEn = locale === 'en'

  const promoProducts = PROMO_PRODUCT_IDS.map((id) =>
    SUBSCRIPTIONS.find((p) => p.id === id),
  ).filter((p): p is NonNullable<typeof p> => Boolean(p))

  const [remainingSeconds, setRemainingSeconds] = useState(5 * 3600 + 42 * 60 + 18)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const hrs = String(Math.floor(remainingSeconds / 3600)).padStart(2, '0')
  const mins = String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, '0')
  const secs = String(remainingSeconds % 60).padStart(2, '0')

  return (
    <section
      id="flash-deal"
      className="mx-auto max-w-7xl scroll-mt-28 px-3.5 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-lg font-extrabold tracking-tight text-[#0B1E3D] sm:text-xl">
            {isEn ? 'AI Plan Deals' : 'Promo Paket AI'}
          </h2>
          <span className="text-xs font-medium text-[#64748B]">
            {isEn ? '3, 6 & 12 Months' : '3, 6 & 12 Bulan'}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-extrabold text-[#E11D48]">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono-num">
            {hrs} : {mins} : {secs}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {promoProducts.map((product) => (
          <PromoCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
