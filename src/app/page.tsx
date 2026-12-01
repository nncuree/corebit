'use client'

import React, { useRef, useState } from 'react'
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

      {/* Clean, balanced white footer */}
      <footer className="border-t border-[#E6EAF0] bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-11 sm:px-6 sm:pt-14 lg:px-8">
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-12 lg:gap-10">
            {/* Brand Summary */}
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
                Toko langganan digital untuk AI Tools, Design & Creative, dan Entertainment dalam
                satu tempat yang praktis.
              </p>
              <p className="font-mono-num mt-3 text-xs font-semibold text-[#0F3D91]">
                corebit.my.id
              </p>
            </div>

            {/* 4 Evenly-Aligned Link Columns (4 items each for crisp horizontal baseline) */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:col-span-8">
              <div>
                <h3 className="text-sm font-extrabold text-[#0B1E3D]">Kategori</h3>
                <ul className="mt-3.5 space-y-2.5 text-[13px] text-[#52637A]">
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
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#0B1E3D]">Populer</h3>
                <ul className="mt-3.5 space-y-2.5 text-[13px] text-[#52637A]">
                  {[
                    ['claude-pro-1m', 'Claude Pro'],
                    ['chatgpt-plus-1m', 'ChatGPT Plus'],
                    ['gemini-pro-1m', 'Gemini AI Pro'],
                    ['canva-pro-1m', 'Canva Pro'],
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
                <ul className="mt-3.5 space-y-2.5 text-[13px] text-[#52637A]">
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
                    <a href="#cara-aktif" className="transition-colors hover:text-[#0F3D91]">
                      Cek Stok Otomatis
                    </a>
                  </li>
                  <li>
                    <a href="#flash-deal" className="transition-colors hover:text-[#0F3D91]">
                      Promo Claude Pro
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#0B1E3D]">Info Toko</h3>
                <ul className="mt-3.5 space-y-2.5 text-[13px] text-[#52637A]">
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
                      Keunggulan
                    </a>
                  </li>
                  <li className="text-xs font-semibold text-[#0F3D91]">
                    Promo: <span className="font-mono-num">COREBIT10</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Clean Bottom Bar */}
          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#E6EAF0] pt-5 pb-[env(safe-area-inset-bottom)] text-xs text-[#64748B] sm:flex-row sm:items-center">
            <p className="font-medium text-[#475569]">CoreBit Digital Products</p>
            <p>© 2026 CoreBit · Semua hak dilindungi</p>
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
