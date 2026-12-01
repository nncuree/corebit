export const MERCHANT_QRIS_NAME = 'CoreBit Store - Digital Products'

export const INITIAL_STOCK: Record<string, number> = {
  'claude-pro-1m': 12,
  'chatgpt-plus-1m': 15,
  'gemini-pro-1m': 20,
  'cursor-pro-1m': 8,
  'perplexity-pro-1m': 10,
  'canva-pro-1m': 25,
  'capcut-pro-1m': 18,
  'midjourney-std-1m': 6,
  'figma-pro-1m': 14,
  'adobe-cc-1m': 9,
  'netflix-4k-1m': 16,
  'spotify-ind-1m': 30,
  'youtube-prem-1m': 24,
  'disney-plus-1m': 19,
}

export interface StockCheckRequestItem {
  productId: string
  name: string
  durationLabel: string
  quantity: number
}

export interface StockCheckResultItem {
  productId: string
  name: string
  durationLabel: string
  requestedQty: number
  reservedQty: number
  remainingStock: number
  stockStatus: 'READY' | 'PARTIAL' | 'RESTOCK_QUEUE'
  slotCodes: string[]
  note: string
}

export interface PaymentProofMeta {
  id: string
  fileName: string
  sizeBytes: number
  referenceNote?: string
}

export interface StockVerificationResponse {
  orderRef: string
  merchantName: string
  checkedAt: string
  overallStatus: 'ALL_IN_STOCK' | 'PARTIAL_STOCK' | 'OUT_OF_STOCK'
  sellerVerification: 'VERIFIED' | 'FAILED'
  failureReason?: string
  refundedToBalance?: boolean
  items: StockCheckResultItem[]
  updatedStock: Record<string, number>
  proof?: PaymentProofMeta
}

const globalForStock = globalThis as unknown as {
  __corebitLiveStock?: Record<string, number>
}

function ensureStockStore(): Record<string, number> {
  if (!globalForStock.__corebitLiveStock) {
    globalForStock.__corebitLiveStock = { ...INITIAL_STOCK }
  }
  return globalForStock.__corebitLiveStock
}

export function getStockSnapshot(): Record<string, number> {
  return { ...ensureStockStore() }
}

export function setProductStock(productId: string, nextQty: number): Record<string, number> {
  const store = ensureStockStore()
  const safeQty = Math.max(0, Math.min(999, Math.floor(Number(nextQty) || 0)))
  store[productId] = safeQty
  return { ...store }
}

function buildSlotCode(productId: string, index: number): string {
  const prefix = productId.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() || 'ITEM'
  const suffix = Math.floor(1000 + Math.random() * 9000)
  return `CB-${prefix}-${suffix}-${index + 1}`
}

export function verifyAndReserveStock(
  orderRef: string,
  items: StockCheckRequestItem[],
): StockVerificationResponse {
  const store = ensureStockStore()
  const results: StockCheckResultItem[] = []

  for (const item of items) {
    const requestedQty = Math.max(1, Math.floor(Number(item.quantity) || 1))
    const currentStock = typeof store[item.productId] === 'number' ? store[item.productId] : 0

    if (currentStock >= requestedQty) {
      const nextStock = currentStock - requestedQty
      store[item.productId] = nextStock
      const slotCodes = Array.from({ length: requestedQty }, (_, idx) =>
        buildSlotCode(item.productId, idx),
      )
      results.push({
        productId: item.productId,
        name: item.name,
        durationLabel: item.durationLabel,
        requestedQty,
        reservedQty: requestedQty,
        remainingStock: nextStock,
        stockStatus: 'READY',
        slotCodes,
        note: 'Stok tersedia dan slot langsung dikunci untuk pesanan ini.',
      })
    } else if (currentStock > 0) {
      const reservedQty = currentStock
      store[item.productId] = 0
      const slotCodes = Array.from({ length: reservedQty }, (_, idx) =>
        buildSlotCode(item.productId, idx),
      )
      results.push({
        productId: item.productId,
        name: item.name,
        durationLabel: item.durationLabel,
        requestedQty,
        reservedQty,
        remainingStock: 0,
        stockStatus: 'PARTIAL',
        slotCodes,
        note: `${reservedQty} slot langsung terkunci, ${requestedQty - reservedQty} slot masuk prioritas restock admin.`,
      })
    } else {
      results.push({
        productId: item.productId,
        name: item.name,
        durationLabel: item.durationLabel,
        requestedQty,
        reservedQty: 0,
        remainingStock: 0,
        stockStatus: 'RESTOCK_QUEUE',
        slotCodes: [],
        note: 'Stok sedang habis, pesanan masuk prioritas restock (estimasi 15-30 menit).',
      })
    }
  }

  const allReady = results.every((r) => r.stockStatus === 'READY')
  const allOut = results.every((r) => r.stockStatus === 'RESTOCK_QUEUE')
  const overallStatus: StockVerificationResponse['overallStatus'] = allReady
    ? 'ALL_IN_STOCK'
    : allOut
      ? 'OUT_OF_STOCK'
      : 'PARTIAL_STOCK'

  return {
    orderRef,
    merchantName: MERCHANT_QRIS_NAME,
    checkedAt: new Date().toISOString(),
    overallStatus,
    sellerVerification: overallStatus === 'OUT_OF_STOCK' ? 'FAILED' : 'VERIFIED',
    ...(overallStatus === 'OUT_OF_STOCK'
      ? {
          failureReason:
            'Stok paket sedang habis saat pengecekan berlangsung. Dana otomatis disimpan ke Saldo CoreBit.',
          refundedToBalance: true,
        }
      : {}),
    items: results,
    updatedStock: { ...store },
  }
}
