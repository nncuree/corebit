import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  SUBSCRIPTIONS,
  type PlanAccessType,
  type SubscriptionCategory,
  type SubscriptionProduct,
} from '@/data/subscriptions'
import { setProductStock } from '@/lib/stockStore'

const globalForCatalog = globalThis as unknown as {
  __corebitProducts?: SubscriptionProduct[]
  __corebitProductsLoaded?: boolean
  __corebitProductsSig?: string
}

const DEFAULT_CATALOG_SIG = SUBSCRIPTIONS.map(
  (p) => `${p.id}:${p.price}:${p.originalPrice}:${p.durationLabel}`,
).join('|')

function getProductsFilePath(): string {
  const dir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'corebit-data')
    : path.join(process.cwd(), 'uploads')
  return path.join(dir, 'products.json')
}

function cloneDefaultProducts(): SubscriptionProduct[] {
  return SUBSCRIPTIONS.map((p) => ({
    ...p,
    highlights: [...p.highlights],
    ...(p.durations ? { durations: p.durations.map((d) => ({ ...d })) } : {}),
  }))
}

function ensureProducts(): SubscriptionProduct[] {
  const filePath = getProductsFilePath()
  const hasPersistedFile = fs.existsSync(filePath)

  if (
    !globalForCatalog.__corebitProducts ||
    (!hasPersistedFile && globalForCatalog.__corebitProductsSig !== DEFAULT_CATALOG_SIG)
  ) {
    globalForCatalog.__corebitProducts = cloneDefaultProducts()
    globalForCatalog.__corebitProductsSig = DEFAULT_CATALOG_SIG
  }
  if (!globalForCatalog.__corebitProductsLoaded) {
    globalForCatalog.__corebitProductsLoaded = true
    try {
      if (hasPersistedFile) {
        const raw = fs.readFileSync(filePath, 'utf8')
        const parsed = JSON.parse(raw) as SubscriptionProduct[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          globalForCatalog.__corebitProducts = parsed
        }
      }
    } catch {
      // Fallback to default seed
    }
  }
  return globalForCatalog.__corebitProducts
}

function persistProducts(list: SubscriptionProduct[]) {
  try {
    const filePath = getProductsFilePath()
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, JSON.stringify(list, null, 2), 'utf8')
  } catch {
    // Non-fatal on ephemeral filesystems
  }
}

export function listProducts(): SubscriptionProduct[] {
  return ensureProducts().map((p) => ({
    ...p,
    highlights: [...p.highlights],
    ...(p.durations ? { durations: p.durations.map((d) => ({ ...d })) } : {}),
  }))
}

export function getProductById(id: string): SubscriptionProduct | null {
  return ensureProducts().find((p) => p.id === id) ?? null
}

export interface ProductUpsertInput {
  name: string
  shortLabel?: string
  category?: SubscriptionCategory
  accessType?: PlanAccessType
  durationLabel?: string
  price: number
  originalPrice?: number
  description?: string
  highlights?: string[]
  featured?: boolean
  bestSeller?: boolean
  initialStock?: number
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export function createProduct(input: ProductUpsertInput): SubscriptionProduct {
  const list = ensureProducts()
  const name = input.name.trim()
  const baseSlug = slugify(name) || `produk-${Date.now().toString().slice(-4)}`
  let id = `${baseSlug}-1m`
  let suffix = 2
  while (list.some((p) => p.id === id)) {
    id = `${baseSlug}-${suffix}`
    suffix += 1
  }

  const price = Math.max(1000, Math.round(Number(input.price) || 0))
  const originalPrice = Math.max(
    price,
    Math.round(Number(input.originalPrice) || Math.round(price * 1.55)),
  )
  const discountPct =
    originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0

  const monogram =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'CB'

  const created: SubscriptionProduct = {
    id,
    slug: slugify(`${name}-${input.durationLabel || '1-bulan'}`),
    name,
    shortLabel: (input.shortLabel || 'Akun Premium Resmi').trim(),
    category: input.category || 'AI Tools',
    accessType: input.accessType || 'Private',
    durationLabel: (input.durationLabel || '1 Bulan').trim(),
    price,
    originalPrice,
    ...(discountPct > 0 ? { badgeText: `Diskon ${discountPct}%` } : {}),
    accentFrom: '#1D4ED8',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram,
    description: (input.description || `Langganan ${name} aktif cepat dan bergaransi.`).trim(),
    highlights:
      Array.isArray(input.highlights) && input.highlights.length > 0
        ? input.highlights.map((h) => h.trim()).filter(Boolean)
        : ['Aktivasi cepat', 'Akun Private', 'Bisa pakai email sendiri atau akun baru'],
    featured: input.featured ?? true,
    bestSeller: input.bestSeller ?? false,
  }

  list.unshift(created)
  persistProducts(list)
  setProductStock(created.id, Math.max(0, Math.floor(Number(input.initialStock ?? 10))))
  return created
}

export function updateProduct(
  productId: string,
  patch: Partial<ProductUpsertInput>,
): SubscriptionProduct | null {
  const list = ensureProducts()
  const idx = list.findIndex((p) => p.id === productId)
  if (idx < 0) return null

  const current = list[idx]
  const nextPrice =
    patch.price !== undefined ? Math.max(1000, Math.round(Number(patch.price) || 0)) : current.price
  const nextOriginal =
    patch.originalPrice !== undefined
      ? Math.max(nextPrice, Math.round(Number(patch.originalPrice) || nextPrice))
      : Math.max(nextPrice, current.originalPrice)
  const discountPct =
    nextOriginal > nextPrice
      ? Math.round(((nextOriginal - nextPrice) / nextOriginal) * 100)
      : 0

  const updated: SubscriptionProduct = {
    ...current,
    ...(patch.name !== undefined ? { name: patch.name.trim() || current.name } : {}),
    ...(patch.shortLabel !== undefined ? { shortLabel: patch.shortLabel.trim() } : {}),
    ...(patch.category !== undefined ? { category: patch.category } : {}),
    ...(patch.accessType !== undefined ? { accessType: patch.accessType } : {}),
    ...(patch.durationLabel !== undefined ? { durationLabel: patch.durationLabel.trim() || current.durationLabel } : {}),
    price: nextPrice,
    originalPrice: nextOriginal,
    ...(discountPct > 0 ? { badgeText: `Diskon ${discountPct}%` } : { badgeText: undefined }),
    ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
    ...(patch.highlights !== undefined
      ? { highlights: patch.highlights.map((h) => h.trim()).filter(Boolean) }
      : {}),
    ...(patch.featured !== undefined ? { featured: Boolean(patch.featured) } : {}),
    ...(patch.bestSeller !== undefined ? { bestSeller: Boolean(patch.bestSeller) } : {}),
  }

  list[idx] = updated
  persistProducts(list)
  if (patch.initialStock !== undefined) {
    setProductStock(productId, Math.max(0, Math.floor(Number(patch.initialStock))))
  }
  return updated
}

export function deleteProduct(productId: string): boolean {
  const list = ensureProducts()
  const idx = list.findIndex((p) => p.id === productId)
  if (idx < 0) return false
  list.splice(idx, 1)
  persistProducts(list)
  return true
}
