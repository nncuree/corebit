import { NextResponse } from 'next/server'
import { getOrderRecord } from '@/lib/orderStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderRef: string }> },
) {
  const { orderRef } = await context.params
  const cleanRef = orderRef.replace(/[^a-zA-Z0-9-]/g, '')
  const order = getOrderRecord(cleanRef)

  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 })
  }

  return NextResponse.json({
    orderRef: order.orderRef,
    status: order.status,
    stockResult: order.stockResult ?? null,
    adminNote: order.adminNote ?? null,
    failureReason: order.failureReason ?? null,
    updatedAt: order.updatedAt,
  })
}
