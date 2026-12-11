'use client'

import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Clock,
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
  UserCog,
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
  | 'STEP_EMAIL'
  | 'STEP_ACTIVATION'
  | 'STEP_SUMMARY'
  | 'STEP_PAY'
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
    subtotal,
    grandTotal,
    discountAmount,
    promoCode,
    applyPromoCode,
    checkoutOpen,
    setCheckoutOpen,
    setCartDrawerOpen,
    addToCart,
    clearCart,
    stockMap,
    applyStockSnapshot,
    walletBalance,
    creditWallet,
    debitWallet,
    setWalletModalOpen,
    user,
    recordCompletedOrder,
  } = useStore()

  const isEn = locale === 'en'

  const [accountMode, setAccountMode] = useState<AccountSetupMode>('MANAGED_ACCOUNT')
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerWhatsapp, setCustomerWhatsapp] = useState('')
  const [preferredNote, setPreferredNote] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS')
  const [couponInput, setCouponInput] = useState('')
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; message: string } | null>(null)
  const [showProofUpload, setShowProofUpload] = useState(false)

  const [formError, setFormError] = useState('')
  const [stockCheckError, setStockCheckError] = useState('')
  const [stage, setStage] = useState<CheckoutStage>('STEP_EMAIL')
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
    if (user?.email && !customerEmail) {
      setCustomerEmail(user.email)
      if (!customerName && user.name) setCustomerName(user.name)
    }
  }, [user, customerEmail, customerName])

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
      setStage('STEP_EMAIL')
      setCustomerName('')
      setCustomerEmail('')
      setCustomerWhatsapp('')
      setPreferredNote('')
      setProofRefNote('')
      setCouponInput('')
      setCouponFeedback(null)
      setShowProofUpload(false)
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
    const resolvedName =
      customerName.trim() || customerEmail.trim().split('@')[0] || 'Pembeli'
    formData.append('customerName', resolvedName)
    if (customerEmail.trim()) formData.append('customerEmail', customerEmail.trim())
    formData.append('customerWhatsapp', customerWhatsapp.trim() || '-')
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
        recordCompletedOrder({
          orderRef: activeOrderRef,
          status: 'REJECTED_TO_BALANCE',
          customerEmail: customerEmail.trim(),
          accountMode,
          paymentMethod: activeMethod,
          totalAmount: activeTotal,
          items: itemsPayload,
          note: reason,
          createdAt: new Date().toISOString(),
        })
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

      recordCompletedOrder({
        orderRef: activeOrderRef,
        status: 'APPROVED',
        customerEmail: customerEmail.trim(),
        accountMode,
        paymentMethod: activeMethod,
        totalAmount: activeTotal,
        items: itemsPayload.map((it) => {
          const matched = payload.stockResult?.items.find(
            (r) => r.productId === it.productId && r.durationLabel === it.durationLabel,
          )
          return {
            ...it,
            ...(matched?.slotCodes?.length ? { slotCodes: matched.slotCodes } : {}),
          }
        }),
        createdAt: new Date().toISOString(),
      })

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

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())

  const handleNextFromEmail = (e: React.FormEvent) => {
    e.preventDefault()
    if (cart.length === 0) {
      setFormError(isEn ? 'Your cart is empty.' : 'Keranjang masih kosong.')
      return
    }
    if (!isEmailValid) {
      setFormError(
        isEn
          ? 'Please enter a valid delivery email address to continue.'
          : 'Isi email pengiriman yang valid untuk lanjut.',
      )
      return
    }
    if (!customerName.trim()) {
      setCustomerName(customerEmail.trim().split('@')[0] || 'Pembeli')
    }
    setFormError('')
    setStage('STEP_ACTIVATION')
  }

  const handleNextFromSummary = () => {
    if (cart.length === 0) {
      setFormError(isEn ? 'Your cart is empty.' : 'Keranjang masih kosong.')
      return
    }
    const nextOrderRef = orderRef || `CB-${Date.now().toString().slice(-6)}`
    setOrderRef(nextOrderRef)
    setPaidTotalSnapshot(grandTotal)
    setFormError('')
    setStockCheckError('')
    setShowProofUpload(false)
    setStage('STEP_PAY')
  }

  const handleApplyCoupon = () => {
    const res = applyPromoCode(couponInput)
    setCouponFeedback(res)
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
    setStage('STEP_EMAIL')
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

  const handleSubmitProofAndCheckStock = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (cart.length === 0) {
      setStockCheckError(
        isEn
          ? 'Your cart is empty, there are no items to verify.'
          : 'Keranjang kosong, tidak ada item untuk dicek stoknya.',
      )
      return
    }
    const activeRef = orderRef || `CB-${Date.now().toString().slice(-6)}`
    if (!orderRef) setOrderRef(activeRef)

    if (paymentMethod === 'BALANCE') {
      if (walletBalance < grandTotal) {
        setStockCheckError(
          isEn
            ? 'Your CoreBit Balance is not enough for this order.'
            : 'Saldo CoreBit tidak mencukupi untuk total pesanan ini.',
        )
        return
      }
      await runStockAndSellerVerification(activeRef, grandTotal, 'BALANCE', null)
      return
    }

    if (!proofFile) {
      setShowProofUpload(true)
      setStockCheckError(
        isEn
          ? 'Please upload a payment proof screenshot first.'
          : 'Unggah screenshot bukti pembayaran terlebih dahulu sebelum konfirmasi.',
      )
      return
    }
    await runStockAndSellerVerification(
      activeRef,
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
            className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[28px] sm:p-7 ${
              stage === 'STEP_EMAIL' ||
              stage === 'STEP_ACTIVATION' ||
              stage === 'STEP_SUMMARY' ||
              stage === 'STEP_PAY'
                ? 'bg-[#F2F6FC] sm:max-w-2xl'
                : 'bg-white sm:max-w-xl'
            }`}
          >
            {stage !== 'CHECKING_STOCK' && (
              <button
                type="button"
                onClick={handleClose}
                aria-label={isEn ? 'Close checkout' : 'Tutup halaman checkout'}
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE8F8] bg-white text-[#0B1E3D] transition-colors hover:bg-[#EAF3FD]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            {/* Shared Editorial Header + 4-Step Stepper for Steps 1–4 */}
            {(stage === 'STEP_EMAIL' ||
              stage === 'STEP_ACTIVATION' ||
              stage === 'STEP_SUMMARY' ||
              stage === 'STEP_PAY') && (() => {
              const currentStepNum =
                stage === 'STEP_EMAIL'
                  ? 1
                  : stage === 'STEP_ACTIVATION'
                    ? 2
                    : stage === 'STEP_SUMMARY'
                      ? 3
                      : 4
              const steps = [
                { num: 1, label: 'Email' },
                { num: 2, label: isEn ? 'Activation' : 'Aktivasi' },
                { num: 3, label: isEn ? 'Summary' : 'Ringkasan' },
                { num: 4, label: isEn ? 'Pay' : 'Bayar' },
              ]
              return (
                <div className="mb-6">
                  <div className="pr-12">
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
                    <h2
                      id="checkout-title"
                      className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0B1E3D] uppercase sm:text-3xl"
                    >
                      CHECKOUT
                    </h2>
                  </div>

                  {/* 4-Step Horizontal Stepper */}
                  <div className="mx-auto mt-5 flex max-w-lg items-start justify-between px-1">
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
                              className={`mt-1.5 text-[11px] font-semibold ${
                                active
                                  ? 'font-bold text-[#0B1E3D]'
                                  : done
                                    ? 'text-[#0B1E3D]'
                                    : 'text-[#7D90AC]'
                              }`}
                            >
                              {s.label}
                            </span>
                          </div>
                          {idx < steps.length - 1 && (
                            <div
                              className={`mt-4.5 h-[1.5px] flex-1 mx-1.5 transition-colors ${
                                currentStepNum > s.num ? 'bg-[#0B1E3D]' : 'bg-[#D5E2F4]'
                              }`}
                            />
                          )}
                        </React.Fragment>
                      )
                    })}
                  </div>
                </div>
              )
            })()}

            {/* STEP 1: EMAIL PENGIRIMAN */}
            {stage === 'STEP_EMAIL' && (
              <form onSubmit={handleNextFromEmail} className="space-y-5">
                <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-5 shadow-xs sm:p-6">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <Mail className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold tracking-tight text-[#0B1E3D] uppercase">
                        {isEn ? 'DELIVERY EMAIL' : 'EMAIL PENGIRIMAN'}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'All accounts, backup codes, 2FA codes, and access links will be sent to this email. Make sure it is valid & active.'
                          : 'Semua akun, kode cadangan, kode 2FA, dan link akses dikirim ke email ini. Pastikan valid & aktif.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <label
                      htmlFor="checkout-email-input"
                      className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]"
                    >
                      {isEn ? 'Email address' : 'Alamat email'}
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D90AC]"
                        aria-hidden="true"
                      />
                      <input
                        id="checkout-email-input"
                        type="email"
                        required
                        autoComplete="email"
                        value={customerEmail}
                        onChange={(e) => {
                          setCustomerEmail(e.target.value)
                          if (formError) setFormError('')
                        }}
                        placeholder={isEn ? 'you@email.com' : 'kamu@email.com'}
                        className="min-h-[46px] w-full rounded-xl border border-[#0B1E3D]/25 bg-white pl-10 pr-4 text-sm text-[#0B1E3D] placeholder:text-[#8CA0BC] focus:border-[#0F3D91] focus:outline-none focus:ring-2 focus:ring-[#0F3D91]/15"
                      />
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#526D91]">
                      {isEn
                        ? 'No login required. Your guest session is saved on this device so orders and refund balance stay accessible.'
                        : 'Tidak perlu login. Sesi tamu aman disimpan di perangkat ini supaya pesanan dan saldo refund tetap bisa dibuka.'}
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
                          ? 'Your order is confirmed automatically after payment proof is submitted.'
                          : 'Pesanan langsung dikonfirmasi otomatis begitu bukti pembayaran diunggah.'}
                      </p>
                    </div>
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-center text-xs font-semibold text-red-700">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutOpen(false)
                      setCartDrawerOpen(true)
                    }}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] transition-colors hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Cart' : 'Keranjang'}
                  </button>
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

            {/* STEP 2: METODE AKTIVASI */}
            {stage === 'STEP_ACTIVATION' && (
              <div className="space-y-5">
                <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-5 shadow-xs sm:p-6">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <UserCog className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold tracking-tight text-[#0B1E3D] uppercase">
                        {isEn ? 'ACTIVATION METHOD' : 'METODE AKTIVASI'}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'Choose a brand-new account from us, or use your own account for direct upgrade.'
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
                          ? 'We prepare a fresh private account and send it to your email.'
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
                          ? 'Submit your account details for direct plan upgrade.'
                          : 'Kirim data akunmu untuk di-upgrade langsung.'}
                      </span>
                    </button>
                  </div>

                  {accountMode === 'OWN_EMAIL' && (
                    <div className="mt-4">
                      <label
                        htmlFor="checkout-own-account-note"
                        className="mb-1.5 block text-xs font-semibold text-[#0B1E3D]"
                      >
                        {isEn
                          ? 'Account email / notes for upgrade (optional)'
                          : 'Email akun yang di-upgrade / catatan (opsional)'}
                      </label>
                      <input
                        id="checkout-own-account-note"
                        type="text"
                        value={preferredNote}
                        onChange={(e) => setPreferredNote(e.target.value)}
                        placeholder={
                          isEn
                            ? `Default uses ${customerEmail}`
                            : `Kosongkan jika sama dengan ${customerEmail}`
                        }
                        className="min-h-[44px] w-full rounded-xl border border-[#DCE8F8] bg-[#FAFCFF] px-3.5 text-xs text-[#0B1E3D] placeholder:text-[#8CA0BC] focus:border-[#0F3D91] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStage('STEP_EMAIL')}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] transition-colors hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage('STEP_SUMMARY')}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-colors hover:bg-[#092966]"
                  >
                    <span>{isEn ? 'Continue' : 'Lanjut'}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: RINGKASAN & TOTAL */}
            {stage === 'STEP_SUMMARY' && (
              <div className="space-y-5">
                <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-5 shadow-xs sm:p-6">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <ClipboardList className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold tracking-tight text-[#0B1E3D] uppercase">
                        {isEn ? 'SUMMARY & TOTAL' : 'RINGKASAN & TOTAL'}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'Review your order details, then continue to payment.'
                          : 'Periksa pesananmu, lalu lanjut ke pembayaran.'}
                      </p>
                    </div>
                  </div>

                  {/* Line Items */}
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

                  {/* 3 Info Rows */}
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
                        {paymentMethod === 'QRIS'
                          ? 'QRIS / E-Wallet / M-Banking'
                          : paymentMethod === 'CRYPTO'
                            ? 'Crypto (BNB / USDT)'
                            : isEn
                              ? 'CoreBit Balance'
                              : 'Saldo CoreBit'}
                      </span>
                    </div>
                  </div>

                  {/* Processing Notice */}
                  <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="text-xs">
                      <p className="font-bold text-[#0B1E3D]">
                        {isEn ? 'Instant automatic verification' : 'Verifikasi otomatis langsung'}
                      </p>
                      <p className="mt-0.5 text-[#526D91]">
                        {isEn
                          ? 'No admin wait required. Stock is reserved and your receipt is issued immediately.'
                          : 'Tanpa tunggu konfirmasi admin. Stok langsung diamankan dan detail pesanan terbit otomatis.'}
                      </p>
                    </div>
                  </div>

                  {/* Coupon Code Input */}
                  <div className="mt-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder={isEn ? 'Coupon code' : 'Kode kupon'}
                        className="min-h-[42px] flex-1 rounded-xl border border-[#0B1E3D]/25 bg-white px-3.5 text-xs text-[#0B1E3D] placeholder:text-[#8CA0BC] focus:border-[#0F3D91] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="min-h-[42px] rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] transition-colors hover:bg-[#EAF3FD]"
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

                  {/* Totals Breakdown */}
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
                        {formatPrice(grandTotal, locale)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStage('STEP_ACTIVATION')}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] transition-colors hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextFromSummary}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-colors hover:bg-[#092966]"
                  >
                    <span>{isEn ? 'Continue' : 'Lanjut'}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: PEMBAYARAN + UNGGAH BUKTI INLINE */}
            {stage === 'STEP_PAY' && (
              <form onSubmit={(e) => void handleSubmitProofAndCheckStock(e)} className="space-y-5">
                <div className="rounded-[24px] border border-[#0B1E3D]/15 bg-white p-5 shadow-xs sm:p-6">
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE8F8] bg-[#F2F6FC] text-[#0F3D91]">
                      <QrCode className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold tracking-tight text-[#0B1E3D] uppercase">
                        {isEn ? 'PAYMENT' : 'PEMBAYARAN'}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#4B607F]">
                        {isEn
                          ? 'Choose a payment method, then attach your receipt or Tx Hash.'
                          : 'Pilih metode pembayaran, lalu lampirkan bukti / Tx Hash.'}
                      </p>
                    </div>
                  </div>

                  {/* Method Switcher Tabs */}
                  <div
                    className={`mt-4 grid gap-2.5 ${
                      walletBalance >= grandTotal && grandTotal > 0
                        ? 'grid-cols-1 sm:grid-cols-3'
                        : 'grid-cols-1 sm:grid-cols-2'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethod('QRIS')
                        setStockCheckError('')
                      }}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${
                        paymentMethod === 'QRIS'
                          ? 'border-[#0B1E3D] bg-[#F4F8FF] text-[#0B1E3D] shadow-2xs'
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
                        setStockCheckError('')
                      }}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${
                        paymentMethod === 'CRYPTO'
                          ? 'border-[#0B1E3D] bg-[#F4F8FF] text-[#0B1E3D] shadow-2xs'
                          : 'border-[#DCE8F8] bg-white text-[#526D91] hover:border-[#0B1E3D]/40'
                      }`}
                    >
                      <Coins className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                      <span>Crypto (BNB / USDT)</span>
                    </button>

                    {walletBalance >= grandTotal && grandTotal > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('BALANCE')
                          setStockCheckError('')
                        }}
                        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 text-xs font-bold transition-all ${
                          paymentMethod === 'BALANCE'
                            ? 'border-[#0B1E3D] bg-[#F4F8FF] text-[#0B1E3D] shadow-2xs'
                            : 'border-[#DCE8F8] bg-white text-[#526D91] hover:border-[#0B1E3D]/40'
                        }`}
                      >
                        <Wallet className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                        <span>{isEn ? 'CoreBit Balance' : 'Saldo CoreBit'}</span>
                      </button>
                    )}
                  </div>

                  {/* QRIS Payment Panel */}
                  {paymentMethod === 'QRIS' && (
                    <div className="mt-4">
                      <p className="mb-3 text-xs text-[#526D91]">
                        {isEn
                          ? 'Scan the QR code via e-wallet or mobile banking, then upload your payment receipt.'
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
                          {formatRupiah(grandTotal)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#7D90AC]">
                          Ref #{orderRef || 'CB'}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyText(String(grandTotal), 'nominal')}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#C5DCF7] bg-white px-3.5 text-[11px] font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                          >
                            {copiedNominal ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                {isEn ? 'Copied' : 'Tersalin'}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                {isEn ? 'Copy Amount' : 'Salin Nominal'}
                              </>
                            )}
                          </button>
                          <a
                            href="/images/qris-corebit.jpg"
                            download="QRIS-CoreBit-Store.jpg"
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#C5DCF7] bg-white px-3.5 text-[11px] font-bold text-[#0F3D91] transition-colors hover:bg-[#EAF3FD]"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            {isEn ? 'Save QR' : 'Simpan QR'}
                          </a>
                        </div>
                      </div>

                      {!showProofUpload && !proofFile && (
                        <div className="mt-4 text-center">
                          <button
                            type="button"
                            onClick={() => setShowProofUpload(true)}
                            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#0F3D91] px-6 text-xs font-bold text-white transition-colors hover:bg-[#092966]"
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            {isEn ? 'Upload Payment Proof' : 'Cek Pembayaran & Unggah Bukti'}
                          </button>
                          <p className="mt-1.5 text-[11px] text-[#526D91]">
                            {isEn
                              ? 'After scanning QRIS, click above to attach your transfer screenshot.'
                              : 'Setelah scan QRIS, lanjutkan untuk menyiapkan unggahan bukti.'}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Crypto Payment Panel */}
                  {paymentMethod === 'CRYPTO' && (
                    <div className="mt-4 space-y-3 rounded-2xl border border-[#0B1E3D]/15 bg-[#F7FAFF] p-4 sm:p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B1E3D]">BNB Chain (BEP-20)</span>
                        <span className="rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0F3D91]">
                          USDT · BEP-20
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE8F8] bg-white px-3.5 py-3">
                        <div>
                          <p className="text-[11px] text-[#526D91]">
                            {isEn ? 'Exact amount to send' : 'Nominal transfer'}
                          </p>
                          <p className="font-mono-num text-xl font-extrabold text-[#0F3D91]">
                            {usdtAmount} USDT
                          </p>
                          <p className="text-[11px] text-[#7D90AC]">≈ {formatPrice(grandTotal, locale)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyText(usdtAmount, 'nominal')}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-[#C5DCF7] bg-[#F8FBFF] px-3.5 text-xs font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                        >
                          {copiedNominal ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedNominal ? (isEn ? 'Copied' : 'Tersalin') : isEn ? 'Copy' : 'Salin'}
                        </button>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-[#526D91]">
                          {isEn ? 'Destination Wallet Address' : 'Alamat Wallet Tujuan'}
                        </p>
                        <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-[#DCE8F8] bg-white px-3.5 py-2.5">
                          <span className="font-mono-num break-all text-xs font-bold text-[#0B1E3D]">
                            {cryptoInfo.address}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyText(cryptoInfo.address, 'addr')}
                            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border border-[#C5DCF7] bg-[#F8FBFF] px-3 text-[11px] font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                          >
                            {copiedAddr ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            {copiedAddr ? (isEn ? 'Copied' : 'Tersalin') : isEn ? 'Copy' : 'Salin'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Balance Payment Panel */}
                  {paymentMethod === 'BALANCE' && (
                    <div className="mt-4 rounded-2xl border border-[#0B1E3D]/15 bg-[#F7FAFF] p-5 text-center">
                      <p className="text-xs font-medium text-[#526D91]">
                        {isEn ? 'Available CoreBit Balance' : 'Saldo CoreBit Tersedia'}
                      </p>
                      <p className="font-display font-mono-num mt-1 text-2xl font-bold text-[#0F3D91]">
                        {formatPrice(walletBalance, locale)}
                      </p>
                      <p className="mt-1 text-xs text-[#526D91]">
                        {isEn
                          ? `Will deduct ${formatPrice(grandTotal, locale)} immediately upon confirmation.`
                          : `Akan memotong ${formatPrice(grandTotal, locale)} langsung saat kamu konfirmasi.`}
                      </p>
                    </div>
                  )}

                  {/* Inline Proof Upload Dropzone (for QRIS after clicking button, or always visible for Crypto) */}
                  {paymentMethod !== 'BALANCE' && (showProofUpload || paymentMethod === 'CRYPTO' || !!proofFile) && (
                    <div className="mt-4 space-y-3 border-t border-[#E6EFFA] pt-4">
                      <div>
                        <span className="mb-1.5 block text-xs font-bold text-[#0B1E3D]">
                          {isEn ? 'Upload Payment Screenshot' : 'Unggah Screenshot Bukti Pembayaran'}
                        </span>
                        <input
                          ref={fileInputRef}
                          id="payment-proof-input"
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => handleSelectProofFile(e.target.files?.[0])}
                          className="sr-only"
                        />

                        {!proofFile ? (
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
                            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
                              isDraggingProof
                                ? 'border-[#0F3D91] bg-[#E8F3FF]'
                                : 'border-[#C5DCF7] bg-[#F8FBFF] hover:border-[#0F3D91] hover:bg-[#EFF6FF]'
                            }`}
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0F3D91] shadow-2xs">
                              <ImagePlus className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span className="mt-2 text-xs font-bold text-[#0B1E3D]">
                              {isEn
                                ? 'Click to choose or drag screenshot here'
                                : 'Klik pilih file atau seret screenshot ke sini'}
                            </span>
                            <span className="mt-0.5 text-[11px] text-[#526D91]">
                              JPG, PNG, WEBP · maks 5 MB
                            </span>
                          </label>
                        ) : (
                          <div className="flex items-center gap-3 rounded-2xl border border-[#7DD3FC] bg-[#F0F9FF] p-3">
                            {proofPreviewUrl && (
                              <img
                                src={proofPreviewUrl}
                                alt="Preview bukti pembayaran"
                                className="h-14 w-14 shrink-0 rounded-xl border border-[#DCE8F8] object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[#0B1E3D]">
                                {proofFile.name}
                              </p>
                              <p className="text-[11px] text-[#0369A1]">
                                {formatFileSize(proofFile.size)} · {isEn ? 'Ready to submit' : 'Siap dikirim'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={clearProofSelection}
                              aria-label={isEn ? 'Remove proof' : 'Hapus bukti'}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#4B607F] hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="proof-ref-note"
                          className="mb-1 block text-[11px] font-semibold text-[#526D91]"
                        >
                          {paymentMethod === 'CRYPTO'
                            ? 'Tx Hash (opsional)'
                            : isEn
                              ? 'Transfer reference / note (optional)'
                              : 'Catatan / nomor referensi transfer (opsional)'}
                        </label>
                        <input
                          id="proof-ref-note"
                          type="text"
                          value={proofRefNote}
                          onChange={(e) => setProofRefNote(e.target.value)}
                          placeholder={
                            paymentMethod === 'CRYPTO'
                              ? '0x...'
                              : isEn
                                ? 'e.g. GoPay / BCA ref number'
                                : 'Contoh: No. Ref GoPay / BCA'
                          }
                          className="min-h-[40px] w-full rounded-xl border border-[#DCE8F8] bg-[#FAFCFF] px-3.5 text-xs text-[#0B1E3D] placeholder:text-[#8CA0BC] focus:border-[#0F3D91] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {stockCheckError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-center text-xs font-semibold text-red-700">
                    {stockCheckError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStockCheckError('')
                      setStage('STEP_SUMMARY')
                    }}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border border-[#0B1E3D]/30 bg-white px-5 text-xs font-bold text-[#0B1E3D] transition-colors hover:bg-[#EAF3FD]"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    {isEn ? 'Back' : 'Kembali'}
                  </button>
                  <button
                    type="submit"
                    disabled={paymentMethod !== 'BALANCE' && !proofFile}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#0F3D91] pl-6 pr-2.5 text-sm font-bold text-white transition-all hover:bg-[#092966] disabled:cursor-not-allowed disabled:bg-[#0F3D91]/45"
                  >
                    <span>{isEn ? 'Confirm Payment' : 'Konfirmasi Pembayaran'}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#38BDF8] text-[#071A38]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </div>

                {paymentMethod !== 'BALANCE' && !proofFile && (
                  <p className="text-center text-[11px] text-[#526D91]">
                    {isEn
                      ? 'Upload your payment screenshot to enable confirmation.'
                      : 'Unggah bukti pembayaran terlebih dahulu untuk mengaktifkan tombol konfirmasi.'}
                  </p>
                )}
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
                        ? isEn
                          ? 'Verifying Payment Automatically...'
                          : 'Memverifikasi Pembayaran Otomatis...'
                        : isEn
                          ? 'Checking Stock Availability...'
                          : 'Mengecek Ketersediaan Stok...'}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#435D80]">
                    {isEn
                      ? 'Please wait a moment while we confirm your order automatically.'
                      : 'Mohon tunggu sebentar, pesananmu sedang dikonfirmasi secara otomatis.'}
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
                      label: isEn
                        ? 'Verify payment automatically'
                        : 'Verifikasi pembayaran otomatis',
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
                        <span className="font-semibold text-[#0B1E3D]">{customerEmail}</span>.
                      </>
                    ) : (
                      <>
                        {isEn
                          ? 'Account details will be sent to '
                          : 'Detail akun dikirim ke '}
                        <span className="font-semibold text-[#0B1E3D]">{customerEmail}</span>.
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
