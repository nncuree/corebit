import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import { setProductStock } from '@/lib/stockStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(request: Request) {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as { productId?: string; stock?: number }
    if (!body.productId || typeof body.productId !== 'string') {
      return NextResponse.json({ error: 'productId tidak valid.' }, { status: 400 })
    }
    const updatedStock = setProductStock(body.productId, Number(body.stock ?? 0))
    return NextResponse.json({ stock: updatedStock })
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui stok.' }, { status: 500 })
  }
}
