'use client'

import React, { useRef, useState } from 'react'
import { ShieldCheck, QrCode, Clock } from 'lucide-react'
import {
  SUBSCRIPTIONS,
  type SubscriptionCategory,
  type SubscriptionProduct,
} from '@/data/subscriptions'
import { Navbar } from '@/components/Navbar'
import { HeroAndCategories } from '@/components/HeroAndCategories'
import { StorefrontSections } from '@/components/StorefrontSections'
import { ProductDetailModal } from '@/components/ProductDetailModal'
import { CartDrawer } from '@/components/CartDrawer'
import { CheckoutModal } from '@/components/CheckoutModal'
import { FlyToCartLayer } from '@/components/FlyToCartLayer'

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<SubscriptionCategory | 'ALL'>('ALL')
  const [inspectedProduct, setInspectedProduct] = useState<SubscriptionProduct | null>(null)
  const catalogRef = useRef<HTMLElement | null>(null)

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA]">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q)
          if (q.trim().length > 0) {
            catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        }}
        onSelectCategory={setActiveCategory}
        onOpenCatalogView={scrollToCatalog}
      />

      <main className="flex-1">
        <HeroAndCategories
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          onOpenAllCatalog={scrollToCatalog}
        />

        <StorefrontSections
          searchQuery={searchQuery}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          onInspectProduct={setInspectedProduct}
          catalogRef={catalogRef}
        />
      </main>

      {/* Clean, balanced 5-column white footer matching video 00:27 */}
      <footer className="border-t border-[#E6EAF0] bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-11 sm:px-6 sm:pt-14 lg:px-8">
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-12 lg:gap-8">
            {/* Brand & Accepted Payments */}
            <div className="lg:col-span-4">
              <a
                href="#top"
                onClick={() => setActiveCategory('ALL')}
                className="inline-flex items-center gap-2.5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F3D91] text-sm font-extrabold text-[#7DD3FC]">
                  CB
                </span>
                <span className="text-lg font-extrabold tracking-tight text-[#0B1E3D]">
                  CoreBit
                </span>
              </a>
              <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-[#52637A]">
                Toko langganan digital untuk AI Tools, Design & Creative, dan Entertainment dengan
                aktivasi cepat serta garansi penuh.
              </p>

              <div className="mt-5">
                <p className="text-xs font-bold text-[#0B1E3D]">Metode Pembayaran</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {['QRIS', 'USDT TRC-20', 'USDT BEP-20', 'USDC Base'].map((method) => (
                    <span
                      key={method}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold text-[#0F3D91]"
                    >
                      {method}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 4 Evenly-Spaced Link Columns (2x2 on mobile, 4-col on sm/lg) */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:col-span-8">
              <div>
                <h3 className="text-sm font-extrabold text-[#0B1E3D]">Kategori</h3>
                <ul className="mt-3.5 space-y-2 text-[13px] text-[#52637A]">
                  {(['AI Tools', 'Design & Creative', 'Entertainment'] as const).map((cat) => (
                    <li key={cat}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCategory(cat)
                          scrollToCatalog()
                        }}
                        className="transition-colors hover:text-[#0F3D91]"
                      >
                        {cat}
                      </button>
                    </li>
                  ))}
                  <li>
                    <a href="#paket-bundle" className="transition-colors hover:text-[#0F3D91]">
                      Paket Bundle
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory('ALL')
                        scrollToCatalog()
                      }}
                      className="transition-colors hover:text-[#0F3D91]"
                    >
                      Semua Paket
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#0B1E3D]">Populer</h3>
                <ul className="mt-3.5 space-y-2 text-[13px] text-[#52637A]">
                  {[
                    ['claude-pro-1m', 'Claude Pro'],
                    ['chatgpt-plus-1m', 'ChatGPT Plus'],
                    ['gemini-pro-1m', 'Gemini AI Pro'],
                    ['canva-pro-1m', 'Canva Pro'],
                    ['netflix-4k-1m', 'Netflix 4K'],
                  ].map(([id, label]) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => {
                          const found = SUBSCRIPTIONS.find((p) => p.id === id)
                          if (found) setInspectedProduct(found)
                        }}
                        className="transition-colors hover:text-[#0F3D91]"
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#0B1E3D]">Layanan</h3>
                <ul className="mt-3.5 space-y-2 text-[13px] text-[#52637A]">
                  <li>
                    <a href="#katalog-lengkap" className="transition-colors hover:text-[#0F3D91]">
                      Pakai Email Sendiri
                    </a>
                  </li>
                  <li>
                    <a href="#katalog-lengkap" className="transition-colors hover:text-[#0F3D91]">
                      Dibuatkan Akun Baru
                    </a>
                  </li>
                  <li>
                    <a href="#flash-deal" className="transition-colors hover:text-[#0F3D91]">
                      Promo Claude Pro
                    </a>
                  </li>
                  <li>
                    <a href="#cara-aktif" className="transition-colors hover:text-[#0F3D91]">
                      Garansi Full Durasi
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#0B1E3D]">Info Toko</h3>
                <ul className="mt-3.5 space-y-2 text-[13px] text-[#52637A]">
                  <li>
                    <a href="#top" className="transition-colors hover:text-[#0F3D91]">
                      Beranda
                    </a>
                  </li>
                  <li>
                    <a href="#katalog-lengkap" className="transition-colors hover:text-[#0F3D91]">
                      Katalog Lengkap
                    </a>
                  </li>
                  <li>
                    <a href="#cara-aktif" className="transition-colors hover:text-[#0F3D91]">
                      Cara Aktivasi
                    </a>
                  </li>
                  <li className="pt-0.5 text-xs font-semibold text-[#0F3D91]">
                    Promo: <span className="font-mono-num">COREBIT10</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Bar (matches video 00:27 horizontal split) */}
          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#E6EAF0] pt-5 pb-[env(safe-area-inset-bottom)] text-xs text-[#64748B] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#475569]">
                <QrCode className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                QRIS CoreBit Store
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#475569]">
                <Clock className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                Aktivasi 5-15 Menit
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#475569]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                Garansi Penuh
              </span>
            </div>
            <p className="text-[#64748B]">© 2026 CoreBit Digital Products</p>
          </div>
        </div>
      </footer>

      <FlyToCartLayer />
      <ProductDetailModal product={inspectedProduct} onClose={() => setInspectedProduct(null)} />
      <CartDrawer />
      <CheckoutModal />
    </div>
  )
}
