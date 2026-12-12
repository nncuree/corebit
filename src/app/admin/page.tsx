'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Check,
  Clock,
  ExternalLink,
  Eye,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  formatRupiah,
  SUBSCRIPTIONS,
  type PlanAccessType,
  type SubscriptionCategory,
  type SubscriptionProduct,
} from '@/data/subscriptions'
import { CoreBitLogo } from '@/components/CoreBitLogo'
import { ServiceLogo } from '@/components/ServiceLogo'
import type { OrderRecord } from '@/lib/orderStore'
import type { ResellerApplication } from '@/lib/resellerStore'
import type { CouponRecord } from '@/lib/couponStore'
import type { TopupRecord } from '@/lib/topupStore'

type AdminTab =
  | 'PENDING'
  | 'ALL'
  | 'APPROVED'
  | 'REJECTED'
  | 'PRODUCTS'
  | 'STOCK'
  | 'COUPONS'
  | 'TOPUPS'
  | 'RESELLERS'

interface ProductFormState {
  id: string | null
  name: string
  shortLabel: string
  category: SubscriptionCategory
  accessType: PlanAccessType
  durationLabel: string
  price: string
  originalPrice: string
  initialStock: string
  description: string
  highlightsText: string
  featured: boolean
  bestSeller: boolean
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  id: null,
  name: '',
  shortLabel: '',
  category: 'AI Tools',
  accessType: 'Private',
  durationLabel: '1 Bulan',
  price: '',
  originalPrice: '',
  initialStock: '10',
  description: '',
  highlightsText: 'Akun Private\nBisa pakai email sendiri atau akun baru',
  featured: true,
  bestSeller: false,
}

interface AdminOrdersResponse {
  orders: OrderRecord[]
  stock: Record<string, number>
  summary: {
    totalOrders: number
    pendingCount: number
    approvedCount: number
    rejectedCount: number
    confirmedRevenue: number
  }
}

