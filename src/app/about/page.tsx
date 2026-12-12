'use client'

import React from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  HelpCircle,
  ShieldCheck,
  Wallet,
  Zap,
} from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { useStore } from '@/context/StoreContext'

export default function AboutPage() {
  const { locale } = useStore()
  const isEn = locale === 'en'

  const steps = isEn
    ? [
        {
          num: '01',
          title: 'Choose Your Plan',
          desc: 'Browse AI tools (Gemini Ultra, Claude, ChatGPT, Cursor), creative apps, or streaming plans and click Buy.',
        },
        {
          num: '02',
          title: 'Enter Email & Activation',
          desc: 'No login required. Enter your delivery email and choose whether you want a fresh private account or an upgrade on your own email.',
        },
        {
          num: '03',
          title: 'Pay via QRIS, Crypto, or Balance',
          desc: 'Complete payment using QRIS (e-wallet / mobile banking), BNB / USDT (BEP-20), or your CoreBit Balance.',
        },
        {
          num: '04',
          title: 'Instant Confirmation & Warranty',
          desc: 'Your order is verified automatically, stock is reserved immediately, and full active-period warranty applies.',
        },
      ]
    : [
        {
          num: '01',
          title: 'Pilih Paket di Katalog',
          desc: 'Pilih layanan AI (Gemini Ultra, Claude, ChatGPT, Cursor), aplikasi kreatif, atau streaming favoritmu lalu klik Beli.',
        },
        {
          num: '02',
          title: 'Isi Email & Metode Aktivasi',
          desc: 'Tidak perlu login. Masukkan email pengiriman dan pilih mau dibuatkan akun baru atau upgrade akun milikmu sendiri.',
        },
        {
          num: '03',
          title: 'Bayar via QRIS, Crypto, atau Saldo',
          desc: 'Selesaikan pembayaran lewat QRIS (e-wallet / m-banking), Crypto BNB / USDT (BEP-20), atau Saldo CoreBit.',
        },
        {
          num: '04',
          title: 'Konfirmasi Otomatis & Bergaransi',
          desc: 'Pembayaran langsung terverifikasi otomatis, stok langsung diamankan, dan dilindungi garansi penuh selama masa aktif.',
        },
      ]

  const faqs = isEn
    ? [
        {
          q: 'Are the accounts private or shared?',
          a: 'All AI and productivity plans on CoreBit are private accounts (no sharing with strangers), so your chat history and workspace stay private.',
        },
        {
          q: 'Do I need to create an account to order?',
          a: 'No. Guest checkout saves your session locally on your device so you can still view orders and use your refund balance anytime.',
        },
        {
          q: 'What happens if stock runs out after I pay?',
          a: 'Your payment is automatically credited to your CoreBit Balance so you can immediately pick another plan or reuse it on your next order.',
        },
        {
          q: 'Which payment methods are supported?',
          a: 'We accept QRIS (GoPay, OVO, DANA, ShopeePay, all mobile banking apps), Crypto on BNB Smart Chain (BNB & USDT BEP-20), and CoreBit Balance.',
        },
      ]
    : [
        {
          q: 'Apakah akunnya private atau sharing?',
          a: 'Paket AI dan produktivitas di CoreBit merupakan akun private (tidak dibagi dengan orang lain), sehingga riwayat chat dan file kerjamu tetap aman.',
        },
        {
          q: 'Apakah harus daftar / login dulu sebelum beli?',
          a: 'Tidak wajib. Checkout tamu otomatis menyimpan sesi di perangkatmu supaya riwayat pesanan dan saldo refund tetap bisa dibuka kapan saja.',
        },
        {
          q: 'Bagaimana jika stok tiba-tiba habis setelah saya bayar?',
          a: 'Dana otomatis dikembalikan ke Saldo CoreBit tanpa potongan, sehingga bisa langsung dipakai untuk membeli paket lain kapan saja.',
        },
        {
          q: 'Metode pembayaran apa saja yang tersedia?',
          a: 'Mendukung QRIS (GoPay, OVO, DANA, ShopeePay, semua mobile banking), Crypto jaringan BNB Smart Chain (BNB & USDT BEP-20), serta Saldo CoreBit.',
        },
      ]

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
              href="/"
              className="inline-flex min-h-[38px] items-center rounded-full bg-[#0F3D91] px-4 text-xs font-bold text-white hover:bg-[#092966]"
            >
              {isEn ? 'Store' : 'Belanja'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B607F] hover:text-[#0F3D91]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? 'Back to Home' : 'Kembali ke Beranda'}
        </Link>

        {/* Hero About */}
        <section className="mt-5 max-w-3xl">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#0F3D91] uppercase">
            {isEn ? 'ABOUT COREBIT' : 'TENTANG COREBIT'}
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold leading-[1.06] tracking-tight text-[#0B1E3D] uppercase sm:text-5xl">
            {isEn
              ? 'TRUSTED DIGITAL SUBSCRIPTION STOREFRONT'
              : 'STOREFRONT LANGGANAN DIGITAL TERPERCAYA'}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#4B607F] sm:text-base">
            {isEn
              ? 'CoreBit helps creators, developers, students, and professionals access premium AI tools, creative software, and entertainment subscriptions at fairer prices — with transparent checkout, instant verification, and full active-period warranty.'
              : 'CoreBit hadir membantu kreator, developer, mahasiswa, dan profesional mendapatkan akses AI premium, aplikasi kreatif, dan layanan hiburan dengan harga lebih hemat — lengkap dengan proses checkout transparan, verifikasi otomatis, dan garansi penuh selama masa aktif.'}
          </p>
        </section>

        {/* 3 Core Pillars */}
        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#0B1E3D]/12 bg-white p-5 shadow-xs">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-3.5 text-base font-bold text-[#0B1E3D] uppercase">
              {isEn ? 'Full Active Warranty' : 'Garansi Penuh'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4B607F]">
              {isEn
                ? 'Every subscription is covered for the entire active duration with fast replacement support if any issue occurs.'
                : 'Setiap langganan dilindungi garansi penuh selama masa aktif dengan dukungan penggantian cepat bila ada kendala.'}
            </p>
          </div>

          <div className="rounded-[22px] border border-[#0B1E3D]/12 bg-white p-5 shadow-xs">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-3.5 text-base font-bold text-[#0B1E3D] uppercase">
              {isEn ? 'Fast Automatic Flow' : 'Proses Cepat Otomatis'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4B607F]">
              {isEn
                ? '4-step checkout without mandatory registration. Stock is checked automatically right after payment.'
                : 'Alur checkout 4 langkah tanpa wajib daftar. Stok langsung dicek otomatis begitu pembayaran dikonfirmasi.'}
            </p>
          </div>

          <div className="rounded-[22px] border border-[#0B1E3D]/12 bg-white p-5 shadow-xs">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3FF] text-[#0F3D91]">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-3.5 text-base font-bold text-[#0B1E3D] uppercase">
              {isEn ? 'Auto Balance Refund' : 'Refund Saldo Otomatis'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4B607F]">
              {isEn
                ? 'If a plan goes out of stock, funds are automatically saved to your CoreBit Balance so nothing is ever lost.'
                : 'Jika stok kebetulan habis, dana otomatis masuk ke Saldo CoreBit dan bisa langsung dipakai belanja lagi.'}
            </p>
          </div>
        </section>

        {/* Cara Order */}
        <section id="cara-order" className="mt-10 rounded-[26px] border border-[#0B1E3D]/12 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2.5">
            <CreditCard className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0B1E3D] uppercase">
              {isEn ? 'How to Order' : 'Cara Order di CoreBit'}
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {steps.map((s) => (
              <div
                key={s.num}
                className="rounded-2xl border border-[#E6EFFA] bg-[#F7FAFF] p-4"
              >
                <span className="font-mono-num text-xs font-extrabold text-[#0F3D91]">
                  {s.num}
                </span>
                <h3 className="mt-1 text-sm font-bold text-[#0B1E3D]">{s.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4B607F]">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mt-8 rounded-[26px] border border-[#0B1E3D]/12 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 text-[#0F3D91]" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-[#0B1E3D] uppercase">
              {isEn ? 'Frequently Asked Questions' : 'Pertanyaan Umum (FAQ)'}
            </h2>
          </div>

          <div className="mt-5 divide-y divide-[#E6EFFA]">
            {faqs.map((item) => (
              <div key={item.q} className="py-4 first:pt-0 last:pb-0">
                <h3 className="flex items-start gap-2 text-sm font-bold text-[#0B1E3D]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D91]" aria-hidden="true" />
                  <span>{item.q}</span>
                </h3>
                <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#4B607F]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[26px] bg-[#0B1E3D] p-6 text-white sm:p-8">
          <div>
            <h2 className="font-display text-xl font-bold uppercase sm:text-2xl">
              {isEn ? 'Ready to explore CoreBit?' : 'Siap mulai belanja di CoreBit?'}
            </h2>
            <p className="mt-1 text-xs text-sky-100/80">
              {isEn
                ? 'Browse 25+ AI, creative, and streaming plans with instant checkout.'
                : 'Pilih dari 25+ paket AI, desain, dan hiburan dengan checkout cepat.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/balance"
              className="inline-flex min-h-[44px] items-center rounded-full border border-white/25 px-5 text-xs font-bold text-white hover:bg-white/10"
            >
              {isEn ? 'Balance & Top Up' : 'Saldo & Top Up'}
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#38BDF8] px-6 text-xs font-extrabold text-[#071A38] hover:bg-[#7DD3FC]"
            >
              {isEn ? 'Explore Catalog' : 'Jelajahi Katalog'}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
