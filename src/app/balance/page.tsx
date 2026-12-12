'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarCheck2,
  CheckCircle2,
  Coins,
  Loader2,
  QrCode,
  Wallet,
} from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { formatRupiah } from '@/data/subscriptions'
import { formatPrice } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import type { TopupRecord } from '@/lib/topupStore'

const CHECKIN_STORAGE_KEY = 'corebit_daily_checkin_v1'
const TOPUP_PRESETS = [25_000, 50_000, 100_000, 200_000]

export default function BalancePage() {
  const { locale, user, walletBalance, walletHistory, creditWallet } = useStore()
  const isEn = locale === 'en'

  const [checkedInToday, setCheckedInToday] = useState(false)
  const [checkinMsg, setCheckinMsg] = useState('')

  const [email, setEmail] = useState('')
  const [amount, setAmount] = useState('50000')
  const [method, setMethod] = useState<'QRIS' | 'CRYPTO'>('QRIS')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [topupFeedback, setTopupFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [topups, setTopups] = useState<TopupRecord[]>([])

  const todayKey = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    if (user?.email && !email) setEmail(user.email)
  }, [user, email])

  useEffect(() => {
    try {
      const last = window.localStorage.getItem(CHECKIN_STORAGE_KEY)
      if (last === todayKey) setCheckedInToday(true)
    } catch {
      // Ignore storage error
    }
  }, [todayKey])

  useEffect(() => {
    if (!email || !email.includes('@')) return
    fetch(`/api/topups?email=${encodeURIComponent(email)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { topups?: TopupRecord[] } | null) => {
        if (json?.topups) setTopups(json.topups)
      })
      .catch(() => {})
  }, [email])

  const handleDailyCheckIn = () => {
    if (checkedInToday) return
    const bonus = 1_000
    creditWallet({
      orderRef: `CHK-${todayKey.replace(/-/g, '')}`,
      amount: bonus,
      reason: isEn ? 'Daily check-in reward' : 'Bonus Daily Check-In harian',
    })
    setCheckedInToday(true)
    setCheckinMsg(
      isEn
        ? `Check-in claimed! +${formatPrice(bonus, locale)} added to your balance.`
        : `Check-in berhasil! +${formatRupiah(bonus)} masuk ke Saldo CoreBit.`,
    )
    try {
      window.localStorage.setItem(CHECKIN_STORAGE_KEY, todayKey)
    } catch {
      // Ignore
    }
  }

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setTopupFeedback(null)
    try {
      const res = await fetch('/api/topups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          amount: Number(amount),
          method,
          note,
        }),
      })
      const json = (await res.json()) as { topup?: TopupRecord; error?: string }
      if (!res.ok || !json.topup) {
        setTopupFeedback({ ok: false, message: json.error || 'Gagal mengirim permintaan top up.' })
        return
      }
      setTopups((prev) => [json.topup!, ...prev])
      setTopupFeedback({
        ok: true,
        message: isEn
          ? `Top-up #${json.topup.id} submitted (${formatPrice(json.topup.amount, locale)}). Admin will review shortly.`
          : `Permintaan Top Up #${json.topup.id} (${formatRupiah(json.topup.amount)}) terkirim dan menunggu ACC admin.`,
      })
      setNote('')
    } catch {
      setTopupFeedback({ ok: false, message: 'Terjadi kesalahan jaringan.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F2F6FC] text-[#0B1E3D]">
      <header className="sticky top-0 z-30 border-b border-[#0B1E3D]/10 bg-[#F2F6FC]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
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
              {isEn ? 'Orders' : 'Pesanan'}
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

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B607F] hover:text-[#0F3D91]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? 'Back to Storefront' : 'Kembali ke Beranda'}
        </Link>

        <div className="mt-4">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#0F3D91] uppercase">
            {isEn ? 'COREBIT WALLET' : 'DOMPET & SALDO COREBIT'}
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-4xl">
            {isEn ? 'BALANCE & TOP UP' : 'SALDO, REFUND & TOP UP'}
          </h1>
        </div>

        {/* Top Summary + Daily Check-In */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-[24px] bg-[#0B1E3D] p-6 text-white shadow-md lg:col-span-7">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-[#38BDF8]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs text-sky-200/75">
                  {isEn ? 'Available CoreBit Balance' : 'Saldo CoreBit Aktif'}
                </p>
                <p className="font-display font-mono-num text-3xl font-bold text-white">
                  {formatPrice(walletBalance, locale)}
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-sky-100/80">
              {isEn
                ? 'Balance can be used directly at checkout (Step 3: Use Balance) for instant payment without scanning QRIS.'
                : 'Saldo bisa langsung dipakai di halaman Checkout (Step 3: Pakai Saldo) untuk bayar otomatis tanpa perlu scan ulang.'}
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
                <CalendarCheck2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[#0B1E3D] uppercase">
                  DAILY CHECK-IN
                </h2>
                <p className="mt-0.5 text-xs text-[#526D91]">
                  {isEn
                    ? 'Claim Rp 1.000 free wallet reward once every day.'
                    : 'Klaim bonus saldo Rp 1.000 gratis setiap hari.'}
                </p>
              </div>
            </div>

            {checkinMsg && (
              <p className="mt-3 rounded-xl bg-[#E8F3FF] px-3 py-2 text-xs font-semibold text-[#0F3D91]">
                {checkinMsg}
              </p>
            )}

            <button
              type="button"
              disabled={checkedInToday}
              onClick={handleDailyCheckIn}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0F3D91] px-5 text-xs font-bold text-white transition-colors hover:bg-[#092966] disabled:cursor-not-allowed disabled:bg-[#DCE8F8] disabled:text-[#526D91]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {checkedInToday
                ? isEn
                  ? 'Already Checked In Today'
                  : 'Sudah Check-In Hari Ini'
                : isEn
                  ? 'Claim Daily Check-In (+Rp 1.000)'
                  : 'Klaim Check-In Harian (+Rp 1.000)'}
            </button>
          </div>
        </div>

        {/* Top Up Form + Balance History */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleTopupSubmit(e)}
            className="space-y-4 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs lg:col-span-6"
          >
            <div>
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#4B607F] uppercase">
                {isEn ? 'MANUAL TOP UP' : 'ISI SALDO'}
              </p>
              <h2 className="font-display mt-0.5 text-lg font-bold text-[#0B1E3D] uppercase">
                {isEn ? 'TOP UP COREBIT BALANCE' : 'TOP UP SALDO COREBIT'}
              </h2>
            </div>

            <div>
              <label htmlFor="topup-email" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                Email
              </label>
              <input
                id="topup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="kamu@email.com"
                className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="topup-amount" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                {isEn ? 'Amount (IDR)' : 'Nominal Top Up (IDR)'}
              </label>
              <div className="mb-2 flex flex-wrap gap-2">
                {TOPUP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                      Number(amount) === preset
                        ? 'border-[#0F3D91] bg-[#0F3D91] text-white'
                        : 'border-[#DCE8F8] bg-[#F7FAFF] text-[#0B1E3D] hover:border-[#0F3D91]'
                    }`}
                  >
                    {formatRupiah(preset)}
                  </button>
                ))}
              </div>
              <input
                id="topup-amount"
                type="number"
                min={10000}
                step={1000}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="font-mono-num min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-sm font-bold text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMethod('QRIS')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border text-xs font-bold ${
                  method === 'QRIS'
                    ? 'border-[#0B1E3D] bg-[#F4F8FF] text-[#0B1E3D]'
                    : 'border-[#DCE8F8] text-[#526D91]'
                }`}
              >
                <QrCode className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                QRIS
              </button>
              <button
                type="button"
                onClick={() => setMethod('CRYPTO')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border text-xs font-bold ${
                  method === 'CRYPTO'
                    ? 'border-[#0B1E3D] bg-[#F4F8FF] text-[#0B1E3D]'
                    : 'border-[#DCE8F8] text-[#526D91]'
                }`}
              >
                <Coins className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                Crypto BNB/USDT
              </button>
            </div>

            <div>
              <label htmlFor="topup-note" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                {isEn ? 'Transfer ref / Tx Hash (optional)' : 'No. Referensi Transfer / Tx Hash (opsional)'}
              </label>
              <input
                id="topup-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Ref GoPay / 0x..."
                className="min-h-[42px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-xs text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
              />
            </div>

            {topupFeedback && (
              <p
                role="alert"
                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                  topupFeedback.ok ? 'bg-[#E8F3FF] text-[#0F3D91]' : 'bg-red-50 text-red-700'
                }`}
              >
                {topupFeedback.message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[46px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white hover:bg-[#092966] disabled:opacity-60"
            >
              <span>{submitting ? 'Mengirim...' : isEn ? 'Submit Top Up' : 'Ajukan Top Up Saldo'}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
            </button>
          </form>

          <div className="space-y-5 lg:col-span-6">
            <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs">
              <h2 className="font-display text-lg font-bold text-[#0B1E3D] uppercase">
                {isEn ? 'BALANCE HISTORY' : 'RIWAYAT MUTASI SALDO'}
              </h2>
              {walletHistory.length === 0 ? (
                <p className="mt-3 text-xs text-[#526D91]">
                  {isEn ? 'No balance transactions yet.' : 'Belum ada mutasi saldo di perangkat ini.'}
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {walletHistory.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E6EFFA] bg-[#F7FAFF] px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0B1E3D]">{tx.reason}</p>
                        <p className="text-[11px] text-[#7D90AC]">#{tx.orderRef}</p>
                      </div>
                      <span
                        className={`font-mono-num shrink-0 font-bold ${
                          tx.type === 'CREDIT_REFUND' ? 'text-[#0F3D91]' : 'text-rose-600'
                        }`}
                      >
                        {tx.type === 'CREDIT_REFUND' ? '+' : '-'}
                        {formatPrice(tx.amount, locale)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {topups.length > 0 && (
              <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs">
                <h2 className="font-display text-base font-bold text-[#0B1E3D] uppercase">
                  {isEn ? 'TOP UP REQUESTS' : 'PENGAJUAN TOP UP'}
                </h2>
                <div className="mt-3 space-y-2.5">
                  {topups.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E6EFFA] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono-num font-bold text-[#0B1E3D]">
                          #{t.id} · {formatRupiah(t.amount)}
                        </p>
                        <p className="text-[11px] text-[#526D91]">{t.method}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          t.status === 'APPROVED'
                            ? 'bg-[#E0F2FE] text-[#0F3D91]'
                            : t.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t.status === 'APPROVED'
                          ? 'Disetujui'
                          : t.status === 'REJECTED'
                            ? 'Ditolak'
                            : 'Menunggu ACC'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
