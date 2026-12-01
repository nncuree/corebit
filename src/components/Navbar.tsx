'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { Search, ShoppingBag, Wallet, X } from 'lucide-react'
import { formatRupiah } from '@/data/subscriptions'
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
    totalItems,
    setCartDrawerOpen,
    cartButtonRef,
    cartBumpKey,
    walletBalance,
    walletBumpKey,
    setWalletModalOpen,
  } = useStore()

  return (
    <header className="sticky top-0 z-40 bg-[#0F3D91] text-white shadow-[0_8px_24px_-12px_rgba(9,41,102,0.55)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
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
            Cari langganan AI, desain, atau streaming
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
              placeholder="Cari Claude Pro, ChatGPT Plus, Gemini Pro, Canva, Netflix..."
              className="h-11 w-full rounded-full bg-white pl-11 pr-10 text-sm text-[#0B1E3D] placeholder-[#526D8F] shadow-sm transition-shadow focus:ring-2 focus:ring-[#7DD3FC]"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#435D80] hover:bg-[#EAF3FD] hover:text-[#0F3D91]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Quick Links + Cart Button */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            <button
              type="button"
              onClick={() => {
                onSelectCategory('ALL')
                onOpenCatalogView()
              }}
              className="min-h-[40px] rounded-full px-3.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              Katalog
            </button>
            <a
              href="#paket-bundle"
              className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              Bundle
            </a>
            <a
              href="#flash-deal"
              className="inline-flex min-h-[40px] items-center rounded-full px-3.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              Promo
            </a>
          </nav>

          {/* App Balance Pill */}
          <motion.button
            key={`wallet-${walletBumpKey}`}
            initial={walletBumpKey > 0 ? { scale: 1.12 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            type="button"
            onClick={() => setWalletModalOpen(true)}
            aria-label={`Lihat Saldo CoreBit (${formatRupiah(walletBalance)})`}
            className={`flex h-11 min-w-[44px] items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors sm:px-3.5 ${
              walletBalance > 0
                ? 'bg-[#7DD3FC] text-[#08214D] shadow-sm hover:bg-[#BAE6FD]'
                : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-num whitespace-nowrap">
              {walletBalance > 0 ? formatRupiah(walletBalance) : 'Saldo'}
            </span>
          </motion.button>

          <motion.button
            ref={cartButtonRef}
            key={cartBumpKey}
            initial={cartBumpKey > 0 ? { scale: 1.15 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Buka keranjang belanja (${totalItems} paket)`}
            className="relative flex h-11 min-w-[44px] items-center gap-2 rounded-full bg-white px-3.5 text-sm font-bold text-[#0F3D91] shadow-sm transition-colors hover:bg-[#EAF3FD] sm:px-4"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Keranjang</span>
            <span className="font-mono-num flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#0F3D91] px-1.5 text-xs font-bold text-white">
              {totalItems}
            </span>
          </motion.button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="px-4 pb-3 md:hidden">
        <label htmlFor="mobile-search" className="sr-only">
          Cari paket langganan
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
            placeholder="Cari Claude, ChatGPT, Gemini, Canva..."
            className="h-10 w-full rounded-full bg-white pl-10 pr-9 text-sm text-[#0B1E3D] placeholder-[#526D8F]"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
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
