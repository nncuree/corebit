'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Check, Clock, Heart, ShieldCheck, ShoppingBag } from 'lucide-react'
import { formatRupiah, SUBSCRIPTIONS } from '@/data/subscriptions'
import { useStore } from '@/context/StoreContext'
import { BrandPassArt } from './BrandPassArt'

export const FlashDealSpotlight: React.FC = () => {
  const spotlight = SUBSCRIPTIONS[0] // Claude Pro
  const durations = spotlight.durations ?? [
    { label: '1 Bulan', months: 1, price: spotlight.price, originalPrice: spotlight.originalPrice },
  ]

  const { addToCart, wishlist, toggleWishlist, setCheckoutOpen } = useStore()
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [remainingSeconds, setRemainingSeconds] = useState(5 * 3600 + 42 * 60 + 18)
  const passRef = useRef<HTMLDivElement | null>(null)

  const currentOption = durations[selectedIdx] ?? durations[0]
  const discountPct = Math.round(
    ((currentOption.originalPrice - currentOption.price) / currentOption.originalPrice) * 100,
  )
  const savings = currentOption.originalPrice - currentOption.price
  const isWishlisted = wishlist.includes(spotlight.id)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const hrs = String(Math.floor(remainingSeconds / 3600)).padStart(2, '0')
  const mins = String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, '0')
  const secs = String(remainingSeconds % 60).padStart(2, '0')

  const handleBuyNow = () => {
    addToCart(spotlight, {
      durationLabel: currentOption.label,
      customPrice: currentOption.price,
      sourceEl: passRef.current,
    })
    setCheckoutOpen(true)
  }

  return (
    <section
      id="flash-deal"
      className="mx-auto max-w-7xl scroll-mt-28 px-3.5 py-7 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_-14px_rgba(15,23,42,0.08)] sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
          {/* Left: Clean Full-Bleed Logo Stage + Duration Selector Pills */}
          <div className="flex flex-col lg:col-span-5">
            <div className="relative w-full overflow-hidden rounded-2xl">
              <div className="absolute left-3.5 top-3.5 z-10 flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[#0F3D91] text-white shadow-md ring-4 ring-white/85 sm:h-16 sm:w-16">
                <span className="font-mono-num text-sm font-extrabold leading-none sm:text-base">
                  {discountPct}%
                </span>
                <span className="mt-0.5 text-[8px] font-bold uppercase tracking-wider text-sky-200 sm:text-[9px]">
                  HEMAT
                </span>
              </div>

              <div ref={passRef} className="w-full">
                <BrandPassArt
                  product={{ ...spotlight, durationLabel: currentOption.label }}
                  size="lg"
                />
              </div>
            </div>

            {/* Crisp Duration Switcher */}
            <div className="mt-3.5 grid w-full grid-cols-3 gap-2.5">
              {durations.map((opt, idx) => {
                const active = idx === selectedIdx
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`flex min-h-[58px] min-w-0 flex-col items-center justify-center rounded-2xl border px-2 py-2 text-center transition-all ${
                      active
                        ? 'border-[#0F3D91] bg-[#0F3D91] text-white shadow-sm'
                        : 'border-[#E6EAF0] bg-[#F8FAFC] text-[#475569] hover:border-[#7DD3FC] hover:bg-white'
                    }`}
                  >
                    <span className="text-xs font-extrabold">{opt.label}</span>
                    <span
                      className={`font-mono-num mt-0.5 whitespace-nowrap text-[10px] font-semibold sm:text-[11px] ${
                        active ? 'text-sky-100' : 'text-[#64748B]'
                      }`}
                    >
                      {formatRupiah(opt.price)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right: Balanced Offer Details, Actions & Structured Highlights */}
          <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
            <div className="space-y-3">
              {/* Top Status Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-extrabold text-[#E11D48]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="font-mono-num">
                    {hrs} : {mins} : {secs}
                  </span>
                </span>
                <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]">
                  CoreBit Pilihan · {spotlight.category}
                </span>
              </div>

              {/* Title & Meta */}
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1E3D] sm:text-3xl">
                  {spotlight.name} ({currentOption.label})
                </h2>
                <p className="mt-1 text-xs font-medium text-[#64748B] sm:text-sm">
                  {spotlight.accessType} Account · {spotlight.deliveryNote} · {spotlight.warranty}
                </p>
              </div>

              {/* Price Row */}
              <div className="flex flex-wrap items-baseline gap-2.5 pt-1">
                <span className="font-mono-num text-3xl font-extrabold tracking-tight text-[#0B1E3D] sm:text-[36px]">
                  {formatRupiah(currentOption.price)}
                </span>
                <span className="font-mono-num text-sm text-[#94A3B8] line-through sm:text-base">
                  {formatRupiah(currentOption.originalPrice)}
                </span>
                <span className="rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1]">
                  Hemat {formatRupiah(savings)}
                </span>
              </div>
            </div>

            {/* Clean Action Row */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  addToCart(spotlight, {
                    durationLabel: currentOption.label,
                    customPrice: currentOption.price,
                    sourceEl: passRef.current,
                  })
                }
                className="flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#CBD5E1] bg-white px-6 text-sm font-bold text-[#0B1E3D] transition-colors hover:border-[#0F3D91] hover:text-[#0F3D91] sm:flex-1"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Tambah ke Keranjang
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                className="flex min-h-[48px] w-full items-center justify-center whitespace-nowrap rounded-full bg-[#7DD3FC] px-7 text-sm font-extrabold text-[#08214D] transition-colors hover:bg-[#BAE6FD] sm:flex-1"
              >
                Beli Sekarang
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(spotlight.id)}
                aria-label={isWishlisted ? 'Hapus Claude Pro dari favorit' : 'Simpan Claude Pro ke favorit'}
                aria-pressed={isWishlisted}
                className={`flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full border transition-colors sm:w-12 ${
                  isWishlisted
                    ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                    : 'border-[#E2E8F0] bg-white text-[#52637A] hover:border-[#7DD3FC] hover:text-[#0F3D91]'
                }`}
              >
                <Heart
                  className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold sm:hidden">
                  {isWishlisted ? 'Tersimpan di Favorit' : 'Simpan ke Favorit'}
                </span>
              </button>
            </div>

            {/* Clean Structured Description & Highlights Box */}
            <div className="rounded-2xl bg-[#F8FAFC] p-4 sm:p-5">
              <p className="text-xs leading-relaxed text-[#475569] sm:text-[13px]">
                {spotlight.description}
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-[#1E3A5F] sm:grid-cols-2">
                {spotlight.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0284C7]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2 font-semibold text-[#0F3D91]">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Bisa pakai email sendiri atau akun baru</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
