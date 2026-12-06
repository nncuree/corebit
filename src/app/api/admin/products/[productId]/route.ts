import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import {
  deleteProduct,
  listProducts,
  updateProduct,
  type ProductUpsertInput,
} from '@/lib/catalogStore'
import { getStockSnapshot } from '@/lib/stockStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PATCH(
  request: Request,
  context: { params: Promise<{ productId: string }> },
) {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { productId } = await context.params
    const body = (await request.json()) as Partial<ProductUpsertInput>
    const updated = updateProduct(productId, body)
    if (!updated) {
      return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 })
    }
    return NextResponse.json({
      product: updated,
      products: listProducts(),
      stock: getStockSnapshot(),
    })
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui produk.' }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ productId: string }> },
) {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { productId } = await context.params
  const removed = deleteProduct(productId)
  if (!removed) {
    return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 })
  }
  return NextResponse.json({
    deleted: true,
    products: listProducts(),
    stock: getStockSnapshot(),
  })
}
