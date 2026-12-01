import crypto from 'node:crypto'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'corebit_admin_session'

function getAdminPin(): string {
  return (process.env.ADMIN_PIN || 'corebit2026').trim()
}

function signToken(pin: string): string {
  return crypto
    .createHmac('sha256', `corebit-admin-secret:${pin}`)
    .update('corebit-admin-v1')
    .digest('hex')
}

export function verifyAdminPin(inputPin: string): boolean {
  const expected = Buffer.from(getAdminPin(), 'utf8')
  const received = Buffer.from(inputPin.trim(), 'utf8')
  if (expected.length !== received.length) return false
  return crypto.timingSafeEqual(expected, received)
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return false
  const expected = signToken(getAdminPin())
  const a = Buffer.from(token, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export function getAdminSessionCookieConfig() {
  return {
    name: COOKIE_NAME,
    value: signToken(getAdminPin()),
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  }
}

export function getAdminCookieName(): string {
  return COOKIE_NAME
}
