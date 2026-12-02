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
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { formatRupiah, SUBSCRIPTIONS } from '@/data/subscriptions'
import { ServiceLogo } from '@/components/ServiceLogo'
import type { OrderRecord } from '@/lib/orderStore'

type AdminTab = 'PENDING' | 'ALL' | 'APPROVED' | 'REJECTED' | 'STOCK'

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
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [actionBusyRef, setActionBusyRef] = useState<string | null>(null)
  const [stockBusyId, setStockBusyId] = useState<string | null>(null)
  const [actionFeedback, setActionFeedback] = useState<string>('')
  const [inspectedOrder, setInspectedOrder] = useState<OrderRecord | null>(null)
  const [modalNote, setModalNote] = useState('')

  const fetchAdminData = useCallback(async (silent = false) => {
    if (!silent) setLoadingOrders(true)
    try {
      const res = await fetch('/api/admin/orders', { cache: 'no-store' })
      if (res.status === 401) {
        setAuthenticated(false)
        return
      }
      if (res.ok) {
        const json = (await res.json()) as AdminOrdersResponse
        setData(json)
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
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F3D91] text-xs font-extrabold text-[#7DD3FC]">
              CB
            </span>
            <div>
              <h1 className="text-base font-extrabold text-[#0B1E3D]">CoreBit Admin</h1>
              <p className="text-[11px] text-[#64748B]">Konfirmasi Pembayaran & Stok</p>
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
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7DD3FC] text-xs font-extrabold text-[#08214D]">
              CB
            </span>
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
                ['STOCK', 'Stok'],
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

          {tab !== 'STOCK' && (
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
          )}
        </div>

        {/* Orders Table (Desktop) + Clean Cards (Mobile) */}
        {tab !== 'STOCK' ? (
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
                                onClick={() => {
                                  setInspectedOrder(order)
                                  setModalNote(order.adminNote || '')
                                }}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#DCE8F8] bg-white px-2.5 text-[11px] font-bold text-[#0F3D91] hover:bg-[#EFF6FF]"
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                Detail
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
                          onClick={() => {
                            setInspectedOrder(order)
                            setModalNote(order.adminNote || '')
                          }}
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
            {SUBSCRIPTIONS.map((prod) => {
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

              {/* Action Controls inside Detail Modal */}
              {inspectedOrder.status === 'PENDING_ADMIN' ? (
                <div className="space-y-2.5 pt-1">
                  <input
                    type="text"
                    value={modalNote}
                    onChange={(e) => setModalNote(e.target.value)}
                    placeholder="Catatan untuk pembeli atau alasan tolak (opsional)"
                    className="h-10 w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                  />
                  <div className="flex items-center gap-2">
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
                </div>
              ) : (
                inspectedOrder.adminNote && (
                  <p className="rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569]">
                    Catatan Admin:{' '}
                    <span className="font-semibold text-[#0B1E3D]">{inspectedOrder.adminNote}</span>
                  </p>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
