'use client'

import React, { useRef, useState } from 'react'
import {
  SUBSCRIPTIONS,
  type SubscriptionCategory,
  type SubscriptionProduct,
} from '@/data/subscriptions'
import { useStore } from '@/context/StoreContext'
import { Navbar } from '@/components/Navbar'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { HeroAndCategories } from '@/components/HeroAndCategories'
import { StorefrontSections } from '@/components/StorefrontSections'
import { ProductDetailModal } from '@/components/ProductDetailModal'
import { CartDrawer } from '@/components/CartDrawer'
import { CheckoutModal } from '@/components/CheckoutModal'
import { WalletModal } from '@/components/WalletModal'
import { FlyToCartLayer } from '@/components/FlyToCartLayer'

export default function HomePage() {
  const { locale, products } = useStore()
  const isEn = locale === 'en'

  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<SubscriptionCategory | 'ALL'>('ALL')
  const [inspectedProduct, setInspectedProduct] = useState<SubscriptionProduct | null>(null)
  const catalogRef = useRef<HTMLElement | null>(null)

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F6FC] text-[#0B1E3D]">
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

      {/* Clean Editorial Warm Footer */}
      <footer className="border-t border-[#0B1E3D]/12 bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-9 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-5">
              <a
                href="#top"
                onClick={() => setActiveCategory('ALL')}
                className="inline-flex items-center gap-2.5"
              >
                <CoreBitLogo variant="on-light" className="h-9 w-9 shrink-0 shadow-xs" />
                <span className="font-display text-lg font-bold tracking-tight text-[#0B1E3D] uppercase">
                  Core<span className="text-[#0F3D91]">Bit</span>
                </span>
              </a>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#4B607F]">
                {isEn
                  ? 'Premium digital subscription marketplace — verified AI tools, creative software, and streaming accounts with full warranty.'
                  : 'Marketplace produk digital premium — akun AI, software kreatif, dan streaming terverifikasi dengan garansi penuh dan proses cepat.'}
              </p>
              <div className="mt-4">
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="inline-flex min-h-[38px] items-center rounded-full bg-[#0F3D91] px-5 text-xs font-bold text-white transition-colors hover:bg-[#092966]"
                >
                  {isEn ? 'Start Shopping' : 'Mulai Belanja'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:col-span-7">
              <div>
                <h3 className="font-display text-xs font-bold tracking-wider text-[#232320] uppercase">
                  {isEn ? 'Navigation' : 'Navigasi'}
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-xs text-[#5C5B55]">
                  <li>
                    <a href="#top" className="transition-colors hover:text-[#4F46E5]">
                      {isEn ? 'Home' : 'Beranda'}
                    </a>
                  </li>
                  <li>
                    <a href="#katalog-lengkap" className="transition-colors hover:text-[#4F46E5]">
                      {isEn ? 'Catalog' : 'Toko'}
                    </a>
                  </li>
                  <li>
                    <a href="#flash-deal" className="transition-colors hover:text-[#4F46E5]">
                      Flash Sale
                    </a>
                  </li>
                  <li>
                    <a href="#paket-bundle" className="transition-colors hover:text-[#4F46E5]">
                      {isEn ? 'Bundles' : 'Bundle'}
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-display text-xs font-bold tracking-wider text-[#232320] uppercase">
                  {isEn ? 'Popular' : 'Populer'}
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-xs text-[#5C5B55]">
                  {[
                    ['gemini-pro-1m', 'Gemini AI Pro'],
                    ['claude-pro-1m', 'Claude Pro'],
                    ['chatgpt-plus-1m', 'ChatGPT Plus'],
                    ['netflix-4k-1m', 'Netflix Premium 4K'],
                  ].map(([id, label]) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => {
                          const found = (products.length ? products : SUBSCRIPTIONS).find(
                            (p) => p.id === id,
                          )
                          if (found) setInspectedProduct(found)
                        }}
                        className="transition-colors hover:text-[#4F46E5]"
                      >
                        {label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-display text-xs font-bold tracking-wider text-[#232320] uppercase">
                  {isEn ? 'Payment & Support' : 'Pembayaran & Bantuan'}
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-xs text-[#5C5B55]">
                  <li>QRIS Instan (IDR)</li>
                  <li>BNB Chain (USDT · BEP-20)</li>
                  <li>
                    <a href="#cara-aktif" className="transition-colors hover:text-[#4F46E5]">
                      {isEn ? 'Warranty & Info' : 'Garansi & Cara Order'}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#2B2B28]/10 pt-5 pb-[env(safe-area-inset-bottom)] text-xs text-[#5C5B55] sm:flex-row sm:items-center">
            <p>© 2026 CoreBit. {isEn ? 'All rights reserved.' : 'Seluruh hak cipta dilindungi.'}</p>
            <p>{isEn ? 'Built for creators & digital professionals.' : 'Dibuat untuk kreator & profesional digital.'}</p>
          </div>
        </div>
      </footer>

      <FlyToCartLayer />
      <ProductDetailModal product={inspectedProduct} onClose={() => setInspectedProduct(null)} />
      <CartDrawer />
      <CheckoutModal />
      <WalletModal />
    </div>
  )
}
