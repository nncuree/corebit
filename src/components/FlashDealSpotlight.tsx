'use client'

import React, { useEffect, useState } from 'react'
import { ShoppingBag, Zap } from 'lucide-react'
import { SUBSCRIPTIONS, type SubscriptionProduct } from '@/data/subscriptions'
import { formatDurationLabel, formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { ServiceLogo } from './ServiceLogo'

const FLASH_SALE_SLOTS: Array<{
  id: string
  stockLeft: number
}> = [
  {
    id: 'gemini-ultra-20x-24m',
    stockLeft: 7,
  },
  {
    id: 'gemini-ultra-5x-6m',
    stockLeft: 6,
  },
  {
    id: 'gemini-ultra-20x-3m',
    stockLeft: 9,
  },
  {
    id: 'gemini-pro-1m',
    stockLeft: 4,
  },
  {
    id: 'gemini-pro-head-18m',
    stockLeft: 4,
  },
  {
    id: 'higgsfield-pro-1m',
    stockLeft: 15,
  },
]

const PromoCard: React.FC<{
  product: SubscriptionProduct
  stockLeft: number
}> = ({ product, stockLeft }) => {
  const { locale, addToCart, setCheckoutOpen } = useStore()
  const isEn = locale === 'en'

  const discountPct =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0

  const currentLabel = formatDurationLabel(product.durationLabel, locale)
  const shortDur = product.durationLabel
    .replace(/\s*Bulan/i, 'BLN')
    .replace(/\s*Months?/i, 'MO')
    .replace(/\s*Hari/i, 'HR')
    .replace(/\s*Tahun/i, 'THN')
    .toUpperCase()

  const handleBuyNow = () => {
    addToCart(product, {
      durationLabel: product.durationLabel,
      customPrice: product.price,
    })
    setCheckoutOpen(true)
  }

  return (
    <article className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-white p-5 text-[#0B1E3D] shadow-md">
      {/* Corner Royal Cobalt Discount Ribbon */}
      {discountPct > 0 && (
        <span className="font-mono-num absolute right-0 top-0 rounded-bl-2xl bg-[#0F3D91] px-3 py-1.5 text-xs font-extrabold text-white">
          -{discountPct}%
        </span>
      )}

      <div>
        {/* Row 1: Brand Icon */}
        <div className="flex items-center pr-14">
          <ServiceLogo productId={product.id} className="h-11 w-11 shrink-0 rounded-xl" />
        </div>

        {/* Row 2: Uppercase Product Name + Duration Pill Inline */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <h3 className="font-display text-[15px] font-bold uppercase tracking-tight text-[#0B1E3D]">
            {product.name}
          </h3>
          <span className="shrink-0 rounded-full border border-[#0B1E3D]/20 bg-[#7DD3FC] px-2 py-0.5 text-[10px] font-extrabold text-[#071A38]">
            {shortDur}
          </span>
        </div>

        {/* Row 3: Price + Original Price Inline */}
        <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
          <span className="font-mono-num text-xl font-extrabold tracking-tight text-[#0F3D91] sm:text-2xl">
            {formatPrice(product.price, locale)}
          </span>
          {product.originalPrice > product.price && (
            <span className="font-mono-num text-xs text-[#7D90AC] line-through">
              {formatPrice(product.originalPrice, locale)}
            </span>
          )}
        </div>

        {/* Row 4: Stock Progress Bar + Sisa X */}
        <div className="mt-3.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6EFFA]">
            <div
              className="h-full rounded-full bg-[#38BDF8]"
              style={{ width: `${Math.max(20, Math.min(82, stockLeft * 6))}%` }}
            />
          </div>
          <p className="mt-1.5 text-right text-[11px] font-semibold text-[#4B607F]">
            {isEn ? `${stockLeft} left` : `Sisa ${stockLeft}`}
          </p>
        </div>
      </div>

      {/* Row 5: Deep Navy Pill CTA + Circular Cobalt Cart Button */}
      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={handleBuyNow}
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0B1E3D] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0F3D91]"
        >
          <Zap className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          {isEn ? 'Buy Discount' : 'Beli Diskon'}
        </button>
        <button
          type="button"
          onClick={() =>
            addToCart(product, {
              durationLabel: product.durationLabel,
              customPrice: product.price,
            })
          }
          aria-label={
            isEn
              ? `Add ${product.name} (${currentLabel}) to cart`
              : `Tambah ${product.name} (${currentLabel}) ke keranjang`
          }
          className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#0F3D91] text-white transition-colors hover:bg-[#1D4ED8]"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  )
}

export const FlashDealSpotlight: React.FC = () => {
  const { locale, products } = useStore()
  const isEn = locale === 'en'

  const promoSlots = FLASH_SALE_SLOTS.map((slot) => {
    const product =
      products.find((p) => p.id === slot.id) ?? SUBSCRIPTIONS.find((p) => p.id === slot.id)
    return product ? { ...slot, product } : null
  }).filter((s): s is NonNullable<typeof s> => Boolean(s))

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
      className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
    >
      <div className="rounded-[28px] bg-[#0B1E3D] p-5 text-white shadow-[0_24px_48px_-24px_rgba(11,30,61,0.55)] sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#7DD3FC] uppercase">
              FLASH SALE
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight uppercase sm:text-3xl">
              {isEn ? "TODAY'S FLASH SALE DEALS" : 'PRODUK FLASH SALE HARI INI'}
            </h2>
            <p className="mt-1 text-xs text-sky-100/75">
              <span className="font-bold text-[#7DD3FC]">25</span>{' '}
              {isEn ? 'Discounted Plans · Save up to' : 'Produk Diskon · Hemat hingga'}{' '}
              <span className="font-bold text-[#7DD3FC]">99%</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="mr-1 hidden text-xs text-white/60 sm:inline">
              {isEn ? 'Ends in' : 'Berakhir dalam'}
            </span>
            {[
              { val: hrs, label: isEn ? 'HRS' : 'JAM' },
              { val: mins, label: isEn ? 'MIN' : 'MENIT' },
              { val: secs, label: isEn ? 'SEC' : 'DETIK' },
            ].map((unit, i) => (
              <React.Fragment key={unit.label}>
                <div className="flex flex-col items-center">
                  <span className="font-mono-num flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-base font-extrabold text-white">
                    {unit.val}
                  </span>
                  <span className="mt-1 text-[9px] font-bold tracking-wider text-white/55">
                    {unit.label}
                  </span>
                </div>
                {i < 2 && <span className="mb-4 text-sm font-bold text-white/40">:</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {promoSlots.map((slot) => (
            <PromoCard
              key={slot.id}
              product={slot.product}
              stockLeft={slot.stockLeft}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
