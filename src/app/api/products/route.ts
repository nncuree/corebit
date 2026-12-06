import { NextResponse } from 'next/server'
import { listProducts } from '@/lib/catalogStore'
import { getStockSnapshot } from '@/lib/stockStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    products: listProducts(),
    stock: getStockSnapshot(),
  })
}
