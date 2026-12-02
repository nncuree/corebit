'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Globe, Search, ShoppingBag, Wallet, X } from 'lucide-react'
import { formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'

interface NavbarProps {
  searchQuery: string
  onSearchChange: (q: string) => void
  onSelectCategory: (cat: 'ALL' | 'AI Tools' | 'Design & Creative' | 'Entertainment') => void
  onOpenCatalogView: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  onSearchChange,
  onSelectCategory,
  onOpenCatalogView,
}) => {
  const {
    locale,
    setLocale,
    totalItems,
    setCartDrawerOpen,
    cartButtonRef,
    cartBumpKey,
    walletBalance,
    walletBumpKey,
    setWalletModalOpen,
  } = useStore()

  const isEn = locale === 'en'

  return (
    <header className="sticky top-0 z-40 bg-[#0F3D91] text-white shadow-[0_8px_24px_-12px_rgba(9,41,102,0.55)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-4 py-3 sm:gap-3 sm:px-6 lg:px-8">
        {/* Left: CoreBit Brand */}
        <a
          href="#top"
          onClick={() => onSelectCategory('ALL')}
          className="flex shrink-0 items-center gap-2.5 text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7DD3FC] text-sm font-extrabold tracking-tight text-[#08214D] shadow-xs">
            CB
          </span>
          <span className="text-lg font-extrabold tracking-tight">CoreBit</span>
        </a>

        {/* Center: Clean Pill Search Bar */}
        <div className="hidden max-w-lg flex-1 md:block">
          <label htmlFor="desktop-search" className="sr-only">
            {isEn
              ? 'Search AI, design, or streaming subscriptions'
              : 'Cari langganan AI, desain, atau streaming'}
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#435D80]"
              aria-hidden="true"
            />
            <input
              id="desktop-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                isEn
                  ? 'Search Claude Pro, ChatGPT Plus, Gemini Pro, Canva, Netflix...'
                  : 'Cari Claude Pro, ChatGPT Plus, Gemini Pro, Canva, Netflix...'
              }
              className="h-11 w-full rounded-full bg-white pl-11 pr-10 text-sm text-[#0B1E3D] placeholder-[#526D8F] shadow-sm transition-shadow focus:ring-2 focus:ring-[#7DD3FC]"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={isEn ? 'Clear search' : 'Hapus pencarian'}
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#435D80] hover:bg-[#EAF3FD] hover:text-[#0F3D91]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Quick Links + Language Toggle + Balance + Cart */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <nav
            aria-label={isEn ? 'Main navigation' : 'Navigasi utama'}
            className="hidden items-center gap-1 lg:flex"
          >
            <button
              type="button"
              onClick={() => {
                onSelectCategory('ALL')
                onOpenCatalogView()
              }}
              className="min-h-[40px] rounded-full px-3.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              {isEn ? 'Catalog' : 'Katalog'}
            </button>
            <a
              href="#paket-bundle"
              className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              {isEn ? 'Bundles' : 'Bundle'}
            </a>
            <a
              href="#flash-deal"
              className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              {isEn ? 'Deals' : 'Promo'}
            </a>
          </nav>

          {/* Compact Language Switcher (ID | EN) */}
          <div
            role="group"
            aria-label={isEn ? 'Choose language' : 'Pilih bahasa'}
            className="inline-flex h-10 items-center rounded-full bg-white/12 p-0.5 text-[11px] font-extrabold backdrop-blur-xs"
          >
            <Globe className="ml-2 mr-1 hidden h-3.5 w-3.5 text-sky-200 sm:block" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setLocale('id')}
              aria-pressed={locale === 'id'}
              className={`min-h-[34px] rounded-full px-2.5 transition-colors ${
                locale === 'id'
                  ? 'bg-white text-[#0F3D91] shadow-xs'
                  : 'text-sky-100 hover:text-white'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              aria-pressed={locale === 'en'}
              className={`min-h-[34px] rounded-full px-2.5 transition-colors ${
                locale === 'en'
                  ? 'bg-white text-[#0F3D91] shadow-xs'
                  : 'text-sky-100 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          {/* App Balance Pill — visible only when balance > 0 */}
          {walletBalance > 0 && (
            <motion.button
              key={`wallet-${walletBumpKey}`}
              initial={walletBumpKey > 0 ? { scale: 1.12 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              type="button"
              onClick={() => setWalletModalOpen(true)}
              aria-label={
                isEn
                  ? `View CoreBit Balance (${formatPrice(walletBalance, locale)})`
                  : `Lihat Saldo CoreBit (${formatPrice(walletBalance, locale)})`
              }
              className="flex h-11 min-w-[44px] items-center gap-1.5 rounded-full bg-[#7DD3FC] px-3 text-xs font-bold text-[#08214D] shadow-sm transition-colors hover:bg-[#BAE6FD] sm:px-3.5"
            >
              <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-mono-num whitespace-nowrap">
                {formatPrice(walletBalance, locale)}
              </span>
            </motion.button>
          )}

          <motion.button
            ref={cartButtonRef}
            key={cartBumpKey}
            initial={cartBumpKey > 0 ? { scale: 1.15 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={
              isEn
                ? `Open shopping cart (${totalItems} plans)`
                : `Buka keranjang belanja (${totalItems} paket)`
            }
            className="relative flex h-11 min-w-[44px] items-center gap-2 rounded-full bg-white px-3.5 text-sm font-bold text-[#0F3D91] shadow-sm transition-colors hover:bg-[#EAF3FD] sm:px-4"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{isEn ? 'Cart' : 'Keranjang'}</span>
            <span className="font-mono-num flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#0F3D91] px-1.5 text-xs font-bold text-white">
              {totalItems}
            </span>
          </motion.button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="px-4 pb-3 md:hidden">
        <label htmlFor="mobile-search" className="sr-only">
          {isEn ? 'Search subscription plans' : 'Cari paket langganan'}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#435D80]"
            aria-hidden="true"
          />
          <input
            id="mobile-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              isEn
                ? 'Search Claude, ChatGPT, Gemini, Canva...'
                : 'Cari Claude, ChatGPT, Gemini, Canva...'
            }
            className="h-10 w-full rounded-full bg-white pl-10 pr-9 text-sm text-[#0B1E3D] placeholder-[#526D8F]"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={isEn ? 'Clear search' : 'Hapus pencarian'}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#435D80] hover:bg-[#EAF3FD]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
