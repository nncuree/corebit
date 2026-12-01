'use client'

import React, { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpRight, Wallet, X } from 'lucide-react'
import { formatRupiah } from '@/data/subscriptions'
import { useStore } from '@/context/StoreContext'

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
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
  const { walletBalance, walletHistory, walletModalOpen, setWalletModalOpen } = useStore()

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
            className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-[440px] sm:rounded-3xl sm:p-7"
          >
            <button
              type="button"
              onClick={() => setWalletModalOpen(false)}
              aria-label="Tutup tampilan saldo"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F8FE] text-[#0B1E3D] hover:bg-[#E0F2FE]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="pr-10">
              <p className="text-xs font-semibold text-[#52637A]">Dompet Aplikasi</p>
              <h2 id="wallet-modal-title" className="mt-0.5 text-lg font-extrabold text-[#0B1E3D]">
                Saldo CoreBit
              </h2>
            </div>

            {/* Balance Card */}
            <div className="mt-4 overflow-hidden rounded-2xl bg-[#0F3D91] p-5 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-100">
                  <Wallet className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
                  Saldo Tersedia
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-sky-100">
                  Siap Pakai
                </span>
              </div>
              <p className="font-mono-num mt-2 text-3xl font-extrabold tracking-tight text-white">
                {formatRupiah(walletBalance)}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-sky-100/85">
                Jika verifikasi pembayaran gagal atau stok habis, dana otomatis tersimpan di sini
                dan bisa langsung dipakai untuk pesanan berikutnya.
              </p>
            </div>

            {/* Transaction Ledger */}
            <div className="mt-5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#52637A]">
                Riwayat Saldo
              </h3>

              {walletHistory.length === 0 ? (
                <div className="mt-2.5 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-6 text-center">
                  <p className="text-xs font-bold text-[#0B1E3D]">Belum ada mutasi saldo</p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Dana pengembalian otomatis dari transaksi yang gagal diverifikasi akan muncul di
                    sini.
                  </p>
                </div>
              ) : (
                <div className="mt-2.5 max-h-60 space-y-2 overflow-y-auto pr-0.5">
                  {walletHistory.map((tx) => {
                    const isCredit = tx.type === 'CREDIT_REFUND'
                    return (
                      <div
                        key={tx.id}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-[#E6EAF0] bg-[#F8FAFC] p-3"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                              isCredit
                                ? 'bg-[#E0F2FE] text-[#0369A1]'
                                : 'bg-[#EEF2FF] text-[#0F3D91]'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#0B1E3D]">
                              {isCredit ? 'Saldo Masuk Otomatis' : 'Dipakai Checkout'} · #
                              {tx.orderRef}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#52637A]">
                              {tx.reason}
                            </p>
                            <p className="mt-1 text-[10px] font-medium text-[#94A3B8]">
                              {formatTimestamp(tx.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono-num shrink-0 text-xs font-extrabold ${
                            isCredit ? 'text-[#0369A1]' : 'text-[#0B1E3D]'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatRupiah(tx.amount)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setWalletModalOpen(false)}
                className="min-h-[44px] w-full rounded-full bg-[#0F3D91] text-sm font-bold text-white transition-colors hover:bg-[#092966]"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
