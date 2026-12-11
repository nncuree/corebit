'use client'

import React, { useRef } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, Heart, Minus, Plus, ShieldCheck, ShoppingBag } from 'lucide-react'
import { type SubscriptionProduct } from '@/data/subscriptions'
import { formatDurationLabel, formatPrice, getLocalizedProduct } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { ServiceLogo } from './ServiceLogo'

interface SubscriptionCardProps {
  product: SubscriptionProduct
  onInspect?: (product: SubscriptionProduct) => void
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({ product, onInspect }) => {
  const {
    locale,
    addToCart,
    decrementItem,
    getQuantity,
    wishlist,
    toggleWishlist,
    setCheckoutOpen,
  } = useStore()
  const isEn = locale === 'en'
  const artRef = useRef<HTMLDivElement | null>(null)
  const qty = getQuantity(product.id, product.durationLabel)
  const saved = wishlist.includes(product.id)
  const localized = getLocalizedProduct(product, locale)
  const discountPct =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0

  const shortDur = product.durationLabel
    .replace(/\s*Bulan/i, 'BLN')
    .replace(/\s*Months?/i, 'MO')
    .toUpperCase()

  const handleAdd = () => {
    addToCart(product, { sourceEl: artRef.current })
  }

  const handleBuyDirect = () => {
    if (qty === 0) {
      addToCart(product, { sourceEl: artRef.current })
    }
    setCheckoutOpen(true)
  }

  return (
    <article className="group relative flex min-w-0 flex-col justify-between rounded-2xl border border-[#0B1E3D]/12 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0F3D91]/60 hover:shadow-[0_16px_30px_-18px_rgba(15,61,145,0.22)]">
      <div>
        {/* Top Row: Logo + Inspect Arrow / Wishlist */}
        <div className="flex items-start justify-between gap-2">
          <div ref={artRef} className="shrink-0">
            <button
              type="button"
              onClick={() => onInspect?.(product)}
              className="block overflow-hidden rounded-xl"
              aria-label={`Detail ${product.name}`}
            >
              <ServiceLogo productId={product.id} className="h-12 w-12 rounded-xl" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={
                saved
                  ? isEn
                    ? `Remove ${product.name} from favorites`
                    : `Hapus ${product.name} dari favorit`
                  : isEn
                    ? `Save ${product.name} to favorites`
                    : `Simpan ${product.name} ke favorit`
              }
              aria-pressed={saved}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                saved
                  ? 'border-[#0F3D91] bg-[#EAF2FD] text-[#0F3D91]'
                  : 'border-[#0B1E3D]/12 bg-[#F5F9FF] text-[#4B607F] hover:border-[#0F3D91] hover:text-[#0F3D91]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onInspect?.(product)}
              aria-label={`Lihat detail ${product.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F3D91] text-white transition-transform group-hover:scale-105"
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Badge Pills Row: Duration Sky Cyan Pill + Discount */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-[#7DD3FC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#071A38]">
            {shortDur}
          </span>
          {discountPct > 0 && (
            <span className="font-mono-num rounded-full bg-[#EAF2FD] px-2 py-0.5 text-[10px] font-extrabold text-[#0F3D91]">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* Product Title & Description */}
        <button
          type="button"
          onClick={() => onInspect?.(product)}
          className="mt-2.5 block text-left"
        >
          <h3 className="font-display line-clamp-1 text-base font-bold tracking-tight text-[#0B1E3D] uppercase group-hover:text-[#0F3D91]">
            {product.name}
          </h3>
          <p className="mt-1 line-clamp-2 min-h-[32px] text-xs leading-relaxed text-[#4B607F]">
            {localized.shortLabel}
          </p>
        </button>

        {/* Private · No Sharing Pill */}
        <div className="mt-3">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#0F3D91]/20 bg-[#EAF2FD]/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#0F3D91]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            {product.accessType === 'Private'
              ? isEn
                ? 'Private · No Sharing'
                : 'Private · No Sharing'
              : isEn
                ? 'Verified Shared'
                : 'Shared Terverifikasi'}
          </span>
        </div>
      </div>

      {/* Bottom Price + Action Row */}
      <div className="mt-4 border-t border-[#0B1E3D]/10 pt-3.5">
        <div className="mb-3 flex flex-wrap items-baseline gap-1.5">
          <span className="font-mono-num text-lg font-extrabold tracking-tight text-[#0B1E3D] sm:text-xl">
            {formatPrice(product.price, locale)}
          </span>
          <span className="text-[11px] font-medium text-[#4B607F]">
            /{formatDurationLabel(product.durationLabel, locale).toLowerCase()}
          </span>
          {product.originalPrice > product.price && (
            <span className="font-mono-num w-full text-[11px] text-[#7D90AC] line-through">
              {formatPrice(product.originalPrice, locale)}
            </span>
          )}
        </div>

        {qty === 0 ? (
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleBuyDirect}
              className="flex min-h-[40px] flex-1 items-center justify-center rounded-full bg-[#0B1E3D] px-3 text-xs font-bold text-white transition-colors hover:bg-[#0F3D91]"
            >
              {isEn ? 'Buy Now' : 'Beli Sekarang'}
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleAdd}
              aria-label={
                isEn
                  ? `Add ${product.name} to cart`
                  : `Tambah ${product.name} ke keranjang`
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F3D91] text-white transition-colors hover:bg-[#1D4ED8]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          </div>
        ) : (
          <motion.div
            initial={{ scale: 0.95, opacity: 0.9 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="flex min-h-[40px] w-full items-center justify-between rounded-full bg-[#7DD3FC] px-2 text-[#071A38]"
          >
            <button
              type="button"
              onClick={() => decrementItem(product.id, product.durationLabel)}
              aria-label={isEn ? `Decrease ${product.name} quantity` : `Kurangi jumlah ${product.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1E3D] text-white hover:bg-[#0F3D91]"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="font-mono-num text-xs font-extrabold" aria-live="polite">
              {qty} {isEn ? 'in cart' : 'di keranjang'}
            </span>
            <button
              type="button"
              onClick={handleAdd}
              aria-label={isEn ? `Increase ${product.name} quantity` : `Tambah jumlah ${product.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1E3D] text-white hover:bg-[#0F3D91]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </div>
    </article>
  )
}
