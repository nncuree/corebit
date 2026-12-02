'use client'

import React, { useRef } from 'react'
import { motion } from 'framer-motion'
import { Heart, Minus, Plus } from 'lucide-react'
import { type SubscriptionProduct } from '@/data/subscriptions'
import { formatDurationLabel, formatPrice, getLocalizedProduct } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { BrandPassArt } from './BrandPassArt'

interface SubscriptionCardProps {
  product: SubscriptionProduct
  onInspect?: (product: SubscriptionProduct) => void
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({ product, onInspect }) => {
  const { locale, addToCart, decrementItem, getQuantity, wishlist, toggleWishlist } = useStore()
  const isEn = locale === 'en'
  const artRef = useRef<HTMLDivElement | null>(null)
  const qty = getQuantity(product.id, product.durationLabel)
  const saved = wishlist.includes(product.id)
  const localized = getLocalizedProduct(product, locale)
  const discountPct =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0

  const handleAdd = () => {
    addToCart(product, { sourceEl: artRef.current })
  }

  return (
    <article className="group relative flex min-w-0 flex-col justify-between rounded-2xl bg-white p-3 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-16px_rgba(15,61,145,0.2)] sm:p-4">
      {discountPct > 0 && (
        <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-[#0F3D91] px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs sm:left-5 sm:top-5">
          -{discountPct}%
        </span>
      )}

      {/* Subtle Wishlist Button on Corner */}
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
        className={`absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-xs backdrop-blur-xs transition-all sm:right-5 sm:top-5 ${
          saved
            ? 'text-[#0F3D91] opacity-100'
            : 'text-[#64748B] opacity-85 hover:bg-white hover:text-[#0F3D91] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
        }`}
      >
        <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} aria-hidden="true" />
      </button>

      {/* Full-Bleed Brand Logo Stage */}
      <button
        type="button"
        onClick={() => onInspect?.(product)}
        className="mb-3 block w-full overflow-hidden rounded-xl text-left sm:mb-3.5 sm:rounded-2xl"
      >
        <div ref={artRef} className="w-full">
          <BrandPassArt product={product} size="md" />
        </div>
      </button>

      {/* Centered Title, Clean 1-Line Subtitle & Bold Price */}
      <div className="mb-3.5 text-center sm:mb-4">
        <button
          type="button"
          onClick={() => onInspect?.(product)}
          className="line-clamp-1 text-sm font-extrabold tracking-tight text-[#0B1E3D] hover:text-[#0F3D91] sm:text-[15px]"
        >
          {product.name}
        </button>
        <p className="mt-1 line-clamp-1 text-[11px] font-medium text-[#64748B] sm:text-xs">
          {localized.shortLabel}
        </p>

        <div className="mt-2 flex flex-wrap items-baseline justify-center gap-1.5">
          <span className="font-mono-num whitespace-nowrap text-[16px] font-extrabold tracking-tight text-[#0B1E3D] sm:text-[18px]">
            {formatPrice(product.price, locale)}
          </span>
          {product.originalPrice > product.price && (
            <span className="font-mono-num whitespace-nowrap text-[11px] font-medium text-[#94A3B8] line-through">
              {formatPrice(product.originalPrice, locale)}
            </span>
          )}
        </div>
      </div>

      {/* Add / Stepper Button */}
      {qty === 0 ? (
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={handleAdd}
          aria-label={
            isEn
              ? `Add ${product.name} ${formatDurationLabel(product.durationLabel, locale)} to cart`
              : `Tambah ${product.name} ${product.durationLabel} ke keranjang`
          }
          className="flex min-h-[42px] w-full items-center justify-center rounded-xl bg-[#F2F4F7] text-[#0B1E3D] transition-colors hover:bg-[#7DD3FC] hover:text-[#08214D] sm:min-h-[44px]"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </motion.button>
      ) : (
        <motion.div
          initial={{ scale: 0.94, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className="flex min-h-[42px] w-full items-center justify-between rounded-xl bg-[#7DD3FC] px-2 text-[#08214D] sm:min-h-[44px]"
        >
          <button
            type="button"
            onClick={() => decrementItem(product.id, product.durationLabel)}
            aria-label={isEn ? `Decrease ${product.name} quantity` : `Kurangi jumlah ${product.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#08214D]/25 bg-white/75 text-[#08214D] transition-colors hover:bg-white"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="font-mono-num text-sm font-extrabold" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            onClick={handleAdd}
            aria-label={isEn ? `Increase ${product.name} quantity` : `Tambah jumlah ${product.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#08214D]/25 bg-white/75 text-[#08214D] transition-colors hover:bg-white"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </article>
  )
}
