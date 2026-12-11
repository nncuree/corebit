'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  LogOut,
  PackageCheck,
  ReceiptText,
  Wallet,
} from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { formatDurationLabel, formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'

export default function OrdersPage() {
  const { locale, user, logoutUser, orderHistory, walletBalance } = useStore()
  const isEn = locale === 'en'
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleCopy = async (orderRef: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(orderRef)
      window.setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // Ignore clipboard error
    }
  }

  return (
    <div className="min-h-screen bg-[#F2F6FC] text-[#0B1E3D]">
      <header className="sticky top-0 z-30 border-b border-[#0B1E3D]/10 bg-[#F2F6FC]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-[#0B1E3D]">
            <CoreBitLogo variant="on-light" className="h-8 w-8 shrink-0" />
            <span className="font-display text-base font-bold tracking-tight uppercase">
              Core<span className="text-[#0F3D91]">Bit</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/reseller"
              className="rounded-full px-3.5 py-2 text-xs font-semibold text-[#4B607F] hover:bg-[#0F3D91]/8 hover:text-[#0F3D91]"
            >
              {isEn ? 'Reseller' : 'Daftar Reseller'}
            </Link>
            {user ? (
              <button
                type="button"
                onClick={logoutUser}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/20 bg-white px-4 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {isEn ? 'Sign Out' : 'Keluar'}
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[38px] items-center rounded-full bg-[#0F3D91] px-4 text-xs font-bold text-white hover:bg-[#092966]"
              >
                {isEn ? 'Sign In' : 'Masuk'}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B607F] hover:text-[#0F3D91]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? 'Back to Storefront' : 'Kembali ke Beranda'}
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4B607F] uppercase">
              {user ? `${user.name} · ${user.email}` : isEn ? 'GUEST SESSION' : 'SESI TAMU AKTIF'}
            </p>
            <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-4xl">
              {isEn ? 'MY ORDERS & BALANCE' : 'PESANAN SAYA & SALDO'}
            </h1>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-[#0B1E3D]/15 bg-white px-4 py-3 shadow-xs">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-[#526D91]">
                {isEn ? 'CoreBit Refund Balance' : 'Saldo Refund CoreBit'}
              </p>
              <p className="font-display font-mono-num text-base font-bold text-[#0F3D91]">
                {formatPrice(walletBalance, locale)}
              </p>
            </div>
          </div>
        </div>

        <section className="mt-8">
          {orderHistory.length === 0 ? (
            <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-10 text-center shadow-xs">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2F6FC] text-[#0F3D91]">
                <ReceiptText className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="font-display mt-4 text-lg font-bold text-[#0B1E3D]">
                {isEn ? 'No orders yet on this device' : 'Belum ada pesanan di perangkat ini'}
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#526D91]">
                {isEn
                  ? 'Every completed checkout is automatically saved here so you can check order status and copy your receipt anytime.'
                  : 'Setiap transaksi yang selesai otomatis tersimpan di sini agar kamu bisa cek status pesanan dan salin resi kapan saja.'}
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F3D91] px-6 text-xs font-bold text-white hover:bg-[#092966]"
              >
                {isEn ? 'Browse Catalog' : 'Mulai Belanja'}
                <ArrowUpRight className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orderHistory.map((order) => {
                const receipt = [
                  `Order #${order.orderRef}`,
                  `Email: ${order.customerEmail}`,
                  `Status: ${order.status === 'APPROVED' ? 'Selesai / Terkonfirmasi' : 'Refund ke Saldo CoreBit'}`,
                  `Total: ${formatPrice(order.totalAmount, locale)}`,
                  ...order.items.map(
                    (it) =>
                      `- ${it.name} (${formatDurationLabel(it.durationLabel, locale)}) x${it.quantity}${
                        it.slotCodes?.length ? ` [${it.slotCodes.join(', ')}]` : ''
                      }`,
                  ),
                ].join('\n')

                return (
                  <article
                    key={order.orderRef}
                    className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-5 shadow-xs sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EFFA] pb-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
                          <PackageCheck className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="font-mono-num text-sm font-bold text-[#0B1E3D]">
                            Order #{order.orderRef}
                          </p>
                          <p className="text-[11px] text-[#526D91]">
                            {new Date(order.createdAt).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            · {order.paymentMethod}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          order.status === 'APPROVED'
                            ? 'bg-[#E0F2FE] text-[#0F3D91]'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {order.status === 'APPROVED'
                          ? isEn
                            ? 'Confirmed'
                            : 'Terkonfirmasi'
                          : isEn
                            ? 'Refunded to Balance'
                            : 'Refund ke Saldo'}
                      </span>
                    </div>

                    <div className="mt-3.5 space-y-2">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${order.orderRef}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-semibold text-[#0B1E3D]">
                            {item.name} ({formatDurationLabel(item.durationLabel, locale)}) × {item.quantity}
                          </span>
                          {item.slotCodes && item.slotCodes.length > 0 && (
                            <span className="font-mono-num rounded-lg bg-[#F2F6FC] px-2.5 py-1 text-[11px] font-bold text-[#0F3D91]">
                              {item.slotCodes.join(', ')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EFFA] pt-3.5">
                      <div>
                        <p className="text-[11px] text-[#526D91]">
                          {isEn ? 'Delivery email:' : 'Email pengiriman:'}{' '}
                          <span className="font-semibold text-[#0B1E3D]">{order.customerEmail}</span>
                        </p>
                        <p className="font-display font-mono-num mt-0.5 text-base font-bold text-[#0F3D91]">
                          {formatPrice(order.totalAmount, locale)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/orders/${encodeURIComponent(order.orderRef)}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#0F3D91] px-4 text-xs font-bold text-white hover:bg-[#092966]"
                        >
                          {isEn ? 'Details' : 'Lihat Detail'}
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleCopy(order.orderRef, receipt)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/20 bg-[#F7FAFF] px-4 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                        >
                          {copiedId === order.orderRef ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                              {isEn ? 'Copied' : 'Tersalin'}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              {isEn ? 'Copy Receipt' : 'Salin Resi'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
