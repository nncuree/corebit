import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export interface CouponRecord {
  code: string
  discountPercent: number
  active: boolean
  description?: string
  createdAt: string
}

const DEFAULT_COUPONS: CouponRecord[] = [
  {
    code: 'COREBIT10',
    discountPercent: 10,
    active: true,
    description: 'Diskon 10% semua produk',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    code: 'HEMAT15',
    discountPercent: 15,
    active: true,
    description: 'Diskon spesial 15%',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
]

const globalForCoupons = globalThis as unknown as {
  __corebitCoupons?: Map<string, CouponRecord>
  __corebitCouponsLoaded?: boolean
}

function getCouponsFilePath(): string {
  const dir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'corebit-data')
    : path.join(process.cwd(), 'uploads')
  return path.join(dir, 'coupons.json')
}

function ensureCouponMap(): Map<string, CouponRecord> {
  if (!globalForCoupons.__corebitCoupons) {
    globalForCoupons.__corebitCoupons = new Map<string, CouponRecord>()
    for (const c of DEFAULT_COUPONS) {
      globalForCoupons.__corebitCoupons.set(c.code, c)
    }
  }
  if (!globalForCoupons.__corebitCouponsLoaded) {
    globalForCoupons.__corebitCouponsLoaded = true
    try {
      const filePath = getCouponsFilePath()
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8')
        const parsed = JSON.parse(raw) as CouponRecord[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          globalForCoupons.__corebitCoupons.clear()
          for (const rec of parsed) {
            if (rec && typeof rec.code === 'string') {
              globalForCoupons.__corebitCoupons.set(rec.code.toUpperCase(), rec)
            }
          }
        }
      }
    } catch {
      // Ignore read error
    }
  }
  return globalForCoupons.__corebitCoupons
}

function persistCoupons(map: Map<string, CouponRecord>) {
  try {
    const filePath = getCouponsFilePath()
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, JSON.stringify(Array.from(map.values()), null, 2), 'utf8')
  } catch {
    // Best-effort persistence
  }
}

export function listCoupons(): CouponRecord[] {
  return Array.from(ensureCouponMap().values())
}

export function validateCouponCode(code: string): CouponRecord | null {
  const clean = code.trim().toUpperCase()
  if (!clean) return null
  const found = ensureCouponMap().get(clean)
  if (!found || !found.active) return null
  return found
}

export function upsertCoupon(input: {
  code: string
  discountPercent: number
  description?: string
  active?: boolean
}): CouponRecord {
  const map = ensureCouponMap()
  const clean = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24)
  const pct = Math.max(1, Math.min(80, Math.round(input.discountPercent)))
  const rec: CouponRecord = {
    code: clean,
    discountPercent: pct,
    active: input.active ?? true,
    ...(input.description?.trim() ? { description: input.description.trim().slice(0, 100) } : {}),
    createdAt: map.get(clean)?.createdAt || new Date().toISOString(),
  }
  map.set(clean, rec)
  persistCoupons(map)
  return rec
}

export function deleteCoupon(code: string): boolean {
  const map = ensureCouponMap()
  const ok = map.delete(code.trim().toUpperCase())
  if (ok) persistCoupons(map)
  return ok
}
