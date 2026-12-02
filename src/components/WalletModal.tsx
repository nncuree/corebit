'use client'

import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpRight, Wallet, X } from 'lucide-react'
import { formatPrice, type Locale } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'

function formatTimestamp(iso: string, locale: Locale): string {
  try {
    return new Date(iso).toLocaleString(locale === 'en' ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export const WalletModal: React.FC = () => {
  const { locale, walletBalance, walletHistory, walletModalOpen, setWalletModalOpen, resetWallet } =
    useStore()
  const isEn = locale === 'en'
  const isDevMode = process.env.NODE_ENV !== 'production'

  useEffect(() => {
    if (!walletModalOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWalletModalOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [walletModalOpen, setWalletModalOpen])

  return (
    <AnimatePresence>
      {walletModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#081A38]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setWalletModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-[400px] sm:rounded-3xl sm:p-6"
          >
            <button
              type="button"
              onClick={() => setWalletModalOpen(false)}
              aria-label={isEn ? 'Close balance dialog' : 'Tutup tampilan saldo'}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F8FE] text-[#0B1E3D] hover:bg-[#E0F2FE]"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            <h2 id="wallet-modal-title" className="pr-10 text-lg font-extrabold text-[#0B1E3D]">
              {isEn ? 'CoreBit Balance' : 'Saldo CoreBit'}
            </h2>

            {/* Compact Balance Card */}
            <div className="mt-4 rounded-2xl bg-[#0F3D91] px-5 py-4 text-white">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-100">
                <Wallet className="h-3.5 w-3.5 text-[#7DD3FC]" aria-hidden="true" />
                {isEn ? 'Balance' : 'Saldo'}
              </span>
              <p className="font-mono-num mt-1 text-3xl font-extrabold tracking-tight text-white">
                {formatPrice(walletBalance, locale)}
              </p>
            </div>

            {/* Minimal History */}
            <div className="mt-4">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                {isEn ? 'History' : 'Riwayat'}
              </h3>

              {walletHistory.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-[#DCE8F8] bg-[#F8FBFF] py-5 text-center text-xs text-[#64748B]">
                  {isEn ? 'No transactions yet' : 'Belum ada riwayat'}
                </p>
              ) : (
                <div className="mt-2 max-h-52 space-y-2 overflow-y-auto pr-0.5">
                  {walletHistory.map((tx) => {
                    const isCredit = tx.type === 'CREDIT_REFUND'
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E6EAF0] bg-[#F8FAFC] px-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                              isCredit
                                ? 'bg-[#E0F2FE] text-[#0369A1]'
                                : 'bg-[#EEF2FF] text-[#0F3D91]'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#0B1E3D]">
                              {isCredit
                                ? isEn
                                  ? 'Refund'
                                  : 'Saldo Masuk'
                                : isEn
                                  ? 'Checkout'
                                  : 'Dipakai'}{' '}
                              · #{tx.orderRef}
                            </p>
                            <p className="text-[10px] text-[#94A3B8]">
                              {formatTimestamp(tx.createdAt, locale)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono-num shrink-0 text-xs font-extrabold ${
                            isCredit ? 'text-[#0369A1]' : 'text-[#0B1E3D]'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatPrice(tx.amount, locale)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2">
              {isDevMode && (walletBalance > 0 || walletHistory.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    resetWallet()
                    setWalletModalOpen(false)
                  }}
                  className="min-h-[42px] rounded-full border border-[#DCE8F8] bg-white px-4 text-xs font-bold text-[#435D80] transition-colors hover:bg-[#F3F8FE]"
                >
                  {isEn ? 'Reset' : 'Reset'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                className="min-h-[42px] flex-1 rounded-full bg-[#0F3D91] text-sm font-bold text-white transition-colors hover:bg-[#092966]"
              >
                {isEn ? 'Close' : 'Tutup'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
