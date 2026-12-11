import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export type ResellerStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface ResellerApplication {
  id: string
  name: string
  email: string
  bankOrWallet: string
  accountHolder: string
  usdtBnbAddress?: string
  socialUrl: string
  status: ResellerStatus
  adminNote?: string
  createdAt: string
  updatedAt: string
}

const globalForResellers = globalThis as unknown as {
  __corebitResellers?: Map<string, ResellerApplication>
  __corebitResellersLoaded?: boolean
}

function getResellersFilePath(): string {
  const dir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'corebit-data')
    : path.join(process.cwd(), 'uploads')
  return path.join(dir, 'resellers.json')
}

function ensureResellerMap(): Map<string, ResellerApplication> {
  if (!globalForResellers.__corebitResellers) {
    globalForResellers.__corebitResellers = new Map<string, ResellerApplication>()
  }
  if (!globalForResellers.__corebitResellersLoaded) {
    globalForResellers.__corebitResellersLoaded = true
    try {
      const filePath = getResellersFilePath()
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8')
        const parsed = JSON.parse(raw) as ResellerApplication[]
        if (Array.isArray(parsed)) {
          for (const rec of parsed) {
            if (rec && typeof rec.id === 'string') {
              globalForResellers.__corebitResellers.set(rec.id, rec)
            }
          }
        }
      }
    } catch {
      // Ignore read errors on cold start
    }
  }
  return globalForResellers.__corebitResellers
}

function persistResellers(map: Map<string, ResellerApplication>) {
  try {
    const filePath = getResellersFilePath()
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    const arr = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    fs.writeFileSync(filePath, JSON.stringify(arr, null, 2), 'utf8')
  } catch {
    // Best-effort persistence
  }
}

export function listResellerApplications(emailFilter?: string): ResellerApplication[] {
  const map = ensureResellerMap()
  const all = Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
  if (!emailFilter) return all
  const target = emailFilter.trim().toLowerCase()
  return all.filter((r) => r.email.toLowerCase() === target)
}

export function createResellerApplication(input: {
  name: string
  email: string
  bankOrWallet: string
  accountHolder: string
  usdtBnbAddress?: string
  socialUrl: string
}): ResellerApplication {
  const map = ensureResellerMap()
  const now = new Date().toISOString()
  const id = `RSL-${Date.now().toString().slice(-6)}`
  const record: ResellerApplication = {
    id,
    name: input.name.trim().slice(0, 80),
    email: input.email.trim().toLowerCase().slice(0, 120),
    bankOrWallet: input.bankOrWallet.trim().slice(0, 80),
    accountHolder: input.accountHolder.trim().slice(0, 80),
    ...(input.usdtBnbAddress?.trim()
      ? { usdtBnbAddress: input.usdtBnbAddress.trim().slice(0, 80) }
      : {}),
    socialUrl: input.socialUrl.trim().slice(0, 200),
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
  }
  map.set(id, record)
  persistResellers(map)
  return record
}

export function updateResellerStatus(
  id: string,
  status: ResellerStatus,
  adminNote?: string,
): ResellerApplication | null {
  const map = ensureResellerMap()
  const existing = map.get(id)
  if (!existing) return null
  const updated: ResellerApplication = {
    ...existing,
    status,
    ...(adminNote !== undefined ? { adminNote: adminNote.trim().slice(0, 200) } : {}),
    updatedAt: new Date().toISOString(),
  }
  map.set(id, updated)
  persistResellers(map)
  return updated
}
