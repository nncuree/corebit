'use client'

import React from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Globe, LogIn, Search, ShoppingBag, User, Wallet, X } from 'lucide-react'
import { formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { CoreBitLogo } from './CoreBitLogo'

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
    user,
    orderHistory,
  } = useStore()

  const isEn = locale === 'en'

  return (
    <header className="sticky top-0 z-40 border-b border-[#0B1E3D]/10 bg-[#F2F6FC]/94 text-[#0B1E3D] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: CoreBit Brand */}
        <a
          href="#top"
          onClick={() => onSelectCategory('ALL')}
          className="flex shrink-0 items-center gap-2.5 text-[#0B1E3D]"
        >
          <CoreBitLogo variant="on-light" className="h-9 w-9 shrink-0 shadow-xs" />
          <span className="font-display text-lg font-bold tracking-tight uppercase">
            Core<span className="text-[#0F3D91]">Bit</span>
          </span>
        </a>

        {/* Center: Clean Editorial Nav Links + Compact Search */}
        <div className="hidden flex-1 items-center justify-center gap-5 lg:flex">
          <nav
            aria-label={isEn ? 'Main navigation' : 'Navigasi utama'}
            className="flex items-center gap-1"
          >
            <a
              href="#top"
              onClick={() => onSelectCategory('ALL')}
              className="min-h-[38px] inline-flex items-center rounded-full px-3 text-xs font-semibold text-[#0B1E3D] transition-colors hover:bg-[#0F3D91]/8"
            >
              {isEn ? 'Home' : 'Beranda'}
            </a>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('ALL')
                onOpenCatalogView()
              }}
              className="min-h-[38px] inline-flex items-center rounded-full px-3 text-xs font-semibold text-[#4B607F] transition-colors hover:bg-[#0F3D91]/8 hover:text-[#0F3D91]"
            >
              {isEn ? 'Catalog' : 'Toko'}
            </button>
            <a
              href="#flash-deal"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#4B607F] transition-colors hover:bg-[#0F3D91]/8 hover:text-[#0F3D91]"
            >
              <span>Flash Sale</span>
              <span className="rounded-full bg-[#38BDF8] px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-[#071A38] uppercase">
                HOT
              </span>
            </a>
            <Link
              href="/reseller"
              className="min-h-[38px] inline-flex items-center rounded-full px-3 text-xs font-semibold text-[#4B607F] transition-colors hover:bg-[#0F3D91]/8 hover:text-[#0F3D91]"
            >
              {isEn ? 'Reseller' : 'Daftar Reseller'}
            </Link>
            <Link
              href="/orders"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#4B607F] transition-colors hover:bg-[#0F3D91]/8 hover:text-[#0F3D91]"
            >
              <span>{isEn ? 'Orders' : 'Pesanan'}</span>
              {orderHistory.length > 0 && (
                <span className="font-mono-num rounded-full bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] font-bold text-[#0F3D91]">
                  {orderHistory.length}
                </span>
              )}
            </Link>
          </nav>

          <div className="relative w-52 xl:w-64">
            <label htmlFor="desktop-search" className="sr-only">
              {isEn
                ? 'Search AI, design, or streaming subscriptions'
                : 'Cari langganan AI, desain, atau streaming'}
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C5B55]"
              aria-hidden="true"
            />
            <input
              id="desktop-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                isEn ? 'Search Gemini, Claude, Netflix...' : 'Cari Gemini, Claude, Netflix...'
              }
              className="h-10 w-full rounded-full border border-[#0B1E3D]/14 bg-white pl-9 pr-8 text-xs text-[#0B1E3D] placeholder-[#6B7F9E] transition-colors focus:border-[#0F3D91] focus:outline-none"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={isEn ? 'Clear search' : 'Hapus pencarian'}
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[#5C5B55] hover:bg-[#EFECE6]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Language Switcher + Balance + Cart */}
        <div className="flex shrink-0 items-center gap-2">
          <div
            role="group"
            aria-label={isEn ? 'Choose language' : 'Pilih bahasa'}
            className="inline-flex h-10 items-center rounded-full border border-[#0B1E3D]/14 bg-white p-0.5 text-[11px] font-bold"
          >
            <Globe className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#4B607F] sm:block" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setLocale('id')}
              aria-pressed={locale === 'id'}
              className={`min-h-[32px] rounded-full px-2.5 transition-colors ${
                locale === 'id'
                  ? 'bg-[#0F3D91] text-white'
                  : 'text-[#4B607F] hover:text-[#0B1E3D]'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              aria-pressed={locale === 'en'}
              className={`min-h-[32px] rounded-full px-2.5 transition-colors ${
                locale === 'en'
                  ? 'bg-[#0F3D91] text-white'
                  : 'text-[#4B607F] hover:text-[#0B1E3D]'
              }`}
            >
              EN
            </button>
          </div>

          {walletBalance > 0 && (
            <motion.button
              key={`wallet-${walletBumpKey}`}
              initial={walletBumpKey > 0 ? { scale: 1.1 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              type="button"
              onClick={() => setWalletModalOpen(true)}
              aria-label={
                isEn
                  ? `View CoreBit Balance (${formatPrice(walletBalance, locale)})`
                  : `Lihat Saldo CoreBit (${formatPrice(walletBalance, locale)})`
              }
              className="flex h-10 min-w-[40px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/14 bg-[#7DD3FC] px-3 text-xs font-extrabold text-[#071A38] transition-colors hover:bg-[#BAE6FD]"
            >
              <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono-num whitespace-nowrap">
                {formatPrice(walletBalance, locale)}
              </span>
            </motion.button>
          )}

          <motion.button
            ref={cartButtonRef}
            key={cartBumpKey}
            initial={cartBumpKey > 0 ? { scale: 1.12 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={
              isEn
                ? `Open shopping cart (${totalItems} plans)`
                : `Buka keranjang belanja (${totalItems} paket)`
            }
            className="relative flex h-10 min-w-[44px] items-center gap-2 rounded-full border border-[#0B1E3D]/16 bg-white px-3.5 text-xs font-bold text-[#0B1E3D] transition-colors hover:border-[#0F3D91] sm:px-4"
          >
            <ShoppingBag className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
            <span className="hidden sm:inline">{isEn ? 'Cart' : 'Keranjang'}</span>
            <span className="font-mono-num flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#38BDF8] px-1.5 text-[11px] font-extrabold text-[#071A38]">
              {totalItems}
            </span>
          </motion.button>

          <Link
            href={user ? '/orders' : '/login'}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0B1E3D] px-4 text-xs font-bold text-white transition-colors hover:bg-[#0F3D91]"
          >
            {user ? (
              <>
                <User className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span className="hidden max-w-[84px] truncate sm:inline">
                  {user.name.split(' ')[0]}
                </span>
              </>
            ) : (
              <>
                <LogIn className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span className="hidden sm:inline">{isEn ? 'Sign In' : 'Masuk'}</span>
              </>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="px-4 pb-3 lg:hidden">
        <label htmlFor="mobile-search" className="sr-only">
          {isEn ? 'Search subscription plans' : 'Cari paket langganan'}
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5B55]"
            aria-hidden="true"
          />
          <input
            id="mobile-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              isEn ? 'Search Gemini, Claude, ChatGPT, Netflix...' : 'Cari Gemini, Claude, ChatGPT, Netflix...'
            }
            className="h-10 w-full rounded-full border border-[#2B2B28]/16 bg-white pl-10 pr-9 text-xs text-[#232320] placeholder-[#78766E]"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={isEn ? 'Clear search' : 'Hapus pencarian'}
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#5C5B55] hover:bg-[#EFECE6]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
