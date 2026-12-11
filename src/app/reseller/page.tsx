'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Loader2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { useStore } from '@/context/StoreContext'
import type { ResellerApplication } from '@/lib/resellerStore'

const RESELLER_SESSION_KEY = 'corebit_reseller_apps_v1'

export default function ResellerPage() {
  const { locale, user } = useStore()
  const isEn = locale === 'en'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [bankOrWallet, setBankOrWallet] = useState('')
  const [accountHolder, setAccountHolder] = useState('')
  const [usdtBnbAddress, setUsdtBnbAddress] = useState('')
  const [socialUrl, setSocialUrl] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [applications, setApplications] = useState<ResellerApplication[]>([])

  useEffect(() => {
    if (user) {
      if (!name) setName(user.name)
      if (!email) setEmail(user.email)
    }
  }, [user, name, email])

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(RESELLER_SESSION_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as ResellerApplication[]
        if (Array.isArray(parsed)) setApplications(parsed)
      }
    } catch {
      // Ignore storage error
    }
  }, [])

  useEffect(() => {
    const queryEmail = user?.email || applications[0]?.email
    if (!queryEmail) return
    let cancelled = false
    fetch(`/api/resellers?email=${encodeURIComponent(queryEmail)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { applications?: ResellerApplication[] } | null) => {
        if (!cancelled && data?.applications && data.applications.length > 0) {
          setApplications(data.applications)
          try {
            window.localStorage.setItem(RESELLER_SESSION_KEY, JSON.stringify(data.applications))
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {
        // Ignore network error
      })
    return () => {
      cancelled = true
    }
  }, [user?.email])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/resellers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          bankOrWallet,
          accountHolder,
          usdtBnbAddress,
          socialUrl,
        }),
      })
      const data = (await res.json()) as { application?: ResellerApplication; error?: string }
      if (!res.ok || !data.application) {
        setFeedback({ ok: false, message: data.error || 'Gagal mengirim pendaftaran.' })
        return
      }

      const nextList = [data.application, ...applications.filter((a) => a.id !== data.application!.id)]
      setApplications(nextList)
      try {
        window.localStorage.setItem(RESELLER_SESSION_KEY, JSON.stringify(nextList))
      } catch {
        // Ignore
      }
      setFeedback({
        ok: true,
        message: isEn
          ? `Application #${data.application.id} submitted! Admin will review it shortly.`
          : `Pengajuan #${data.application.id} berhasil dikirim! Tim admin akan segera meninjau.`,
      })
      setBankOrWallet('')
      setAccountHolder('')
      setUsdtBnbAddress('')
      setSocialUrl('')
    } catch {
      setFeedback({ ok: false, message: 'Terjadi kesalahan jaringan. Coba lagi.' })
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
              {isEn ? 'My Orders' : 'Pesanan Saya'}
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[38px] items-center rounded-full bg-[#0F3D91] px-4 text-xs font-bold text-white hover:bg-[#092966]"
            >
              {user ? user.name.split(' ')[0] : isEn ? 'Sign In' : 'Masuk'}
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

        <div className="mt-4 max-w-2xl">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#0F3D91] uppercase">
            {isEn ? 'COREBIT RESELLER PROGRAM' : 'PROGRAM RESELLER COREBIT'}
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-4xl">
            {isEn ? 'OFFICIAL RESELLER REGISTRATION' : 'DAFTAR RESELLER RESMI'}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#4B607F]">
            {isEn
              ? 'Fill in your details, payout bank / e-wallet or USDT BNB address, and social profile. Our admin team reviews and approves directly from the admin panel.'
              : 'Isi data diri, rekening pencairan atau alamat USDT BNB, serta profil sosial media kamu. Tim admin akan meninjau dan memproses ACC langsung dari panel admin.'}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Registration Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-5 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs sm:p-7 lg:col-span-7"
          >
            <div>
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#4B607F] uppercase">
                {isEn ? 'APPLICATION FORM' : 'FORMULIR PENGAJUAN'}
              </p>
              <h2 className="font-display mt-0.5 text-lg font-bold text-[#0B1E3D] uppercase">
                {isEn ? 'RESELLER DETAILS' : 'DATA PENDAFTAR RESELLER'}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reseller-name" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                  {isEn ? 'Full Name' : 'Nama'}
                </label>
                <input
                  id="reseller-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isEn ? 'Your full name' : 'Nama lengkap kamu'}
                  className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reseller-email" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                  Email
                </label>
                <input
                  id="reseller-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kamu@email.com"
                  className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-[#E6EFFA] pt-4">
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#4B607F] uppercase">
                {isEn ? 'PAYOUT ACCOUNT (BANK / E-WALLET OR USDT BNB)' : 'REKENING PENCAIRAN (BANK / E-WALLET ATAU USDT BNB)'}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reseller-bank" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                    {isEn ? 'Bank / E-Wallet Name & Number' : 'Nama Bank / E-Wallet & No. Rek'}
                  </label>
                  <input
                    id="reseller-bank"
                    type="text"
                    value={bankOrWallet}
                    onChange={(e) => setBankOrWallet(e.target.value)}
                    placeholder="BCA / DANA / GoPay - 08xx"
                    className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reseller-holder" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                    {isEn ? 'Account Holder Name' : 'Nama Rekening'}
                  </label>
                  <input
                    id="reseller-holder"
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder={isEn ? 'Account owner name' : 'Nama pemilik rekening'}
                    className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="reseller-usdt" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                  {isEn ? 'USDT BNB (BEP-20) Address (Optional)' : 'Alamat USDT BNB (BEP-20) (Opsional)'}
                </label>
                <input
                  id="reseller-usdt"
                  type="text"
                  value={usdtBnbAddress}
                  onChange={(e) => setUsdtBnbAddress(e.target.value)}
                  placeholder="0x..."
                  className="font-mono-num min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-xs text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reseller-sosmed" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                {isEn ? 'Social Media URL / Store Link' : 'URL Sosmed / Toko'}
              </label>
              <input
                id="reseller-sosmed"
                type="text"
                required
                value={socialUrl}
                onChange={(e) => setSocialUrl(e.target.value)}
                placeholder="https://instagram.com/username atau @username"
                className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white px-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
              />
            </div>

            {feedback && (
              <p
                role="alert"
                className={`rounded-xl px-4 py-3 text-xs font-semibold ${
                  feedback.ok ? 'bg-[#E8F3FF] text-[#0F3D91]' : 'bg-red-50 text-red-700'
                }`}
              >
                {feedback.message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-colors hover:bg-[#092966] disabled:opacity-60"
            >
              <span>
                {submitting
                  ? isEn
                    ? 'Submitting...'
                    : 'Mengirim...'
                  : isEn
                    ? 'Submit Reseller Application'
                    : 'Kirim Pendaftaran Reseller'}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
            </button>
          </form>

          {/* Right: Benefits + Application History */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs">
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#4B607F] uppercase">
                {isEn ? 'VERIFICATION FLOW' : 'ALUR VERIFIKASI'}
              </p>
              <h2 className="font-display mt-0.5 text-lg font-bold text-[#0B1E3D] uppercase">
                {isEn ? 'BENEFITS & APPROVAL' : 'KEUNTUNGAN & PROSES ACC'}
              </h2>
              <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[#4B607F]">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D91]" aria-hidden="true" />
                  <span>
                    {isEn
                      ? 'Special reseller pricing across all AI, creative, and streaming catalogs once approved.'
                      : 'Akses harga khusus reseller untuk seluruh katalog AI dan software setelah di-ACC admin.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D91]" aria-hidden="true" />
                  <span>
                    {isEn
                      ? 'Flexible commission payouts via local Bank, E-Wallet, or USDT BNB (BEP-20).'
                      : 'Pencairan komisi fleksibel via Bank lokal, E-Wallet, atau USDT jaringan BNB (BEP-20).'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Coins className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D91]" aria-hidden="true" />
                  <span>
                    {isEn
                      ? 'Priority support directly with CoreBit Admin for your client orders.'
                      : 'Dukungan prioritas langsung bersama Admin CoreBit untuk transaksi klienmu.'}
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs">
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#4B607F] uppercase">
                {isEn ? 'APPLICATION STATUS' : 'STATUS PENGAJUAN'}
              </p>
              <h2 className="font-display mt-0.5 text-lg font-bold text-[#0B1E3D] uppercase">
                {isEn ? 'YOUR SUBMISSIONS' : 'RIWAYAT PENDAFTARAN KAMU'}
              </h2>

              {applications.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-[#E6EFFA] bg-[#F7FAFF] p-4 text-xs text-[#526D91]">
                  <div className="flex items-center gap-2 font-semibold text-[#0B1E3D]">
                    <Users className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                    <span>{isEn ? 'No applications yet' : 'Belum ada pengajuan di sesi ini'}</span>
                  </div>
                  <p className="mt-1">
                    {isEn
                      ? 'Submit the form on the left to apply. Sign in if you want to track approval status anytime.'
                      : 'Kirim formulir di samping untuk mendaftar. Masuk akun bila ingin memantau status ACC kapan saja.'}
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-[#DCE8F8] bg-[#F7FAFF] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num font-bold text-[#0B1E3D]">#{app.id}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            app.status === 'APPROVED'
                              ? 'bg-[#E0F2FE] text-[#0F3D91]'
                              : app.status === 'REJECTED'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {app.status === 'APPROVED' && (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          )}
                          {app.status === 'APPROVED'
                            ? 'ACC / Aktif'
                            : app.status === 'REJECTED'
                              ? 'Ditolak'
                              : 'Menunggu ACC'}
                        </span>
                      </div>
                      <p className="mt-1.5 font-semibold text-[#0B1E3D]">{app.name}</p>
                      <p className="text-[#526D91]">{app.email}</p>
                      <p className="mt-1 text-[11px] text-[#526D91]">
                        {app.bankOrWallet} · {app.accountHolder}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
