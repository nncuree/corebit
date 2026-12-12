'use client'

import React, { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  PackageCheck,
  Wallet,
} from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { formatDurationLabel, formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'

function OrderDetailContent() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const orderId = decodeURIComponent(params?.id || '')
  const justPaid = searchParams?.get('justPaid') === '1'

  const { locale, orderHistory, walletBalance } = useStore()
  const isEn = locale === 'en'

  const [checkingPhase, setCheckingPhase] = useState<'checking' | 'done'>(
    justPaid ? 'checking' : 'done',
  )
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!justPaid) return
    const t = window.setTimeout(() => setCheckingPhase('done'), 3000)
    return () => window.clearTimeout(t)
  }, [justPaid])

  const order = orderHistory.find((o) => o.orderRef === orderId)

  const handleCopyReceipt = async () => {
    if (!order) return
    const text = [
      `Order #${order.orderRef}`,
      `Email: ${order.customerEmail}`,
      `Status: ${order.status === 'APPROVED' ? 'Terkonfirmasi' : 'Refund ke Saldo CoreBit'}`,
      `Metode: ${order.paymentMethod}`,
      `Total: ${formatPrice(order.totalAmount, locale)}`,
      ...order.items.map(
        (it) =>
          `- ${it.name} (${formatDurationLabel(it.durationLabel, locale)}) x${it.quantity}${
            it.slotCodes?.length ? ` [${it.slotCodes.join(', ')}]` : ''
          }`,
      ),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="min-h-screen bg-[#F2F6FC] text-[#0B1E3D]">
      <header className="sticky top-0 z-30 border-b border-[#0B1E3D]/10 bg-[#F2F6FC]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-[#0B1E3D]">
            <CoreBitLogo variant="on-light" className="h-8 w-8 shrink-0" />
            <span className="font-display text-base font-bold tracking-tight uppercase">
              Core<span className="text-[#0F3D91]">Bit</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/orders"
              className="rounded-full px-3.5 py-2 text-xs font-semibold text-[#4B607F] hover:bg-[#0F3D91]/8 hover:text-[#0F3D91]"
            >
              {isEn ? 'All Orders' : 'Semua Pesanan'}
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center rounded-full bg-[#0F3D91] px-4 text-xs font-bold text-white hover:bg-[#092966]"
            >
              {isEn ? 'Store' : 'Beranda'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B607F] hover:text-[#0F3D91]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? 'Back to My Orders' : 'Kembali ke Pesanan Saya'}
        </Link>

        {!order ? (
          <div className="mt-6 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-8 text-center shadow-xs">
            <p className="font-display text-lg font-bold text-[#0B1E3D]">
              {isEn ? `Order #${orderId} not found` : `Pesanan #${orderId} tidak ditemukan`}
            </p>
            <p className="mt-1 text-xs text-[#526D91]">
              {isEn
                ? 'Order history is stored locally on this device.'
                : 'Riwayat pesanan disimpan di perangkat ini. Pastikan membuka dari perangkat yang sama.'}
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F3D91] px-6 text-xs font-bold text-white hover:bg-[#092966]"
            >
              {isEn ? 'Back to Store' : 'Kembali ke Beranda'}
              <ArrowUpRight className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Live 3-Second Stock Search Animation -> Result Card */}
            {checkingPhase === 'checking' ? (
              <div className="flex items-center gap-4 rounded-[24px] border border-[#0F3D91]/25 bg-white p-6 shadow-xs">
                <span className="flex h-12 w-12 shrink-0 animate-pulse items-center justify-center rounded-full border-2 border-[#0F3D91] bg-[#EFF6FF] text-[#0F3D91]">
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-base font-extrabold text-[#0F3D91]">
                    {isEn ? 'Searching available stock...' : 'Mencari stok tersedia…'}
                  </p>
                  <p className="mt-1 text-xs text-[#526D91]">
                    {isEn
                      ? 'System is verifying your payment and checking real-time stock availability.'
                      : 'Sistem sedang memverifikasi pembayaran dan mengecek ketersediaan stok untuk pesananmu.'}
                  </p>
                  <div className="mt-3 flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#0F3D91] [animation-delay:0ms]" />
                    <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#0F3D91] [animation-delay:150ms]" />
                    <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#0F3D91] [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            ) : order.status === 'APPROVED' ? (
              <div className="flex items-start gap-3.5 rounded-[24px] border border-[#7DD3FC] bg-[#EFF6FF] p-5 shadow-xs">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0F3D91] text-[#38BDF8]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0B1E3D]">
                    {isEn ? 'Payment Confirmed & Stock Reserved' : 'Pembayaran Terkonfirmasi & Stok Ready'}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#4B607F]">
                    {isEn ? 'Account access details will be sent to ' : 'Detail akses akun dikirim ke '}
                    <strong className="text-[#0B1E3D]">{order.customerEmail}</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3.5 rounded-[24px] border border-amber-300 bg-amber-50 p-5 shadow-xs">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0B1E3D]">
                    {isEn ? 'Out of Stock — Refunded to Balance' : 'Stok Habis — Dana Masuk ke Saldo CoreBit'}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#526D91]">
                    {order.note ||
                      'Stok produk sedang habis. Dana otomatis dikembalikan ke Saldo CoreBit dan bisa langsung dipakai belanja lagi.'}
                  </p>
                </div>
              </div>
            )}

            {/* Main Order Card */}
            <section className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EFFA] pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
                    <PackageCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h1 className="font-display font-mono-num text-xl font-bold text-[#0B1E3D]">
                      #{order.orderRef}
                    </h1>
                    <p className="text-xs text-[#526D91]">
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
                  className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                    order.status === 'APPROVED'
                      ? 'bg-[#E0F2FE] text-[#0F3D91]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.status === 'APPROVED'
                    ? isEn
                      ? 'Completed'
                      : 'Terkonfirmasi'
                    : isEn
                      ? 'Refunded'
                      : 'Refund ke Saldo'}
                </span>
              </div>

              {/* Delivery Info */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6EFFA] bg-[#F7FAFF] px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-2 text-[#526D91]">
                  <Mail className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                  {isEn ? 'Delivery Email' : 'Email Pengiriman'}
                </span>
                <span className="font-bold text-[#0B1E3D]">{order.customerEmail}</span>
              </div>

              {/* Items + Slot Codes */}
              <div className="mt-5 space-y-3">
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6EFFA] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0B1E3D]">{item.name}</p>
                      <p className="text-[#526D91]">
                        {formatDurationLabel(item.durationLabel, locale)} · {item.quantity}×
                      </p>
                    </div>
                    {item.slotCodes && item.slotCodes.length > 0 && (
                      <span className="font-mono-num rounded-lg bg-[#E8F3FF] px-2.5 py-1 text-[11px] font-bold text-[#0F3D91]">
                        {item.slotCodes.join(', ')}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-baseline justify-between border-t border-[#E6EFFA] pt-4">
                <span className="text-sm font-bold text-[#0B1E3D]">Total</span>
                <span className="font-display font-mono-num text-2xl font-bold text-[#0F3D91]">
                  {formatPrice(order.totalAmount, locale)}
                </span>
              </div>
            </section>

            {/* Saldo & Refund Card */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0B1E3D]">
                    {isEn ? 'Balance & Refund' : 'Saldo & Refund'}
                  </p>
                  <p className="text-xs text-[#526D91]">
                    {isEn ? 'Available balance on this device: ' : 'Saldo aktif di perangkat ini: '}
                    <strong className="font-mono-num text-[#0F3D91]">
                      {formatPrice(walletBalance, locale)}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/balance"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#0F3D91]/25 bg-[#F2F6FC] px-4 text-xs font-bold text-[#0F3D91] hover:bg-[#E0F2FE]"
                >
                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEn ? 'View Balance' : 'Lihat Saldo'}
                </Link>
                <button
                  type="button"
                  onClick={() => void handleCopyReceipt()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/25 bg-white px-4 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                >
                  {copied ? (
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
                <Link
                  href="/"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#0F3D91] px-5 text-xs font-bold text-white hover:bg-[#092966]"
                >
                  {isEn ? 'Shop Again' : 'Kembali ke Beranda'}
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F2F6FC] text-xs font-semibold text-[#4B607F]">
          Memuat detail pesanan…
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  )
}
