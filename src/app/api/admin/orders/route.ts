import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import { listOrderRecords } from '@/lib/orderStore'
import { getStockSnapshot } from '@/lib/stockStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const authed = await isAdminAuthenticated()
  if (!authed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const orders = listOrderRecords()
  const pendingCount = orders.filter((o) => o.status === 'PENDING_ADMIN').length
  const approvedCount = orders.filter((o) => o.status === 'APPROVED').length
  const rejectedCount = orders.filter((o) => o.status === 'REJECTED_TO_BALANCE').length
  const confirmedRevenue = orders
    .filter((o) => o.status === 'APPROVED')
    .reduce((sum, o) => sum + o.totalAmount, 0)

  return NextResponse.json({
    orders,
    stock: getStockSnapshot(),
    summary: {
      totalOrders: orders.length,
      pendingCount,
      approvedCount,
      rejectedCount,
      confirmedRevenue,
    },
  })
}
