import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import { createProduct, listProducts, type ProductUpsertInput } from '@/lib/catalogStore'
import { getStockSnapshot } from '@/lib/stockStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({
    products: listProducts(),
    stock: getStockSnapshot(),
  })
}

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Partial<ProductUpsertInput>
    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ error: 'Nama produk wajib diisi.' }, { status: 400 })
    }
    if (!body.price || Number(body.price) <= 0) {
      return NextResponse.json({ error: 'Harga jual wajib lebih dari 0.' }, { status: 400 })
    }

    const created = createProduct({
      name: body.name,
      shortLabel: body.shortLabel,
      category: body.category,
      accessType: body.accessType,
      durationLabel: body.durationLabel,
      price: Number(body.price),
      originalPrice: body.originalPrice ? Number(body.originalPrice) : undefined,
      description: body.description,
      highlights: body.highlights,
      featured: body.featured,
      bestSeller: body.bestSeller,
      initialStock: body.initialStock,
    })

    return NextResponse.json(
      { product: created, products: listProducts(), stock: getStockSnapshot() },
      { status: 201 },
    )
  } catch {
    return NextResponse.json({ error: 'Gagal menambahkan produk baru.' }, { status: 500 })
  }
}
