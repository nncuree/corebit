import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/adminAuth'
import {
  createResellerApplication,
  listResellerApplications,
  updateResellerStatus,
  type ResellerStatus,
} from '@/lib/resellerStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')?.trim() || ''

  if (email) {
    return NextResponse.json({ applications: listResellerApplications(email) })
  }

  const isAdmin = await isAdminAuthenticated()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.json({ applications: listResellerApplications() })
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string
      email?: string
      bankOrWallet?: string
      accountHolder?: string
      usdtBnbAddress?: string
      socialUrl?: string
    }

    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim()
    const bankOrWallet = String(body.bankOrWallet || '').trim()
    const accountHolder = String(body.accountHolder || '').trim()
    const usdtBnbAddress = String(body.usdtBnbAddress || '').trim()
    const socialUrl = String(body.socialUrl || '').trim()

    if (name.length < 2) {
      return NextResponse.json({ error: 'Nama pendaftar minimal 2 karakter.' }, { status: 400 })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Masukkan alamat email yang valid.' }, { status: 400 })
    }
    if (!bankOrWallet && !usdtBnbAddress) {
      return NextResponse.json(
        { error: 'Isi nama Bank / E-Wallet atau alamat USDT BNB (BEP-20).' },
        { status: 400 },
      )
    }
    if (!socialUrl) {
      return NextResponse.json(
        { error: 'Masukkan URL sosial media atau username profilmu.' },
        { status: 400 },
      )
    }

    const application = createResellerApplication({
      name,
      email,
      bankOrWallet: bankOrWallet || 'USDT BNB (BEP-20)',
      accountHolder: accountHolder || name,
      usdtBnbAddress,
      socialUrl,
    })

    return NextResponse.json({ application }, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Gagal mengirim pendaftaran reseller.' },
      { status: 500 },
    )
  }
}

export async function PATCH(request: Request) {
  const isAdmin = await isAdminAuthenticated()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as {
      id?: string
      status?: ResellerStatus
      adminNote?: string
    }

    const id = String(body.id || '').trim()
    const status = body.status
    if (!id || !status || !['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      return NextResponse.json({ error: 'Data pembaruan status tidak valid.' }, { status: 400 })
    }

    const updated = updateResellerStatus(id, status, body.adminNote)
    if (!updated) {
      return NextResponse.json({ error: 'Pengajuan reseller tidak ditemukan.' }, { status: 404 })
    }

    return NextResponse.json({ application: updated })
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui status reseller.' }, { status: 500 })
  }
}
