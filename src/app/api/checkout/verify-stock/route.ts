import { mkdir, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { createOrderRecord } from '@/lib/orderStore'
import {
  getStockSnapshot,
  MERCHANT_QRIS_NAME,
  verifyAndReserveStock,
  type PaymentProofMeta,
  type StockCheckRequestItem,
  type StockVerificationResponse,
} from '@/lib/stockStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_PROOF_BYTES = 5 * 1024 * 1024 // 5 MB

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || ''
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Permintaan verifikasi tidak valid.' },
        { status: 400 },
      )
    }

    const formData = await request.formData()
    const rawOrderRef = String(formData.get('orderRef') || '').trim()
    const safeOrderRef =
      rawOrderRef.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 24) || `CB-${Date.now().toString().slice(-6)}`
    const paymentMethodRaw = String(formData.get('paymentMethod') || 'QRIS').toUpperCase()
    const paymentMethod: 'QRIS' | 'CRYPTO' | 'BALANCE' =
      paymentMethodRaw === 'CRYPTO'
        ? 'CRYPTO'
        : paymentMethodRaw === 'BALANCE'
          ? 'BALANCE'
          : 'QRIS'
    const cryptoNetwork = String(formData.get('cryptoNetwork') || '').trim().slice(0, 20)
    const customerName = String(formData.get('customerName') || 'Pembeli').trim().slice(0, 80)
    const customerEmail = String(formData.get('customerEmail') || '').trim().slice(0, 120)
    const customerWhatsapp = String(formData.get('customerWhatsapp') || '').trim().slice(0, 32)
    const accountMode: 'OWN_EMAIL' | 'MANAGED_ACCOUNT' =
      String(formData.get('accountMode') || 'OWN_EMAIL') === 'MANAGED_ACCOUNT'
        ? 'MANAGED_ACCOUNT'
        : 'OWN_EMAIL'
    const preferredNote = String(formData.get('preferredNote') || '').trim().slice(0, 120)
    const totalAmount = Math.max(0, Math.round(Number(formData.get('totalAmount') || 0)))
    const referenceNote = String(formData.get('referenceNote') || '').trim().slice(0, 120)
    const rawItems = String(formData.get('items') || '')
    const proofEntry = formData.get('proofFile')
    const isBalancePayment = paymentMethod === 'BALANCE'

    let parsedItems: StockCheckRequestItem[] = []
    try {
      const candidate = JSON.parse(rawItems) as unknown
      if (Array.isArray(candidate)) {
        parsedItems = candidate as StockCheckRequestItem[]
      }
    } catch {
      return NextResponse.json(
        { error: 'Format daftar pesanan tidak valid.' },
        { status: 400 },
      )
    }

    const sanitizedItems: StockCheckRequestItem[] = parsedItems
      .filter((item) => item && typeof item.productId === 'string')
      .map((item) => ({
        productId: item.productId,
        name: String(item.name || item.productId),
        durationLabel: String(item.durationLabel || '1 Bulan'),
        quantity: Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1))),
      }))

    if (sanitizedItems.length === 0) {
      return NextResponse.json(
        { error: 'Daftar pesanan tidak boleh kosong.' },
        { status: 400 },
      )
    }

    let proofMeta: (PaymentProofMeta & { previewDataUrl?: string }) | undefined

    const isCryptoWithTxHash = paymentMethod === 'CRYPTO' && referenceNote.length >= 10

    if (!isBalancePayment) {
      if (proofEntry instanceof File && proofEntry.size > 0) {
        const mime = proofEntry.type.toLowerCase()
        const ext = ALLOWED_MIME_EXT[mime]
        if (!ext) {
          return NextResponse.json(
            { error: 'Format bukti harus gambar JPG, PNG, atau WEBP.' },
            { status: 400 },
          )
        }

        if (proofEntry.size > MAX_PROOF_BYTES) {
          return NextResponse.json(
            { error: 'Ukuran gambar bukti maksimal 5 MB.' },
            { status: 400 },
          )
        }

        const proofId = `PRF-${Date.now().toString().slice(-6)}`
        const baseUploadsDir = process.env.VERCEL
          ? path.join(os.tmpdir(), 'corebit-payment-proofs')
          : path.join(process.cwd(), 'uploads', 'payment-proofs')
        await mkdir(baseUploadsDir, { recursive: true })
        const savedFileName = `${safeOrderRef}-${proofId}${ext}`
        const buffer = Buffer.from(await proofEntry.arrayBuffer())
        await writeFile(path.join(baseUploadsDir, savedFileName), buffer)

        // Store inline data URL preview so admin panel displays proof cleanly locally & on Vercel
        const previewDataUrl = `data:${mime};base64,${buffer.toString('base64')}`

        proofMeta = {
          id: proofId,
          fileName: proofEntry.name || savedFileName,
          sizeBytes: proofEntry.size,
          ...(referenceNote ? { referenceNote } : {}),
          previewDataUrl,
        }
      } else if (isCryptoWithTxHash) {
        proofMeta = {
          id: `TX-${Date.now().toString().slice(-6)}`,
          fileName: `tx-hash-${cryptoNetwork || 'BEP20'}.txt`,
          sizeBytes: referenceNote.length,
          referenceNote,
        }
      } else {
        return NextResponse.json(
          {
            error:
              paymentMethod === 'CRYPTO'
                ? 'Masukkan Tx Hash yang valid atau unggah screenshot bukti transfer.'
                : 'Unggah screenshot bukti pembayaran terlebih dahulu.',
          },
          { status: 400 },
        )
      }
    }

    // Balance payments are already pre-verified funds inside the app: verify stock immediately and log for admin
    if (isBalancePayment) {
      const verification = verifyAndReserveStock(safeOrderRef, sanitizedItems)
      const status = verification.overallStatus === 'OUT_OF_STOCK' ? 'REJECTED_TO_BALANCE' : 'APPROVED'
      createOrderRecord({
        orderRef: safeOrderRef,
        status,
        customerName,
        customerEmail: customerEmail || undefined,
        customerWhatsapp,
        accountMode,
        preferredNote: preferredNote || undefined,
        paymentMethod: 'BALANCE',
        totalAmount,
        items: sanitizedItems,
        stockResult: verification,
        failureReason: verification.failureReason,
      })

      return NextResponse.json({
        orderRef: safeOrderRef,
        status,
        stockResult: verification,
      })
    }

    // Allow explicit test keyword "GAGAL" / "FAILED" to test failed payment -> Saldo CoreBit
    if (/\b(gagal|failed|reject|batal)\b/i.test(referenceNote)) {
      const failureReason =
        'Pembayaran gagal diverifikasi otomatis. Dana tersimpan ke Saldo CoreBit kamu.'
      const failedStock: StockVerificationResponse = {
        orderRef: safeOrderRef,
        merchantName: MERCHANT_QRIS_NAME,
        checkedAt: new Date().toISOString(),
        overallStatus: 'OUT_OF_STOCK',
        sellerVerification: 'FAILED',
        failureReason,
        refundedToBalance: true,
        items: sanitizedItems.map((item) => ({
          productId: item.productId,
          name: item.name,
          durationLabel: item.durationLabel,
          requestedQty: item.quantity,
          reservedQty: 0,
          remainingStock: getStockSnapshot()[item.productId] ?? 0,
          stockStatus: 'RESTOCK_QUEUE',
          slotCodes: [],
          note: failureReason,
        })),
        updatedStock: getStockSnapshot(),
        ...(proofMeta
          ? {
              proof: {
                id: proofMeta.id,
                fileName: proofMeta.fileName,
                sizeBytes: proofMeta.sizeBytes,
                referenceNote: proofMeta.referenceNote,
              },
            }
          : {}),
      }

      createOrderRecord({
        orderRef: safeOrderRef,
        status: 'REJECTED_TO_BALANCE',
        customerName,
        customerEmail: customerEmail || undefined,
        customerWhatsapp,
        accountMode,
        preferredNote: preferredNote || undefined,
        paymentMethod,
        cryptoNetwork: paymentMethod === 'CRYPTO' ? cryptoNetwork || 'BEP20' : undefined,
        totalAmount,
        items: sanitizedItems,
        proof: proofMeta,
        stockResult: failedStock,
        failureReason,
      })

      return NextResponse.json({
        orderRef: safeOrderRef,
        status: 'REJECTED_TO_BALANCE',
        stockResult: failedStock,
        failureReason,
      })
    }

    // Auto-confirm QRIS / BNB Chain order immediately after proof upload (no manual admin wait)
    const verification = verifyAndReserveStock(safeOrderRef, sanitizedItems)
    if (proofMeta) {
      verification.proof = {
        id: proofMeta.id,
        fileName: proofMeta.fileName,
        sizeBytes: proofMeta.sizeBytes,
        ...(proofMeta.referenceNote ? { referenceNote: proofMeta.referenceNote } : {}),
      }
    }
    const status = verification.overallStatus === 'OUT_OF_STOCK' ? 'REJECTED_TO_BALANCE' : 'APPROVED'

    createOrderRecord({
      orderRef: safeOrderRef,
      status,
      customerName,
      customerEmail: customerEmail || undefined,
      customerWhatsapp,
      accountMode,
      preferredNote: preferredNote || undefined,
      paymentMethod,
      cryptoNetwork: paymentMethod === 'CRYPTO' ? cryptoNetwork || 'BEP20' : undefined,
      totalAmount,
      items: sanitizedItems,
      proof: proofMeta,
      stockResult: verification,
      failureReason: verification.failureReason,
    })

    return NextResponse.json({
      orderRef: safeOrderRef,
      status,
      stockResult: verification,
    })
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan bukti pembayaran atau membuat antrean konfirmasi.' },
      { status: 500 },
    )
  }
}
