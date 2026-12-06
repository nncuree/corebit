import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  getStockSnapshot,
  MERCHANT_QRIS_NAME,
  verifyAndReserveStock,
  type PaymentProofMeta,
  type StockCheckRequestItem,
  type StockVerificationResponse,
} from '@/lib/stockStore'

export type AdminOrderStatus = 'PENDING_ADMIN' | 'APPROVED' | 'REJECTED_TO_BALANCE'

export interface OrderRecord {
  orderRef: string
  status: AdminOrderStatus
  customerName: string
  customerEmail?: string
  customerWhatsapp: string
  accountMode: 'OWN_EMAIL' | 'MANAGED_ACCOUNT'
  preferredNote?: string
  paymentMethod: 'QRIS' | 'CRYPTO' | 'BALANCE'
  cryptoNetwork?: string
  totalAmount: number
  items: StockCheckRequestItem[]
  proof?: PaymentProofMeta & { previewDataUrl?: string }
  stockResult?: StockVerificationResponse
  adminNote?: string
  failureReason?: string
  createdAt: string
  updatedAt: string
}

const globalForOrders = globalThis as unknown as {
  __corebitOrders?: Map<string, OrderRecord>
  __corebitOrdersLoaded?: boolean
}

function getOrdersFilePath(): string {
  const dir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'corebit-data')
    : path.join(process.cwd(), 'uploads')
  return path.join(dir, 'orders.json')
}

function ensureOrderMap(): Map<string, OrderRecord> {
  if (!globalForOrders.__corebitOrders) {
    globalForOrders.__corebitOrders = new Map<string, OrderRecord>()
  }
  if (!globalForOrders.__corebitOrdersLoaded) {
    globalForOrders.__corebitOrdersLoaded = true
    try {
      const filePath = getOrdersFilePath()
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8')
        const parsed = JSON.parse(raw) as OrderRecord[]
        if (Array.isArray(parsed)) {
          for (const rec of parsed) {
            if (rec && typeof rec.orderRef === 'string') {
              globalForOrders.__corebitOrders.set(rec.orderRef, rec)
            }
          }
        }
      }
    } catch {
      // Ignore corrupt/unreadable local state file
    }
  }
  return globalForOrders.__corebitOrders
}

function persistOrders(map: Map<string, OrderRecord>) {
  try {
    const filePath = getOrdersFilePath()
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    const list = Array.from(map.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 100)
    fs.writeFileSync(filePath, JSON.stringify(list, null, 2), 'utf8')
  } catch {
    // Non-fatal on ephemeral filesystems
  }
}

export function createOrderRecord(
  input: Omit<OrderRecord, 'createdAt' | 'updatedAt'>,
): OrderRecord {
  const map = ensureOrderMap()
  const now = new Date().toISOString()
  const record: OrderRecord = {
    ...input,
    createdAt: now,
    updatedAt: now,
  }
  map.set(record.orderRef, record)
  persistOrders(map)
  return record
}

export function getOrderRecord(orderRef: string): OrderRecord | null {
  const map = ensureOrderMap()
  return map.get(orderRef) ?? null
}

