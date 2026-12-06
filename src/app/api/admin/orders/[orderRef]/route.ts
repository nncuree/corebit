import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import {
  approveOrderByAdmin,
  deleteOrderByAdmin,
  rejectOrderByAdmin,
  updateOrderByAdmin,
} from '@/lib/orderStore'
import { getStockSnapshot } from '@/lib/stockStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ orderRef: string }> },
) {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { orderRef } = await context.params
    const cleanRef = orderRef.replace(/[^a-zA-Z0-9-]/g, '')
    const body = (await request.json()) as { action?: 'APPROVE' | 'REJECT'; note?: string }

    if (body.action === 'APPROVE') {
      const res = approveOrderByAdmin(cleanRef, body.note)
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 })
      }
      return NextResponse.json({ order: res.order, stock: getStockSnapshot() })
    }

    if (body.action === 'REJECT') {
      const res = rejectOrderByAdmin(cleanRef, body.note)
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 })
      }
      return NextResponse.json({ order: res.order, stock: getStockSnapshot() })
    }

    return NextResponse.json({ error: 'Aksi tidak dikenal.' }, { status: 400 })
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui status pesanan.' }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ orderRef: string }> },
) {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { orderRef } = await context.params
    const cleanRef = orderRef.replace(/[^a-zA-Z0-9-]/g, '')
    const body = (await request.json()) as {
      customerName?: string
      customerEmail?: string
      customerWhatsapp?: string
      adminNote?: string
    }
    const res = updateOrderByAdmin(cleanRef, body)
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 404 })
    }
    return NextResponse.json({ order: res.order })
  } catch {
    return NextResponse.json({ error: 'Gagal mengubah data pesanan.' }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ orderRef: string }> },
) {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { orderRef } = await context.params
  const cleanRef = orderRef.replace(/[^a-zA-Z0-9-]/g, '')
  const removed = deleteOrderByAdmin(cleanRef)
  if (!removed) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 })
  }
  return NextResponse.json({ deleted: true })
}
