import { NextResponse } from 'next/server'
import { getStockSnapshot, MERCHANT_QRIS_NAME } from '@/lib/stockStore'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    merchantName: MERCHANT_QRIS_NAME,
    stock: getStockSnapshot(),
    updatedAt: new Date().toISOString(),
  })
}
