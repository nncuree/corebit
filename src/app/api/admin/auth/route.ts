import { NextResponse } from 'next/server'
import {
  getAdminCookieName,
  getAdminSessionCookieConfig,
  isAdminAuthenticated,
  verifyAdminPin,
} from '@/lib/adminAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const authenticated = await isAdminAuthenticated()
  return NextResponse.json({ authenticated })
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { pin?: string }
    const pin = typeof body.pin === 'string' ? body.pin : ''
    if (!verifyAdminPin(pin)) {
      return NextResponse.json({ error: 'PIN Admin salah.' }, { status: 401 })
    }

    const res = NextResponse.json({ authenticated: true })
    res.cookies.set(getAdminSessionCookieConfig())
    return res
  } catch {
    return NextResponse.json({ error: 'Permintaan login tidak valid.' }, { status: 400 })
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false })
  res.cookies.set({
    name: getAdminCookieName(),
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return res
}
