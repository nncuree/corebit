'use client'

import React, { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Headphones,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Verified,
  Zap,
} from 'lucide-react'
import {
  FEATURED_BUNDLES,
  SUBSCRIPTIONS,
  type PlanAccessType,
  type SubscriptionCategory,
  type SubscriptionProduct,
} from '@/data/subscriptions'
import {
  formatAccessLabel,
  formatPrice,
  getLocalizedBundle,
  getLocalizedProduct,
} from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { FlashDealSpotlight } from './FlashDealSpotlight'
import { ServiceLogo } from './ServiceLogo'
import { SubscriptionCard } from './SubscriptionCard'

interface StorefrontSectionsProps {
  searchQuery: string
  activeCategory: SubscriptionCategory | 'ALL'
  onSelectCategory: (cat: SubscriptionCategory | 'ALL') => void
  onInspectProduct: (product: SubscriptionProduct) => void
  catalogRef: React.RefObject<HTMLElement | null>
}

export const StorefrontSections: React.FC<StorefrontSectionsProps> = ({
  searchQuery,
  activeCategory,
  onSelectCategory,
  onInspectProduct,
  catalogRef,
}) => {
  const { locale, products, addBundleToCart } = useStore()
  const isEn = locale === 'en'
  const [accessFilter, setAccessFilter] = useState<'ALL' | PlanAccessType>('ALL')
  const [sortBy, setSortBy] = useState<'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC'>('POPULAR')

  const bestSellerProducts = useMemo(
    () => products.filter((p) => p.bestSeller).slice(0, 8),
    [products],
  )

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = products.filter((p) => {
      if (activeCategory !== 'ALL' && p.category !== activeCategory) return false
      if (accessFilter !== 'ALL' && p.accessType !== accessFilter) return false
      if (q) {
        const en = getLocalizedProduct(p, 'en')
        const hay =
          `${p.name} ${p.shortLabel} ${p.category} ${p.description} ${en.shortLabel} ${en.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'PRICE_ASC') return [...list].sort((a, b) => a.price - b.price)
    if (sortBy === 'PRICE_DESC') return [...list].sort((a, b) => b.price - a.price)
    return list
  }, [searchQuery, activeCategory, accessFilter, sortBy, products])

  const trustCards = isEn
    ? [
        {
          icon: <Zap className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: 'INSTANT PROCESS',
          desc: 'Accounts are prepared and sent within minutes after verification.',
        },
        {
          icon: <ShieldCheck className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: 'FULL WARRANTY',
          desc: 'Every subscription is covered for the entire active duration.',
        },
        {
          icon: <Verified className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: 'VERIFIED ACCOUNTS',
          desc: 'Official & verified plans — activate on your own email or new private account.',
        },
        {
          icon: <Headphones className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: '24/7 SUPPORT',
          desc: 'Responsive assistance for login guides, troubleshooting, and renewals.',
        },
      ]
    : [
        {
          icon: <Zap className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: 'PROSES INSTAN',
          desc: 'Akun dikirim cepat dalam hitungan menit setelah pembayaran dikonfirmasi.',
        },
        {
          icon: <ShieldCheck className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: 'GARANSI PENUH',
          desc: 'Setiap produk bergaransi selama masa aktif langganan berjalan.',
        },
        {
          icon: <Verified className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: 'AKUN LEGAL',
          desc: 'Semua produk resmi dan terverifikasi, bisa pakai email sendiri atau akun baru.',
        },
        {
          icon: <Headphones className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />,
          title: 'SUPPORT 24/7',
          desc: 'Tim siap membantu kapan pun untuk panduan login hingga perpanjangan.',
        },
      ]

  return (
    <>
      {/* 1. Dark Charcoal Flash Sale Showcase */}
      <FlashDealSpotlight />

      {/* 2. 4 Editorial Trust Cards */}
      <section id="cara-aktif" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {trustCards.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#0B1E3D]/12 bg-white p-5 transition-colors hover:border-[#0F3D91]/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#0F3D91]/14 bg-[#EAF2FD]">
                {item.icon}
              </div>
              <h3 className="font-display mt-4 text-sm font-bold tracking-tight text-[#0B1E3D] uppercase">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B607F]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Best Sellers / Customer Favorites */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#4B607F] uppercase">
              <svg
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 shrink-0 text-[#0F3D91]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" />
              </svg>
              {isEn ? 'BEST SELLERS' : 'PRODUK TERLARIS'}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-4xl">
              {isEn ? 'CUSTOMER FAVORITE PICKS' : 'PILIHAN FAVORIT PELANGGAN KAMI'}
            </h2>
          </div>
          <a
            href="#katalog-lengkap"
            className="inline-flex items-center gap-1 border-b border-[#0B1E3D] pb-1 text-xs font-bold text-[#0B1E3D] transition-colors hover:border-[#0F3D91] hover:text-[#0F3D91]"
          >
            {isEn ? 'View all products' : 'Lihat semua produk'}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellerProducts.map((product) => (
            <SubscriptionCard
              key={product.id}
              product={product}
              onInspect={onInspectProduct}
            />
          ))}
        </div>
      </section>

      {/* 4. Value Bundles */}
      <section
        id="paket-bundle"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] text-[#0F3D91] uppercase">
              {isEn ? 'COMBO PACKS' : 'PAKET BUNDLE HEMAT'}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-3xl">
              {isEn ? 'MORE APPS, LOWER PRICE' : 'LEBIH BANYAK APLIKASI, HARGA LEBIH IRIT'}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {FEATURED_BUNDLES.map((bundle) => {
            const locBundle = getLocalizedBundle(bundle, locale)
            return (
              <div
                key={bundle.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[#0B1E3D]/12 bg-white transition-all hover:-translate-y-0.5 hover:border-[#0F3D91]"
              >
                <div
                  className="relative flex h-24 items-start justify-between p-5 text-white"
                  style={{ backgroundColor: bundle.bgColor }}
                >
                  <span className="inline-flex rounded-full bg-[#38BDF8] px-3 py-1 text-[11px] font-extrabold text-[#071A38]">
                    {isEn ? 'Save' : 'Hemat'}{' '}
                    {formatPrice(bundle.originalTotal - bundle.bundlePrice, locale)}
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white">
                    {bundle.productIds.length} {isEn ? 'Apps' : 'Aplikasi'}
                  </span>
                </div>

                <div className="relative flex flex-1 flex-col justify-between px-5 pb-5 pt-2">
                  <div>
                    <div className="-mt-8 mb-3.5 flex items-center -space-x-2">
                      {bundle.productIds.map((pid) => (
                        <span
                          key={pid}
                          className="inline-flex h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-[3px] border-white bg-white shadow-sm"
                        >
                          <ServiceLogo productId={pid} className="h-full w-full rounded-none" />
                        </span>
                      ))}
                    </div>

                    <h3 className="font-display text-lg font-bold tracking-tight text-[#0B1E3D] uppercase">
                      {locBundle.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#4B607F]">{locBundle.subtitle}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#0B1E3D]/10 pt-4">
                    <div>
                      <p className="font-mono-num text-xl font-extrabold text-[#0F3D91]">
                        {formatPrice(bundle.bundlePrice, locale)}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#7D90AC] line-through">
                        {formatPrice(bundle.originalTotal, locale)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addBundleToCart(bundle.productIds)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0B1E3D] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0F3D91]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 text-[#7DD3FC]" aria-hidden="true" />
                      {isEn ? 'Add Pack' : 'Ambil Bundle'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 5. Complete Filterable Catalog */}
      <section
        id="katalog-lengkap"
        ref={catalogRef}
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] text-[#0F3D91] uppercase">
              {isEn ? 'COMPLETE CATALOG' : 'KATALOG LENGKAP'}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-4xl">
              {isEn ? 'ALL DIGITAL PRODUCTS IN ONE PLACE' : 'SEMUA PRODUK DIGITAL DALAM SATU TEMPAT'}
            </h2>
            <p className="mt-1 text-xs text-[#4B607F]">
              {isEn
                ? `Showing ${filteredCatalog.length} of ${products.length || SUBSCRIPTIONS.length} active plans.`
                : `Menampilkan ${filteredCatalog.length} dari ${products.length || SUBSCRIPTIONS.length} paket aktif.`}
            </p>
          </div>
        </div>

        {/* Editorial Filter Bar */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
            {(['ALL', 'AI Tools', 'Design & Creative', 'Entertainment'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-bold uppercase transition-colors ${
                  activeCategory === cat
                    ? 'border-[#0F3D91] bg-[#0F3D91] text-white'
                    : 'border-[#0B1E3D]/14 bg-white text-[#4B607F] hover:border-[#0F3D91] hover:text-[#0F3D91]'
                }`}
              >
                {cat === 'ALL' ? (isEn ? 'All' : 'Semua') : cat}
              </button>
            ))}

            {(['ALL', 'Private', 'Shared'] as const).map((access) => (
              <button
                key={access}
                type="button"
                onClick={() => setAccessFilter(access)}
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  accessFilter === access
                    ? 'border-[#0F3D91] bg-[#EAF2FD] text-[#0F3D91]'
                    : 'border-[#0B1E3D]/12 bg-white text-[#4B607F] hover:border-[#0F3D91]'
                }`}
              >
                {access === 'ALL'
                  ? isEn
                    ? 'All Access'
                    : 'Semua Akses'
                  : formatAccessLabel(access, locale)}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2 self-end lg:self-auto">
            <SlidersHorizontal className="h-4 w-4 text-[#5C5B55]" aria-hidden="true" />
            <label htmlFor="sort-catalog" className="sr-only">
              {isEn ? 'Sort catalog' : 'Urutkan katalog'}
            </label>
            <select
              id="sort-catalog"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC')}
              className="min-h-[38px] rounded-full border border-[#2B2B28]/16 bg-white px-4 text-xs font-semibold text-[#232320]"
            >
              <option value="POPULAR">{isEn ? 'Most Relevant' : 'Paling Relevan'}</option>
              <option value="PRICE_ASC">{isEn ? 'Lowest Price' : 'Harga Termurah'}</option>
              <option value="PRICE_DESC">{isEn ? 'Highest Price' : 'Harga Tertinggi'}</option>
            </select>
          </div>
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[#2B2B28]/14 bg-white px-5 py-14 text-center">
            <p className="font-display text-base font-bold text-[#232320] uppercase">
              {isEn ? 'No plans match this filter' : 'Paket langganan tidak ditemukan'}
            </p>
            <p className="mt-1 max-w-md text-xs text-[#5C5B55]">
              {isEn
                ? 'Try clearing your search or resetting filters to view all plans.'
                : 'Coba hapus kata pencarian atau reset filter untuk melihat semua paket tersedia.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('ALL')
                setAccessFilter('ALL')
              }}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#232320] px-6 text-xs font-bold text-white hover:bg-[#3A3A35]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#C6F91F]" aria-hidden="true" />
              {isEn ? 'Reset Filters' : 'Reset Filter'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredCatalog.map((product) => (
              <SubscriptionCard
                key={product.id}
                product={product}
                onInspect={onInspectProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* 6. Signature CoreBit Royal Cobalt Editorial CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] bg-[#0F3D91] px-6 py-10 text-white sm:px-12 sm:py-14">
          <div className="relative z-10 max-w-2xl">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#7DD3FC] uppercase">
              {isEn ? 'START TODAY' : 'MULAI HARI INI'}
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold leading-[1.06] tracking-tight uppercase sm:text-5xl">
              {isEn
                ? 'UPGRADE YOUR PRODUCTIVITY WITH TRUSTED PREMIUM ACCOUNTS'
                : 'UPGRADE PRODUKTIVITASMU DENGAN AKUN PREMIUM TERPERCAYA'}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-sky-100">
              {isEn
                ? 'Thousands of creators and professionals trust CoreBit for fast, guaranteed digital subscriptions.'
                : 'Ribuan kreator dan profesional mempercayakan kebutuhan langganan digital mereka pada CoreBit. Giliranmu sekarang.'}
            </p>
            <div className="mt-7">
              <a
                href="#katalog-lengkap"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#7DD3FC] px-7 text-xs font-extrabold text-[#071A38] transition-colors hover:bg-[#BAE6FD]"
              >
                {isEn ? 'Explore Catalog' : 'Jelajahi Katalog'}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
