'use client'

import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react'
import { formatRupiah, SUBSCRIPTIONS } from '@/data/subscriptions'
import { useStore } from '@/context/StoreContext'
import { ServiceLogo } from './ServiceLogo'

export const CartDrawer: React.FC = () => {
  const {
    cart,
    subtotal,
    discountAmount,
    grandTotal,
    promoCode,
    cartDrawerOpen,
    setCartDrawerOpen,
    setCheckoutOpen,
    addToCart,
    decrementItem,
    removeItem,
    applyPromoCode,
  } = useStore()

  const [promoInput, setPromoInput] = useState('')
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null)

  useEffect(() => {
    if (!cartDrawerOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cartDrawerOpen, setCartDrawerOpen])

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault()
    const res = applyPromoCode(promoInput)
    setPromoFeedback(res)
  }

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang Belanja CoreBit"
          className="fixed inset-0 z-50 flex justify-end bg-[#081A38]/55 backdrop-blur-xs"
          onClick={() => setCartDrawerOpen(false)}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-dvh w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6F0FC] px-4 py-3.5 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#0B1E3D]">Keranjang Kamu</h2>
                  <p className="text-xs text-[#435D80]">
                    {cart.length === 0 ? 'Belum ada paket dipilih' : `${cart.length} jenis paket`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="Tutup keranjang"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F8FE] text-[#0B1E3D] hover:bg-[#E0F2FE]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3F8FE] text-[#0F3D91]">
                    <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-bold text-[#0B1E3D]">Keranjang masih kosong</p>
                  <p className="mt-1 max-w-xs text-xs text-[#435D80]">
                    Pilih Claude Pro, ChatGPT Plus, Gemini Pro, Canva, atau Netflix dari katalog untuk
                    mulai berlangganan.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCartDrawerOpen(false)}
                    className="mt-5 min-h-[44px] rounded-full bg-[#0F3D91] px-6 text-xs font-bold text-white hover:bg-[#092966]"
                  >
                    Pilih Paket Langganan
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => {
                    const productRef = SUBSCRIPTIONS.find((p) => p.id === item.productId)
                    return (
                      <div
                        key={`${item.productId}-${item.durationLabel}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#DCE8F8] bg-[#F8FBFF] p-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-12 w-12 shrink-0 overflow-hidden rounded-xl shadow-xs">
                            <ServiceLogo productId={item.productId} className="h-12 w-12" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#0B1E3D]">{item.name}</p>
                            <p className="text-xs text-[#435D80]">
                              {item.durationLabel} · {item.accessType}
                            </p>
                            <p className="font-mono-num mt-0.5 text-xs font-extrabold text-[#0F3D91]">
                              {formatRupiah(item.unitPrice)}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.durationLabel)}
                            aria-label={`Hapus ${item.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6482A8] hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>

                          <div className="flex items-center gap-1.5 rounded-xl bg-[#E0F2FE] p-1 text-[#08214D]">
                            <button
                              type="button"
                              onClick={() => decrementItem(item.productId, item.durationLabel)}
                              aria-label={`Kurangi ${item.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#08214D]"
                            >
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <span className="font-mono-num min-w-[22px] text-center text-xs font-extrabold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (productRef) {
                                  addToCart(productRef, {
                                    durationLabel: item.durationLabel,
                                    customPrice: item.unitPrice,
                                  })
                                }
                              }}
                              aria-label={`Tambah ${item.name}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F3D91] text-white"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}

                  {/* Subtle Optional Promo Code Box */}
                  <form onSubmit={handleApplyPromo} className="pt-2">
                    <label htmlFor="cart-promo" className="mb-1.5 block text-[11px] font-semibold text-[#52637A]">
                      Kode Promo (opsional)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                          aria-hidden="true"
                        />
                        <input
                          id="cart-promo"
                          type="text"
                          value={promoInput}
                          onChange={(e) => setPromoInput(e.target.value)}
                          placeholder="Masukkan kode promo"
                          className="min-h-[42px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] pl-9 pr-3 text-xs font-semibold uppercase text-[#0B1E3D]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="min-h-[42px] rounded-xl border border-[#DCE8F8] bg-white px-4 text-xs font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                      >
                        Pakai
                      </button>
                    </div>
                    {promoFeedback && (
                      <p
                        className={`mt-1.5 text-xs font-semibold ${
                          promoFeedback.ok ? 'text-[#0369A1]' : 'text-red-600'
                        }`}
                      >
                        {promoFeedback.message}
                      </p>
                    )}
                  </form>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[#E6F0FC] bg-[#F8FBFF] px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-5">
                <div className="space-y-1.5 text-xs text-[#435D80]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono-num font-semibold text-[#0B1E3D]">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#0369A1]">
                      <span>Diskon ({promoCode})</span>
                      <span className="font-mono-num font-bold">
                        -{formatRupiah(discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#DCE8F8] pt-2 text-sm font-extrabold text-[#0B1E3D]">
                    <span>Total Bayar</span>
                    <span className="font-mono-num text-[#0F3D91]">{formatRupiah(grandTotal)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCartDrawerOpen(false)
                    setCheckoutOpen(true)
                  }}
                  className="mt-4 min-h-[48px] w-full rounded-full bg-[#7DD3FC] text-sm font-extrabold text-[#08214D] transition-colors hover:bg-[#BAE6FD]"
                >
                  Lanjut ke Pembayaran
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
