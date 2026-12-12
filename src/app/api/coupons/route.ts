import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import {
  deleteCoupon,
  listCoupons,
  upsertCoupon,
  validateCouponCode,
} from '@/lib/couponStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')?.trim()

  if (code) {
    const found = validateCouponCode(code)
    if (!found) {
      return NextResponse.json({ valid: false, message: 'Kode kupon tidak valid atau nonaktif.' })
    }
    return NextResponse.json({ valid: true, coupon: found })
  }

  const isAdmin = await isAdminAuthenticated()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({ coupons: listCoupons() })
}

export async function POST(request: Request) {
  const isAdmin = await isAdminAuthenticated()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as {
      code?: string
      discountPercent?: number
      description?: string
      active?: boolean
    }
    const code = String(body.code || '').trim()
    const pct = Number(body.discountPercent || 0)
    if (code.length < 3 || !Number.isFinite(pct) || pct < 1 || pct > 80) {
      return NextResponse.json(
        { error: 'Kode kupon minimal 3 karakter dan diskon 1%–80%.' },
        { status: 400 },
      )
    }
    const coupon = upsertCoupon({
      code,
      discountPercent: pct,
      description: body.description,
      active: body.active,
    })
    return NextResponse.json({ coupon }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Gagal menyimpan kupon.' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const isAdmin = await isAdminAuthenticated()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')?.trim() || ''
  if (!code) {
    return NextResponse.json({ error: 'Kode kupon wajib diisi.' }, { status: 400 })
  }
  deleteCoupon(code)
  return NextResponse.json({ ok: true })
}
