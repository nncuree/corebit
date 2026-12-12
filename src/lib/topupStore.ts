import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export type TopupStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface TopupRecord {
  id: string
  email: string
  amount: number
  method: 'QRIS' | 'CRYPTO'
  note?: string
  proofFileName?: string
  status: TopupStatus
  createdAt: string
  updatedAt: string
}

const globalForTopups = globalThis as unknown as {
  __corebitTopups?: Map<string, TopupRecord>
  __corebitTopupsLoaded?: boolean
}

function getTopupsFilePath(): string {
  const dir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'corebit-data')
    : path.join(process.cwd(), 'uploads')
  return path.join(dir, 'topups.json')
}

function ensureTopupMap(): Map<string, TopupRecord> {
  if (!globalForTopups.__corebitTopups) {
    globalForTopups.__corebitTopups = new Map<string, TopupRecord>()
  }
  if (!globalForTopups.__corebitTopupsLoaded) {
    globalForTopups.__corebitTopupsLoaded = true
    try {
      const filePath = getTopupsFilePath()
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8')
        const parsed = JSON.parse(raw) as TopupRecord[]
        if (Array.isArray(parsed)) {
          for (const rec of parsed) {
            if (rec && typeof rec.id === 'string') {
              globalForTopups.__corebitTopups.set(rec.id, rec)
            }
          }
        }
      }
    } catch {
      // Ignore cold-start read errors
    }
  }
  return globalForTopups.__corebitTopups
}

function persistTopups(map: Map<string, TopupRecord>) {
  try {
    const filePath = getTopupsFilePath()
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    const arr = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    fs.writeFileSync(filePath, JSON.stringify(arr, null, 2), 'utf8')
  } catch {
    // Best-effort persistence
  }
}

export function listTopups(emailFilter?: string): TopupRecord[] {
  const map = ensureTopupMap()
  const all = Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
  if (!emailFilter) return all
  const target = emailFilter.trim().toLowerCase()
  return all.filter((t) => t.email.toLowerCase() === target)
}

export function createTopupRecord(input: {
  email: string
  amount: number
  method: 'QRIS' | 'CRYPTO'
  note?: string
  proofFileName?: string
}): TopupRecord {
  const map = ensureTopupMap()
  const now = new Date().toISOString()
  const id = `TOP-${Date.now().toString().slice(-6)}`
  const rec: TopupRecord = {
    id,
    email: input.email.trim().toLowerCase().slice(0, 120),
    amount: Math.max(10000, Math.round(input.amount)),
    method: input.method,
    ...(input.note?.trim() ? { note: input.note.trim().slice(0, 140) } : {}),
    ...(input.proofFileName ? { proofFileName: input.proofFileName } : {}),
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
  }
  map.set(id, rec)
  persistTopups(map)
  return rec
}

export function updateTopupStatus(id: string, status: TopupStatus): TopupRecord | null {
  const map = ensureTopupMap()
  const existing = map.get(id)
  if (!existing) return null
  const updated: TopupRecord = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
  }
  map.set(id, updated)
  persistTopups(map)
  return updated
}
