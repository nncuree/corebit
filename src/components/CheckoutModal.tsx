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
import {
  formatRupiah,
  SUBSCRIPTIONS,
  type SubscriptionProduct,
} from '@/data/subscriptions'
import { formatDurationLabel, formatPrice, IDR_PER_USD } from '@/lib/i18n'
import { useStore } from '@/context/StoreContext'
import { ServiceLogo } from './ServiceLogo'
import {
  MERCHANT_QRIS_NAME,
  type StockVerificationResponse,
} from '@/lib/stockStore'

type AccountSetupMode = 'OWN_EMAIL' | 'MANAGED_ACCOUNT'
type PaymentMethod = 'QRIS' | 'CRYPTO' | 'BALANCE'
type CheckoutStage =
  | 'FORM'
  | 'PAY'
  | 'UPLOAD_PROOF'
  | 'CHECKING_STOCK'
  | 'SUCCESS'
  | 'FAILED_TO_WALLET'

const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_PROOF_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const CRYPTO_INFO = {
  code: 'BEP20',
  label: 'BNB Chain (USDT · BEP-20)',
  chain: 'BNB Chain (BEP-20)',
  address: '0xbccb5034e004a1c95782ab756ddc11ac9c763e52',
} as const

export const CheckoutModal: React.FC = () => {
  const {
    locale,
    cart,
    grandTotal,
    discountAmount,
    promoCode,
    checkoutOpen,
    setCheckoutOpen,
    addToCart,
    clearCart,
    stockMap,
    applyStockSnapshot,
    walletBalance,
    creditWallet,
    debitWallet,
    setWalletModalOpen,
  } = useStore()

  const isEn = locale === 'en'

  const [accountMode, setAccountMode] = useState<AccountSetupMode>('OWN_EMAIL')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerWhatsapp, setCustomerWhatsapp] = useState('')
  const [preferredNote, setPreferredNote] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS')

  const [formError, setFormError] = useState('')
  const [stockCheckError, setStockCheckError] = useState('')
  const [stage, setStage] = useState<CheckoutStage>('FORM')
  const [checkStep, setCheckStep] = useState<1 | 2 | 3>(1)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [orderRef, setOrderRef] = useState('')
  const [orderedProductIds, setOrderedProductIds] = useState<string[]>([])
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
      setPaymentMethod(isEn ? 'CRYPTO' : 'QRIS')
    }
  }, [paymentMethod, walletBalance, grandTotal, isEn])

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
      setStockCheckError(
        isEn
          ? 'File must be a JPG, PNG, or WEBP image.'
          : 'Format file harus gambar JPG, PNG, atau WEBP.',
      )
      return
    }
    if (file.size > MAX_PROOF_SIZE_BYTES) {
      setStockCheckError(
        isEn
          ? 'Payment proof image size must be 5 MB or less.'
          : 'Ukuran gambar bukti pembayaran maksimal 5 MB.',
      )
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
    setOrderedProductIds(cart.map((c) => c.productId))

    const formData = new FormData()
    formData.append('orderRef', activeOrderRef)
    formData.append('paymentMethod', activeMethod)
    formData.append('cryptoNetwork', CRYPTO_INFO.code)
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

    const finalizeDecision = (payload: {
      status: 'APPROVED' | 'REJECTED_TO_BALANCE'
      stockResult?: StockVerificationResponse | null
      adminNote?: string | null
      failureReason?: string | null
    }) => {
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
          isEn
            ? 'Selected plan is currently out of stock. Funds were automatically saved to your CoreBit Balance.'
            : payload.failureReason ||
              payload.stockResult?.failureReason ||
              'Stok paket sedang habis. Dana otomatis tersimpan ke Saldo CoreBit.'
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
          reason: isEn
            ? `Payment for ${itemsPayload.length} plan(s) on CoreBit`
            : `Pembayaran ${itemsPayload.length} paket di CoreBit`,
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
            reason: isEn
              ? 'Automatic refund for out-of-stock slots'
              : 'Pengembalian otomatis untuk slot yang sedang habis stok',
          })
          setRefundedAmount(unfulfilledTotal)
          setPostRefundBalance(nextBal)
        }
      }

      clearCart()
      setStage('SUCCESS')
    }

    try {
      // 1. Upload payment proof
      const fetchPromise = fetch('/api/checkout/verify-stock', {
        method: 'POST',
        body: formData,
      })
      await new Promise((resolve) => window.setTimeout(resolve, 1000))
      if (pollCancelledRef.current) return

      // 2. Verify payment automatically
      setCheckStep(2)
      const [response] = await Promise.all([
        fetchPromise,
        new Promise((resolve) => window.setTimeout(resolve, 1300)),
      ])
      if (pollCancelledRef.current) return

      if (!response.ok) {
        const errBody = (await response.json().catch(() => ({}))) as { error?: string }
        throw new Error(
          errBody.error ||
            (isEn
              ? 'Server could not verify payment.'
              : 'Server gagal memproses verifikasi pembayaran.'),
        )
      }

      const initialData = (await response.json()) as {
        orderRef: string
        status: 'PENDING_ADMIN' | 'APPROVED' | 'REJECTED_TO_BALANCE'
        stockResult?: StockVerificationResponse | null
        adminNote?: string | null
        failureReason?: string | null
      }

      // 2. Wait for manual admin confirmation if status is PENDING_ADMIN
      if (initialData.status === 'PENDING_ADMIN') {
        while (!pollCancelledRef.current) {
          await new Promise((resolve) => window.setTimeout(resolve, 2500))
          if (pollCancelledRef.current) return
          try {
            const statusRes = await fetch(
              `/api/orders/${encodeURIComponent(activeOrderRef)}`,
              { cache: 'no-store' },
            )
            if (!statusRes.ok) continue
            const polled = (await statusRes.json()) as {
              orderRef: string
              status: 'PENDING_ADMIN' | 'APPROVED' | 'REJECTED_TO_BALANCE'
              stockResult?: StockVerificationResponse | null
              adminNote?: string | null
              failureReason?: string | null
            }
            if (polled.status !== 'PENDING_ADMIN') {
              setCheckStep(3)
              await new Promise((resolve) => window.setTimeout(resolve, 900))
              if (pollCancelledRef.current) return
              finalizeDecision({
                status:
                  polled.status === 'REJECTED_TO_BALANCE'
                    ? 'REJECTED_TO_BALANCE'
                    : 'APPROVED',
                stockResult: polled.stockResult,
                adminNote: polled.adminNote,
                failureReason: polled.failureReason,
              })
              return
            }
          } catch {
            // Keep polling on transient network hiccup
          }
        }
        return
      }

      // 3. Check stock availability (for instant balance payments)
      setCheckStep(3)
      await new Promise((resolve) => window.setTimeout(resolve, 1000))
      if (pollCancelledRef.current) return

      finalizeDecision({
        status: initialData.status === 'REJECTED_TO_BALANCE' ? 'REJECTED_TO_BALANCE' : 'APPROVED',
        stockResult: initialData.stockResult,
        adminNote: initialData.adminNote,
        failureReason: initialData.failureReason,
      })
    } catch (err) {
      if (pollCancelledRef.current) return
      const msg =
        err instanceof Error
          ? isEn
            ? `${err.message} Funds were saved safely to your CoreBit Balance.`
            : `${err.message} Dana otomatis diamankan ke Saldo CoreBit.`
          : isEn
            ? 'Could not reach verification server. Funds were saved to your CoreBit Balance.'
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
      setFormError(isEn ? 'Your cart is empty.' : 'Keranjang masih kosong.')
      return
    }
    if (customerName.trim().length < 2) {
      setFormError(isEn ? 'Please enter your full name.' : 'Masukkan nama lengkap terlebih dahulu.')
      return
    }
    if (accountMode === 'OWN_EMAIL') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
        setFormError(
          isEn
            ? 'Please enter a valid personal email for plan activation.'
            : 'Masukkan alamat email pribadi yang valid untuk aktivasi paket.',
        )
        return
      }
    }
    if (customerWhatsapp.trim().replace(/\D/g, '').length < 9) {
      setFormError(
        isEn
          ? 'Please enter an active phone number (at least 9 digits).'
          : 'Masukkan nomor telepon aktif minimal 9 digit untuk pengiriman akses.',
      )
      return
    }
    if (paymentMethod === 'BALANCE' && walletBalance < grandTotal) {
      setFormError(
        isEn
          ? 'Your CoreBit Balance is not enough for this order.'
          : 'Saldo CoreBit tidak mencukupi untuk total pesanan ini.',
      )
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

  const cryptoInfo = CRYPTO_INFO
  const displayTotal =
    stage === 'SUCCESS' || stage === 'FAILED_TO_WALLET' ? paidTotalSnapshot : grandTotal
  const usdtAmount = (displayTotal / IDR_PER_USD).toFixed(2)

  const effectiveStock = verificationResult?.updatedStock ?? stockMap
  const orderedCategories = new Set(
    orderedProductIds
      .map((id) => SUBSCRIPTIONS.find((p) => p.id === id)?.category)
      .filter(Boolean),
  )
  const alternativeProducts = SUBSCRIPTIONS.filter(
    (p) => !orderedProductIds.includes(p.id) && (effectiveStock[p.id] ?? 0) > 0,
  )
    .sort((a, b) => {
      const aSameCat = orderedCategories.has(a.category) ? 1 : 0
      const bSameCat = orderedCategories.has(b.category) ? 1 : 0
      if (aSameCat !== bSameCat) return bSameCat - aSameCat
      const aAffordable = a.price <= postRefundBalance ? 1 : 0
      const bAffordable = b.price <= postRefundBalance ? 1 : 0
      if (aAffordable !== bAffordable) return bAffordable - aAffordable
      return (effectiveStock[b.id] ?? 0) - (effectiveStock[a.id] ?? 0)
    })
    .slice(0, 3)

  const handleSelectAlternative = (alt: SubscriptionProduct) => {
    clearCart()
    addToCart(alt, {
      durationLabel: alt.durationLabel,
      customPrice: alt.price,
    })
    clearProofSelection()
    setVerificationResult(null)
    setFailureMessage('')
    setFormError('')
    setStockCheckError('')
    setPaymentMethod(postRefundBalance >= alt.price ? 'BALANCE' : isEn ? 'CRYPTO' : 'QRIS')
    setStage('FORM')
  }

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
      setStockCheckError(
        isEn
          ? 'Your cart is empty, there are no items to verify.'
          : 'Keranjang kosong, tidak ada item untuk dicek stoknya.',
      )
      return
    }
    if (!proofFile) {
      setStockCheckError(
        isEn
          ? 'Please upload a payment proof screenshot first.'
          : 'Unggah screenshot bukti pembayaran terlebih dahulu sebelum cek stok.',
      )
      return
    }
    await runStockAndSellerVerification(
      orderRef,
      paidTotalSnapshot || grandTotal,
      paymentMethod,
      proofFile,
    )
  }

  const buildOrderReceiptText = () => {
    if (!verificationResult) return ''
    const lines = [
      `Order #${verificationResult.orderRef}`,
      `Merchant: ${MERCHANT_QRIS_NAME}`,
      `${isEn ? 'Name' : 'Nama'}: ${customerName}`,
      `${isEn ? 'Phone' : 'Telepon'}: ${customerWhatsapp}`,
      `${isEn ? 'Account Option' : 'Opsi Akun'}: ${
        accountMode === 'OWN_EMAIL'
          ? `${isEn ? 'Own Email' : 'Email Sendiri'} (${customerEmail})`
          : isEn
            ? 'Managed New Account'
            : 'Dibuatkan Akun Baru'
      }`,
      `${isEn ? 'Payment Method' : 'Metode Bayar'}: ${
        paymentMethod === 'QRIS'
          ? `QRIS (${MERCHANT_QRIS_NAME})`
          : paymentMethod === 'BALANCE'
            ? isEn
              ? 'CoreBit Balance'
              : 'Saldo CoreBit'
            : cryptoInfo.label
      }`,
      `Total: ${formatPrice(paidTotalSnapshot, locale)}`,
      ...(verificationResult.proof
        ? [
            `${isEn ? 'Payment Proof' : 'Bukti Pembayaran'}: ${verificationResult.proof.id} (${verificationResult.proof.fileName})`,
          ]
        : []),
      '',
      isEn ? 'Stock Check Result:' : 'Hasil Cek Stok:',
      ...verificationResult.items.map(
        (it) =>
          `- ${it.name} (${formatDurationLabel(it.durationLabel, locale)}) x${it.requestedQty}: ${
            it.stockStatus === 'READY'
              ? `Ready (${it.slotCodes.join(', ')})`
              : it.stockStatus === 'PARTIAL'
                ? `${isEn ? 'Partially Ready' : 'Sebagian Ready'} (${it.reservedQty}/${it.requestedQty})`
                : isEn
                  ? 'Restock Queue'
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
                aria-label={isEn ? 'Close checkout' : 'Tutup halaman checkout'}
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F8FE] text-[#0B1E3D] hover:bg-[#E0F2FE]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            {stage === 'FORM' && (
              <form onSubmit={handleProceedPayment} className="space-y-4">
                <div className="pr-10">
                  <h2 id="checkout-title" className="text-xl font-extrabold text-[#0B1E3D]">
                    {isEn ? 'Order Checkout' : 'Checkout Pesanan'}
                  </h2>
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
                          {item.name} ({formatDurationLabel(item.durationLabel, locale)}) x{item.quantity}
                        </span>
                        <span className="font-mono-num font-bold">
                          {formatPrice(item.unitPrice * item.quantity, locale)}
                        </span>
                      </div>
                    ))}
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#0369A1]">
                        <span>{isEn ? `Discount (${promoCode})` : `Diskon (${promoCode})`}</span>
                        <span className="font-mono-num font-bold">
                          -{formatPrice(discountAmount, locale)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-[#C5DCF7] pt-2 text-sm font-extrabold text-[#0F3D91]">
                      <span>Total</span>
                      <span className="font-mono-num">
                        {formatPrice(grandTotal, locale)}
                        {paymentMethod === 'CRYPTO' && (
                          <span className="ml-1.5 text-xs font-semibold text-[#435D80]">
                            (~{usdtAmount} USDT)
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Step 1: Account Option */}
                <div>
                  <span className="mb-2 block text-xs font-bold text-[#0B1E3D]">
                    {isEn ? '1. Account Option' : '1. Opsi Akun'}
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setAccountMode('OWN_EMAIL')}
                      className={`flex min-h-[68px] items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                        accountMode === 'OWN_EMAIL'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <Mail className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-xs font-extrabold">
                          {isEn ? 'Use Own Email' : 'Pakai Email Sendiri'}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug opacity-80">
                          {isEn ? 'Activate on your email' : 'Aktivasi ke email pribadimu'}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccountMode('MANAGED_ACCOUNT')}
                      className={`flex min-h-[68px] items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                        accountMode === 'MANAGED_ACCOUNT'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-xs font-extrabold">
                          {isEn ? 'Managed New Account' : 'Dibuatkan Akun Baru'}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug opacity-80">
                          {isEn ? 'Ready login sent to phone' : 'Akun siap pakai dikirim ke telepon'}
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
                        {isEn ? 'Full Name' : 'Nama Lengkap'}
                      </label>
                      <input
                        id="buyer-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={isEn ? 'Your name' : 'Nama kamu'}
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-sm text-[#0B1E3D]"
                      />
                    </div>
                    <div>
                      <label htmlFor="buyer-wa" className="mb-1 block text-xs font-bold text-[#0B1E3D]">
                        {isEn ? 'Phone Number' : 'Nomor Telepon'}
                      </label>
                      <input
                        id="buyer-wa"
                        type="tel"
                        required
                        value={customerWhatsapp}
                        onChange={(e) => setCustomerWhatsapp(e.target.value)}
                        placeholder={isEn ? '+1 / +62 xxxxxxxxxx' : '08xxxxxxxxxx'}
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-sm text-[#0B1E3D]"
                      />
                    </div>
                  </div>

                  {accountMode === 'OWN_EMAIL' ? (
                    <div>
                      <label htmlFor="buyer-email" className="mb-1 block text-xs font-bold text-[#0B1E3D]">
                        {isEn ? 'Activation Email' : 'Email Aktivasi'}
                      </label>
                      <input
                        id="buyer-email"
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder={isEn ? 'you@gmail.com' : 'emailkamu@gmail.com'}
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-sm text-[#0B1E3D]"
                      />
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="managed-note" className="mb-1 block text-xs font-bold text-[#0B1E3D]">
                        {isEn ? 'Note (Optional)' : 'Catatan (Opsional)'}
                      </label>
                      <input
                        id="managed-note"
                        type="text"
                        value={preferredNote}
                        onChange={(e) => setPreferredNote(e.target.value)}
                        placeholder={
                          isEn
                            ? 'Preferred account name or extra note'
                            : 'Request nama akun atau catatan lain'
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3.5 text-sm text-[#0B1E3D]"
                      />
                    </div>
                  )}
                </div>

                {/* Step 2: Payment Method */}
                <div>
                  <span className="mb-2 block text-xs font-bold text-[#0B1E3D]">
                    {isEn ? '2. Payment Method' : '2. Metode Pembayaran'}
                  </span>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('QRIS')}
                      className={`flex min-h-[68px] items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                        paymentMethod === 'QRIS'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <QrCode className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-sm font-extrabold">QRIS</span>
                        <span className="block text-[11px] opacity-80">
                          {isEn ? 'ID e-wallet & bank' : 'E-wallet & m-banking'}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CRYPTO')}
                      className={`flex min-h-[68px] items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${
                        paymentMethod === 'CRYPTO'
                          ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                          : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                        <Coins className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <div>
                        <span className="block text-sm font-extrabold">BNB Chain</span>
                        <span className="block text-[11px] opacity-80">USDT (BEP-20)</span>
                      </div>
                    </button>
                  </div>

                  {walletBalance > 0 && (
                    <button
                      type="button"
                      disabled={walletBalance < grandTotal}
                      onClick={() => setPaymentMethod('BALANCE')}
                      className={`mt-2.5 flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors ${
                        walletBalance < grandTotal
                          ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]'
                          : paymentMethod === 'BALANCE'
                            ? 'border-[#0F3D91] bg-[#E8F3FF] text-[#0F3D91]'
                            : 'border-[#DCE8F8] bg-white text-[#435D80] hover:border-[#7DD3FC]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-xs">
                          <Wallet className="h-4.5 w-4.5" aria-hidden="true" />
                        </span>
                        <div>
                          <span className="block text-sm font-extrabold">
                            {isEn ? 'CoreBit Balance' : 'Saldo CoreBit'}
                          </span>
                          <span className="block text-[11px] opacity-80">
                            {walletBalance >= grandTotal
                              ? isEn
                                ? 'Pay directly from balance'
                                : 'Bayar langsung dari saldo'
                              : isEn
                                ? 'Insufficient balance'
                                : 'Saldo belum mencukupi'}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono-num shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-[#0F3D91] shadow-xs">
                        {formatPrice(walletBalance, locale)}
                      </span>
                    </button>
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
                  {paymentMethod === 'BALANCE'
                    ? isEn
                      ? `Pay with Balance (${formatPrice(grandTotal, locale)})`
                      : `Bayar dengan Saldo (${formatPrice(grandTotal, locale)})`
                    : isEn
                      ? 'Continue to Payment'
                      : 'Lanjut ke Pembayaran'}
                </button>
              </form>
            )}

            {stage === 'PAY' && (
              <div className="space-y-4">
                <div className="pr-10">
                  <p className="text-xs font-semibold text-[#435D80]">
                    Order #{orderRef} ·{' '}
                    {accountMode === 'OWN_EMAIL'
                      ? isEn
                        ? 'Own Email'
                        : 'Email Sendiri'
                      : isEn
                        ? 'Managed Account'
                        : 'Akun Dibuatkan'}
                  </p>
                  <h2 id="checkout-title" className="mt-0.5 text-lg font-extrabold text-[#0B1E3D]">
                    {paymentMethod === 'QRIS'
                      ? isEn
                        ? 'Complete QRIS Payment'
                        : 'Selesaikan Pembayaran QRIS'
                      : isEn
                        ? `Pay via ${cryptoInfo.label}`
                        : `Bayar via ${cryptoInfo.label}`}
                  </h2>
                </div>

                {/* Compact 3-step payment progress */}
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F3F8FE] p-1">
                  {[
                    { num: 1, label: isEn ? 'Pay' : 'Bayar', active: true, done: false },
                    { num: 2, label: isEn ? 'Proof' : 'Bukti', active: false, done: false },
                    { num: 3, label: isEn ? 'Verify' : 'Verifikasi', active: false, done: false },
                  ].map((s) => (
                    <div
                      key={s.num}
                      className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                        s.active
                          ? 'bg-[#0F3D91] text-white shadow-xs'
                          : 'text-[#526D91]'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          s.active ? 'bg-white/20 text-white' : 'bg-[#DCE8F8] text-[#435D80]'
                        }`}
                      >
                        {s.num}
                      </span>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>

                {paymentMethod === 'QRIS' ? (
                  <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-white shadow-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E8F1FC] bg-[#F8FBFF] px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#526D91]">
                          {isEn ? 'Verified Merchant' : 'Merchant Resmi'}
                        </p>
                        <p className="truncate text-sm font-extrabold text-[#0B1E3D]">
                          {MERCHANT_QRIS_NAME}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#E0F2FE] px-2.5 py-1 text-[11px] font-extrabold text-[#0F3D91]">
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                        QRIS
                      </span>
                    </div>

                    <div className="flex flex-col items-center bg-[#FAFCFF] px-4 py-5 sm:px-6">
                      <div className="rounded-2xl border border-[#DCE8F8] bg-white p-3 shadow-xs">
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
                      <p className="mt-3 text-center text-[11px] font-medium text-[#526D91]">
                        {isEn
                          ? 'Scan with GoPay, OVO, DANA, ShopeePay, or mobile banking'
                          : 'Scan lewat GoPay, OVO, DANA, ShopeePay, atau Mobile Banking'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8F1FC] bg-white px-4 py-3.5">
                      <div>
                        <p className="text-[11px] font-medium text-[#526D91]">
                          {isEn ? 'Exact Amount (IDR)' : 'Total Bayar'}
                        </p>
                        <p className="font-mono-num text-xl font-extrabold text-[#0F3D91]">
                          {formatRupiah(grandTotal)}
                        </p>
                        {isEn && (
                          <p className="font-mono-num text-[11px] text-[#526D91]">
                            ≈ {formatPrice(grandTotal, 'en')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyText(String(grandTotal), 'nominal')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C5DCF7] bg-[#F8FBFF] px-3.5 text-xs font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                        >
                          {copiedNominal ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              {isEn ? 'Copied' : 'Tersalin'}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              {isEn ? 'Copy' : 'Salin'}
                            </>
                          )}
                        </button>
                        <a
                          href="/images/qris-corebit.jpg"
                          download="QRIS-CoreBit-Store.jpg"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C5DCF7] bg-[#F8FBFF] px-3.5 text-xs font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          {isEn ? 'Save QR' : 'Simpan QR'}
                        </a>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-white shadow-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-[#E8F1FC] bg-[#F8FBFF] px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#B45309]">
                          <Coins className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-[11px] font-medium text-[#526D91]">
                            {isEn ? 'Network' : 'Jaringan'}
                          </p>
                          <p className="text-xs font-extrabold text-[#0B1E3D]">
                            BNB Chain (BEP-20)
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center rounded-lg bg-[#E0F2FE] px-2.5 py-1 text-[11px] font-extrabold text-[#0F3D91]">
                        USDT · BEP-20
                      </span>
                    </div>

                    <div className="space-y-3.5 p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E8F1FC] bg-[#F8FBFF] px-3.5 py-3">
                        <div>
                          <p className="text-[11px] font-medium text-[#526D91]">
                            {isEn ? 'Exact Amount to Send' : 'Nominal Transfer'}
                          </p>
                          <p className="font-mono-num text-2xl font-extrabold text-[#0F3D91]">
                            {usdtAmount} USDT
                          </p>
                          <p className="text-[11px] text-[#526D91]">
                            ≈ {formatPrice(grandTotal, locale)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyText(usdtAmount, 'nominal')}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[#C5DCF7] bg-white px-3.5 text-xs font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                        >
                          {copiedNominal ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              {isEn ? 'Copied' : 'Tersalin'}
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              {isEn ? 'Copy' : 'Salin'}
                            </>
                          )}
                        </button>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-[#526D91]">
                          {isEn ? 'Destination Wallet Address' : 'Alamat Wallet Tujuan'}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2.5 rounded-xl border border-[#DCE8F8] bg-[#FAFCFF] px-3.5 py-2.5">
                          <span className="font-mono-num break-all text-xs font-bold leading-relaxed text-[#0B1E3D]">
                            {cryptoInfo.address}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyText(cryptoInfo.address, 'addr')}
                            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#C5DCF7] bg-white px-3 text-xs font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                          >
                            {copiedAddr ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                {isEn ? 'Copied' : 'Tersalin'}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                {isEn ? 'Copy' : 'Salin'}
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-[11px] font-medium text-[#92400E]">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {isEn
                            ? 'Make sure to send USDT via BNB Chain (BEP-20) so verification succeeds.'
                            : 'Pastikan mengirim USDT melalui jaringan BNB Chain (BEP-20) agar verifikasi berhasil.'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setStage('FORM')}
                    className="min-h-[46px] rounded-full border border-[#DCE8F8] bg-white px-5 text-xs font-bold text-[#435D80] transition-colors hover:bg-[#F3F8FE]"
                  >
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStockCheckError('')
                      setStage('UPLOAD_PROOF')
                    }}
                    className="min-h-[46px] flex-1 whitespace-nowrap rounded-full bg-[#0F3D91] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#092966]"
                  >
                    {isEn ? 'I Have Paid' : 'Saya Sudah Bayar'}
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
                    {isEn ? 'Upload Payment Proof' : 'Kirim Bukti Pembayaran'}
                  </h2>
                </div>

                {/* Compact 3-step payment progress */}
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F3F8FE] p-1">
                  {[
                    { num: 1, label: isEn ? 'Pay' : 'Bayar', active: false, done: true },
                    { num: 2, label: isEn ? 'Proof' : 'Bukti', active: true, done: false },
                    { num: 3, label: isEn ? 'Verify' : 'Verifikasi', active: false, done: false },
                  ].map((s) => (
                    <div
                      key={s.num}
                      className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold ${
                        s.active
                          ? 'bg-[#0F3D91] text-white shadow-xs'
                          : s.done
                            ? 'bg-[#E0F2FE] text-[#0F3D91]'
                            : 'text-[#526D91]'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          s.active
                            ? 'bg-white/20 text-white'
                            : s.done
                              ? 'bg-[#0F3D91] text-white'
                              : 'bg-[#DCE8F8] text-[#435D80]'
                        }`}
                      >
                        {s.done ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : s.num}
                      </span>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-white">
                  <div className="flex items-center justify-between gap-2 border-b border-[#E8F1FC] bg-[#F8FBFF] px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#526D91]">
                        {paymentMethod === 'QRIS'
                          ? 'Merchant'
                          : isEn
                            ? 'Network'
                            : 'Jaringan'}
                      </p>
                      <p className="truncate text-xs font-extrabold text-[#0B1E3D]">
                        {paymentMethod === 'QRIS' ? MERCHANT_QRIS_NAME : cryptoInfo.chain}
                      </p>
                    </div>
                    <p className="font-mono-num shrink-0 text-sm font-extrabold text-[#0F3D91]">
                      {paymentMethod === 'QRIS'
                        ? formatRupiah(grandTotal)
                        : `${usdtAmount} USDT`}
                    </p>
                  </div>

                  <div className="space-y-3.5 p-4">
                    <div>
                      <span className="mb-1.5 block text-xs font-bold text-[#0B1E3D]">
                        {isEn ? 'Payment Screenshot' : 'Screenshot Bukti Transfer'}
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
                            {isEn
                              ? 'Choose or drag payment proof image'
                              : 'Pilih atau seret gambar bukti bayar'}
                          </span>
                          <span className="mt-1 text-[11px] text-[#526D91]">
                            {isEn
                              ? 'JPG, PNG, or WEBP (max 5 MB)'
                              : 'Format JPG, PNG, atau WEBP (maks. 5 MB)'}
                          </span>
                        </label>
                      ) : (
                        <div className="overflow-hidden rounded-2xl border border-[#DCE8F8] bg-[#F8FBFF]">
                          <div className="flex justify-center bg-white p-3">
                            <img
                              src={proofPreviewUrl}
                              alt={isEn ? 'Payment proof preview' : 'Preview bukti pembayaran'}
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
                                {isEn ? 'Change' : 'Ganti'}
                              </button>
                              <button
                                type="button"
                                onClick={clearProofSelection}
                                aria-label={isEn ? 'Remove payment proof' : 'Hapus bukti pembayaran'}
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
                          ? isEn
                            ? 'Sender Name / Ref No. (Optional)'
                            : 'Nama Pengirim / No. Referensi (Opsional)'
                          : isEn
                            ? 'TX Hash / Transaction Note (Optional)'
                            : 'TX Hash / Catatan Transaksi (Opsional)'}
                      </label>
                      <input
                        id="proof-ref-note"
                        type="text"
                        value={proofRefNote}
                        onChange={(e) => setProofRefNote(e.target.value)}
                        placeholder={
                          paymentMethod === 'QRIS'
                            ? isEn
                              ? 'e.g. Alex / DANA'
                              : 'Contoh: Budi / DANA'
                            : isEn
                              ? 'e.g. 0x8f3a... or TXID'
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
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[46px] flex-1 whitespace-nowrap rounded-full bg-[#0F3D91] px-5 text-sm font-extrabold text-white transition-colors hover:bg-[#092966]"
                  >
                    {isEn ? 'Submit Proof & Check Stock' : 'Kirim Bukti & Cek Stok'}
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
                      {String(elapsedSeconds).padStart(2, '0')} {isEn ? 'sec' : 'dtk'}
                    </span>
                  </div>
                  <h2 id="checkout-title" className="mt-2.5 text-xl font-extrabold text-[#0B1E3D]">
                    {checkStep === 1
                      ? paymentMethod === 'BALANCE'
                        ? isEn
                          ? 'Validating CoreBit Balance...'
                          : 'Memvalidasi Saldo CoreBit...'
                        : isEn
                          ? 'Uploading Payment Proof...'
                          : 'Mengunggah Bukti Pembayaran...'
                      : checkStep === 2
                        ? paymentMethod === 'BALANCE'
                          ? isEn
                            ? 'Verifying Payment...'
                            : 'Memverifikasi Pembayaran...'
                          : isEn
                            ? 'Waiting for Admin Confirmation...'
                            : 'Menunggu Konfirmasi Admin...'
                        : isEn
                          ? 'Checking Stock Availability...'
                          : 'Mengecek Ketersediaan Stok...'}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#435D80]">
                    {checkStep === 2 && paymentMethod !== 'BALANCE'
                      ? isEn
                        ? 'Your payment proof has been received. Please wait while our admin reviews and confirms your order.'
                        : 'Bukti pembayaran sudah diterima. Mohon tunggu admin memeriksa & mengonfirmasi pesananmu.'
                      : isEn
                        ? 'Please wait a moment while we process your order.'
                        : 'Mohon tunggu sebentar, pesanan sedang diproses.'}
                  </p>
                </div>

                <div className="mx-auto max-w-md">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8F1FC]">
                    <motion.div
                      initial={{ width: '18%' }}
                      animate={{
                        width:
                          checkStep === 1 ? '33%' : checkStep === 2 ? '68%' : '94%',
                      }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className="h-full rounded-full bg-[#0F3D91]"
                    />
                  </div>
                </div>

                <div className="mx-auto max-w-md space-y-2.5 text-left">
                  {[
                    {
                      step: 1,
                      label:
                        paymentMethod === 'BALANCE'
                          ? isEn
                            ? 'Validate CoreBit Balance'
                            : 'Memvalidasi Saldo CoreBit'
                          : isEn
                            ? 'Upload payment proof'
                            : 'Unggah bukti pembayaran',
                    },
                    {
                      step: 2,
                      label:
                        paymentMethod === 'BALANCE'
                          ? isEn
                            ? 'Verify payment'
                            : 'Memverifikasi pembayaran'
                          : isEn
                            ? 'Waiting for admin confirmation'
                            : 'Menunggu konfirmasi admin',
                    },
                    {
                      step: 3,
                      label: isEn
                        ? `Check stock availability (${cart.length} plan${cart.length > 1 ? 's' : ''})`
                        : `Cek ketersediaan stok (${cart.length} paket)`,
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
              <div className="space-y-4 py-2 text-center">
                <div
                  className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                    verificationResult.overallStatus === 'ALL_IN_STOCK'
                      ? 'bg-[#E0F2FE] text-[#0F3D91]'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {verificationResult.overallStatus === 'ALL_IN_STOCK' ? (
                    <PackageCheck className="h-7 w-7" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-7 w-7" aria-hidden="true" />
                  )}
                </div>

                <div>
                  <span className="inline-block rounded-full bg-[#F3F8FE] px-3 py-1 text-xs font-bold text-[#0369A1]">
                    Order #{verificationResult.orderRef}
                  </span>
                  <h2 id="checkout-title" className="mt-2 text-xl font-extrabold text-[#0B1E3D]">
                    {verificationResult.overallStatus === 'ALL_IN_STOCK'
                      ? isEn
                        ? 'Order Confirmed'
                        : 'Pesanan Diterima'
                      : isEn
                        ? 'Partially Ready'
                        : 'Sebagian Paket Ready'}
                  </h2>
                  <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[#435D80]">
                    {accountMode === 'OWN_EMAIL' ? (
                      <>
                        {isEn ? 'Activation is being processed for ' : 'Aktivasi diproses ke '}
                        <span className="font-semibold text-[#0B1E3D]">{customerEmail}</span> &amp;{' '}
                        <span className="font-mono-num font-semibold text-[#0B1E3D]">
                          {customerWhatsapp}
                        </span>
                        .
                      </>
                    ) : (
                      <>
                        {isEn
                          ? 'Account details will be sent to '
                          : 'Detail akun dikirim ke '}
                        <span className="font-mono-num font-semibold text-[#0B1E3D]">
                          {customerWhatsapp}
                        </span>
                        .
                      </>
                    )}
                  </p>
                </div>

                {adminDeliveryNote && (
                  <div className="rounded-2xl border border-[#7DD3FC] bg-[#E8F3FF] px-4 py-3 text-left text-xs text-[#0B1E3D]">
                    <p className="text-[11px] font-extrabold text-[#0F3D91]">
                      {isEn ? 'Admin Note' : 'Catatan Admin'}
                    </p>
                    <p className="mt-0.5 leading-relaxed">{adminDeliveryNote}</p>
                  </div>
                )}

                <div className="rounded-2xl border border-[#DCE8F8] bg-[#F8FBFF] p-4 text-left">
                  <div className="space-y-2">
                    {verificationResult.items.map((item) => (
                      <div
                        key={`${item.productId}-${item.durationLabel}`}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-[#0B1E3D]">
                          {item.name} ({formatDurationLabel(item.durationLabel, locale)}) x{item.requestedQty}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            item.stockStatus === 'READY'
                              ? 'bg-[#E0F2FE] text-[#0369A1]'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.stockStatus === 'READY'
                            ? 'Ready'
                            : item.stockStatus === 'PARTIAL'
                              ? `Ready ${item.reservedQty}/${item.requestedQty}`
                              : 'Restock'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#DCE8F8] pt-2.5 text-xs">
                    <span className="font-semibold text-[#526D91]">
                      {isEn ? 'Total Paid' : 'Total Dibayar'}
                    </span>
                    <span className="font-mono-num text-sm font-extrabold text-[#0F3D91]">
                      {formatPrice(paidTotalSnapshot, locale)}
                    </span>
                  </div>
                </div>

                {refundedAmount > 0 && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#7DD3FC] bg-[#E8F3FF] px-4 py-3 text-left text-xs">
                    <span className="inline-flex items-center gap-2 font-bold text-[#0F3D91]">
                      <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {isEn ? 'Refund credited: +' : 'Selisih masuk Saldo: +'}
                      {formatPrice(refundedAmount, locale)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleClose()
                        setWalletModalOpen(true)
                      }}
                      className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#0F3D91] shadow-xs"
                    >
                      {isEn ? 'View Balance' : 'Lihat Saldo'}
                    </button>
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void handleCopyText(buildOrderReceiptText(), 'receipt')}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C5DCF7] bg-white px-5 text-xs font-bold text-[#0F3D91] hover:bg-[#F3F8FE]"
                  >
                    {copiedReceipt ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {isEn ? 'Copied' : 'Tersalin'}
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        {isEn ? 'Copy Summary' : 'Salin Ringkasan'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="min-h-[44px] flex-1 rounded-full bg-[#0F3D91] px-6 text-sm font-bold text-white hover:bg-[#092966]"
                  >
                    {isEn ? 'Back to Store' : 'Kembali ke Toko'}
                  </button>
                </div>
              </div>
            )}

            {stage === 'FAILED_TO_WALLET' && (
              <div className="space-y-4 py-1 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                  <AlertTriangle className="h-7 w-7" aria-hidden="true" />
                </div>

                <div>
                  <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    Order #{orderRef} ·{' '}
                    {verificationResult?.overallStatus === 'OUT_OF_STOCK'
                      ? isEn
                        ? 'Out of Stock'
                        : 'Stok Habis'
                      : isEn
                        ? 'Verification Failed'
                        : 'Verifikasi Gagal'}
                  </span>
                  <h2 id="checkout-title" className="mt-2 text-xl font-extrabold text-[#0B1E3D]">
                    {verificationResult?.overallStatus === 'OUT_OF_STOCK'
                      ? isEn
                        ? 'Out of Stock, Saved to Balance'
                        : 'Stok Habis, Dana Masuk Saldo'
                      : isEn
                        ? 'Funds Saved to CoreBit Balance'
                        : 'Dana Tersimpan di Saldo CoreBit'}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#435D80]">
                    {failureMessage ||
                      (isEn
                        ? 'This plan is out of stock. Funds were saved automatically to your CoreBit Balance and can be used for another plan.'
                        : 'Stok paket sedang habis. Dana otomatis tersimpan ke Saldo CoreBit dan bisa langsung dipakai untuk produk lain.')}
                  </p>
                </div>

                <div className="overflow-hidden rounded-2xl bg-[#0F3D91] p-4 text-left text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-100">
                      <Wallet className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
                      {isEn ? 'Your CoreBit Balance' : 'Saldo CoreBit Kamu'}
                    </span>
                    {paymentMethod !== 'BALANCE' && refundedAmount > 0 && (
                      <span className="font-mono-num rounded-full bg-[#7DD3FC] px-2.5 py-0.5 text-[11px] font-extrabold text-[#08214D]">
                        +{formatPrice(refundedAmount, locale)}
                      </span>
                    )}
                  </div>
                  <p className="font-mono-num mt-1.5 text-2xl font-extrabold tracking-tight">
                    {formatPrice(postRefundBalance, locale)}
                  </p>
                </div>

                {alternativeProducts.length > 0 && (
                  <div className="space-y-2.5 text-left">
                    <p className="text-xs font-extrabold text-[#0B1E3D]">
                      {isEn ? 'Available Alternative Plans' : 'Produk Lain yang Masih Ready'}
                    </p>
                    <div className="space-y-2">
                      {alternativeProducts.map((alt) => {
                        const readyStock = effectiveStock[alt.id] ?? 0
                        const canUseSaldo = postRefundBalance >= alt.price
                        return (
                          <div
                            key={alt.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-[#DCE8F8] bg-[#F8FBFF] p-3"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <ServiceLogo productId={alt.id} className="h-9 w-9 shrink-0" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-extrabold text-[#0B1E3D]">
                                  {alt.name}
                                </p>
                                <p className="text-[11px] text-[#526D91]">
                                  {formatDurationLabel(alt.durationLabel, locale)} ·{' '}
                                  {isEn ? `Stock ${readyStock}` : `Stok ${readyStock}`}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="font-mono-num text-xs font-extrabold text-[#0F3D91]">
                                {formatPrice(alt.price, locale)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleSelectAlternative(alt)}
                                className="min-h-[34px] rounded-full bg-[#0F3D91] px-3 text-[11px] font-bold text-white transition-colors hover:bg-[#092966]"
                              >
                                {canUseSaldo
                                  ? isEn
                                    ? 'Use Balance'
                                    : 'Pakai Saldo'
                                  : isEn
                                    ? 'Select'
                                    : 'Pilih'}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      handleClose()
                      setWalletModalOpen(true)
                    }}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full border border-[#C5DCF7] bg-white px-5 text-xs font-bold text-[#0F3D91] hover:bg-[#F3F8FE]"
                  >
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'View Balance' : 'Lihat Saldo'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="min-h-[44px] flex-1 rounded-full bg-[#0F3D91] px-6 text-sm font-bold text-white hover:bg-[#092966]"
                  >
                    {isEn ? 'Back to Store' : 'Kembali ke Toko'}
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
