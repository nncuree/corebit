'use client'

import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  FileCheck2,
  ImagePlus,
  Loader2,
  Mail,
  PackageCheck,
  QrCode,
  Trash2,
  Upload,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react'
import { formatRupiah } from '@/data/subscriptions'
import { useStore } from '@/context/StoreContext'
import {
  MERCHANT_QRIS_NAME,
  type StockVerificationResponse,
} from '@/lib/stockStore'

type AccountSetupMode = 'OWN_EMAIL' | 'MANAGED_ACCOUNT'
type PaymentMethod = 'QRIS' | 'CRYPTO' | 'BALANCE'
type CryptoNetwork = 'TRC20' | 'BEP20' | 'BASE'
type CheckoutStage =
  | 'FORM'
  | 'PAY'
  | 'UPLOAD_PROOF'
  | 'CHECKING_STOCK'
  | 'SUCCESS'
  | 'FAILED_TO_WALLET'

const IDR_PER_USDT = 16000
const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const CRYPTO_NETWORKS: Record<
  CryptoNetwork,
  { label: string; chain: string; address: string; feeNote: string }
> = {
  TRC20: {
    label: 'USDT (TRC-20)',
    chain: 'TRON Network',
    address: 'TCoreBitDemoAddr9xKp7mN2vQ8rL4sW1z',
    feeNote: 'Konfirmasi cepat (~1-3 menit)',
  },
  BEP20: {
    label: 'USDT (BEP-20)',
    chain: 'BNB Smart Chain',
    address: '0x71C9CoreBitDemoBEP20Wallet0048A9f2',
    feeNote: 'Biaya gas rendah (~30 detik)',
  },
  BASE: {
    label: 'USDC (Base)',
    chain: 'Base Mainnet',
    address: '0x94A2CoreBitDemoBaseUSDC0091E3c7',
    feeNote: 'Instant settlement (~15 detik)',
  },
}