export function listOrderRecords(): OrderRecord[] {
  const map = ensureOrderMap()
  return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function approveOrderByAdmin(
  orderRef: string,
  adminNote?: string,
): { ok: true; order: OrderRecord } | { ok: false; error: string } {
  const map = ensureOrderMap()
  const existing = map.get(orderRef)
  if (!existing) {
    return { ok: false, error: 'Pesanan tidak ditemukan.' }
  }
  if (existing.status === 'APPROVED') {
    return { ok: true, order: existing }
  }
  if (existing.status === 'REJECTED_TO_BALANCE') {
    return { ok: false, error: 'Pesanan ini sudah ditolak dan dananya masuk ke Saldo pembeli.' }
  }

  const verification = verifyAndReserveStock(existing.orderRef, existing.items)
  const cleanNote = adminNote?.trim() || ''

  // If stock turned out 100% empty when admin approved, auto-route to Saldo safely
  if (verification.overallStatus === 'OUT_OF_STOCK') {
    const updated: OrderRecord = {
      ...existing,
      status: 'REJECTED_TO_BALANCE',
      stockResult: verification,
      adminNote: cleanNote || undefined,
      failureReason:
        'Stok produk habis saat konfirmasi admin. Dana otomatis dikembalikan ke Saldo CoreBit pembeli.',
      updatedAt: new Date().toISOString(),
    }
    map.set(orderRef, updated)
    persistOrders(map)
    return { ok: true, order: updated }
  }

  const updated: OrderRecord = {
    ...existing,
    status: 'APPROVED',
    stockResult: {
      ...verification,
      sellerVerification: 'VERIFIED',
      proof: existing.proof
        ? {
            id: existing.proof.id,
            fileName: existing.proof.fileName,
            sizeBytes: existing.proof.sizeBytes,
            referenceNote: existing.proof.referenceNote,
          }
        : undefined,
    },
    adminNote: cleanNote || undefined,
    updatedAt: new Date().toISOString(),
  }
  map.set(orderRef, updated)
  persistOrders(map)
  return { ok: true, order: updated }
}

export function rejectOrderByAdmin(
  orderRef: string,
  reason?: string,
): { ok: true; order: OrderRecord } | { ok: false; error: string } {
  const map = ensureOrderMap()
  const existing = map.get(orderRef)
  if (!existing) {
    return { ok: false, error: 'Pesanan tidak ditemukan.' }
  }
  if (existing.status === 'APPROVED') {
    return { ok: false, error: 'Pesanan sudah dikonfirmasi, tidak bisa ditolak.' }
  }

  const snapshot = getStockSnapshot()
  const cleanReason =
    reason?.trim() ||
    'Pembayaran belum terverifikasi oleh admin CoreBit Store. Dana otomatis tersimpan di Saldo CoreBit kamu.'

  const failedStockResult: StockVerificationResponse = {
    orderRef: existing.orderRef,
    merchantName: MERCHANT_QRIS_NAME,
    checkedAt: new Date().toISOString(),
    overallStatus: 'OUT_OF_STOCK',
    sellerVerification: 'FAILED',
    failureReason: cleanReason,
    refundedToBalance: true,
    items: existing.items.map((it) => ({
      productId: it.productId,
      name: it.name,
      durationLabel: it.durationLabel,
      requestedQty: it.quantity,
      reservedQty: 0,
      remainingStock: typeof snapshot[it.productId] === 'number' ? snapshot[it.productId] : 0,
      stockStatus: 'RESTOCK_QUEUE',
      slotCodes: [],
      note: 'Pembayaran ditolak admin, dana dikembalikan otomatis ke Saldo CoreBit.',
    })),
    updatedStock: snapshot,
    proof: existing.proof
      ? {
          id: existing.proof.id,
          fileName: existing.proof.fileName,
          sizeBytes: existing.proof.sizeBytes,
          referenceNote: existing.proof.referenceNote,
        }
      : undefined,
  }

  const updated: OrderRecord = {
    ...existing,
    status: 'REJECTED_TO_BALANCE',
    failureReason: cleanReason,
    adminNote: cleanReason,
    stockResult: failedStockResult,
    updatedAt: new Date().toISOString(),
  }
  map.set(orderRef, updated)
  persistOrders(map)
  return { ok: true, order: updated }
}

export function updateOrderByAdmin(
  orderRef: string,
  patch: {
    customerName?: string
    customerEmail?: string
    customerWhatsapp?: string
    adminNote?: string
  },
): { ok: true; order: OrderRecord } | { ok: false; error: string } {
  const map = ensureOrderMap()
  const existing = map.get(orderRef)
  if (!existing) {
    return { ok: false, error: 'Pesanan tidak ditemukan.' }
  }
  const updated: OrderRecord = {
    ...existing,
    ...(patch.customerName !== undefined
      ? { customerName: patch.customerName.trim() || existing.customerName }
      : {}),
    ...(patch.customerEmail !== undefined
      ? { customerEmail: patch.customerEmail.trim() || undefined }
      : {}),
    ...(patch.customerWhatsapp !== undefined
      ? { customerWhatsapp: patch.customerWhatsapp.trim() || existing.customerWhatsapp }
      : {}),
    ...(patch.adminNote !== undefined
      ? { adminNote: patch.adminNote.trim() || undefined }
      : {}),
    updatedAt: new Date().toISOString(),
  }
  map.set(orderRef, updated)
  persistOrders(map)
  return { ok: true, order: updated }
}

export function deleteOrderByAdmin(orderRef: string): boolean {
  const map = ensureOrderMap()
  const existed = map.delete(orderRef)
  if (existed) {
    persistOrders(map)
  }
  return existed
}