function formatWaLink(rawPhone: string, orderRef: string): string {
  const digits = rawPhone.replace(/\D/g, '')
  const intl = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  const msg = encodeURIComponent(`Halo kak, terkait pesanan CoreBit #${orderRef}: `)
  return `https://wa.me/${intl}?text=${msg}`
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function resolveStorefrontUrl(): string {
  const configured = process.env.NEXT_PUBLIC_STORE_URL?.trim()
  if (configured) return configured
  if (typeof window === 'undefined') return '/'
  const { protocol, host } = window.location
  const adminPrefix = `${(process.env.NEXT_PUBLIC_ADMIN_SUBDOMAIN || 'admin').trim().toLowerCase()}.`
  if (host.toLowerCase().startsWith(adminPrefix)) {
    return `${protocol}//${host.slice(adminPrefix.length)}/`
  }
  return '/'
}

export default function AdminDashboardPage() {
  const [storefrontUrl, setStorefrontUrl] = useState('/')
  const [authChecked, setAuthChecked] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [tab, setTab] = useState<AdminTab>('PENDING')
  const [searchQuery, setSearchQuery] = useState('')
  const [data, setData] = useState<AdminOrdersResponse | null>(null)
  const [products, setProducts] = useState<SubscriptionProduct[]>(SUBSCRIPTIONS)
  const [resellers, setResellers] = useState<ResellerApplication[]>([])
  const [coupons, setCoupons] = useState<CouponRecord[]>([])
  const [topups, setTopups] = useState<TopupRecord[]>([])
  const [newCouponCode, setNewCouponCode] = useState('')
  const [newCouponPct, setNewCouponPct] = useState('10')
  const [newCouponDesc, setNewCouponDesc] = useState('')
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [actionBusyRef, setActionBusyRef] = useState<string | null>(null)
  const [stockBusyId, setStockBusyId] = useState<string | null>(null)
  const [actionFeedback, setActionFeedback] = useState<string>('')
  const [inspectedOrder, setInspectedOrder] = useState<OrderRecord | null>(null)
  const [modalNote, setModalNote] = useState('')
  const [editOrderName, setEditOrderName] = useState('')
  const [editOrderPhone, setEditOrderPhone] = useState('')
  const [editOrderEmail, setEditOrderEmail] = useState('')
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [productForm, setProductForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM)
  const [savingProduct, setSavingProduct] = useState(false)

  const fetchAdminData = useCallback(async (silent = false) => {
    if (!silent) setLoadingOrders(true)
    try {
      const [ordersRes, productsRes, resellersRes, couponsRes, topupsRes] = await Promise.all([
        fetch('/api/admin/orders', { cache: 'no-store' }),
        fetch('/api/admin/products', { cache: 'no-store' }),
        fetch('/api/resellers', { cache: 'no-store' }),
        fetch('/api/coupons', { cache: 'no-store' }),
        fetch('/api/topups', { cache: 'no-store' }),
      ])
      if (ordersRes.status === 401 || productsRes.status === 401) {
        setAuthenticated(false)
        return
      }
      if (ordersRes.ok) {
        const json = (await ordersRes.json()) as AdminOrdersResponse
        setData(json)
      }
      if (productsRes.ok) {
        const pJson = (await productsRes.json()) as { products?: SubscriptionProduct[] }
        if (Array.isArray(pJson.products)) {
          setProducts(pJson.products)
        }
      }
      if (resellersRes.ok) {
        const rJson = (await resellersRes.json()) as { applications?: ResellerApplication[] }
        if (Array.isArray(rJson.applications)) {
          setResellers(rJson.applications)
        }
      }
      if (couponsRes.ok) {
        const cJson = (await couponsRes.json()) as { coupons?: CouponRecord[] }
        if (Array.isArray(cJson.coupons)) {
          setCoupons(cJson.coupons)
        }
      }
      if (topupsRes.ok) {
        const tJson = (await topupsRes.json()) as { topups?: TopupRecord[] }
        if (Array.isArray(tJson.topups)) {
          setTopups(tJson.topups)
        }
      }
    } catch {
      // Ignore transient poll errors
    } finally {
      if (!silent) setLoadingOrders(false)
    }
  }, [])

  useEffect(() => {
    setStorefrontUrl(resolveStorefrontUrl())
  }, [])

  useEffect(() => {
    fetch('/api/admin/auth', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json: { authenticated?: boolean }) => {
        const isAuthed = Boolean(json.authenticated)
        setAuthenticated(isAuthed)
        setAuthChecked(true)
        if (isAuthed) {
          void fetchAdminData(false)
        }
      })
      .catch(() => {
        setAuthChecked(true)
      })
  }, [fetchAdminData])

  useEffect(() => {
    if (!authenticated) return
    const timer = window.setInterval(() => {
      void fetchAdminData(true)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [authenticated, fetchAdminData])

  useEffect(() => {
    if (!inspectedOrder) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspectedOrder(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inspectedOrder])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        setLoginError(err.error || 'PIN Admin salah.')
        return
      }
      setAuthenticated(true)
      setPinInput('')
      await fetchAdminData(false)
    } catch {
      setLoginError('Gagal terhubung ke server.')
    } finally {
      setLoggingIn(false)
    }
  }

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {})
    setAuthenticated(false)
    setData(null)
  }

  const handleOrderDecision = async (
    orderRef: string,
    action: 'APPROVE' | 'REJECT',
    noteText = '',
  ) => {
    setActionBusyRef(orderRef)
    setActionFeedback('')
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderRef)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note: noteText }),
      })
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setActionFeedback(json.error || 'Gagal memperbarui status order.')
        return
      }
      setActionFeedback(
        action === 'APPROVE'
          ? `Order #${orderRef} dikonfirmasi.`
          : `Order #${orderRef} ditolak, dana otomatis masuk Saldo pembeli.`,
      )
      setInspectedOrder(null)
      setModalNote('')
      await fetchAdminData(true)
    } catch {
      setActionFeedback('Gagal terhubung ke server.')
    } finally {
      setActionBusyRef(null)
    }
  }

  const handleUpdateStock = async (productId: string, nextQty: number) => {
    setStockBusyId(productId)
    try {
      const res = await fetch('/api/admin/stock', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, stock: Math.max(0, nextQty) }),
      })
      if (res.ok) {
        await fetchAdminData(true)
      }
    } finally {
      setStockBusyId(null)
    }
  }

  const openOrderModal = (order: OrderRecord) => {
    setInspectedOrder(order)
    setModalNote(order.adminNote || '')
    setEditOrderName(order.customerName)
    setEditOrderPhone(order.customerWhatsapp)
    setEditOrderEmail(order.customerEmail || '')
  }

  const handleSaveOrderEdit = async () => {
    if (!inspectedOrder) return
    setActionBusyRef(inspectedOrder.orderRef)
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(inspectedOrder.orderRef)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: editOrderName,
          customerWhatsapp: editOrderPhone,
          customerEmail: editOrderEmail,
          adminNote: modalNote,
        }),
      })
      if (res.ok) {
        setActionFeedback(`Data order #${inspectedOrder.orderRef} berhasil diperbarui.`)
        setInspectedOrder(null)
        await fetchAdminData(true)
      } else {
        setActionFeedback('Gagal memperbarui data order.')
      }
    } finally {
      setActionBusyRef(null)
    }
  }

  const handleDeleteOrder = async (orderRef: string) => {
    if (!window.confirm(`Hapus riwayat pesanan #${orderRef}?`)) return
    setActionBusyRef(orderRef)
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderRef)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setActionFeedback(`Order #${orderRef} dihapus.`)
        if (inspectedOrder?.orderRef === orderRef) setInspectedOrder(null)
        await fetchAdminData(true)
      }
    } finally {
      setActionBusyRef(null)
    }
  }

  const openCreateProduct = () => {
    setProductForm(EMPTY_PRODUCT_FORM)
    setProductModalOpen(true)
  }

  const openEditProduct = (prod: SubscriptionProduct) => {
    setProductForm({
      id: prod.id,
      name: prod.name,
      shortLabel: prod.shortLabel,
      category: prod.category,
      accessType: prod.accessType,
      durationLabel: prod.durationLabel,
      price: String(prod.price),
      originalPrice: String(prod.originalPrice),
      initialStock: String(typeof stock[prod.id] === 'number' ? stock[prod.id] : 0),
      description: prod.description,
      highlightsText: prod.highlights.join('\n'),
      featured: Boolean(prod.featured),
      bestSeller: Boolean(prod.bestSeller),
    })
    setProductModalOpen(true)
  }

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProduct(true)
    setActionFeedback('')
    try {
      const payload = {
        name: productForm.name,
        shortLabel: productForm.shortLabel,
        category: productForm.category,
        accessType: productForm.accessType,
        durationLabel: productForm.durationLabel,
        price: Number(productForm.price),
        originalPrice: productForm.originalPrice ? Number(productForm.originalPrice) : undefined,
        initialStock: Number(productForm.initialStock),
        description: productForm.description,
        highlights: productForm.highlightsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        featured: productForm.featured,
        bestSeller: productForm.bestSeller,
      }
      const isEdit = Boolean(productForm.id)
      const res = await fetch(
        isEdit
          ? `/api/admin/products/${encodeURIComponent(productForm.id!)}`
          : '/api/admin/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      )
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setActionFeedback(json.error || 'Gagal menyimpan produk.')
        return
      }
      setActionFeedback(
        isEdit ? `Produk "${productForm.name}" diperbarui.` : `Produk "${productForm.name}" ditambahkan.`,
      )
      setProductModalOpen(false)
      await fetchAdminData(true)
    } finally {
      setSavingProduct(false)
    }
  }

  const handleDeleteProduct = async (prod: SubscriptionProduct) => {
    if (!window.confirm(`Hapus produk "${prod.name}" dari katalog toko?`)) return
    setStockBusyId(prod.id)
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(prod.id)}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setActionFeedback(`Produk "${prod.name}" dihapus dari katalog.`)
        await fetchAdminData(true)
      }
    } finally {
      setStockBusyId(null)
    }
  }

  const orders = data?.orders ?? []
  const stock = data?.stock ?? {}
  const summary = data?.summary ?? {
    totalOrders: 0,
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    confirmedRevenue: 0,
  }

  const visibleOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return orders.filter((order) => {
      if (tab === 'PENDING' && order.status !== 'PENDING_ADMIN') return false
      if (tab === 'APPROVED' && order.status !== 'APPROVED') return false
      if (tab === 'REJECTED' && order.status !== 'REJECTED_TO_BALANCE') return false
      if (q) {
        const hay = `${order.orderRef} ${order.customerName} ${order.customerWhatsapp} ${
          order.customerEmail || ''
        } ${order.items.map((i) => i.name).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [orders, tab, searchQuery])

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA]">
        <Loader2 className="h-6 w-6 animate-spin text-[#0F3D91]" aria-hidden="true" />
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-4">
        <div className="w-full max-w-xs rounded-2xl border border-[#E6EAF0] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <CoreBitLogo variant="on-light" className="h-9 w-9 shrink-0" />
            <div>
              <h1 className="text-base font-extrabold text-[#0B1E3D]">CoreBit Admin</h1>
              <p className="text-[11px] text-[#64748B]">Konfirmasi Pembayaran & CRUD</p>
            </div>
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="admin-pin" className="mb-1 block text-xs font-bold text-[#0B1E3D]">
                PIN Admin
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="admin-pin"
                  type="password"
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN"
                  className="min-h-[42px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] pl-9 pr-3 text-sm text-[#0B1E3D]"
                />
              </div>
            </div>

            {loginError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#0F3D91] text-xs font-extrabold text-white hover:bg-[#092966] disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Masuk
            </button>

            <div className="text-center">
              <a href={storefrontUrl} className="text-[11px] font-semibold text-[#64748B] hover:text-[#0F3D91]">
                Kembali ke Toko
              </a>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0B1E3D]">
      {/* Slim Sticky Admin Header */}
      <header className="sticky top-0 z-30 bg-[#0F3D91] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <CoreBitLogo variant="on-dark" className="h-8 w-8 shrink-0" />
            <span className="text-sm font-extrabold tracking-tight">CoreBit Admin</span>
            <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-sky-100 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void fetchAdminData(false)}
              aria-label="Refresh pesanan"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <a
              href={storefrontUrl}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Toko</span>
            </a>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-5 sm:px-6">
        {/* Compact Summary Strip */}
        <div className="grid grid-cols-2 divide-y divide-[#EEF2F6] overflow-hidden rounded-2xl border border-[#E6EAF0] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B]">Menunggu</p>
            <p
              className={`font-mono-num mt-0.5 text-lg font-extrabold ${
                summary.pendingCount > 0 ? 'text-[#0F3D91]' : 'text-[#0B1E3D]'
              }`}
            >
              {summary.pendingCount}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B]">Terkonfirmasi</p>
            <p className="font-mono-num mt-0.5 text-lg font-extrabold text-[#0369A1]">
              {summary.approvedCount}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B]">Masuk Saldo</p>
            <p className="font-mono-num mt-0.5 text-lg font-extrabold text-amber-700">
              {summary.rejectedCount}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-[#64748B]">Omzet</p>
            <p className="font-mono-num mt-0.5 truncate text-lg font-extrabold text-[#0B1E3D]">
              {formatRupiah(summary.confirmedRevenue)}
            </p>
          </div>
        </div>

        {/* Inline Toast Feedback */}
        {actionFeedback && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C5DCF7] bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-[#0F3D91]">
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback('')}
              aria-label="Tutup pesan"
              className="rounded-full p-1 hover:bg-white/70"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Balanced Toolbar: Tabs on Left, Search on Right */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {(
              [
                ['PENDING', `Menunggu (${summary.pendingCount})`],
                ['ALL', `Semua (${summary.totalOrders})`],
                ['APPROVED', `Sukses (${summary.approvedCount})`],
                ['REJECTED', `Masuk Saldo (${summary.rejectedCount})`],
                ['PRODUCTS', `Produk (${products.length})`],
                ['STOCK', 'Stok'],
                ['COUPONS', `Kupon (${coupons.length})`],
                ['TOPUPS', `Top Up (${topups.length})`],
                ['RESELLERS', `Reseller (${resellers.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-xs font-bold transition-colors ${
                  tab === id
                    ? 'bg-[#0F3D91] text-white'
                    : 'border border-[#E6EAF0] bg-white text-[#475569] hover:text-[#0F3D91]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'PRODUCTS' ? (
            <button
              type="button"
              onClick={openCreateProduct}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F3D91] px-3.5 text-xs font-extrabold text-white hover:bg-[#092966]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Produk
            </button>
          ) : tab !== 'STOCK' ? (
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari order, nama, WA..."
                className="h-9 w-full rounded-lg border border-[#E6EAF0] bg-white pl-8 pr-3 text-xs text-[#0B1E3D] placeholder-[#94A3B8]"
              />
            </div>
          ) : null}
        </div>

        {/* Orders Table / Products CRUD / Stock Grid / Coupons / Topups / Resellers ACC */}
        {tab === 'COUPONS' ? (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const res = await fetch('/api/coupons', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    code: newCouponCode,
                    discountPercent: Number(newCouponPct),
                    description: newCouponDesc,
                    active: true,
                  }),
                })
                if (res.ok) {
                  setActionFeedback(`Kupon ${newCouponCode.toUpperCase()} berhasil disimpan.`)
                  setNewCouponCode('')
                  setNewCouponDesc('')
                  await fetchAdminData(true)
                }
              }}
              className="grid grid-cols-1 gap-2.5 rounded-2xl border border-[#E6EAF0] bg-white p-4 sm:grid-cols-12"
            >
              <input
                type="text"
                required
                placeholder="Kode (cth: PROMO20)"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                className="h-10 rounded-xl border border-[#DCE8F8] px-3 text-xs font-bold uppercase sm:col-span-3"
              />
              <input
                type="number"
                required
                min={1}
                max={80}
                placeholder="Diskon %"
                value={newCouponPct}
                onChange={(e) => setNewCouponPct(e.target.value)}
                className="h-10 rounded-xl border border-[#DCE8F8] px-3 text-xs font-bold sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Deskripsi singkat"
                value={newCouponDesc}
                onChange={(e) => setNewCouponDesc(e.target.value)}
                className="h-10 rounded-xl border border-[#DCE8F8] px-3 text-xs sm:col-span-5"
              />
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#0F3D91] px-4 text-xs font-bold text-white hover:bg-[#092966] sm:col-span-2"
              >
                + Tambah
              </button>
            </form>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6EAF0] bg-white p-4"
                >
                  <div>
                    <p className="font-mono-num text-sm font-extrabold text-[#0F3D91]">{c.code}</p>
                    <p className="text-xs font-semibold text-[#0B1E3D]">Diskon {c.discountPercent}%</p>
                    {c.description && <p className="text-[11px] text-[#64748B]">{c.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/coupons?code=${encodeURIComponent(c.code)}`, {
                        method: 'DELETE',
                      })
                      setActionFeedback(`Kupon ${c.code} dihapus.`)
                      await fetchAdminData(true)
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'TOPUPS' ? (
          <div className="space-y-3">
            {topups.length === 0 ? (
              <div className="rounded-2xl border border-[#E6EAF0] bg-white p-8 text-center text-xs text-[#64748B]">
                Belum ada permintaan top up saldo yang masuk.
              </div>
            ) : (
              topups.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6EAF0] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs font-extrabold text-[#0B1E3D]">#{t.id}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          t.status === 'APPROVED'
                            ? 'bg-[#E0F2FE] text-[#0F3D91]'
                            : t.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#0F3D91]">
                      {formatRupiah(t.amount)}{' '}
                      <span className="text-xs font-normal text-[#64748B]">({t.method})</span>
                    </p>
                    <p className="text-xs text-[#475569]">{t.email}</p>
                    {t.note && <p className="text-[11px] text-[#64748B]">Ref: {t.note}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={actionBusyRef === t.id || t.status === 'APPROVED'}
                      onClick={async () => {
                        setActionBusyRef(t.id)
                        try {
                          const res = await fetch('/api/topups', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: t.id, status: 'APPROVED' }),
                          })
                          if (res.ok) {
                            setActionFeedback(`Top Up #${t.id} berhasil di-ACC.`)
                            await fetchAdminData(true)
                          }
                        } finally {
                          setActionBusyRef(null)
                        }
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#0F3D91] px-3.5 text-xs font-bold text-white hover:bg-[#092966] disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ACC
                    </button>
                    <button
                      type="button"
                      disabled={actionBusyRef === t.id || t.status === 'REJECTED'}
                      onClick={async () => {
                        setActionBusyRef(t.id)
                        try {
                          const res = await fetch('/api/topups', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: t.id, status: 'REJECTED' }),
                          })
                          if (res.ok) {
                            setActionFeedback(`Top Up #${t.id} ditolak.`)
                            await fetchAdminData(true)
                          }
                        } finally {
                          setActionBusyRef(null)
                        }
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Tolak
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'RESELLERS' ? (
          <div className="space-y-3">
            {resellers.length === 0 ? (
              <div className="rounded-2xl border border-[#E6EAF0] bg-white p-8 text-center text-xs text-[#64748B]">
                Belum ada pendaftaran reseller yang masuk.
              </div>
            ) : (
              resellers.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E6EAF0] bg-white p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs font-extrabold text-[#0B1E3D]">
                        #{app.id}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          app.status === 'APPROVED'
                            ? 'bg-[#E0F2FE] text-[#0F3D91]'
                            : app.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {app.status === 'APPROVED'
                          ? 'ACC / Aktif'
                          : app.status === 'REJECTED'
                            ? 'Ditolak'
                            : 'Menunggu ACC'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#0B1E3D]">
                      {app.name} <span className="font-normal text-[#64748B]">({app.email})</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Pencairan: {app.bankOrWallet} · a.n. {app.accountHolder}
                      {app.usdtBnbAddress ? ` · USDT: ${app.usdtBnbAddress}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">Sosmed: {app.socialUrl}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={actionBusyRef === app.id || app.status === 'APPROVED'}
                      onClick={async () => {
                        setActionBusyRef(app.id)
                        try {
                          const res = await fetch('/api/resellers', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: app.id, status: 'APPROVED' }),
                          })
                          if (res.ok) {
                            setActionFeedback(`Reseller #${app.id} (${app.name}) berhasil di-ACC.`)
                            await fetchAdminData(true)
                          }
                        } finally {
                          setActionBusyRef(null)
                        }
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#0F3D91] px-3.5 text-xs font-bold text-white hover:bg-[#092966] disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ACC
                    </button>
                    <button
                      type="button"
                      disabled={actionBusyRef === app.id || app.status === 'REJECTED'}
                      onClick={async () => {
                        setActionBusyRef(app.id)
                        try {
                          const res = await fetch('/api/resellers', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: app.id, status: 'REJECTED' }),
                          })
                          if (res.ok) {
                            setActionFeedback(`Reseller #${app.id} ditolak.`)
                            await fetchAdminData(true)
                          }
                        } finally {
                          setActionBusyRef(null)
                        }
                      }}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Tolak
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'PRODUCTS' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((prod) => {
              const qty = typeof stock[prod.id] === 'number' ? stock[prod.id] : 0
              const disc =
                prod.originalPrice > prod.price
                  ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100)
                  : 0
              return (
                <div
                  key={prod.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E6EAF0] bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl">
                      <ServiceLogo productId={prod.id} className="h-10 w-10" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-xs font-extrabold text-[#0B1E3D]">{prod.name}</p>
                        {disc > 0 && (
                          <span className="shrink-0 rounded-full bg-[#E0F2FE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0369A1]">
                            -{disc}%
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-[#64748B]">
                        {prod.category} · {prod.accessType} · {prod.durationLabel}
                      </p>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-mono-num text-sm font-extrabold text-[#0F3D91]">
                          {formatRupiah(prod.price)}
                        </span>
                        {prod.originalPrice > prod.price && (
                          <span className="font-mono-num text-[11px] text-[#94A3B8] line-through">
                            {formatRupiah(prod.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#EEF2F6] pt-2.5 text-[11px]">
                    <span className="font-semibold text-[#52637A]">
                      Stok: <strong className="font-mono-num text-[#0B1E3D]">{qty}</strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditProduct(prod)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DCE8F8] bg-[#F8FAFC] px-2.5 font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={stockBusyId === prod.id}
                        onClick={() => void handleDeleteProduct(prod)}
                        aria-label={`Hapus ${prod.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : tab !== 'STOCK' ? (
          visibleOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#E6EAF0] bg-white px-5 py-12 text-center">
              <Clock className="mx-auto h-7 w-7 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-2 text-xs font-bold text-[#0B1E3D]">
                {tab === 'PENDING'
                  ? 'Belum ada pembayaran menunggu konfirmasi'
                  : 'Tidak ada pesanan yang cocok'}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#E6EAF0] bg-white">
              {/* Desktop Aligned Data Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6EAF0] bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Pembeli</th>
                      <th className="px-4 py-3">Paket</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6]">
                    {visibleOrders.map((order) => {
                      const isPending = order.status === 'PENDING_ADMIN'
                      const isApproved = order.status === 'APPROVED'
                      const busy = actionBusyRef === order.orderRef

                      return (
                        <tr
                          key={order.orderRef}
                          className="transition-colors hover:bg-[#FAFCFF]"
                        >
                          {/* Order ID & Time */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                            <p className="font-mono-num font-extrabold text-[#0B1E3D]">
                              #{order.orderRef}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                              {formatTime(order.createdAt)}
                            </p>
                          </td>

                          {/* Buyer + WA + Account Type */}
                          <td className="max-w-[220px] px-4 py-3.5 align-middle">
                            <p className="truncate font-bold text-[#0B1E3D]">
                              {order.customerName}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#64748B]">
                              <a
                                href={formatWaLink(order.customerWhatsapp, order.orderRef)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-mono-num font-semibold text-[#0369A1] hover:underline"
                              >
                                <MessageCircle className="h-3 w-3" aria-hidden="true" />
                                {order.customerWhatsapp}
                              </a>
                            </div>
                            <p className="mt-0.5 truncate text-[10px] text-[#64748B]">
                              {order.accountMode === 'OWN_EMAIL'
                                ? order.customerEmail || 'Email Sendiri'
                                : 'Dibuatkan Akun Baru'}
                            </p>
                          </td>

                          {/* Package Summary */}
                          <td className="max-w-[220px] px-4 py-3.5 align-middle">
                            <p className="truncate font-semibold text-[#0B1E3D]">
                              {order.items
                                .map((it) => `${it.name} x${it.quantity}`)
                                .join(', ')}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                              {order.items[0]?.durationLabel}
                              {order.proof?.referenceNote
                                ? ` · Ref: ${order.proof.referenceNote}`
                                : ''}
                            </p>
                          </td>

                          {/* Total & Payment Method */}
                          <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                            <p className="font-mono-num font-extrabold text-[#0F3D91]">
                              {formatRupiah(order.totalAmount)}
                            </p>
                            <p className="mt-0.5 text-[10px] font-bold uppercase text-[#64748B]">
                              {order.paymentMethod === 'CRYPTO'
                                ? order.cryptoNetwork || 'Crypto'
                                : order.paymentMethod === 'BALANCE'
                                  ? 'Saldo'
                                  : 'QRIS'}
                            </p>
                          </td>

                          {/* Status Pill */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                                isPending
                                  ? 'bg-amber-100 text-amber-800'
                                  : isApproved
                                    ? 'bg-[#E0F2FE] text-[#0369A1]'
                                    : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {isPending
                                ? 'Menunggu'
                                : isApproved
                                  ? 'Terkonfirmasi'
                                  : 'Masuk Saldo'}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openOrderModal(order)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DCE8F8] bg-white px-2.5 text-[11px] font-bold text-[#0F3D91] hover:bg-[#EFF6FF]"
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                Detail
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDeleteOrder(order.orderRef)}
                                aria-label={`Hapus #${order.orderRef}`}
                                title="Hapus Order"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>

                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleOrderDecision(order.orderRef, 'APPROVE')}
                                    aria-label={`Konfirmasi #${order.orderRef}`}
                                    title="Konfirmasi Pembayaran"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F3D91] text-white hover:bg-[#092966] disabled:opacity-50"
                                  >
                                    {busy ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    ) : (
                                      <Check className="h-4 w-4" aria-hidden="true" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleOrderDecision(order.orderRef, 'REJECT')}
                                    aria-label={`Tolak #${order.orderRef}`}
                                    title="Tolak (Masuk Saldo)"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                                  >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Stacked List */}
              <div className="divide-y divide-[#EEF2F6] md:hidden">
                {visibleOrders.map((order) => {
                  const isPending = order.status === 'PENDING_ADMIN'
                  const isApproved = order.status === 'APPROVED'
                  const busy = actionBusyRef === order.orderRef

                  return (
                    <div key={order.orderRef} className="space-y-2.5 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-num text-xs font-extrabold text-[#0B1E3D]">
                            #{order.orderRef}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              isPending
                                ? 'bg-amber-100 text-amber-800'
                                : isApproved
                                  ? 'bg-[#E0F2FE] text-[#0369A1]'
                                  : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {isPending
                              ? 'Menunggu'
                              : isApproved
                                ? 'Terkonfirmasi'
                                : 'Masuk Saldo'}
                          </span>
                        </div>
                        <span className="font-mono-num text-sm font-extrabold text-[#0F3D91]">
                          {formatRupiah(order.totalAmount)}
                        </span>
                      </div>

                      <div className="text-xs">
                        <p className="font-bold text-[#0B1E3D]">
                          {order.items.map((it) => `${it.name} x${it.quantity}`).join(', ')}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {order.customerName} · {order.customerWhatsapp} ·{' '}
                          {order.accountMode === 'OWN_EMAIL' ? 'Email Sendiri' : 'Akun Baru'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openOrderModal(order)}
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-[#DCE8F8] bg-[#F8FAFC] text-xs font-bold text-[#0F3D91]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Detail & Bukti
                        </button>
                        {isPending && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleOrderDecision(order.orderRef, 'APPROVE')}
                              className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-[#0F3D91] text-xs font-extrabold text-white disabled:opacity-50"
                            >
                              Konfirmasi
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleOrderDecision(order.orderRef, 'REJECT')}
                              className="inline-flex h-9 items-center justify-center rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-900 disabled:opacity-50"
                            >
                              Tolak
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        ) : (
          /* Compact Stock Grid */
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((prod) => {
              const qty = typeof stock[prod.id] === 'number' ? stock[prod.id] : 0
              const busy = stockBusyId === prod.id
              return (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E6EAF0] bg-white px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg">
                      <ServiceLogo productId={prod.id} className="h-9 w-9" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#0B1E3D]">{prod.name}</p>
                      <p className="text-[10px] text-[#64748B]">{prod.category}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || qty <= 0}
                      onClick={() => void handleUpdateStock(prod.id, qty - 1)}
                      aria-label={`Kurangi stok ${prod.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0B1E3D] hover:bg-[#EAF3FD] disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="font-mono-num flex min-w-[30px] items-center justify-center text-xs font-extrabold text-[#0F3D91]">
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        qty
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleUpdateStock(prod.id, qty + 1)}
                      aria-label={`Tambah stok ${prod.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F3D91] text-white hover:bg-[#092966] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* Clean Order Detail & Proof Verification Modal */}
      {inspectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
          onClick={() => setInspectedOrder(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#081A38]/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#EEF2F6] pb-3.5">
              <div>
                <p className="font-mono-num text-xs font-bold text-[#64748B]">
                  Order #{inspectedOrder.orderRef} · {formatTime(inspectedOrder.createdAt)}
                </p>
                <h2 id="order-detail-title" className="mt-0.5 text-base font-extrabold text-[#0B1E3D]">
                  Detail & Bukti Pembayaran
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectedOrder(null)}
                aria-label="Tutup detail pesanan"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0B1E3D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Compact Key-Value Summary */}
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8FAFC] p-3.5 text-xs">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Pembeli</p>
                  <p className="mt-0.5 font-bold text-[#0B1E3D]">{inspectedOrder.customerName}</p>
                  <a
                    href={formatWaLink(inspectedOrder.customerWhatsapp, inspectedOrder.orderRef)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 font-mono-num text-[11px] font-bold text-[#0369A1] hover:underline"
                  >
                    <MessageCircle className="h-3 w-3" aria-hidden="true" />
                    {inspectedOrder.customerWhatsapp}
                  </a>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Opsi Akun</p>
                  <p className="mt-0.5 font-bold text-[#0B1E3D]">
                    {inspectedOrder.accountMode === 'OWN_EMAIL'
                      ? 'Pakai Email Sendiri'
                      : 'Dibuatkan Akun Baru'}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#52637A]">
                    {inspectedOrder.accountMode === 'OWN_EMAIL'
                      ? inspectedOrder.customerEmail
                      : inspectedOrder.preferredNote || 'Kirim akun baru ke WA'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Paket</p>
                  <p className="mt-0.5 font-semibold text-[#0B1E3D]">
                    {inspectedOrder.items
                      .map((it) => `${it.name} (${it.durationLabel}) x${it.quantity}`)
                      .join(', ')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Total Bayar</p>
                  <p className="font-mono-num mt-0.5 text-sm font-extrabold text-[#0F3D91]">
                    {formatRupiah(inspectedOrder.totalAmount)}
                  </p>
                </div>
              </div>

              {/* Proof Image */}
              {inspectedOrder.proof?.previewDataUrl ? (
                <div className="overflow-hidden rounded-xl border border-[#E6EAF0] bg-[#F8FAFC]">
                  <div className="flex justify-center bg-white p-3">
                    <img
                      src={inspectedOrder.proof.previewDataUrl}
                      alt={`Bukti pembayaran #${inspectedOrder.orderRef}`}
                      className="max-h-72 w-auto rounded-lg object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[#E6EAF0] px-3 py-2 text-[11px] text-[#52637A]">
                    <span className="truncate">{inspectedOrder.proof.fileName}</span>
                    {inspectedOrder.proof.referenceNote && (
                      <span className="shrink-0 font-bold text-[#0B1E3D]">
                        Ref: {inspectedOrder.proof.referenceNote}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#52637A]">
                  Transaksi ini menggunakan Saldo CoreBit (tanpa bukti transfer eksternal).
                </p>
              )}

              {/* Edit Order Info (CRUD Update + Delete) */}
              <div className="space-y-2 rounded-xl border border-[#E6EAF0] bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#52637A]">
                  Edit Data &amp; Catatan Pesanan
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={editOrderName}
                    onChange={(e) => setEditOrderName(e.target.value)}
                    placeholder="Nama pembeli"
                    className="h-9 rounded-lg border border-[#DCE8F8] bg-white px-2.5 text-xs text-[#0B1E3D]"
                  />
                  <input
                    type="text"
                    value={editOrderPhone}
                    onChange={(e) => setEditOrderPhone(e.target.value)}
                    placeholder="Nomor telepon"
                    className="h-9 rounded-lg border border-[#DCE8F8] bg-white px-2.5 text-xs text-[#0B1E3D]"
                  />
                </div>
                <input
                  type="email"
                  value={editOrderEmail}
                  onChange={(e) => setEditOrderEmail(e.target.value)}
                  placeholder="Email aktivasi (opsional)"
                  className="h-9 w-full rounded-lg border border-[#DCE8F8] bg-white px-2.5 text-xs text-[#0B1E3D]"
                />
                <input
                  type="text"
                  value={modalNote}
                  onChange={(e) => setModalNote(e.target.value)}
                  placeholder="Catatan admin untuk pembeli atau alasan tolak"
                  className="h-9 w-full rounded-lg border border-[#DCE8F8] bg-white px-2.5 text-xs text-[#0B1E3D]"
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={actionBusyRef === inspectedOrder.orderRef}
                    onClick={() => void handleSaveOrderEdit()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#C5DCF7] bg-white px-3 text-xs font-bold text-[#0F3D91] hover:bg-[#EAF3FD] disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Simpan Perubahan
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyRef === inspectedOrder.orderRef}
                    onClick={() => void handleDeleteOrder(inspectedOrder.orderRef)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus Order
                  </button>
                </div>
              </div>

              {/* Action Controls inside Detail Modal */}
              {inspectedOrder.status === 'PENDING_ADMIN' && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={actionBusyRef === inspectedOrder.orderRef}
                    onClick={() =>
                      void handleOrderDecision(inspectedOrder.orderRef, 'APPROVE', modalNote)
                    }
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0F3D91] text-xs font-extrabold text-white hover:bg-[#092966] disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Konfirmasi Pembayaran
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyRef === inspectedOrder.orderRef}
                    onClick={() =>
                      void handleOrderDecision(inspectedOrder.orderRef, 'REJECT', modalNote)
                    }
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Tolak (Masuk Saldo)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Product CRUD Modal */}
      {productModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setProductModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#081A38]/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <form
            onSubmit={(e) => void handleSaveProduct(e)}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-[#EEF2F6] pb-3">
              <h2 className="text-base font-extrabold text-[#0B1E3D]">
                {productForm.id ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0B1E3D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Nama Produk</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Contoh: Claude Pro"
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Subjudul Singkat</label>
                  <input
                    type="text"
                    value={productForm.shortLabel}
                    onChange={(e) => setProductForm((f) => ({ ...f, shortLabel: e.target.value }))}
                    placeholder="Contoh: Akses Opus & Sonnet"
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Kategori</label>
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        category: e.target.value as SubscriptionCategory,
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-2.5 text-xs text-[#0B1E3D]"
                  >
                    <option value="AI Tools">AI Tools</option>
                    <option value="Design & Creative">Design &amp; Creative</option>
                    <option value="Entertainment">Entertainment</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Akses</label>
                  <select
                    value={productForm.accessType}
                    onChange={(e) =>
                      setProductForm((f) => ({
                        ...f,
                        accessType: e.target.value as PlanAccessType,
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-2.5 text-xs text-[#0B1E3D]"
                  >
                    <option value="Private">Private</option>
                    <option value="Shared">Shared</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Durasi</label>
                  <input
                    type="text"
                    value={productForm.durationLabel}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, durationLabel: e.target.value }))
                    }
                    placeholder="1 Bulan"
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Harga Jual (Rp)</label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={productForm.price}
                    onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Harga Coret (Rp)</label>
                  <input
                    type="number"
                    min={1000}
                    value={productForm.originalPrice}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, originalPrice: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-[#0B1E3D]">Stok</label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.initialStock}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, initialStock: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#0B1E3D]">Deskripsi</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] p-2.5 text-xs text-[#0B1E3D]"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#0B1E3D]">
                  Keunggulan (1 baris = 1 poin)
                </label>
                <textarea
                  rows={3}
                  value={productForm.highlightsText}
                  onChange={(e) =>
                    setProductForm((f) => ({ ...f, highlightsText: e.target.value }))
                  }
                  className="w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] p-2.5 text-xs text-[#0B1E3D]"
                />
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 font-semibold text-[#0B1E3D]">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) => setProductForm((f) => ({ ...f, featured: e.target.checked }))}
                  />
                  Tampil di Pilihan
                </label>
                <label className="flex items-center gap-1.5 font-semibold text-[#0B1E3D]">
                  <input
                    type="checkbox"
                    checked={productForm.bestSeller}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, bestSeller: e.target.checked }))
                    }
                  />
                  Tampil di Terlaris
                </label>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="h-10 rounded-full border border-[#DCE8F8] bg-white px-4 text-xs font-bold text-[#435D80]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="h-10 rounded-full bg-[#0F3D91] px-6 text-xs font-extrabold text-white hover:bg-[#092966] disabled:opacity-50"
              >
                {savingProduct ? 'Menyimpan...' : productForm.id ? 'Simpan Perubahan' : 'Tambah Produk'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
