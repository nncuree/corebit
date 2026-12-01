'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Check,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  Wallet,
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

export default function AdminDashboardPage() {
  const [authChecked, setAuthChecked] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [tab, setTab] = useState<AdminTab>('PENDING')
  const [data, setData] = useState<AdminOrdersResponse | null>(null)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [actionBusyRef, setActionBusyRef] = useState<string | null>(null)
  const [stockBusyId, setStockBusyId] = useState<string | null>(null)
  const [notesByRef, setNotesByRef] = useState<Record<string, string>>({})
  const [actionFeedback, setActionFeedback] = useState<string>('')
  const [zoomedProof, setZoomedProof] = useState<{ url: string; label: string } | null>(null)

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
    if (!zoomedProof) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedProof(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomedProof])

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

  const handleOrderDecision = async (orderRef: string, action: 'APPROVE' | 'REJECT') => {
    setActionBusyRef(orderRef)
    setActionFeedback('')
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderRef)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          note: notesByRef[orderRef] || '',
        }),
      })
      const json = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setActionFeedback(json.error || 'Gagal memperbarui status order.')
        return
      }
      setActionFeedback(
        action === 'APPROVE'
          ? `Order #${orderRef} dikonfirmasi.`
          : `Order #${orderRef} ditolak, dana masuk Saldo pembeli.`,
      )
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
              <Link href="/" className="text-[11px] font-semibold text-[#64748B] hover:text-[#0F3D91]">
                Kembali ke Toko
              </Link>
            </div>
          </form>
        </div>
      </div>
    )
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

  const visibleOrders = orders.filter((order) => {
    if (tab === 'PENDING') return order.status === 'PENDING_ADMIN'
    if (tab === 'APPROVED') return order.status === 'APPROVED'
    if (tab === 'REJECTED') return order.status === 'REJECTED_TO_BALANCE'
    return true
  })

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0B1E3D]">
      {/* Slim Sticky Admin Header */}
      <header className="sticky top-0 z-30 bg-[#0F3D91] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7DD3FC] text-xs font-extrabold text-[#08214D]">
              CB
            </span>
            <span className="text-sm font-extrabold">CoreBit Admin</span>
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
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Toko</span>
            </Link>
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

      <main className="mx-auto max-w-5xl space-y-4 px-4 py-5 sm:px-6">
        {/* Compact Single-Bar Summary Strip */}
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

        {/* Slim Filter Tabs */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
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
              className={`h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-bold transition-colors ${
                tab === id
                  ? 'bg-[#0F3D91] text-white'
                  : 'border border-[#E6EAF0] bg-white text-[#475569] hover:text-[#0F3D91]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Compact Order List */}
        {tab !== 'STOCK' ? (
          visibleOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#E6EAF0] bg-white px-5 py-10 text-center">
              <Clock className="mx-auto h-7 w-7 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-2 text-xs font-bold text-[#0B1E3D]">
                {tab === 'PENDING'
                  ? 'Belum ada pembayaran menunggu konfirmasi'
                  : 'Belum ada data pesanan'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EEF2F6] overflow-hidden rounded-2xl border border-[#E6EAF0] bg-white">
              {visibleOrders.map((order) => {
                const isPending = order.status === 'PENDING_ADMIN'
                const isApproved = order.status === 'APPROVED'
                const busy = actionBusyRef === order.orderRef

                return (
                  <div key={order.orderRef} className="p-3.5 sm:px-5 sm:py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      {/* Left: Small Proof Thumb + Compact Order Info */}
                      <div className="flex min-w-0 items-start gap-3">
                        {order.proof?.previewDataUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomedProof({
                                url: order.proof!.previewDataUrl!,
                                label: `Bukti #${order.orderRef} (${order.proof!.fileName})`,
                              })
                            }
                            title="Klik untuk perbesar bukti"
                            className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#DCE8F8] bg-[#F8FAFC]"
                          >
                            <img
                              src={order.proof.previewDataUrl}
                              alt={`Bukti #${order.orderRef}`}
                              className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-[#0B1E3D]/35 opacity-0 transition-opacity group-hover:opacity-100">
                              <ImageIcon className="h-4 w-4 text-white" aria-hidden="true" />
                            </span>
                          </button>
                        ) : (
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#0F3D91]">
                            <Wallet className="h-5 w-5" aria-hidden="true" />
                          </span>
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                          {/* Row 1: Ref + Status + Method + Time */}
                          <div className="flex flex-wrap items-center gap-1.5">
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
                            <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]">
                              {order.paymentMethod === 'CRYPTO'
                                ? order.cryptoNetwork || 'Crypto'
                                : order.paymentMethod === 'BALANCE'
                                  ? 'Saldo'
                                  : 'QRIS'}
                            </span>
                            <span className="text-[11px] text-[#94A3B8]">
                              {formatTime(order.createdAt)}
                            </span>
                          </div>

                          {/* Row 2: Items Summary */}
                          <p className="truncate text-xs font-bold text-[#0B1E3D]">
                            {order.items
                              .map((it) => `${it.name} (${it.durationLabel}) x${it.quantity}`)
                              .join(', ')}
                          </p>

                          {/* Row 3: Buyer + WA + Account Option */}
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#52637A]">
                            <span className="font-semibold text-[#0B1E3D]">
                              {order.customerName}
                            </span>
                            <a
                              href={formatWaLink(order.customerWhatsapp, order.orderRef)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono-num font-semibold text-[#0369A1] hover:underline"
                            >
                              <MessageCircle className="h-3 w-3" aria-hidden="true" />
                              {order.customerWhatsapp}
                            </a>
                            <span>
                              {order.accountMode === 'OWN_EMAIL'
                                ? `Email: ${order.customerEmail || '-'}`
                                : 'Akun Baru'}
                            </span>
                            {order.proof?.referenceNote && (
                              <span className="text-[#475569]">
                                Ref: <strong className="text-[#0B1E3D]">{order.proof.referenceNote}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Amount + Proof Button / Compact Status */}
                      <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                        <p className="font-mono-num text-sm font-extrabold text-[#0F3D91] sm:text-base">
                          {formatRupiah(order.totalAmount)}
                        </p>
                        {order.proof?.previewDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomedProof({
                                url: order.proof!.previewDataUrl!,
                                label: `Bukti #${order.orderRef} (${order.proof!.fileName})`,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0369A1] hover:underline"
                          >
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            Lihat Bukti
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Compact Action Bar ONLY for Pending Orders */}
                    {isPending && (
                      <div className="mt-3 flex flex-col gap-2 border-t border-[#F1F5F9] pt-3 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={notesByRef[order.orderRef] || ''}
                          onChange={(e) =>
                            setNotesByRef((prev) => ({
                              ...prev,
                              [order.orderRef]: e.target.value,
                            }))
                          }
                          placeholder="Catatan / alasan tolak (opsional)"
                          className="h-9 flex-1 rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                        />
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleOrderDecision(order.orderRef, 'APPROVE')}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0F3D91] px-4 text-xs font-extrabold text-white hover:bg-[#092966] disabled:opacity-60 sm:flex-none"
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Konfirmasi
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleOrderDecision(order.orderRef, 'REJECT')}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3.5 text-xs font-bold text-amber-900 hover:bg-amber-100 disabled:opacity-60 sm:flex-none"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Compact Admin Note Line for Completed Orders */}
                    {!isPending && order.adminNote && (
                      <p className="mt-2 truncate text-[11px] text-[#64748B]">
                        Catatan: <span className="text-[#334155]">{order.adminNote}</span>
                      </p>
                    )}
                  </div>
                )
              })}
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
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E6EAF0] bg-white px-3 py-2.5"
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

      {/* Proof Zoom Modal */}
      {zoomedProof && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview Bukti Pembayaran"
          onClick={() => setZoomedProof(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081A38]/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90dvh] max-w-xl overflow-hidden rounded-2xl bg-white p-3.5 shadow-2xl"
          >
            <div className="mb-2.5 flex items-center justify-between gap-3">
              <p className="truncate text-xs font-extrabold text-[#0B1E3D]">{zoomedProof.label}</p>
              <button
                type="button"
                onClick={() => setZoomedProof(null)}
                aria-label="Tutup preview bukti"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0B1E3D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={zoomedProof.url}
              alt={zoomedProof.label}
              className="max-h-[76dvh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  )
}
