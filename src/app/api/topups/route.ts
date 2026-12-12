import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import {
  createTopupRecord,
  listTopups,
  updateTopupStatus,
  type TopupStatus,
} from '@/lib/topupStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')?.trim() || ''

  if (email) {
    return NextResponse.json({ topups: listTopups(email) })
  }

  const isAdmin = await isAdminAuthenticated()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return NextResponse.json({ topups: listTopups() })
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string
      amount?: number
      method?: 'QRIS' | 'CRYPTO'
      note?: string
      proofFileName?: string
    }

    const email = String(body.email || '').trim()
    const amount = Number(body.amount || 0)
    const method: 'QRIS' | 'CRYPTO' = body.method === 'CRYPTO' ? 'CRYPTO' : 'QRIS'

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Masukkan alamat email yang valid.' }, { status: 400 })
    }
    if (!Number.isFinite(amount) || amount < 10000) {
      return NextResponse.json({ error: 'Minimal top up Rp 10.000.' }, { status: 400 })
    }

    const topup = createTopupRecord({
      email,
      amount,
      method,
      note: body.note,
      proofFileName: body.proofFileName,
    })

    return NextResponse.json({ topup }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Gagal membuat permintaan top up.' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const isAdmin = await isAdminAuthenticated()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as { id?: string; status?: TopupStatus }
    const id = String(body.id || '').trim()
    const status = body.status
    if (!id || !status || !['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 })
    }
    const updated = updateTopupStatus(id, status)
    if (!updated) {
      return NextResponse.json({ error: 'Data top up tidak ditemukan.' }, { status: 404 })
    }
    return NextResponse.json({ topup: updated })
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui status top up.' }, { status: 500 })
  }
}
