'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ClipboardList,
  Clock,
  Coins,
  Copy,
  Download,
  ImagePlus,
  Loader2,
  Mail,
  QrCode,
  ShoppingBag,
  Trash2,
  UserCog,
  UserPlus,
  Wallet,
} from 'lucide-react'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { formatRupiah } from '@/data/subscriptions'
import { formatDurationLabel, formatPrice, IDR_PER_USD } from '@/lib/i18n'
import { MERCHANT_QRIS_NAME, type StockVerificationResponse } from '@/lib/stockStore'
import { useStore } from '@/context/StoreContext'

type CheckoutStep = 'EMAIL' | 'ACTIVATION' | 'SUMMARY' | 'PAY'
type AccountSetupMode = 'MANAGED_ACCOUNT' | 'OWN_EMAIL'
type PaymentMethod = 'QRIS' | 'CRYPTO' | 'BALANCE'
type CryptoAsset = 'BNB' | 'USDT'

const CRYPTO_WALLET = '0xbccb5034e004a1c95782ab756ddc11ac9c763e52'
const IDR_PER_BNB = 9_650_000
const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function CheckoutPage() {
  const router = useRouter()
  const {
    locale,
    cart,
    subtotal,
    discountAmount,
    grandTotal,
    promoCode,
    applyPromoCode,
    clearCart,
    applyStockSnapshot,
    walletBalance,
    creditWallet,
    debitWallet,
    user,
    recordCompletedOrder,
  } = useStore()

  const isEn = locale === 'en'

  const [step, setStep] = useState<CheckoutStep>('EMAIL')
  const [customerEmail, setCustomerEmail] = useState('')
  const [accountMode, setAccountMode] = useState<AccountSetupMode>('MANAGED_ACCOUNT')
  const [preferredNote, setPreferredNote] = useState('')
  const [useBalance, setUseBalance] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS')
  const [cryptoAsset, setCryptoAsset] = useState<CryptoAsset>('BNB')
  const [txHash, setTxHash] = useState('')

  const [couponInput, setCouponInput] = useState('')
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null)

  const [orderRef, setOrderRef] = useState('')
  const [checkingPayment, setCheckingPayment] = useState(false)
  const [qrisUploadReady, setQrisUploadReady] = useState(false)
  const [proofToast, setProofToast] = useState('')

  const [proofFile, setProofFile] = useState<File | null>(null)
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null)
  const [isDraggingProof, setIsDraggingProof] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [copiedKey, setCopiedKey] = useState<'nominal' | 'addr' | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user?.email && !customerEmail) {
      setCustomerEmail(user.email)
    }
  }, [user, customerEmail])

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl)
    }
  }, [proofPreviewUrl])

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
  const balanceApplied = useBalance ? Math.min(walletBalance, grandTotal) : 0
  const payableAmount = Math.max(0, grandTotal - balanceApplied)
  const isFullBalanceCovered = useBalance && payableAmount === 0 && grandTotal > 0

  const bnbAmount = (payableAmount / IDR_PER_BNB).toFixed(4)
  const usdtAmount = (payableAmount / IDR_PER_USD).toFixed(2)
  const isTxHashValid = txHash.trim().length >= 10

  const clearProofSelection = () => {
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl)
    setProofFile(null)
    setProofPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSelectProofFile = (file: File | null | undefined) => {
    if (!file) return
    if (!ALLOWED_PROOF_TYPES.includes(file.type.toLowerCase())) {
      setErrorMsg(
        isEn ? 'File must be JPG, PNG, or WEBP.' : 'Format file harus JPG, PNG, atau WEBP.',
      )
      return
    }
    if (file.size > MAX_PROOF_SIZE_BYTES) {
      setErrorMsg(
        isEn ? 'Max file size is 5 MB.' : 'Ukuran gambar bukti pembayaran maksimal 5 MB.',
      )
      return
    }
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl)
    setErrorMsg('')
    setProofFile(file)
    setProofPreviewUrl(URL.createObjectURL(file))
  }

  const handleCopy = async (text: string, key: 'nominal' | 'addr') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(null), 1800)
    } catch {
      // Ignore clipboard failure
    }
  }

  const handleCheckQrisPayment = () => {
    if (checkingPayment) return
    setCheckingPayment(true)
    setErrorMsg('')
    window.setTimeout(() => {
      setCheckingPayment(false)
      setQrisUploadReady(true)
      setProofToast(
        isEn
          ? 'Upload your payment receipt below to continue.'
          : 'Unggah bukti transaksi kamu di bawah.',
      )
      window.setTimeout(() => setProofToast(''), 4000)
    }, 2400)
  }

  const handleGoToPay = () => {
    const ref = orderRef || `CB-${Date.now().toString().slice(-6)}`
    setOrderRef(ref)
    setErrorMsg('')
    if (isFullBalanceCovered) {
      setPaymentMethod('BALANCE')
    } else if (paymentMethod === 'BALANCE') {
      setPaymentMethod('QRIS')
    }
    setStep('PAY')
  }

  const canConfirmPayment = isFullBalanceCovered
    ? true
    : paymentMethod === 'QRIS'
      ? Boolean(proofFile)
      : isTxHashValid || Boolean(proofFile)

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    if (cart.length === 0) {
      setErrorMsg(isEn ? 'Your cart is empty.' : 'Keranjang masih kosong.')
      return
    }

    const activeMethod: PaymentMethod = isFullBalanceCovered ? 'BALANCE' : paymentMethod
    if (activeMethod === 'QRIS' && !proofFile) {
      setQrisUploadReady(true)
      setErrorMsg(
        isEn
          ? 'Please upload your payment receipt to continue.'
          : 'Unggah bukti transaksi untuk lanjut.',
      )
      return
    }
    if (activeMethod === 'CRYPTO' && !isTxHashValid && !proofFile) {
      setErrorMsg(
        isEn
          ? 'Enter a valid Tx Hash to continue.'
          : 'Masukkan Tx Hash yang valid untuk lanjut.',
      )
      return
    }

    setSubmitting(true)
    setErrorMsg('')

    const activeRef = orderRef || `CB-${Date.now().toString().slice(-6)}`
    const itemsPayload = cart.map((item) => ({
      productId: item.productId,
      name: item.name,
      durationLabel: item.durationLabel,
      quantity: item.quantity,
    }))

    const formData = new FormData()
    formData.append('orderRef', activeRef)
    formData.append('paymentMethod', activeMethod)
    formData.append('cryptoNetwork', cryptoAsset === 'BNB' ? 'BNB-BEP20' : 'USDT-BEP20')
    formData.append(
      'customerName',
      user?.name || customerEmail.trim().split('@')[0] || 'Pembeli',
    )
    formData.append('customerEmail', customerEmail.trim())
    formData.append('customerWhatsapp', '-')
    formData.append('accountMode', accountMode)
    if (preferredNote.trim()) formData.append('preferredNote', preferredNote.trim())
    formData.append('totalAmount', String(grandTotal))
    if (activeMethod === 'CRYPTO' && txHash.trim()) {
      formData.append('referenceNote', txHash.trim())
    }
    formData.append('items', JSON.stringify(itemsPayload))
    if (proofFile) {
      formData.append('proofFile', proofFile)
    }

    try {
      const res = await fetch('/api/checkout/verify-stock', {
        method: 'POST',
        body: formData,
      })
      const json = (await res.json()) as {
        orderRef?: string
        status?: 'APPROVED' | 'REJECTED_TO_BALANCE'
        stockResult?: StockVerificationResponse
        failureReason?: string
        error?: string
      }

      if (!res.ok) {
        setErrorMsg(json.error || 'Gagal memproses pembayaran. Coba lagi.')
        setSubmitting(false)
        return
      }

      if (json.stockResult?.updatedStock) {
        applyStockSnapshot(json.stockResult.updatedStock)
      }

      const finalStatus: 'APPROVED' | 'REJECTED_TO_BALANCE' =
        json.status === 'REJECTED_TO_BALANCE' ||
        json.stockResult?.overallStatus === 'OUT_OF_STOCK'
          ? 'REJECTED_TO_BALANCE'
          : 'APPROVED'

      if (finalStatus === 'REJECTED_TO_BALANCE') {
        const reason =
          json.failureReason ||
          json.stockResult?.failureReason ||
          'Stok habis — dana otomatis dikembalikan ke Saldo CoreBit.'
        if (activeMethod !== 'BALANCE') {
          creditWallet({
            orderRef: activeRef,
            amount: payableAmount,
            reason,
          })
        }
        recordCompletedOrder({
          orderRef: activeRef,
          status: 'REJECTED_TO_BALANCE',
          customerEmail: customerEmail.trim(),
          accountMode,
          paymentMethod: activeMethod,
          totalAmount: grandTotal,
          items: itemsPayload,
          note: reason,
          createdAt: new Date().toISOString(),
        })
      } else {
        if (balanceApplied > 0) {
          debitWallet({
            orderRef: activeRef,
            amount: balanceApplied,
            reason: isEn
              ? `Payment for order #${activeRef}`
              : `Pembayaran pesanan #${activeRef}`,
          })
        }
        recordCompletedOrder({
          orderRef: activeRef,
          status: 'APPROVED',
          customerEmail: customerEmail.trim(),
          accountMode,
          paymentMethod: activeMethod,
          totalAmount: grandTotal,
          items: itemsPayload.map((it) => {
            const matched = json.stockResult?.items.find(
              (r) => r.productId === it.productId && r.durationLabel === it.durationLabel,
            )
            return {
              ...it,
              ...(matched?.slotCodes?.length ? { slotCodes: matched.slotCodes } : {}),
            }
          }),
          createdAt: new Date().toISOString(),
        })
      }

      clearCart()
      router.replace(`/orders/${encodeURIComponent(activeRef)}?justPaid=1`)
    } catch {
      setErrorMsg(
        isEn
          ? 'Network error while verifying payment. Please try again.'
          : 'Terjadi kendala jaringan saat memproses pembayaran. Coba lagi.',
      )
      setSubmitting(false)
    }
  }

  const currentStepNum =
    step === 'EMAIL' ? 1 : step === 'ACTIVATION' ? 2 : step === 'SUMMARY' ? 3 : 4
  const steps = [
    { num: 1, label: 'Email' },
    { num: 2, label: isEn ? 'Activation' : 'Aktivasi' },
    { num: 3, label: isEn ? 'Summary' : 'Ringkasan' },
    { num: 4, label: isEn ? 'Pay' : 'Bayar' },
  ]

  return (
    <div className="min-h-screen bg-[#F2F6FC] text-[#0B1E3D]">
      {/* Minimal Clean Top Header */}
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
              className="inline-flex min-h-[38px] items-center rounded-full border border-[#0B1E3D]/20 bg-white px-4 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
            >
              {isEn ? 'Store' : 'Toko'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Editorial Heading */}
        <div>
          <p className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#4B607F] uppercase">
            <svg
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5 shrink-0 text-[#0F3D91]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" />
            </svg>
            {isEn ? 'COMPLETE ORDER' : 'SELESAIKAN PESANAN'}
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-4xl">
            CHECKOUT
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="mt-8 rounded-[24px] border border-[#0B1E3D]/15 bg-white p-10 text-center shadow-xs">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2F6FC] text-[#0F3D91]">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="font-display mt-4 text-lg font-bold text-[#0B1E3D]">
              {isEn ? 'Your cart is empty' : 'Keranjang belanja masih kosong'}
            </h2>
            <p className="mt-1 text-xs text-[#526D91]">
              {isEn
                ? 'Choose a product from the catalog first to proceed with checkout.'
                : 'Pilih produk di katalog terlebih dahulu untuk lanjut ke checkout.'}
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0F3D91] px-6 text-xs font-bold text-white hover:bg-[#092966]"
            >
              {isEn ? 'Browse Catalog' : 'Jelajahi Katalog'}
              <ArrowUpRight className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            {/* 4-Step Horizontal Stepper */}
            <div className="mx-auto my-7 flex max-w-lg items-start justify-between px-1">
              {steps.map((s, idx) => {
                const done = currentStepNum > s.num
                const active = currentStepNum === s.num
                return (
                  <React.Fragment key={s.num}>
                    <div className="flex flex-col items-center">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold transition-all ${
                          done
                            ? 'bg-[#0B1E3D] text-[#38BDF8]'
                            : active
                              ? 'border-2 border-[#0F3D91] bg-white text-[#0F3D91] ring-4 ring-[#0F3D91]/15'
                              : 'border border-[#CFE0F5] bg-white text-[#7D90AC]'
                        }`}
                      >
                        {done ? <Check className="h-4 w-4" aria-hidden="true" /> : s.num}
                      </span>
                      <span
                        className={`mt-1.5 text-[11px] ${
                          active
                            ? 'font-bold text-[#0B1E3D]'
                            : done
                              ? 'font-semibold text-[#0B1E3D]'
                              : 'font-medium text-[#7D90AC]'
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                    {idx < steps.length - 1 && (
                      <div
                        className={`mt-4.5 mx-1.5 h-[1.5px] flex-1 transition-colors ${
                          currentStepNum > s.num ? 'bg-[#0B1E3D]' : 'bg-[#D5E2F4]'
                        }`}
                      />
                    )}
                  </React.Fragment>
                )
              })}
            </div>

            {/* STEP 1: EMAIL */}
            {step === 'EMAIL' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!isEmailValid) return
                  setStep('ACTIVATION')
                }}
                className="space-y-5"
              >
                <div className="rounded-[24px] border border-[#0B1E3D]/20 bg-white p-6 shadow-xs sm:p-7">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <Mail className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B1E3D] uppercase">
                        {isEn ? 'DELIVERY EMAIL' : 'EMAIL PENGIRIMAN'}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'All accounts, backup codes, 2FA codes, and access links are sent to this email. Make sure it is valid & active.'
                          : 'Semua akun, kode cadangan, kode 2FA, dan link akses dikirim ke email ini. Pastikan valid & aktif.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <label htmlFor="co-email" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                      {isEn ? 'Email address' : 'Alamat email'}
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D90AC]"
                        aria-hidden="true"
                      />
                      <input
                        id="co-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="kamu@email.com"
                        className="min-h-[46px] w-full rounded-xl border border-[#0B1E3D]/25 bg-white pl-10 pr-4 text-sm text-[#0B1E3D] placeholder:text-[#8CA0BC] focus:border-[#0F3D91] focus:outline-none focus:ring-2 focus:ring-[#0F3D91]/15"
                      />
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#526D91]">
                      {isEn
                        ? 'No login required. A secure guest session is saved on this device so orders and refund balance stay accessible.'
                        : 'Tidak perlu login. Sesi tamu aman akan disimpan di perangkat ini supaya pesanan dan saldo refund tetap bisa dibuka.'}
                    </p>
                  </div>

                  <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="text-xs">
                      <p className="font-bold text-[#0B1E3D]">
                        {isEn ? 'Instant automatic processing' : 'Proses instan otomatis'}
                      </p>
                      <p className="mt-0.5 text-[#526D91]">
                        {isEn
                          ? 'Your order is confirmed directly right after payment without waiting for manual admin review.'
                          : 'Pesanan langsung terkonfirmasi otomatis setelah pembayaran tanpa perlu menunggu verifikasi admin.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <Link
                    href="/"
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Store' : 'Beranda'}
                  </Link>
                  <button
                    type="submit"
                    disabled={!isEmailValid}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-all hover:bg-[#092966] disabled:cursor-not-allowed disabled:bg-[#0F3D91]/45"
                  >
                    <span>{isEn ? 'Continue' : 'Lanjut'}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>

                {!isEmailValid && (
                  <p className="text-center text-[11px] text-[#526D91]">
                    {isEn
                      ? 'Enter a valid delivery email to continue.'
                      : 'Isi email pengiriman yang valid untuk lanjut.'}
                  </p>
                )}
              </form>
            )}

            {/* STEP 2: AKTIVASI */}
            {step === 'ACTIVATION' && (
              <div className="space-y-5">
                <div className="rounded-[24px] border border-[#0B1E3D]/20 bg-white p-6 shadow-xs sm:p-7">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <UserCog className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B1E3D] uppercase">
                        {isEn ? 'ACTIVATION METHOD' : 'METODE AKTIVASI'}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'Choose a new account from us, or use your own account for direct upgrade.'
                          : 'Pilih akun baru dari kami, atau pakai akun milikmu sendiri untuk di-upgrade.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setAccountMode('MANAGED_ACCOUNT')}
                      className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                        accountMode === 'MANAGED_ACCOUNT'
                          ? 'border-[#0F3D91] bg-[#F4F8FF] ring-2 ring-[#0F3D91]/15'
                          : 'border-[#DCE8F8] bg-white hover:border-[#0F3D91]/40'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          accountMode === 'MANAGED_ACCOUNT'
                            ? 'bg-[#0F3D91] text-white'
                            : 'border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]'
                        }`}
                      >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="mt-3 text-sm font-bold text-[#0B1E3D]">
                        {isEn ? 'Create a new account' : 'Buatkan akun baru'}
                      </span>
                      <span className="mt-1 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'We prepare a new account & send it to your email.'
                          : 'Kami siapkan akun baru & kirim ke email kamu.'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccountMode('OWN_EMAIL')}
                      className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                        accountMode === 'OWN_EMAIL'
                          ? 'border-[#0F3D91] bg-[#F4F8FF] ring-2 ring-[#0F3D91]/15'
                          : 'border-[#DCE8F8] bg-white hover:border-[#0F3D91]/40'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          accountMode === 'OWN_EMAIL'
                            ? 'bg-[#0F3D91] text-white'
                            : 'border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]'
                        }`}
                      >
                        <UserCog className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="mt-3 text-sm font-bold text-[#0B1E3D]">
                        {isEn ? 'Use my own account' : 'Pakai akun saya sendiri'}
                      </span>
                      <span className="mt-1 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'Send your account details for direct upgrade.'
                          : 'Kirim data akunmu untuk di-upgrade langsung.'}
                      </span>
                    </button>
                  </div>

                  {accountMode === 'OWN_EMAIL' && (
                    <div className="mt-4">
                      <label htmlFor="co-own-note" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                        {isEn
                          ? 'Account email / notes (optional)'
                          : 'Email akun yang di-upgrade / catatan (opsional)'}
                      </label>
                      <input
                        id="co-own-note"
                        type="text"
                        value={preferredNote}
                        onChange={(e) => setPreferredNote(e.target.value)}
                        placeholder={`Kosongkan jika sama dengan ${customerEmail}`}
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#FAFCFF] px-3.5 text-xs text-[#0B1E3D] focus:border-[#0F3D91] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('EMAIL')}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('SUMMARY')}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white hover:bg-[#092966]"
                  >
                    <span>{isEn ? 'Continue' : 'Lanjut'}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: RINGKASAN */}
            {step === 'SUMMARY' && (
              <div className="space-y-5">
                <div className="rounded-[24px] border border-[#0B1E3D]/20 bg-white p-6 shadow-xs sm:p-7">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <ClipboardList className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B1E3D] uppercase">
                        {isEn ? 'SUMMARY & TOTAL' : 'RINGKASAN & TOTAL'}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#4B607F]">
                        {isEn
                          ? 'Check your order details, then continue to payment.'
                          : 'Periksa pesananmu, lalu konfirmasi pembayaran.'}
                      </p>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="mt-5 space-y-2.5 border-b border-[#E6EFFA] pb-4">
                    {cart.map((item) => (
                      <div
                        key={`${item.productId}-${item.durationLabel}`}
                        className="flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#0B1E3D]">{item.name}</p>
                          <p className="text-xs text-[#526D91]">
                            {formatDurationLabel(item.durationLabel, locale)} · {item.quantity}×
                          </p>
                        </div>
                        <p className="font-mono-num shrink-0 text-sm font-bold text-[#0B1E3D]">
                          {formatPrice(item.unitPrice * item.quantity, locale)}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* 3 Info Pills */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6EFFA] bg-[#F7FAFF] px-3.5 py-2.5 text-xs">
                      <span className="inline-flex items-center gap-2 text-[#526D91]">
                        <Mail className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                        {isEn ? 'Delivery email' : 'Email pengiriman'}
                      </span>
                      <span className="truncate font-semibold text-[#0B1E3D]">{customerEmail}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6EFFA] bg-[#F7FAFF] px-3.5 py-2.5 text-xs">
                      <span className="inline-flex items-center gap-2 text-[#526D91]">
                        <UserCog className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                        {isEn ? 'Activation' : 'Aktivasi'}
                      </span>
                      <span className="font-semibold text-[#0B1E3D]">
                        {accountMode === 'MANAGED_ACCOUNT'
                          ? isEn
                            ? 'New account'
                            : 'Akun baru'
                          : isEn
                            ? 'Own account'
                            : 'Akun sendiri'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E6EFFA] bg-[#F7FAFF] px-3.5 py-2.5 text-xs">
                      <span className="inline-flex items-center gap-2 text-[#526D91]">
                        <QrCode className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                        {isEn ? 'Payment' : 'Pembayaran'}
                      </span>
                      <span className="font-semibold text-[#0B1E3D]">
                        {isFullBalanceCovered
                          ? isEn
                            ? 'CoreBit Balance'
                            : 'Saldo CoreBit'
                          : paymentMethod === 'CRYPTO'
                            ? 'Crypto (BNB / USDT)'
                            : 'QRIS / E-Wallet / M-Banking'}
                      </span>
                    </div>
                  </div>

                  {/* Use Balance Toggle (matches onetoolsai.xyz "Pakai Saldo") */}
                  {walletBalance > 0 && (
                    <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#C5DCF7] bg-[#EFF6FF] px-4 py-3 text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-[#0B1E3D]">
                        <input
                          type="checkbox"
                          checked={useBalance}
                          onChange={(e) => setUseBalance(e.target.checked)}
                          className="h-4 w-4 accent-[#0F3D91]"
                        />
                        <Wallet className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                        <span>
                          {isEn ? 'Use Balance' : 'Pakai Saldo'} ({formatPrice(walletBalance, locale)})
                        </span>
                      </span>
                      {balanceApplied > 0 && (
                        <span className="font-mono-num font-bold text-[#0F3D91]">
                          -{formatPrice(balanceApplied, locale)}
                        </span>
                      )}
                    </label>
                  )}

                  {/* Coupon */}
                  <div className="mt-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder={isEn ? 'Coupon code' : 'Kode kupon'}
                        className="min-h-[42px] flex-1 rounded-xl border border-[#0B1E3D]/25 bg-white px-3.5 text-xs text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setCouponFeedback(applyPromoCode(couponInput))}
                        className="min-h-[42px] rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                      >
                        {isEn ? 'Apply' : 'Pakai'}
                      </button>
                    </div>
                    {couponFeedback ? (
                      <p
                        className={`mt-1.5 text-[11px] font-semibold ${
                          couponFeedback.ok ? 'text-[#0F3D91]' : 'text-red-600'
                        }`}
                      >
                        {couponFeedback.message}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-[#7D90AC]">
                        {isEn ? 'Enter a coupon code if you have one' : 'Masukkan kode kupon jika punya'}
                      </p>
                    )}
                  </div>

                  {/* Totals */}
                  <div className="mt-4 space-y-2 border-t border-[#E6EFFA] pt-4 text-xs">
                    <div className="flex items-center justify-between text-[#526D91]">
                      <span>Subtotal</span>
                      <span className="font-mono-num font-semibold text-[#0B1E3D]">
                        {formatPrice(subtotal, locale)}
                      </span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex items-center justify-between text-[#0F3D91]">
                        <span>{isEn ? `Discount (${promoCode})` : `Diskon (${promoCode})`}</span>
                        <span className="font-mono-num font-semibold">
                          -{formatPrice(discountAmount, locale)}
                        </span>
                      </div>
                    )}
                    {balanceApplied > 0 && (
                      <div className="flex items-center justify-between text-[#0F3D91]">
                        <span>{isEn ? 'Balance applied' : 'Potongan saldo'}</span>
                        <span className="font-mono-num font-semibold">
                          -{formatPrice(balanceApplied, locale)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[#526D91]">
                      <span>{isEn ? 'Service fee' : 'Biaya layanan'}</span>
                      <span className="font-semibold text-[#0F3D91]">
                        {isEn ? 'Free' : 'Gratis'}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between border-t border-[#E6EFFA] pt-3">
                      <span className="text-sm font-bold text-[#0B1E3D]">
                        {isEn ? 'Total Payment' : 'Total Belanja'}
                      </span>
                      <span className="font-display font-mono-num text-xl font-bold text-[#0B1E3D] sm:text-2xl">
                        {formatPrice(payableAmount, locale)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('ACTIVATION')}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToPay}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white hover:bg-[#092966]"
                  >
                    <span>{isEn ? 'Continue' : 'Lanjut'}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: BAYAR */}
            {step === 'PAY' && (
              <form onSubmit={(e) => void handleConfirmPayment(e)} className="space-y-5">
                <div className="rounded-[24px] border border-[#0B1E3D]/20 bg-white p-6 shadow-xs sm:p-7">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <QrCode className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B1E3D] uppercase">
                        {isEn ? 'PAYMENT' : 'PEMBAYARAN'}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#4B607F]">
                        {isEn
                          ? 'Choose a payment method, then attach your receipt or Tx Hash.'
                          : 'Pilih metode pembayaran, lalu lampirkan bukti / Tx Hash.'}
                      </p>
                    </div>
                  </div>

                  {isFullBalanceCovered ? (
                    <div className="mt-5 rounded-2xl border border-[#C5DCF7] bg-[#F4F8FF] p-5 text-center">
                      <p className="text-xs font-semibold text-[#526D91]">
                        {isEn ? 'Paid in full via CoreBit Balance' : 'Dibayar penuh menggunakan Saldo CoreBit'}
                      </p>
                      <p className="font-display font-mono-num mt-1 text-2xl font-bold text-[#0F3D91]">
                        {formatPrice(grandTotal, locale)}
                      </p>
                      <p className="mt-1 text-xs text-[#526D91]">
                        {isEn
                          ? 'Click Confirm Payment below to complete your order immediately.'
                          : 'Klik Konfirmasi Pembayaran di bawah untuk menyelesaikan pesanan langsung.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* 2-Tab Method Switcher */}
                      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentMethod('QRIS')
                            setErrorMsg('')
                          }}
                          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${
                            paymentMethod === 'QRIS'
                              ? 'border-[#0B1E3D] bg-[#F4F8FF] text-[#0B1E3D]'
                              : 'border-[#DCE8F8] bg-white text-[#526D91] hover:border-[#0B1E3D]/40'
                          }`}
                        >
                          <QrCode className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                          <span>QRIS / E-Wallet / M-Banking</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentMethod('CRYPTO')
                            setErrorMsg('')
                          }}
                          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${
                            paymentMethod === 'CRYPTO'
                              ? 'border-[#0B1E3D] bg-[#F4F8FF] text-[#0B1E3D]'
                              : 'border-[#DCE8F8] bg-white text-[#526D91] hover:border-[#0B1E3D]/40'
                          }`}
                        >
                          <Coins className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                          <span>Crypto (BNB / USDT)</span>
                        </button>
                      </div>

                      {/* QRIS PANEL */}
                      {paymentMethod === 'QRIS' && (
                        <div className="mt-4">
                          <p className="mb-3 text-xs text-[#526D91]">
                            {isEn
                              ? 'Scan via e-wallet or mobile banking, then upload your receipt.'
                              : 'Scan kode lewat e-wallet / m-banking, lalu unggah bukti transaksi.'}
                          </p>

                          <div className="rounded-2xl border border-[#0B1E3D]/15 bg-[#F7FAFF] p-5 text-center">
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              <span className="font-display text-xs font-bold tracking-wide text-[#0B1E3D] uppercase">
                                {MERCHANT_QRIS_NAME}
                              </span>
                              <span className="rounded-full border border-[#0B1E3D]/20 bg-[#7DD3FC] px-2.5 py-0.5 text-[10px] font-extrabold text-[#071A38] uppercase">
                                QRIS ALL PAYMENT
                              </span>
                            </div>

                            <div className="mt-4 inline-block rounded-2xl border border-[#DCE8F8] bg-white p-3 shadow-xs">
                              <div className="h-48 w-48 overflow-hidden rounded-xl sm:h-52 sm:w-52">
                                <img
                                  src="/images/qris-corebit.jpg"
                                  alt={`QRIS ${MERCHANT_QRIS_NAME}`}
                                  width={208}
                                  height={208}
                                  className="h-full w-full scale-[1.03] object-contain"
                                />
                              </div>
                            </div>

                            <p className="mt-3 text-[11px] font-medium text-[#526D91]">
                              {isEn ? 'Total payment (QRIS · IDR)' : 'Total bayar (QRIS · IDR)'}
                            </p>
                            <p className="font-display font-mono-num mt-0.5 text-xl font-bold text-[#0B1E3D]">
                              {formatRupiah(payableAmount)}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#7D90AC]">Ref #{orderRef}</p>

                            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleCopy(String(payableAmount), 'nominal')}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#C5DCF7] bg-white px-3.5 text-[11px] font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                              >
                                {copiedKey === 'nominal' ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {copiedKey === 'nominal' ? 'Tersalin' : 'Salin Nominal'}
                              </button>
                              <a
                                href="/images/qris-corebit.jpg"
                                download="QRIS-CoreBit-Store.jpg"
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#C5DCF7] bg-white px-3.5 text-[11px] font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                              >
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                Simpan QR
                              </a>
                            </div>
                          </div>

                          {/* Step 4A: Cek Pembayaran -> Mengecek pembayaran... -> Unggah bukti */}
                          {!qrisUploadReady && !proofFile ? (
                            <div className="mt-4 text-center">
                              <button
                                type="button"
                                disabled={checkingPayment}
                                onClick={handleCheckQrisPayment}
                                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0F3D91] px-6 text-xs font-bold text-white transition-colors hover:bg-[#092966] disabled:opacity-75"
                              >
                                {checkingPayment ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    {isEn ? 'Checking payment...' : 'Mengecek pembayaran…'}
                                  </>
                                ) : (
                                  <>
                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                    {isEn ? 'Check Payment' : 'Cek Pembayaran'}
                                  </>
                                )}
                              </button>
                              <p className="mt-1.5 text-[11px] text-[#526D91]">
                                {isEn
                                  ? 'After scanning QRIS, click Check Payment to prepare receipt upload.'
                                  : 'Setelah scan QRIS, lanjutkan untuk menyiapkan unggahan bukti.'}
                              </p>
                            </div>
                          ) : (
                            <div className="mt-4">
                              {proofToast && (
                                <div className="mb-3 rounded-xl bg-[#0B1E3D] px-3.5 py-2.5 text-center text-xs font-semibold text-[#7DD3FC]">
                                  {proofToast}
                                </div>
                              )}
                              <input
                                ref={fileInputRef}
                                id="co-proof-input"
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={(e) => handleSelectProofFile(e.target.files?.[0])}
                                className="sr-only"
                              />
                              {!proofFile ? (
                                <label
                                  htmlFor="co-proof-input"
                                  onDragOver={(e) => {
                                    e.preventDefault()
                                    setIsDraggingProof(true)
                                  }}
                                  onDragLeave={() => setIsDraggingProof(false)}
                                  onDrop={(e) => {
                                    e.preventDefault()
                                    setIsDraggingProof(false)
                                    handleSelectProofFile(e.dataTransfer.files?.[0])
                                  }}
                                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                                    isDraggingProof
                                      ? 'border-[#0F3D91] bg-[#E8F3FF]'
                                      : 'border-[#C5DCF7] bg-[#F8FBFF] hover:border-[#0F3D91]'
                                  }`}
                                >
                                  <ImagePlus className="h-6 w-6 text-[#0F3D91]" aria-hidden="true" />
                                  <span className="mt-2 text-xs font-bold text-[#0B1E3D]">
                                    {isEn ? 'Upload payment receipt' : 'Unggah bukti transaksi'}
                                  </span>
                                  <span className="mt-0.5 text-[11px] text-[#526D91]">
                                    JPG / PNG, maks 5MB
                                  </span>
                                </label>
                              ) : (
                                <div className="flex items-center gap-3 rounded-2xl border border-[#7DD3FC] bg-[#F0F9FF] p-3">
                                  {proofPreviewUrl && (
                                    <img
                                      src={proofPreviewUrl}
                                      alt="Preview bukti"
                                      className="h-14 w-14 shrink-0 rounded-xl border border-[#DCE8F8] object-cover"
                                    />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-bold text-[#0B1E3D]">
                                      {proofFile.name}
                                    </p>
                                    <p className="text-[11px] text-[#0369A1]">
                                      {formatFileSize(proofFile.size)} · Siap dikonfirmasi
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={clearProofSelection}
                                    aria-label="Hapus bukti"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#4B607F] hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* CRYPTO PANEL (BNB / USDT on BNB + Tx Hash) */}
                      {paymentMethod === 'CRYPTO' && (
                        <div className="mt-4 space-y-4">
                          <p className="text-xs text-[#526D91]">
                            {isEn
                              ? 'BNB Smart Chain (BEP-20). Make sure to send on the correct network.'
                              : 'Jaringan BNB Smart Chain (BEP-20). Pastikan kirim di jaringan yang benar.'}
                          </p>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setCryptoAsset('BNB')}
                              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-colors ${
                                cryptoAsset === 'BNB'
                                  ? 'border-[#0B1E3D] bg-[#0B1E3D] text-white'
                                  : 'border-[#DCE8F8] bg-white text-[#4B607F] hover:border-[#0B1E3D]/40'
                              }`}
                            >
                              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                              BNB
                            </button>
                            <button
                              type="button"
                              onClick={() => setCryptoAsset('USDT')}
                              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-colors ${
                                cryptoAsset === 'USDT'
                                  ? 'border-[#0B1E3D] bg-[#0B1E3D] text-white'
                                  : 'border-[#DCE8F8] bg-white text-[#4B607F] hover:border-[#0B1E3D]/40'
                              }`}
                            >
                              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                              USDT (on BNB)
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#DCE8F8] bg-[#F7FAFF] px-4 py-3.5">
                            <div>
                              <p className="text-[11px] text-[#526D91]">
                                {isEn ? 'Send exact amount' : 'Kirim tepat'}
                              </p>
                              <p className="font-display font-mono-num text-xl font-bold text-[#0B1E3D]">
                                {cryptoAsset === 'BNB' ? `${bnbAmount} BNB` : `${usdtAmount} USDT`}
                              </p>
                              <p className="text-[11px] text-[#7D90AC]">
                                ≈ {formatRupiah(payableAmount)} · estimasi kurs
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopy(
                                  cryptoAsset === 'BNB' ? bnbAmount : usdtAmount,
                                  'nominal',
                                )
                              }
                              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-[#0B1E3D]/25 bg-white px-3.5 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                            >
                              {copiedKey === 'nominal' ? (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {copiedKey === 'nominal' ? 'Tersalin' : 'Salin'}
                            </button>
                          </div>

                          <div>
                            <p className="mb-1.5 text-xs font-medium text-[#526D91]">
                              {isEn ? `Wallet address (${cryptoAsset})` : `Alamat wallet (${cryptoAsset})`}
                            </p>
                            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#DCE8F8] bg-[#F7FAFF] px-4 py-3">
                              <span className="font-mono-num break-all text-xs font-bold text-[#0B1E3D]">
                                {CRYPTO_WALLET}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopy(CRYPTO_WALLET, 'addr')}
                                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border border-[#0B1E3D]/25 bg-white px-3 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                              >
                                {copiedKey === 'addr' ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                {copiedKey === 'addr' ? 'Tersalin' : 'Salin'}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label htmlFor="co-tx-hash" className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]">
                              Transaction Hash (Tx Hash)
                            </label>
                            <input
                              id="co-tx-hash"
                              type="text"
                              value={txHash}
                              onChange={(e) => {
                                setTxHash(e.target.value)
                                if (errorMsg) setErrorMsg('')
                              }}
                              placeholder="0x... tempel hash transaksi di sini"
                              className="font-mono-num min-h-[46px] w-full rounded-xl border border-[#0B1E3D]/25 bg-white px-3.5 text-xs text-[#0B1E3D] focus:border-[#0F3D91] focus:outline-none"
                            />
                            <p className="mt-1.5 text-[11px] text-[#526D91]">
                              {isEn
                                ? 'After transfer, copy the Tx Hash from your wallet/explorer and paste it above.'
                                : 'Setelah transfer, salin Tx Hash dari wallet/explorer lalu tempel di atas untuk verifikasi.'}
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {errorMsg && (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-center text-xs font-semibold text-red-700">
                    {errorMsg}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('SUMMARY')}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="submit"
                    disabled={!canConfirmPayment || submitting}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-all hover:bg-[#092966] disabled:cursor-not-allowed disabled:bg-[#0F3D91]/45"
                  >
                    <span>
                      {submitting
                        ? isEn
                          ? 'Processing...'
                          : 'Memproses...'
                        : isEn
                          ? 'Confirm Payment'
                          : 'Konfirmasi Pembayaran'}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                </div>

                {!canConfirmPayment && (
                  <p className="text-center text-[11px] text-[#526D91]">
                    {paymentMethod === 'CRYPTO'
                      ? isEn
                        ? 'Enter a valid Tx Hash to continue.'
                        : 'Masukkan Tx Hash yang valid untuk lanjut.'
                      : isEn
                        ? 'Upload your payment receipt to continue.'
                        : 'Unggah bukti transaksi untuk lanjut.'}
                  </p>
                )}
              </form>
            )}
          </>
        )}
      </main>
    </div>
  )
}
