'use client'

import React from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { ServiceLogo } from '@/components/ServiceLogo'
import { SUBSCRIPTIONS } from '@/data/subscriptions'
import { formatDurationLabel, formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'

export default function CartPage() {
  const {
    locale,
    cart,
    subtotal,
    discountAmount,
    grandTotal,
    totalItems,
    addToCart,
    decrementItem,
    removeItem,
    clearCart,
  } = useStore()
  const isEn = locale === 'en'

  return (
    <div className="min-h-screen bg-[#F2F6FC] text-[#0B1E3D]">
      <header className="sticky top-0 z-30 border-b border-[#0B1E3D]/10 bg-[#F2F6FC]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-[#0B1E3D]">
            <CoreBitLogo variant="on-light" className="h-8 w-8 shrink-0" />
            <span className="font-display text-base font-bold tracking-tight uppercase">
              Core<span className="text-[#0F3D91]">Bit</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/orders"
              className="rounded-full px-3.5 py-2 text-xs font-semibold text-[#4B607F] hover:bg-[#0F3D91]/8 hover:text-[#0F3D91]"
            >
              {isEn ? 'Orders' : 'Pesanan'}
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center rounded-full border border-[#0B1E3D]/20 bg-white px-4 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
            >
              {isEn ? 'Store' : 'Toko'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B607F] hover:text-[#0F3D91]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? 'Continue Shopping' : 'Lanjut Belanja'}
        </Link>

        <h1 className="font-display mt-3 text-3xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-4xl">
          {isEn ? `CART (${totalItems})` : `KERANJANG (${totalItems})`}
        </h1>

        {cart.length === 0 ? (
          <div className="mt-8 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-10 text-center shadow-xs">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2F6FC] text-[#0F3D91]">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-4 text-lg font-bold text-[#0B1E3D]">
              {isEn ? 'Your cart is empty' : 'Keranjang kamu masih kosong'}
            </h2>
            <Link
              href="/"
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F3D91] px-6 text-xs font-bold text-white hover:bg-[#092966]"
            >
              {isEn ? 'Browse Catalog' : 'Jelajahi Katalog'}
              <ArrowUpRight className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Cart Items */}
            <div className="space-y-3.5 lg:col-span-8">
              {cart.map((item) => {
                const fullProduct = SUBSCRIPTIONS.find((p) => p.id === item.productId)
                return (
                  <article
                    key={`${item.productId}-${item.durationLabel}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#0B1E3D]/15 bg-white p-4 shadow-xs sm:p-5"
                  >
                    <div className="flex items-center gap-3.5">
                      <ServiceLogo productId={item.productId} className="h-12 w-12 shrink-0 rounded-xl" />
                      <div>
                        <h2 className="font-display text-sm font-bold text-[#0B1E3D] uppercase sm:text-base">
                          {item.name}
                        </h2>
                        <p className="text-xs text-[#526D91]">
                          {formatDurationLabel(item.durationLabel, locale)} · {item.accessType}
                        </p>
                        <p className="font-mono-num mt-1 text-sm font-extrabold text-[#0F3D91]">
                          {formatPrice(item.unitPrice, locale)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center rounded-full border border-[#DCE8F8] bg-[#F7FAFF] p-1">
                        <button
                          type="button"
                          onClick={() => decrementItem(item.productId, item.durationLabel)}
                          aria-label="Kurangi jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#0B1E3D] hover:bg-white"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span className="font-mono-num min-w-[28px] text-center text-xs font-bold text-[#0B1E3D]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (fullProduct) {
                              addToCart(fullProduct, {
                                durationLabel: item.durationLabel,
                                customPrice: item.unitPrice,
                              })
                            }
                          }}
                          aria-label="Tambah jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[#0B1E3D] hover:bg-white"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.productId, item.durationLabel)}
                        aria-label="Hapus item"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[#526D91] hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                )
              })}

              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-[#526D91] underline-offset-4 hover:text-rose-600 hover:underline"
              >
                {isEn ? 'Clear cart' : 'Kosongkan keranjang'}
              </button>
            </div>

            {/* Order Summary */}
            <aside className="h-fit rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs lg:col-span-4">
              <h2 className="font-display text-base font-bold text-[#0B1E3D] uppercase">
                {isEn ? 'ORDER SUMMARY' : 'RINGKASAN PESANAN'}
              </h2>
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-[#526D91]">
                  <span>
                    Subtotal ({totalItems} {isEn ? 'items' : 'item'})
                  </span>
                  <span className="font-mono-num font-bold text-[#0B1E3D]">
                    {formatPrice(subtotal, locale)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex items-center justify-between text-[#0F3D91]">
                    <span>{isEn ? 'Discount' : 'Diskon'}</span>
                    <span className="font-mono-num font-bold">
                      -{formatPrice(discountAmount, locale)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[#526D91]">
                  <span>{isEn ? 'Service fee' : 'Biaya layanan'}</span>
                  <span className="font-bold text-[#0F3D91]">{isEn ? 'Free' : 'Gratis'}</span>
                </div>
                <div className="flex items-baseline justify-between border-t border-[#E6EFFA] pt-3.5">
                  <span className="text-sm font-bold text-[#0B1E3D]">Total</span>
                  <span className="font-display font-mono-num text-xl font-bold text-[#0F3D91]">
                    {formatPrice(grandTotal, locale)}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-colors hover:bg-[#092966]"
              >
                <span>{isEn ? 'Checkout Now' : 'Checkout Sekarang'}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}
