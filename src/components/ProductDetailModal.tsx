'use client'

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ShoppingBag, X } from 'lucide-react'
import { type SubscriptionProduct } from '@/data/subscriptions'
import { formatDurationLabel, formatPrice, getLocalizedProduct } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { BrandPassArt } from './BrandPassArt'

interface ProductDetailModalProps {
  product: SubscriptionProduct | null
  onClose: () => void
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({ product, onClose }) => {
  const { locale, addToCart, setCheckoutOpen } = useStore()
  const isEn = locale === 'en'
  const [durationIdx, setDurationIdx] = useState(0)

  useEffect(() => {
    setDurationIdx(0)
  }, [product?.id])

  useEffect(() => {
    if (!product) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [product, onClose])

  if (!product) return null

  const localized = getLocalizedProduct(product, locale)
  const baseOption = {
    label: product.durationLabel,
    months: 1,
    price: product.price,
    originalPrice: product.originalPrice,
  }
  const extraDurations = (product.durations ?? []).filter((d) => d.label !== baseOption.label)
  const options = [baseOption, ...extraDurations]
  const current = options[durationIdx] ?? options[0]

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="fixed inset-0 z-50 flex items-end justify-center bg-[#081A38]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 20 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close plan details' : 'Tutup detail paket'}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F8FE] text-[#0B1E3D] hover:bg-[#E0F2FE]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
            <div className="flex flex-col items-center justify-between gap-3 sm:col-span-5">
              <div className="w-full">
                <BrandPassArt
                  product={{ ...product, durationLabel: current.label }}
                  size="md"
                />
              </div>
              <span className="rounded-full bg-[#E0F2FE] px-3 py-1 text-xs font-bold text-[#0369A1]">
                {product.category}
              </span>
            </div>

            <div className="space-y-4 sm:col-span-7">
              <div>
                <h2 id="product-modal-title" className="text-2xl font-extrabold text-[#0B1E3D]">
                  {product.name}
                </h2>
                <p className="mt-1 text-sm text-[#435D80]">{localized.description}</p>
              </div>

              {options.length > 1 && (
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-[#0B1E3D]">
                    {isEn ? 'Choose Duration' : 'Pilih Durasi'}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {options.map((opt, i) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setDurationIdx(i)}
                        className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-bold ${
                          i === durationIdx
                            ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                            : 'border-[#DCE8F8] bg-white text-[#435D80]'
                        }`}
                      >
                        {formatDurationLabel(opt.label, locale)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-baseline gap-2.5">
                <span className="font-mono-num text-2xl font-extrabold text-[#0F3D91]">
                  {formatPrice(current.price, locale)}
                </span>
                {current.originalPrice > current.price && (
                  <span className="font-mono-num text-sm text-[#6482A8] line-through">
                    {formatPrice(current.originalPrice, locale)}
                  </span>
                )}
              </div>

              <ul className="space-y-1.5 text-xs text-[#1E3A5F]">
                {localized.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" aria-hidden="true" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, {
                      durationLabel: current.label,
                      customPrice: current.price,
                    })
                    onClose()
                  }}
                  className="flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-[#0F3D91] bg-white px-4 text-xs font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  {isEn ? 'Add to Cart' : 'Masuk Keranjang'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(product, {
                      durationLabel: current.label,
                      customPrice: current.price,
                    })
                    onClose()
                    setCheckoutOpen(true)
                  }}
                  className="flex min-h-[46px] flex-1 items-center justify-center whitespace-nowrap rounded-full bg-[#7DD3FC] px-5 text-xs font-extrabold text-[#08214D] hover:bg-[#BAE6FD]"
                >
                  {isEn ? 'Checkout Now' : 'Checkout Sekarang'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