export const CheckoutModal: React.FC = () => {
  const {
    cart,
    grandTotal,
    discountAmount,
    promoCode,
    checkoutOpen,
    setCheckoutOpen,
    clearCart,
    applyStockSnapshot,
    walletBalance,
    creditWallet,
    debitWallet,
    setWalletModalOpen,
  } = useStore()

  const [accountMode, setAccountMode] = useState<AccountSetupMode>('OWN_EMAIL')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerWhatsapp, setCustomerWhatsapp] = useState('')
  const [preferredNote, setPreferredNote] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS')
  const [cryptoNetwork, setCryptoNetwork] = useState<CryptoNetwork>('TRC20')

  const [formError, setFormError] = useState('')
  const [stockCheckError, setStockCheckError] = useState('')
  const [stage, setStage] = useState<CheckoutStage>('FORM')
  const [checkStep, setCheckStep] = useState<1 | 2 | 3 | 4>(1)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [orderRef, setOrderRef] = useState('')
  const [paidTotalSnapshot, setPaidTotalSnapshot] = useState(0)
  const [refundedAmount, setRefundedAmount] = useState(0)
  const [postRefundBalance, setPostRefundBalance] = useState(0)
  const [failureMessage, setFailureMessage] = useState('')
  const [adminDeliveryNote, setAdminDeliveryNote] = useState('')
  const [verificationResult, setVerificationResult] = useState<StockVerificationResponse | null>(
    null,
  )
  const pollCancelledRef = useRef(false)

  const [proofFile, setProofFile] = useState<File | null>(null)
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null)
  const [proofRefNote, setProofRefNote] = useState('')
  const [isDraggingProof, setIsDraggingProof] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [copiedAddr, setCopiedAddr] = useState(false)
  const [copiedNominal, setCopiedNominal] = useState(false)
  const [copiedReceipt, setCopiedReceipt] = useState(false)

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) {
        URL.revokeObjectURL(proofPreviewUrl)
      }
    }
  }, [proofPreviewUrl])

  useEffect(() => {
    if (!checkoutOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage !== 'CHECKING_STOCK') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [checkoutOpen, stage])

  useEffect(() => {
    if (stage !== 'CHECKING_STOCK') {
      setElapsedSeconds(0)
      return
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [stage])

  useEffect(() => {
    if (paymentMethod === 'BALANCE' && walletBalance < grandTotal) {
      setPaymentMethod('QRIS')
    }
  }, [paymentMethod, walletBalance, grandTotal])

  const clearProofSelection = () => {
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl)
    }
    setProofFile(null)
    setProofPreviewUrl(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSelectProofFile = (file: File | null | undefined) => {
    if (!file) return
    if (!ALLOWED_PROOF_TYPES.includes(file.type.toLowerCase())) {
      setStockCheckError('Format file harus gambar JPG, PNG, atau WEBP.')
      return
    }
    if (file.size > MAX_PROOF_SIZE_BYTES) {
      setStockCheckError('Ukuran gambar bukti pembayaran maksimal 5 MB.')
      return
    }
    if (proofPreviewUrl) {
      URL.revokeObjectURL(proofPreviewUrl)
    }
    setStockCheckError('')
    setProofFile(file)
    setProofPreviewUrl(URL.createObjectURL(file))
  }

  useEffect(() => {
    return () => {
      pollCancelledRef.current = true
    }
  }, [])

  const handleClose = () => {
    if (stage === 'CHECKING_STOCK') return
    pollCancelledRef.current = true
    setCheckoutOpen(false)
    if (stage === 'SUCCESS' || stage === 'FAILED_TO_WALLET') {
      setStage('FORM')
      setCustomerName('')
      setCustomerEmail('')
      setCustomerWhatsapp('')
      setPreferredNote('')
      setProofRefNote('')
      clearProofSelection()
      setVerificationResult(null)
      setPaidTotalSnapshot(0)
      setRefundedAmount(0)
      setPostRefundBalance(0)
      setFailureMessage('')
      setAdminDeliveryNote('')
    }
    setFormError('')
    setStockCheckError('')
  }

  const runStockAndSellerVerification = async (
    activeOrderRef: string,
    activeTotal: number,
    activeMethod: PaymentMethod,
    activeProofFile: File | null,
  ) => {
    pollCancelledRef.current = false
    setStockCheckError('')
    setRefundedAmount(0)
    setFailureMessage('')
    setAdminDeliveryNote('')
    setStage('CHECKING_STOCK')
    setCheckStep(1)

    const itemsPayload = cart.map((item) => ({
      productId: item.productId,
      name: item.name,
      durationLabel: item.durationLabel,
      quantity: item.quantity,
    }))
    const cartSnapshot = [...cart]

    const formData = new FormData()
    formData.append('orderRef', activeOrderRef)
    formData.append('paymentMethod', activeMethod)
    formData.append('cryptoNetwork', cryptoNetwork)
    formData.append('customerName', customerName.trim())
    if (customerEmail.trim()) formData.append('customerEmail', customerEmail.trim())
    formData.append('customerWhatsapp', customerWhatsapp.trim())
    formData.append('accountMode', accountMode)
    if (preferredNote.trim()) formData.append('preferredNote', preferredNote.trim())
    formData.append('totalAmount', String(activeTotal))
    if (proofRefNote.trim()) {
      formData.append('referenceNote', proofRefNote.trim())
    }
    formData.append('items', JSON.stringify(itemsPayload))
    if (activeProofFile) {
      formData.append('proofFile', activeProofFile)
    }

    const finalizeDecision = async (payload: {
      status: 'APPROVED' | 'REJECTED_TO_BALANCE'
      stockResult?: StockVerificationResponse | null
      adminNote?: string | null
      failureReason?: string | null
    }) => {
      setCheckStep(4)
      await new Promise((resolve) => window.setTimeout(resolve, 1400))
      if (pollCancelledRef.current) return

      if (payload.stockResult?.updatedStock) {
        applyStockSnapshot(payload.stockResult.updatedStock)
      }
      if (payload.stockResult) {
        setVerificationResult(payload.stockResult)
      }
      if (payload.adminNote) {
        setAdminDeliveryNote(payload.adminNote)
      }

      if (
        payload.status === 'REJECTED_TO_BALANCE' ||
        payload.stockResult?.sellerVerification === 'FAILED' ||
        payload.stockResult?.refundedToBalance
      ) {
        const reason =
          payload.failureReason ||
          payload.stockResult?.failureReason ||
          'Pembayaran gagal diverifikasi oleh admin. Dana otomatis disimpan ke Saldo CoreBit.'
        let nextBal = walletBalance
        if (activeMethod !== 'BALANCE') {
          nextBal = creditWallet({
            orderRef: activeOrderRef,
            amount: activeTotal,
            reason,
          })
        }
        setRefundedAmount(activeTotal)
        setPostRefundBalance(nextBal)
        setFailureMessage(reason)
        clearCart()
        setStage('FAILED_TO_WALLET')
        return
      }

      if (activeMethod === 'BALANCE') {
        debitWallet({
          orderRef: activeOrderRef,
          amount: activeTotal,
          reason: `Pembayaran ${itemsPayload.length} paket di CoreBit`,
        })
      }

      if (payload.stockResult?.overallStatus === 'PARTIAL_STOCK') {
        const unfulfilledTotal = payload.stockResult.items.reduce((sum, resItem) => {
          const missedQty = Math.max(0, resItem.requestedQty - resItem.reservedQty)
          if (missedQty <= 0) return sum
          const matchedCart = cartSnapshot.find(
            (c) => c.productId === resItem.productId && c.durationLabel === resItem.durationLabel,
          )
          return sum + (matchedCart ? matchedCart.unitPrice * missedQty : 0)
        }, 0)

        if (unfulfilledTotal > 0) {
          const nextBal = creditWallet({
            orderRef: activeOrderRef,
            amount: unfulfilledTotal,
            reason: 'Pengembalian otomatis untuk slot yang sedang habis stok',
          })
          setRefundedAmount(unfulfilledTotal)
          setPostRefundBalance(nextBal)
        }
      }

      clearCart()
      setStage('SUCCESS')
    }

    try {
      // Step 1: Upload proof / submit order to server (~1.8s)
      await new Promise((resolve) => window.setTimeout(resolve, 1800))
      if (pollCancelledRef.current) return
      setCheckStep(2)

      // Step 2: Register order & initial stock check (~2.2s)
      const [response] = await Promise.all([
        fetch('/api/checkout/verify-stock', {
          method: 'POST',
          body: formData,
        }),
        new Promise((resolve) => window.setTimeout(resolve, 2200)),
      ])
      if (pollCancelledRef.current) return

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string }
        throw new Error(errBody.error || 'Server gagal memproses verifikasi pembayaran.')
      }

      const initialData = (await response.json()) as {
        orderRef: string
        status: 'PENDING_ADMIN' | 'APPROVED' | 'REJECTED_TO_BALANCE'
        stockResult?: StockVerificationResponse | null
        adminNote?: string | null
        failureReason?: string | null
      }

      // Step 3: Waiting for live Admin confirmation
      setCheckStep(3)

      if (initialData.status === 'APPROVED' || initialData.status === 'REJECTED_TO_BALANCE') {
        await new Promise((resolve) => window.setTimeout(resolve, 2400))
        if (pollCancelledRef.current) return
        await finalizeDecision({
          status: initialData.status,
          stockResult: initialData.stockResult,
          adminNote: initialData.adminNote,
          failureReason: initialData.failureReason,
        })
        return
      }

      // Real-time polling until Admin clicks Approve or Reject in /admin
      while (!pollCancelledRef.current) {
        await new Promise((resolve) => window.setTimeout(resolve, 2500))
        if (pollCancelledRef.current) return

        try {
          const pollRes = await fetch(
            `/api/orders/${encodeURIComponent(initialData.orderRef)}`,
            { cache: 'no-store' },
          )
          if (!pollRes.ok) continue
          const pollData = (await pollRes.json()) as {
            status: 'PENDING_ADMIN' | 'APPROVED' | 'REJECTED_TO_BALANCE'
            stockResult?: StockVerificationResponse | null
            adminNote?: string | null
            failureReason?: string | null
          }

          if (pollData.status === 'APPROVED' || pollData.status === 'REJECTED_TO_BALANCE') {
            await finalizeDecision({
              status: pollData.status,
              stockResult: pollData.stockResult,
              adminNote: pollData.adminNote,
              failureReason: pollData.failureReason,
            })
            return
          }
        } catch {
          // Retry poll silently on transient hiccup
        }
      }
    } catch (err) {
      if (pollCancelledRef.current) return
      const msg =
        err instanceof Error
          ? `${err.message} Dana otomatis diamankan ke Saldo CoreBit.`
          : 'Verifikasi pembayaran gagal tersambung. Dana otomatis disimpan ke Saldo CoreBit.'
      let nextBal = walletBalance
      if (activeMethod !== 'BALANCE') {
        nextBal = creditWallet({
          orderRef: activeOrderRef,
          amount: activeTotal,
          reason: msg,
        })
      }
      setRefundedAmount(activeTotal)
      setPostRefundBalance(nextBal)
      setFailureMessage(msg)
      clearCart()
      setStage('FAILED_TO_WALLET')
    }
  }

  const handleProceedPayment = (e: React.FormEvent) => {
    e.preventDefault()
    if (cart.length === 0) {
      setFormError('Keranjang masih kosong.')
      return
    }
    if (customerName.trim().length < 2) {
      setFormError('Masukkan nama lengkap terlebih dahulu.')
      return
    }
    if (accountMode === 'OWN_EMAIL') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
        setFormError('Masukkan alamat email pribadi yang valid untuk aktivasi paket.')
        return
      }
    }
    if (customerWhatsapp.trim().replace(/\D/g, '').length < 9) {
      setFormError('Masukkan nomor WhatsApp aktif minimal 9 digit untuk pengiriman akses.')
      return
    }
    if (paymentMethod === 'BALANCE' && walletBalance < grandTotal) {
      setFormError('Saldo CoreBit tidak mencukupi untuk total pesanan ini.')
      return
    }

    const nextOrderRef = `CB-${Date.now().toString().slice(-6)}`
    setFormError('')
    setStockCheckError('')
    setOrderRef(nextOrderRef)
    setPaidTotalSnapshot(grandTotal)

    if (paymentMethod === 'BALANCE') {
      void runStockAndSellerVerification(nextOrderRef, grandTotal, 'BALANCE', null)
      return
    }

    setStage('PAY')
  }

  const cryptoInfo = CRYPTO_NETWORKS[cryptoNetwork]
  const displayTotal =
    stage === 'SUCCESS' || stage === 'FAILED_TO_WALLET' ? paidTotalSnapshot : grandTotal
  const usdtAmount = (displayTotal / IDR_PER_USDT).toFixed(2)

  const handleCopyText = async (text: string, which: 'addr' | 'nominal' | 'receipt') => {
    try {
      await navigator.clipboard.writeText(text)
      if (which === 'addr') {
        setCopiedAddr(true)
        window.setTimeout(() => setCopiedAddr(false), 2000)
      } else if (which === 'nominal') {
        setCopiedNominal(true)
        window.setTimeout(() => setCopiedNominal(false), 2000)
      } else {
        setCopiedReceipt(true)
        window.setTimeout(() => setCopiedReceipt(false), 2000)
      }
    } catch {
      // Clipboard API blocked
    }
  }

  const handleSubmitProofAndCheckStock = async (e: React.FormEvent) => {
    e.preventDefault()
    if (cart.length === 0) {
      setStockCheckError('Keranjang kosong, tidak ada item untuk dicek stoknya.')
      return
    }
    if (!proofFile) {
      setStockCheckError('Unggah screenshot bukti pembayaran terlebih dahulu sebelum cek stok.')
      return
    }
    await runStockAndSellerVerification(orderRef, paidTotalSnapshot || grandTotal, paymentMethod, proofFile)
  }

  const buildOrderReceiptText = () => {
    if (!verificationResult) return ''
    const lines = [
      `Order #${verificationResult.orderRef}`,
      `Merchant: ${MERCHANT_QRIS_NAME}`,
      `Nama: ${customerName}`,
      `WhatsApp: ${customerWhatsapp}`,
      `Opsi Akun: ${accountMode === 'OWN_EMAIL' ? `Email Sendiri (${customerEmail})` : 'Dibuatkan Akun Baru'}`,
      `Metode Bayar: ${
        paymentMethod === 'QRIS'
          ? `QRIS (${MERCHANT_QRIS_NAME})`
          : paymentMethod === 'BALANCE'
            ? 'Saldo CoreBit'
            : cryptoInfo.label
      }`,
      `Total: ${formatRupiah(paidTotalSnapshot)}`,
      ...(verificationResult.proof
        ? [`Bukti Pembayaran: ${verificationResult.proof.id} (${verificationResult.proof.fileName})`]
        : []),
      '',
      'Hasil Cek Stok:',
      ...verificationResult.items.map(
        (it) =>
          `- ${it.name} (${it.durationLabel}) x${it.requestedQty}: ${
            it.stockStatus === 'READY'
              ? `Ready (${it.slotCodes.join(', ')})`
              : it.stockStatus === 'PARTIAL'
                ? `Sebagian Ready (${it.reservedQty}/${it.requestedQty})`
                : 'Antre Restock'
          }`,
      ),
    ]
    return lines.join('\n')
  }

  return (
    <AnimatePresence>
      {checkoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#081A38]/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 20 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-7 ${
              stage === 'PAY' || stage === 'UPLOAD_PROOF' ? 'sm:max-w-[440px]' : 'sm:max-w-xl'
            }`}
          >
            {stage !== 'CHECKING_STOCK' && (
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup halaman checkout"
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F8FE] text-[#0B1E3D] hover:bg-[#E0F2FE]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            {stage === 'FORM' && (
              <form onSubmit={handleProceedPayment} className="space-y-5">
                <div>
                  <h2 id="checkout-title" className="text-xl font-extrabold text-[#0B1E3D]">
                    Checkout Pesanan
                  </h2>
                  <p className="mt-1 text-xs text-[#435D80]">
                    Pilih opsi pembuatan akun dulu, lalu bayar via QRIS ({MERCHANT_QRIS_NAME}) atau
                    Crypto. Setelah bayar, sistem langsung cek stok otomatis.
                  </p>
                </div>

                {/* Order Summary Box */}
                <div className="rounded-2xl border border-[#DCE8F8] bg-[#F3F8FE] p-4">
                  <div className="space-y-1.5 text-xs">
                    {cart.map((item) => (
                      <div
                        key={`${item.productId}-${item.durationLabel}`}
                        className="flex items-center justify-between gap-2 text-[#1E3A5F]"
                      >
                        <span>
                          {item.name} ({item.durationLabel}) x{item.quantity}
                        </span>
                        <span className="font-mono-num font-bold">
                          {formatRupiah(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#0369A1]">
                        <span>Diskon ({promoCode})</span>
                        <span className="font-mono-num font-bold">
                          -{formatRupiah(discountAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#C5DCF7] pt-2 text-sm font-extrabold text-[#0F3D91]">
                      <span>Total Pembayaran</span>
                      <span className="font-mono-num">
                        {formatRupiah(grandTotal)}{' '}
                        <span className="text-xs font-semibold text-[#435D80]">
                          (~{usdtAmount} USDT)
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Step 1: Pilihan Akun (Email Sendiri vs Dibuatkan) */}
                <div>
                  <span className="mb-2 block text-xs font-bold text-[#0B1E3D]">
                    1. Pilih Opsi Akun Langganan
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setAccountMode('OWN_EMAIL')}
                      className={`flex min-h-[76px] items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        accountMode === 'OWN_EMAIL'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-xs font-extrabold">Pakai Email Sendiri</span>
                        <span className="mt-0.5 block text-[11px] leading-snug">
                          Upgrade / invite langsung ke email pribadi milikmu.
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccountMode('MANAGED_ACCOUNT')}
                      className={`flex min-h-[76px] items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        accountMode === 'MANAGED_ACCOUNT'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-xs font-extrabold">Dibuatkan Akun Baru</span>
                        <span className="mt-0.5 block text-[11px] leading-snug">
                          Terima beres email & password siap pakai via WhatsApp.
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Buyer Fields */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="buyer-name" className="mb-1 block text-xs font-bold text-[#0B1E3D]">
                        Nama Lengkap
                      </label>
                      <input
                        id="buyer-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Nama kamu"
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-sm text-[#0B1E3D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="buyer-wa" className="mb-1 block text-xs font-bold text-[#0B1E3D]">
                        Nomor WhatsApp
                      </label>
                      <input
                        id="buyer-wa"
                        type="tel"
                        required
                        value={customerWhatsapp}
                        onChange={(e) => setCustomerWhatsapp(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-sm text-[#0B1E3D]"
                      />
                    </div>
                  </div>

                  {accountMode === 'OWN_EMAIL' ? (
                    <div>
                      <label htmlFor="buyer-email" className="mb-1 block text-xs font-bold text-[#0B1E3D]">
                        Email Pribadi untuk Aktivasi
                      </label>
                      <input
                        id="buyer-email"
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="emailkamu@gmail.com"
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-sm text-[#0B1E3D]"
                      />
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#C5DCF7] bg-[#F3F8FE] p-3">
                      <label htmlFor="managed-note" className="mb-1 block text-xs font-bold text-[#0F3D91]">
                        Catatan / Request Nama Akun (Opsional)
                      </label>
                      <input
                        id="managed-note"
                        type="text"
                        value={preferredNote}
                        onChange={(e) => setPreferredNote(e.target.value)}
                        placeholder="Contoh: bebas, yang penting langsung bisa login"
                        className="min-h-[40px] w-full rounded-lg border border-[#DCE8F8] bg-white px-3 text-xs text-[#0B1E3D]"
                      />
                      <p className="mt-1.5 text-[11px] text-[#435D80]">
                        Detail email & password akun baru akan dikirim ke WhatsApp kamu setelah
                        pembayaran dan cek stok selesai.
                      </p>
                    </div>
                  )}
                </div>

                {/* Step 2: 2 Payment Methods ONLY (QRIS & Crypto) */}
                <div>
                  <span className="mb-2 block text-xs font-bold text-[#0B1E3D]">
                    2. Pilih Metode Pembayaran
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('QRIS')}
                      className={`flex min-h-[72px] items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        paymentMethod === 'QRIS'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <QrCode className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-sm font-extrabold">QRIS Instan</span>
                        <span className="block text-[11px]">{MERCHANT_QRIS_NAME}</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CRYPTO')}
                      className={`flex min-h-[72px] items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        paymentMethod === 'CRYPTO'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <Coins className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-sm font-extrabold">Crypto (USDT / USDC)</span>
                        <span className="block text-[11px]">TRC-20, BEP-20, Base</span>
                      </div>
                    </button>
                  </div>

                  {walletBalance > 0 && (
                    <button
                      type="button"
                      disabled={walletBalance < grandTotal}
                      onClick={() => setPaymentMethod('BALANCE')}
                      className={`mt-2.5 flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                        walletBalance < grandTotal
                          ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]'
                          : paymentMethod === 'BALANCE'
                            ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                            : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                          <Wallet className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                          <span className="block text-sm font-extrabold">Saldo CoreBit</span>
                          <span className="block text-[11px]">
                            {walletBalance >= grandTotal
                              ? 'Saldo cukup, langsung cek stok tanpa transfer ulang'
                              : `Saldo tersedia ${formatRupiah(walletBalance)} (belum cukup untuk total ini)`}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono-num shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-[#0F3D91] shadow-xs">
                        {formatRupiah(walletBalance)}
                      </span>
                    </button>
                  )}

                  {paymentMethod === 'CRYPTO' && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {(['TRC20', 'BEP20', 'BASE'] as const).map((net) => (
                        <button
                          key={net}
                          type="button"
                          onClick={() => setCryptoNetwork(net)}
                          className={`min-h-[38px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                            cryptoNetwork === net
                              ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1]'
                              : 'border-[#DCE8F8] bg-[#F8FBFF] text-[#435D80]'
                          }`}
                        >
                          {CRYPTO_NETWORKS[net].label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {formError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-[48px] w-full rounded-full bg-[#0F3D91] text-sm font-extrabold text-white transition-colors hover:bg-[#092966]"
                >
                  {paymentMethod === 'QRIS'
                    ? 'Tampilkan QRIS Pembayaran'
                    : paymentMethod === 'BALANCE'
                      ? `Bayar dengan Saldo (${formatRupiah(grandTotal)})`
                      : `Lanjut Bayar ${usdtAmount} ${cryptoNetwork === 'BASE' ? 'USDC' : 'USDT'}`}
                </button>
              </form>
            )}

            {stage === 'PAY' && (
              <div className="space-y-4">
                <div className="pr-10">
                  <p className="text-xs font-semibold text-[#435D80]">
                    Order #{orderRef} ·{' '}
                    {accountMode === 'OWN_EMAIL' ? 'Email Sendiri' : 'Akun Dibuatkan'}
                  </p>
                  <h2 id="checkout-title" className="mt-0.5 text-lg font-extrabold text-[#0B1E3D]">
                    {paymentMethod === 'QRIS' ? 'Pembayaran QRIS' : `Pembayaran ${cryptoInfo.label}`}
                  </h2>
                </div>

                {paymentMethod === 'QRIS' ? (
                  <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-white">
                    {/* Merchant Row */}
                    <div className="flex items-center justify-between gap-2 border-b border-[#E8F1FC] bg-[#F8FBFF] px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#526D91]">Merchant</p>
                        <p className="truncate text-sm font-extrabold text-[#0B1E3D]">
                          {MERCHANT_QRIS_NAME}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#E0F2FE] px-2.5 py-1 text-[11px] font-extrabold text-[#0F3D91]">
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                        QRIS
                      </span>
                    </div>

                    {/* Clean Centered QR */}
                    <div className="flex justify-center bg-white px-4 py-4 sm:px-6 sm:py-5">
                      <div className="h-44 w-44 overflow-hidden rounded-xl sm:h-52 sm:w-52">
                        <img
                          src="/images/qris-corebit.jpg"
                          alt={`Kode QRIS ${MERCHANT_QRIS_NAME}`}
                          width={208}
                          height={208}
                          className="h-full w-full scale-[1.03] object-contain"
                        />
                      </div>
                    </div>

                    {/* Amount & Compact Utility Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8F1FC] bg-[#F8FBFF] px-4 py-3.5">
                      <div>
                        <p className="text-[11px] font-medium text-[#526D91]">Total Bayar</p>
                        <p className="font-mono-num text-lg font-extrabold text-[#0F3D91]">
                          {formatRupiah(grandTotal)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyText(String(grandTotal), 'nominal')}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#C5DCF7] bg-white px-3 text-xs font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                        >
                          {copiedNominal ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Salin
                            </>
                          )}
                        </button>
                        <a
                          href="/images/qris-corebit.jpg"
                          download="QRIS-CoreBit-Store.jpg"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#C5DCF7] bg-white px-3 text-xs font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Unduh
                        </a>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-white">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E8F1FC] bg-[#F8FBFF] px-4 py-3">
                      <div>
                        <p className="text-[11px] font-medium text-[#526D91]">Jaringan</p>
                        <p className="text-sm font-extrabold text-[#0B1E3D]">
                          {cryptoInfo.label} · {cryptoInfo.chain}
                        </p>
                      </div>
                      <span className="rounded-lg bg-[#E0F2FE] px-2.5 py-1 text-[10px] font-bold text-[#0369A1]">
                        {cryptoInfo.feeNote}
                      </span>
                    </div>

                    <div className="space-y-3.5 p-4">
                      <div>
                        <p className="text-[11px] font-medium text-[#526D91]">Nominal Kirim</p>
                        <p className="font-mono-num text-xl font-extrabold text-[#0F3D91]">
                          {usdtAmount} {cryptoNetwork === 'BASE' ? 'USDC' : 'USDT'}
                        </p>
                        <p className="text-[11px] text-[#526D91]">
                          Setara {formatRupiah(grandTotal)} (1 USDT = Rp 16.000)
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-medium text-[#526D91]">
                          Alamat Wallet Tujuan (Simulasi)
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 py-2.5">
                          <span className="font-mono-num truncate text-xs font-bold text-[#0B1E3D]">
                            {cryptoInfo.address}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyText(cryptoInfo.address, 'addr')}
                            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 text-xs font-bold text-[#0F3D91] shadow-xs hover:bg-[#EAF3FD]"
                          >
                            {copiedAddr ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Salin
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-center text-xs text-[#526D91]">
                  {paymentMethod === 'QRIS'
                    ? 'Scan QRIS, masukkan nominal sesuai total, lalu lanjut kirim bukti pembayaran.'
                    : `Kirim sesuai jaringan ${cryptoInfo.chain}, lalu lanjut kirim bukti pembayaran.`}
                </p>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setStage('FORM')}
                    className="min-h-[46px] rounded-full border border-[#DCE8F8] bg-white px-5 text-xs font-bold text-[#435D80] transition-colors hover:bg-[#F3F8FE]"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStockCheckError('')
                      setStage('UPLOAD_PROOF')
                    }}
                    className="min-h-[46px] flex-1 whitespace-nowrap rounded-full bg-[#0F3D91] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#092966]"
                  >
                    Saya Sudah Bayar
                  </button>
                </div>
              </div>
            )}

            {stage === 'UPLOAD_PROOF' && (
              <form onSubmit={(e) => void handleSubmitProofAndCheckStock(e)} className="space-y-4">
                <div className="pr-10">
                  <p className="text-xs font-semibold text-[#435D80]">
                    Order #{orderRef} ·{' '}
                    {paymentMethod === 'QRIS' ? 'QRIS' : cryptoInfo.label}
                  </p>
                  <h2 id="checkout-title" className="mt-0.5 text-lg font-extrabold text-[#0B1E3D]">
                    Kirim Bukti Pembayaran
                  </h2>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-white">
                  {/* Payment Recap Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-[#E8F1FC] bg-[#F8FBFF] px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#526D91]">
                        {paymentMethod === 'QRIS' ? 'Merchant' : 'Jaringan'}
                      </p>
                      <p className="truncate text-xs font-extrabold text-[#0B1E3D]">
                        {paymentMethod === 'QRIS' ? MERCHANT_QRIS_NAME : cryptoInfo.chain}
                      </p>
                    </div>
                    <p className="font-mono-num shrink-0 text-sm font-extrabold text-[#0F3D91]">
                      {paymentMethod === 'QRIS'
                        ? formatRupiah(grandTotal)
                        : `${usdtAmount} ${cryptoNetwork === 'BASE' ? 'USDC' : 'USDT'}`}
                    </p>
                  </div>

                  {/* Upload Proof Dropzone / Preview */}
                  <div className="space-y-3.5 p-4">
                    <div>
                      <span className="mb-1.5 block text-xs font-bold text-[#0B1E3D]">
                        Screenshot Bukti Transfer
                      </span>
                      <input
                        ref={fileInputRef}
                        id="payment-proof-input"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleSelectProofFile(e.target.files?.[0])}
                        className="sr-only"
                      />

                      {!proofFile || !proofPreviewUrl ? (
                        <label
                          htmlFor="payment-proof-input"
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
                          className={`flex min-h-[168px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                            isDraggingProof
                              ? 'border-[#0F3D91] bg-[#E8F3FF]'
                              : 'border-[#C5DCF7] bg-[#F8FBFF] hover:border-[#0F3D91] hover:bg-[#EFF6FF]'
                          }`}
                        >
                          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#0F3D91] shadow-xs">
                            <Upload className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="mt-3 text-xs font-extrabold text-[#0B1E3D]">
                            Pilih atau seret gambar bukti bayar
                          </span>
                          <span className="mt-1 text-[11px] text-[#526D91]">
                            Format JPG, PNG, atau WEBP (maks. 5 MB)
                          </span>
                        </label>
                      ) : (
                        <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-[#F8FBFF]">
                          <div className="flex justify-center bg-white p-3">
                            <img
                              src={proofPreviewUrl}
                              alt="Preview bukti pembayaran"
                              className="max-h-44 w-auto rounded-xl object-contain"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-[#E8F1FC] px-3.5 py-2.5">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#0B1E3D]">
                                {proofFile.name}
                              </p>
                              <p className="font-mono-num text-[11px] text-[#526D91]">
                                {formatFileSize(proofFile.size)}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#C5DCF7] bg-white px-2.5 text-[11px] font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                              >
                                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                                Ganti
                              </button>
                              <button
                                type="button"
                                onClick={clearProofSelection}
                                aria-label="Hapus bukti pembayaran"
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[#DCE8F8] bg-white text-[#526D91] hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="proof-ref-note"
                        className="mb-1 block text-xs font-bold text-[#0B1E3D]"
                      >
                        {paymentMethod === 'QRIS'
                          ? 'Nama Pengirim / No. Referensi (Opsional)'
                          : 'TX Hash / Catatan Transaksi (Opsional)'}
                      </label>
                      <input
                        id="proof-ref-note"
                        type="text"
                        value={proofRefNote}
                        onChange={(e) => setProofRefNote(e.target.value)}
                        placeholder={
                          paymentMethod === 'QRIS'
                            ? 'Contoh: Budi / DANA'
                            : 'Contoh: 0x8f3a... atau TXID'
                        }
                        className="min-h-[42px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-xs text-[#0B1E3D]"
                      />
                    </div>
                  </div>
                </div>

                {stockCheckError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                    {stockCheckError}
                  </p>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStockCheckError('')
                      setStage('PAY')
                    }}
                    className="min-h-[46px] rounded-full border border-[#DCE8F8] bg-white px-5 text-xs font-bold text-[#435D80] transition-colors hover:bg-[#F3F8FE]"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    className="min-h-[46px] flex-1 whitespace-nowrap rounded-full bg-[#0F3D91] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#092966]"
                  >
                    Kirim Bukti & Cek Stok
                  </button>
                </div>
              </form>
            )}

            {stage === 'CHECKING_STOCK' && (
              <div className="space-y-5 py-6 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0F3D91]">
                  <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-block rounded-full bg-[#F3F8FE] px-3 py-1 text-xs font-bold text-[#0369A1]">
                      Order #{orderRef}
                    </span>
                    <span className="font-mono-num inline-block rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]">
                      {String(elapsedSeconds).padStart(2, '0')} dtk
                    </span>
                  </div>
                  <h2 id="checkout-title" className="mt-2.5 text-xl font-extrabold text-[#0B1E3D]">
                    {checkStep === 1
                      ? 'Mengirim Data Pembayaran...'
                      : checkStep === 2
                        ? 'Mengecek Ketersediaan Stok Live...'
                        : checkStep === 3
                          ? 'Menunggu Verifikasi dari Penjual...'
                          : 'Menyelesaikan Pesanan...'}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#435D80]">
                    Mohon jangan tutup halaman ini. Jika pembayaran gagal diverifikasi atau stok
                    habis, dana otomatis tersimpan ke Saldo CoreBit.
                  </p>
                </div>

                {/* Smooth Progress Bar */}
                <div className="mx-auto max-w-md">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8F1FC]">
                    <motion.div
                      initial={{ width: '15%' }}
                      animate={{
                        width:
                          checkStep === 1
                            ? '25%'
                            : checkStep === 2
                              ? '52%'
                              : checkStep === 3
                                ? '82%'
                                : '96%',
                      }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="h-full rounded-full bg-[#0F3D91]"
                    />
                  </div>
                </div>

                <div className="mx-auto max-w-md space-y-2.5 text-left">
                  {[
                    {
                      step: 1,
                      label:
                        paymentMethod === 'QRIS'
                          ? `Mengunggah bukti QRIS (${MERCHANT_QRIS_NAME})`
                          : paymentMethod === 'BALANCE'
                            ? 'Memvalidasi ketersediaan Saldo CoreBit'
                            : `Mengunggah bukti pembayaran ${cryptoInfo.label}`,
                    },
                    {
                      step: 2,
                      label: `Mengecek ketersediaan stok live untuk ${cart.length} paket`,
                    },
                    {
                      step: 3,
                      label: `Menunggu verifikasi pembayaran dari penjual (${MERCHANT_QRIS_NAME})`,
                    },
                    {
                      step: 4,
                      label:
                        accountMode === 'OWN_EMAIL'
                          ? 'Mengunci slot & menyiapkan aktivasi email pribadi'
                          : 'Mengunci slot & menyiapkan akun siap pakai via WhatsApp',
                    },
                  ].map((row) => {
                    const done = checkStep > row.step
                    const active = checkStep === row.step
                    return (
                      <div
                        key={row.step}
                        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold transition-colors ${
                          done
                            ? 'border-[#7DD3FC] bg-[#E8F3FF] text-[#0F3D91]'
                            : active
                              ? 'border-[#0F3D91] bg-[#F8FBFF] text-[#0B1E3D]'
                              : 'border-[#DCE8F8] bg-white text-[#6482A8]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F3D91]" aria-hidden="true" />
                        ) : active ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#0284C7]" aria-hidden="true" />
                        ) : (
                          <span className="h-4 w-4 shrink-0 rounded-full border border-[#C5DCF7]" />
                        )}
                        <span>{row.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {stage === 'SUCCESS' && verificationResult && (
              <div className="space-y-5 py-2 text-center">
                <div
                  className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                    verificationResult.overallStatus === 'ALL_IN_STOCK'
                      ? 'bg-[#E0F2FE] text-[#0F3D91]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {verificationResult.overallStatus === 'ALL_IN_STOCK' ? (
                    <PackageCheck className="h-9 w-9" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-8 w-8" aria-hidden="true" />
                  )}
                </div>

                <div>
                  <span className="inline-block rounded-full bg-[#F3F8FE] px-3 py-1 text-xs font-bold text-[#0369A1]">
                    Order #{verificationResult.orderRef} · {MERCHANT_QRIS_NAME}
                  </span>
                  <h2 id="checkout-title" className="mt-2 text-2xl font-extrabold text-[#0B1E3D]">
                    {verificationResult.overallStatus === 'ALL_IN_STOCK'
                      ? 'Pembayaran Diterima & Stok Terkunci'
                      : verificationResult.overallStatus === 'PARTIAL_STOCK'
                        ? 'Sebagian Stok Ready, Sisanya Prioritas Restock'
                        : 'Pembayaran Diterima · Masuk Prioritas Restock'}
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#435D80]">
                    Terima kasih, <span className="font-bold text-[#0B1E3D]">{customerName}</span>.{' '}
                    {accountMode === 'OWN_EMAIL' ? (
                      <>
                        Aktivasi diproses ke email{' '}
                        <span className="font-semibold text-[#0B1E3D]">{customerEmail}</span> dengan
                        update ke WhatsApp{' '}
                        <span className="font-mono-num font-semibold text-[#0B1E3D]">
                          {customerWhatsapp}
                        </span>
                        .
                      </>
                    ) : (
                      <>
                        Detail email & password akun baru siap pakai akan dikirim ke WhatsApp{' '}
                        <span className="font-mono-num font-semibold text-[#0B1E3D]">
                          {customerWhatsapp}
                        </span>
                        .
                      </>
                    )}
                  </p>
                </div>

                {/* Proof Uploaded Confirmation Bar */}
                {verificationResult.proof && (
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#C5DCF7] bg-[#F3F8FE] px-4 py-2.5 text-left text-xs">
                    <span className="inline-flex min-w-0 items-center gap-2 font-bold text-[#0F3D91]">
                      <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        Bukti terverifikasi admin: {verificationResult.proof.fileName}
                      </span>
                    </span>
                    <span className="font-mono-num shrink-0 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#0369A1]">
                      {verificationResult.proof.id}
                    </span>
                  </div>
                )}

                {adminDeliveryNote && (
                  <div className="rounded-2xl border border-[#7DD3FC] bg-[#E8F3FF] px-4 py-3 text-left text-xs text-[#0B1E3D]">
                    <p className="text-[11px] font-extrabold text-[#0F3D91]">Catatan dari Admin</p>
                    <p className="mt-0.5 leading-relaxed">{adminDeliveryNote}</p>
                  </div>
                )}

                {/* Per-item Live Stock Verification Breakdown */}
                <div className="space-y-2 rounded-2xl border border-[#DCE8F8] bg-[#F8FBFF] p-4 text-left">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#0B1E3D]">
                    <span>Hasil Cek Stok Otomatis</span>
                    <span className="font-mono-num text-[11px] font-semibold text-[#435D80]">
                      {formatRupiah(paidTotalSnapshot)}
                    </span>
                  </div>
                  <div className="space-y-2 pt-1">
                    {verificationResult.items.map((item) => (
                      <div
                        key={`${item.productId}-${item.durationLabel}`}
                        className="rounded-xl border border-[#DCE8F8] bg-white p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#0B1E3D]">
                            {item.name} ({item.durationLabel}) x{item.requestedQty}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              item.stockStatus === 'READY'
                                ? 'bg-[#E0F2FE] text-[#0369A1]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.stockStatus === 'READY'
                              ? 'Stok Ready · Slot Terkunci'
                              : item.stockStatus === 'PARTIAL'
                                ? `Ready ${item.reservedQty}/${item.requestedQty}`
                                : 'Antre Restock'}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#435D80]">{item.note}</p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold text-[#0F3D91]">
                          {item.slotCodes.length > 0 ? (
                            <span className="font-mono-num">
                              Kode Slot: {item.slotCodes.join(', ')}
                            </span>
                          ) : (
                            <span className="text-amber-800">Menunggu alokasi restock admin</span>
                          )}
                          <span className="font-mono-num text-[#435D80]">
                            Sisa stok toko: {item.remainingStock}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {refundedAmount > 0 && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#7DD3FC] bg-[#E8F3FF] px-4 py-3 text-left text-xs">
                    <span className="inline-flex items-center gap-2 font-bold text-[#0F3D91]">
                      <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Selisih stok kosong masuk Saldo CoreBit: +{formatRupiah(refundedAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleClose()
                        setWalletModalOpen(true)
                      }}
                      className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0F3D91] shadow-xs"
                    >
                      Lihat Saldo
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void handleCopyText(buildOrderReceiptText(), 'receipt')}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C5DCF7] bg-white px-5 text-xs font-bold text-[#0F3D91] hover:bg-[#F3F8FE]"
                  >
                    {copiedReceipt ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Ringkasan Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Salin Ringkasan Order
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="min-h-[46px] flex-1 rounded-full bg-[#0F3D91] px-6 text-sm font-bold text-white hover:bg-[#092966]"
                  >
                    Kembali ke Toko
                  </button>
                </div>
              </div>
            )}

            {stage === 'FAILED_TO_WALLET' && (
              <div className="space-y-5 py-2 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                  <AlertTriangle className="h-8 w-8" aria-hidden="true" />
                </div>

                <div>
                  <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    Order #{orderRef} · Verifikasi Gagal
                  </span>
                  <h2 id="checkout-title" className="mt-2 text-2xl font-extrabold text-[#0B1E3D]">
                    Dana Otomatis Tersimpan di Saldo
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#435D80]">
                    {failureMessage ||
                      'Pembayaran tidak dapat diselesaikan saat verifikasi penjual. Dana kamu aman dan otomatis disimpan ke Saldo CoreBit.'}
                  </p>
                </div>

                {/* Highlighted Auto-Saved Balance Card */}
                <div className="overflow-hidden rounded-2xl bg-[#0F3D91] p-5 text-left text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-100">
                      <Wallet className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
                      Saldo CoreBit Kamu
                    </span>
                    {paymentMethod !== 'BALANCE' && refundedAmount > 0 && (
                      <span className="font-mono-num rounded-full bg-[#7DD3FC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#08214D]">
                        +{formatRupiah(refundedAmount)}
                      </span>
                    )}
                  </div>
                  <p className="font-mono-num mt-2 text-3xl font-extrabold tracking-tight">
                    {formatRupiah(postRefundBalance)}
                  </p>
                  <p className="mt-2 text-[11px] leading-relaxed text-sky-100/85">
                    Saldo ini otomatis tersimpan di aplikasi dan bisa langsung dipakai untuk
                    checkout paket lain tanpa perlu transfer ulang.
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      handleClose()
                      setWalletModalOpen(true)
                    }}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full border border-[#C5DCF7] bg-white px-5 text-xs font-bold text-[#0F3D91] hover:bg-[#F3F8FE]"
                  >
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                    Lihat Riwayat Saldo
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="min-h-[46px] flex-1 rounded-full bg-[#0F3D91] px-6 text-sm font-bold text-white hover:bg-[#092966]"
                  >
                    Kembali ke Toko
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
