'use client'

import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Headphones,
  Layers,
  Mail,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react'
import {
  FEATURED_BUNDLES,
  PROMO_HIGHLIGHTS,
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
  getLocalizedPromo,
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
  const { locale, products, addBundleToCart, addToCart } = useStore()
  const isEn = locale === 'en'
  const [bestSellerTab, setBestSellerTab] = useState<'ALL' | SubscriptionCategory>('ALL')
  const [accessFilter, setAccessFilter] = useState<'ALL' | PlanAccessType>('ALL')
  const [sortBy, setSortBy] = useState<'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC'>('POPULAR')

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 10),
    [products],
  )

  const bestSellerProducts = useMemo(() => {
    const base =
      bestSellerTab === 'ALL'
        ? products.filter((p) => p.bestSeller)
        : products.filter((p) => p.category === bestSellerTab)
    return base.slice(0, 5)
  }, [bestSellerTab, products])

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

  const whyCards = isEn
    ? [
        {
          icon: <Mail className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Flexible Account Setup',
          desc: 'Activate directly on your personal email or receive a ready-to-use account via phone.',
        },
        {
          icon: <Layers className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Full Catalog & Bundles',
          desc: '14+ AI, design, and entertainment plans plus value bundles in one seamless cart.',
        },
        {
          icon: <PackageCheck className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Auto Stock Check',
          desc: 'Once you upload payment proof, our system verifies and locks your slot automatically.',
        },
        {
          icon: <Headphones className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Responsive Support',
          desc: 'Our team assists with order processing, login guides, and monthly renewals.',
        },
      ]
    : [
        {
          icon: <Mail className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Opsi Akun Fleksibel',
          desc: 'Pilih pakai email pribadi milikmu atau dibuatkan akun baru siap pakai via telepon.',
        },
        {
          icon: <Layers className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Paket Lengkap & Bundle',
          desc: 'Tersedia 14+ layanan AI, desain, dan hiburan serta paket bundle hemat dalam satu keranjang.',
        },
        {
          icon: <PackageCheck className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Cek Stok Otomatis',
          desc: 'Setelah unggah bukti transaksi, sistem langsung cek ketersediaan stok dan mengunci slot.',
        },
        {
          icon: <Headphones className="h-11 w-11 text-[#7DD3FC]" aria-hidden="true" />,
          title: 'Bantuan Responsif',
          desc: 'Tim siap membantu proses pesanan, panduan login, hingga perpanjangan bulan berikutnya.',
        },
      ]

  return (
    <>
      {/* 1. Featured Subscriptions */}
      <section className="mx-auto max-w-7xl px-3.5 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
          <h2 className="text-xl font-extrabold tracking-tight text-[#0B1E3D] sm:text-[26px]">
            {isEn ? 'Featured Subscriptions' : 'Langganan Pilihan'}
          </h2>
          <a
            href="#katalog-lengkap"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold text-[#E11D48] hover:text-[#BE123C] sm:text-sm"
          >
            {isEn ? 'View all' : 'Lihat semua'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {featuredProducts.map((product) => (
            <SubscriptionCard
              key={product.id}
              product={product}
              onInspect={onInspectProduct}
            />
          ))}
        </div>
      </section>

      {/* 2. Value Bundles */}
      <section
        id="paket-bundle"
        className="mx-auto max-w-7xl scroll-mt-24 px-3.5 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold tracking-tight text-[#0B1E3D] sm:text-[26px]">
            {isEn ? 'Saver Bundles' : 'Paket Bundle Hemat'}
          </h2>
          <a
            href="#katalog-lengkap"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold text-[#E11D48] hover:text-[#BE123C] sm:text-sm"
          >
            {isEn ? 'All plans' : 'Semua paket'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {FEATURED_BUNDLES.map((bundle) => {
            const locBundle = getLocalizedBundle(bundle, locale)
            return (
              <div
                key={bundle.id}
                className="group flex min-w-0 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_4px_20px_-8px_rgba(15,23,42,0.08)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px_rgba(15,23,42,0.16)]"
              >
                <div
                  className="relative flex h-24 items-start justify-between p-5 text-white sm:h-28"
                  style={{ backgroundColor: bundle.bgColor }}
                >
                  <span
                    className="inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold text-[#0B1E3D] shadow-xs"
                    style={{ backgroundColor: bundle.badgeBg }}
                  >
                    {isEn ? 'Save' : 'Hemat'}{' '}
                    {formatPrice(bundle.originalTotal - bundle.bundlePrice, locale)}
                  </span>
                  <span className="rounded-full bg-black/15 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                    {bundle.productIds.length} {isEn ? 'Apps' : 'Aplikasi'}
                  </span>
                </div>

                <div className="relative flex flex-1 flex-col justify-between px-5 pb-5 pt-2">
                  <div className="-mt-9 mb-3.5 flex items-center -space-x-2.5">
                    {bundle.productIds.map((pid) => (
                      <span
                        key={pid}
                        className="inline-flex h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-[3px] border-white bg-white shadow-md"
                      >
                        <ServiceLogo productId={pid} className="h-full w-full rounded-none" />
                      </span>
                    ))}
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold tracking-tight text-[#0B1E3D] sm:text-lg">
                      {locBundle.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#64748B]">{locBundle.subtitle}</p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3.5">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono-num text-lg font-extrabold text-[#0B1E3D]">
                        {formatPrice(bundle.bundlePrice, locale)}
                      </span>
                      <span className="font-mono-num text-xs text-[#94A3B8] line-through">
                        {formatPrice(bundle.originalTotal, locale)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => addBundleToCart(bundle.productIds, e.currentTarget)}
                      className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-[#F2F4F7] px-4 text-xs font-extrabold text-[#0B1E3D] transition-colors hover:bg-[#7DD3FC] hover:text-[#08214D]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                      {isEn ? 'Get Bundle' : 'Ambil Bundle'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 3. AI Plan Deals Spotlight */}
      <FlashDealSpotlight />

      {/* 4. 4 Curved-Dome Promo Cards */}
      <section className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {PROMO_HIGHLIGHTS.map((promo) => {
            const linked = SUBSCRIPTIONS.find((p) => p.id === promo.productId)
            const locPromo = getLocalizedPromo(promo, locale)
            return (
              <div
                key={promo.id}
                className="flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl shadow-[0_6px_22px_-12px_rgba(15,23,42,0.12)]"
                style={{ backgroundColor: promo.topBg }}
              >
                <div className="p-4 pb-3 sm:p-6 sm:pb-4">
                  <p className="text-xs font-extrabold text-[#0B1E3D] sm:text-sm">
                    {locPromo.kicker}
                  </p>
                  <p
                    className="font-mono-num mt-1 text-2xl font-extrabold tracking-tight sm:text-[34px] sm:leading-none"
                    style={{ color: promo.accentText }}
                  >
                    {locPromo.headline}
                  </p>
                  <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#475569] sm:text-xs">
                    {locPromo.description}
                  </p>
                </div>

                <div className="relative pt-4">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 300 34"
                    preserveAspectRatio="none"
                    className="block h-6 w-full sm:h-8"
                  >
                    <path d="M0,34 Q150,-14 300,34 L300,34 L0,34 Z" fill={promo.waveBg} />
                  </svg>
                  <div
                    className="flex flex-col items-center px-3.5 pb-4 pt-1 sm:px-5 sm:pb-5"
                    style={{ backgroundColor: promo.waveBg }}
                  >
                    {linked && (
                      <>
                        <div className="h-20 w-full overflow-hidden rounded-2xl shadow-lg sm:h-24">
                          <ServiceLogo productId={linked.id} fillStage />
                        </div>
                        <button
                          type="button"
                          onClick={(e) => addToCart(linked, { sourceEl: e.currentTarget })}
                          className="mt-3 min-h-[40px] w-full truncate rounded-full bg-white/15 px-3 text-[11px] font-bold text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#0B1E3D] sm:text-xs"
                        >
                          {isEn ? `Add ${linked.name}` : `Tambah ${linked.name}`}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 5. Weekly Best Selling Items */}
      <section className="mx-auto max-w-7xl px-3.5 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight text-[#0B1E3D] sm:text-[26px]">
            {isEn ? 'Best Sellers This Week' : 'Terlaris Minggu Ini'}
          </h2>
          <a
            href="#katalog-lengkap"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold text-[#E11D48] hover:text-[#BE123C] sm:text-sm"
          >
            {isEn ? 'View all' : 'Lihat semua'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div
          role="tablist"
          aria-label={isEn ? 'Filter best selling category' : 'Filter kategori terlaris'}
          className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1"
        >
          {(['ALL', 'AI Tools', 'Design & Creative', 'Entertainment'] as const).map((tab) => {
            const active = bestSellerTab === tab
            return (
              <button
                key={tab}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setBestSellerTab(tab)}
                className="relative min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-bold transition-colors sm:text-[13px]"
              >
                {active && (
                  <motion.span
                    layoutId="best-seller-tab-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#0F3D91]"
                  />
                )}
                <span className={`relative z-10 ${active ? 'text-white' : 'text-[#52637A] hover:text-[#0B1E3D]'}`}>
                  {tab === 'ALL' ? (isEn ? 'All' : 'Semua') : tab}
                </span>
              </button>
            )
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={bestSellerTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
          >
            {bestSellerProducts.map((product) => (
              <SubscriptionCard
                key={product.id}
                product={product}
                onInspect={onInspectProduct}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* 6. Full-Width Feature Banner */}
      <section className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#6B1248] px-6 py-8 text-white sm:px-10 sm:py-11 lg:px-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -bottom-20 h-72 w-72 rounded-full bg-[#F472B6]/20 blur-3xl"
          />
          <div className="relative z-10 grid grid-cols-1 items-center gap-7 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                {isEn
                  ? 'Upgrade Your AI & Creative Stack Without Credit Card Hassle!'
                  : 'Upgrade Semua Tools AI & Kreatifmu Tanpa Ribet Kartu Kredit!'}
              </h2>
              <p className="mt-3 max-w-xl text-xs leading-relaxed text-pink-100/90 sm:text-sm">
                {isEn
                  ? 'Pick your favorite AI, design, or streaming apps, choose your own email or a managed account, and your order is processed right away.'
                  : 'Cukup pilih layanan AI, desain, atau streaming favoritmu, tentukan pakai email sendiri atau dibuatkan akun baru, lalu pesanan langsung diproses.'}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#katalog-lengkap"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-white px-6 text-xs font-extrabold text-[#6B1248] transition-colors hover:bg-pink-50 sm:text-sm"
                >
                  {isEn ? 'Explore Catalog' : 'Jelajahi Katalog'}
                </a>
                <a
                  href="#flash-deal"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-white/30 bg-white/10 px-6 text-xs font-bold text-white transition-colors hover:bg-white/20 sm:text-sm"
                >
                  {isEn ? 'See AI Plan Deals' : 'Cek Promo Paket AI'}
                </a>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:col-span-5">
              {['claude-pro-1m', 'chatgpt-plus-1m', 'gemini-pro-1m', 'cursor-pro-1m', 'canva-pro-1m', 'netflix-4k-1m'].map(
                (id) => (
                  <div
                    key={id}
                    className="h-18 overflow-hidden rounded-2xl border border-white/15 bg-white shadow-lg sm:h-22"
                  >
                    <ServiceLogo productId={id} fillStage />
                  </div>
                ),
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7. 2-Column Side-by-Side Promo Cards */}
      <section className="mx-auto max-w-7xl px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl bg-[#0D47A1] p-6 text-white sm:p-8">
            <div className="relative z-10 max-w-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-sky-100">
                <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? 'Real-Time Stock' : 'Stok Real-Time'}
              </span>
              <h3 className="mt-3 text-xl font-extrabold leading-snug sm:text-2xl">
                {isEn
                  ? 'Order Single Plans or Bundles From One Cart'
                  : 'Pesan Satuan atau Bundle dari Satu Keranjang Praktis'}
              </h3>
              <p className="mt-1.5 text-xs text-sky-100/90">
                {isEn
                  ? 'Mix AI, design, and entertainment plans together while our system checks slot availability automatically.'
                  : 'Gabungkan layanan AI, desain, dan hiburan favoritmu, lalu sistem otomatis mengecek ketersediaan slot pesananmu.'}
              </p>
            </div>
            <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/15 text-[#7DD3FC] sm:flex">
              <PackageCheck className="h-12 w-12" aria-hidden="true" />
            </div>
          </div>

          <div className="relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl bg-[#B45309] p-6 text-white sm:p-8">
            <div className="relative z-10 max-w-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-amber-100">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? 'Flexible Account Setup' : 'Opsi Akun Fleksibel'}
              </span>
              <h3 className="mt-3 text-xl font-extrabold leading-snug sm:text-2xl">
                {isEn
                  ? 'Use Your Own Email or Get a Ready Account'
                  : 'Pakai Email Sendiri atau Dibuatkan Akun Siap Pakai'}
              </h3>
              <p className="mt-1.5 text-xs text-amber-100/90">
                {isEn
                  ? 'Choose direct activation on your personal email or receive a ready-to-login account via phone.'
                  : 'Bebas pilih aktivasi langsung ke email pribadimu atau terima akun baru siap login lewat telepon.'}
              </p>
            </div>
            <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/15 text-amber-200 sm:flex">
              <UserPlus className="h-12 w-12" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* 8. All-Category Filterable Catalog */}
      <section
        id="katalog-lengkap"
        ref={catalogRef}
        className="mx-auto max-w-7xl scroll-mt-28 px-3.5 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#0B1E3D] sm:text-[26px]">
              {isEn ? 'CoreBit / All Categories' : 'CoreBit / Semua Kategori'}
            </h2>
            <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
              {isEn
                ? `Showing ${filteredCatalog.length} of ${SUBSCRIPTIONS.length} active subscription plans.`
                : `Menampilkan ${filteredCatalog.length} dari ${SUBSCRIPTIONS.length} paket langganan aktif.`}
            </p>
          </div>
        </div>

        {/* Pill Filter Bar */}
        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
            {(['ALL', 'AI Tools', 'Design & Creative', 'Entertainment'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-bold transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#0F3D91] text-white shadow-xs'
                    : 'bg-white text-[#475569] shadow-[0_1px_4px_rgba(15,23,42,0.06)] hover:text-[#0F3D91]'
                }`}
              >
                {cat === 'ALL' ? (isEn ? 'All Categories' : 'Semua Kategori') : cat}
              </button>
            ))}

            {(['ALL', 'Private', 'Shared'] as const).map((access) => (
              <button
                key={access}
                type="button"
                onClick={() => setAccessFilter(access)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  accessFilter === access
                    ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#7DD3FC]'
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
            <SlidersHorizontal className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            <label htmlFor="sort-catalog" className="sr-only">
              {isEn ? 'Sort catalog' : 'Urutkan katalog'}
            </label>
            <select
              id="sort-catalog"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC')}
              className="min-h-[40px] rounded-full border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#0B1E3D]"
            >
              <option value="POPULAR">{isEn ? 'Featured Order' : 'Urutan Pilihan'}</option>
              <option value="PRICE_ASC">{isEn ? 'Lowest Price' : 'Harga Termurah'}</option>
              <option value="PRICE_DESC">{isEn ? 'Highest Price' : 'Harga Tertinggi'}</option>
            </select>
          </div>
        </div>

        {filteredCatalog.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white px-5 py-14 text-center shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] sm:px-6">
            <p className="text-base font-bold text-[#0B1E3D]">
              {isEn
                ? 'No subscription plans match this filter'
                : 'Paket langganan tidak ditemukan untuk filter ini'}
            </p>
            <p className="mt-1 max-w-md text-xs text-[#64748B] sm:text-sm">
              {isEn
                ? 'Try clearing your search query or resetting filters to browse all 14 available subscription plans.'
                : 'Coba hapus kata pencarian atau kembalikan filter ke semua kategori untuk melihat 14 paket langganan yang tersedia.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('ALL')
                setAccessFilter('ALL')
              }}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F3D91] px-6 text-sm font-bold text-white hover:bg-[#092966]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {isEn ? 'Reset Filters' : 'Reset Filter'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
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

      {/* 9. Bottom Accent Band with 4 Arch Cards */}
      <section
        id="cara-aktif"
        className="relative mt-8 overflow-hidden bg-[#BEE3FF] pt-12 text-[#08214D] sm:mt-12 sm:pt-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(125deg, rgba(255,255,255,0.55) 0px, rgba(255,255,255,0.55) 2px, transparent 2px, transparent 140px)',
          }}
        />

        <div className="relative z-10 mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {isEn
                ? 'Reliable & Hassle-Free Subscriptions at CoreBit'
                : 'Layanan Langganan Terbaik & Aman di CoreBit'}
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-[#143B75] sm:text-sm">
              {isEn
                ? 'Pick single plans or saver bundles, activate on your own email or get a ready account in one simple platform.'
                : 'Pilih paket satuan atau bundle hemat, pakai email sendiri atau dibuatkan akun baru siap pakai dalam satu platform praktis.'}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
            {whyCards.map((item) => (
              <div
                key={item.title}
                className="flex min-h-[240px] flex-col justify-between rounded-t-[64px] bg-[#0B285C] px-6 pb-8 pt-10 text-white shadow-lg sm:min-h-[270px] sm:rounded-t-[84px] sm:px-7 sm:pt-12"
              >
                <div>
                  <h3 className="text-lg font-extrabold leading-snug tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-sky-100/80">{item.desc}</p>
                </div>
                <div className="mt-6 flex justify-end opacity-95">{item.icon}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
