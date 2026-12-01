import { mkdir, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { NextResponse } from 'next/server'
import {
  getStockSnapshot,
  MERCHANT_QRIS_NAME,
  verifyAndReserveStock,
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
    const paymentMethod = String(formData.get('paymentMethod') || 'QRIS').toUpperCase()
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

    let proofMeta: StockVerificationResponse['proof'] = undefined

    if (!isBalancePayment) {
      if (!(proofEntry instanceof File) || proofEntry.size === 0) {
        return NextResponse.json(
          { error: 'Unggah screenshot bukti pembayaran terlebih dahulu.' },
          { status: 400 },
        )
      }

      const ext = ALLOWED_MIME_EXT[proofEntry.type.toLowerCase()]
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

      proofMeta = {
        id: proofId,
        fileName: proofEntry.name || savedFileName,
        sizeBytes: proofEntry.size,
        ...(referenceNote ? { referenceNote } : {}),
      }
    }

    // Seller verification rejection check (supports explicit failed verification testing via note "GAGAL" / "FAILED")
    const isRejectedBySeller = /\b(gagal|failed|reject|batal)\b/i.test(referenceNote)
    if (isRejectedBySeller) {
      const snapshot = getStockSnapshot()
      const failedResponse: StockVerificationResponse = {
        orderRef: safeOrderRef,
        merchantName: MERCHANT_QRIS_NAME,
        checkedAt: new Date().toISOString(),
        overallStatus: 'OUT_OF_STOCK',
        sellerVerification: 'FAILED',
        failureReason:
          'Verifikasi pembayaran dari penjual gagal diproses. Dana otomatis tersimpan ke Saldo CoreBit kamu.',
        refundedToBalance: true,
        items: sanitizedItems.map((it) => ({
          productId: it.productId,
          name: it.name,
          durationLabel: it.durationLabel,
          requestedQty: it.quantity,
          reservedQty: 0,
          remainingStock: typeof snapshot[it.productId] === 'number' ? snapshot[it.productId] : 0,
          stockStatus: 'RESTOCK_QUEUE',
          slotCodes: [],
          note: 'Transaksi dibatalkan saat verifikasi penjual, dana masuk ke Saldo CoreBit.',
        })),
        updatedStock: snapshot,
        ...(proofMeta ? { proof: proofMeta } : {}),
      }
      return NextResponse.json(failedResponse)
    }

    const verification = verifyAndReserveStock(safeOrderRef, sanitizedItems)
    return NextResponse.json({
      ...verification,
      ...(proofMeta ? { proof: proofMeta } : {}),
    })
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan bukti pembayaran atau mengecek stok.' },
      { status: 500 },
    )
  }
}
