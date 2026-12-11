'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, CheckCircle2, Lock, Mail, ShieldCheck, User, Zap } from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { useStore } from '@/context/StoreContext'

export default function LoginPage() {
  const router = useRouter()
  const { locale, user, loginUser, registerUser, logoutUser } = useStore()
  const isEn = locale === 'en'

  const [tab, setTab] = useState<'LOGIN' | 'REGISTER'>('LOGIN')
  const [name, setName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (tab === 'LOGIN') {
      const res = loginUser(identifier, password)
      setFeedback(res)
      if (res.ok) {
        router.push('/orders')
      }
    } else {
      const res = registerUser(name, identifier, password)
      setFeedback(res)
      if (res.ok) {
        router.push('/orders')
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#F2F6FC] text-[#0B1E3D]">
      <div className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 lg:grid-cols-12">
        {/* Left Brand Showcase Panel (CoreBit Midnight Navy) */}
        <aside className="relative flex flex-col justify-between bg-[#0B1E3D] px-6 py-8 text-white sm:px-10 lg:col-span-5 lg:py-12">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <CoreBitLogo variant="on-dark" className="h-9 w-9 shrink-0" />
              <span className="font-display text-lg font-bold tracking-tight uppercase">
                Core<span className="text-[#38BDF8]">Bit</span>
              </span>
            </Link>

            <p className="mt-10 text-[11px] font-bold tracking-[0.14em] text-[#7DD3FC] uppercase">
              {isEn ? 'PREMIUM DIGITAL MARKETPLACE' : 'MARKETPLACE AI PREMIUM'}
            </p>
            <h1 className="font-display mt-3 text-3xl font-bold leading-[1.06] tracking-tight uppercase sm:text-4xl">
              {isEn ? 'WELCOME TO COREBIT STORE' : 'SELAMAT DATANG DI COREBIT'}
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-sky-100/80">
              {isEn
                ? 'Access Gemini Ultra, Claude, ChatGPT, creative tools, and streaming plans — legal, instant, and backed by full warranty.'
                : 'Akses Gemini Ultra, Claude, ChatGPT, tools kreatif, dan layanan premium lain — proses otomatis, aman, dan bergaransi.'}
            </p>

            <ul className="mt-8 space-y-3 text-sm text-sky-100/90">
              <li className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                <span>{isEn ? 'Full warranty on every subscription' : 'Garansi penuh setiap produk'}</span>
              </li>
              <li className="flex items-center gap-3">
                <Zap className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                <span>{isEn ? 'Instant automatic verification' : 'Proses instan otomatis'}</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                <span>{isEn ? 'Track orders & refund balance anytime' : 'Pantau pesanan & saldo refund kapan saja'}</span>
              </li>
            </ul>
          </div>

          <div className="mt-10 border-t border-white/10 pt-5 text-xs text-sky-200/60">
            © 2026 CoreBit Digital Storefront
          </div>
        </aside>

        {/* Right Form Panel */}
        <main className="flex flex-col justify-center px-4 py-10 sm:px-10 lg:col-span-7 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B607F] transition-colors hover:text-[#0F3D91]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {isEn ? 'Back to Store' : 'Kembali ke Beranda'}
            </Link>

            {user ? (
              <div className="mt-6 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#0F3D91] uppercase">
                  {isEn ? 'ACTIVE SESSION' : 'SESI AKTIF'}
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold text-[#0B1E3D]">
                  {user.name}
                </h2>
                <p className="mt-1 text-xs text-[#4B607F]">{user.email}</p>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/orders"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F3D91] px-5 text-xs font-bold text-white transition-colors hover:bg-[#092966]"
                  >
                    {isEn ? 'View My Orders' : 'Lihat Pesanan Saya'}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={logoutUser}
                    className="min-h-[44px] rounded-full border border-[#0B1E3D]/25 bg-white px-5 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                  >
                    {isEn ? 'Sign Out' : 'Keluar'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-6 shadow-xs sm:p-8">
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#4B607F] uppercase">
                  {tab === 'LOGIN'
                    ? isEn
                      ? 'ACCOUNT LOGIN'
                      : 'MASUK AKUN'
                    : isEn
                      ? 'CREATE ACCOUNT'
                      : 'BUAT AKUN BARU'}
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold text-[#0B1E3D] uppercase">
                  {tab === 'LOGIN'
                    ? isEn
                      ? 'SIGN IN'
                      : 'MASUK'
                    : isEn
                      ? 'REGISTER'
                      : 'DAFTAR'}
                </h2>
                <p className="mt-1 text-xs text-[#4B607F]">
                  {tab === 'LOGIN'
                    ? isEn
                      ? 'Sign in with your email/username and password.'
                      : 'Masuk menggunakan email atau username dan password.'
                    : isEn
                      ? 'Create an account to keep your orders and reseller status synced.'
                      : 'Buat akun untuk memantau pesanan, saldo refund, dan status reseller.'}
                </p>

                {/* Switcher Tabs */}
                <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-full border border-[#DCE8F8] bg-[#F2F6FC] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTab('LOGIN')
                      setFeedback(null)
                    }}
                    className={`min-h-[38px] rounded-full text-xs font-bold transition-colors ${
                      tab === 'LOGIN'
                        ? 'bg-[#0F3D91] text-white'
                        : 'text-[#4B607F] hover:text-[#0B1E3D]'
                    }`}
                  >
                    {isEn ? 'Sign In' : 'Masuk'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('REGISTER')
                      setFeedback(null)
                    }}
                    className={`min-h-[38px] rounded-full text-xs font-bold transition-colors ${
                      tab === 'REGISTER'
                        ? 'bg-[#0F3D91] text-white'
                        : 'text-[#4B607F] hover:text-[#0B1E3D]'
                    }`}
                  >
                    {isEn ? 'Create Account' : 'Buat Akun'}
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  {tab === 'REGISTER' && (
                    <div>
                      <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                        {isEn ? 'Full Name' : 'Nama Lengkap'}
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D90AC]" aria-hidden="true" />
                        <input
                          id="auth-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={isEn ? 'Your name' : 'Nama kamu'}
                          className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white pl-10 pr-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                      {tab === 'LOGIN'
                        ? isEn
                          ? 'Username or email'
                          : 'Username atau email'
                        : isEn
                          ? 'Email address'
                          : 'Alamat email'}
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D90AC]" aria-hidden="true" />
                      <input
                        id="auth-email"
                        type={tab === 'REGISTER' ? 'email' : 'text'}
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={isEn ? 'you@email.com' : 'kamu@email.com'}
                        className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white pl-10 pr-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-pass" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D90AC]" aria-hidden="true" />
                      <input
                        id="auth-pass"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="min-h-[44px] w-full rounded-xl border border-[#0B1E3D]/20 bg-white pl-10 pr-3.5 text-sm text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                      />
                    </div>
                  </div>

                  {feedback && (
                    <p
                      role="alert"
                      className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                        feedback.ok ? 'bg-[#E8F3FF] text-[#0F3D91]' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {feedback.message}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0F3D91] px-6 text-sm font-bold text-white transition-colors hover:bg-[#092966]"
                  >
                    <span>
                      {tab === 'LOGIN'
                        ? isEn
                          ? 'Sign In'
                          : 'Masuk'
                        : isEn
                          ? 'Create Account'
                          : 'Buat Akun'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                  </button>
                </form>

                <p className="mt-5 text-center text-[11px] leading-relaxed text-[#526D91]">
                  {isEn
                    ? 'You can also shop without signing in — guest orders and refund balance are saved automatically on this device.'
                    : 'Kamu juga tetap bisa belanja tanpa login — riwayat pesanan & saldo refund tersimpan otomatis di perangkat ini.'}
                </p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
