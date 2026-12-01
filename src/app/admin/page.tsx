'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Minus,
  Package,
  Plus,
  RefreshCw,
  UserPlus,
  Wallet,
  X,
  XCircle,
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
      // Ignore transient network errors during poll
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

  // Auto-poll live orders every 3 seconds while logged in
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
      const json = (await res.json().catch(() => ({}))) as {
        error?: string
        order?: OrderRecord
      }
      if (!res.ok) {
        setActionFeedback(json.error || 'Gagal memperbarui status order.')
        return
      }
      setActionFeedback(
        action === 'APPROVE'
          ? `Order #${orderRef} dikonfirmasi dan stok langsung dikunci.`
          : `Order #${orderRef} ditolak dan dana pembeli otomatis masuk Saldo CoreBit.`,
      )
      await fetchAdminData(true)
    } catch {
      setActionFeedback('Gagal terhubung ke server saat menyimpan keputusan.')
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
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-[#0B1E3D]">
        <Loader2 className="h-7 w-7 animate-spin text-[#0F3D91]" aria-hidden="true" />
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-4">
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-[0_12px_36px_-16px_rgba(15,23,42,0.14)]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D91] text-sm font-extrabold text-[#7DD3FC]">
              CB
            </span>
            <div>
              <h1 className="text-lg font-extrabold text-[#0B1E3D]">CoreBit Admin</h1>
              <p className="text-xs text-[#64748B]">Panel Konfirmasi Pembayaran & Stok</p>
            </div>
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pin" className="mb-1.5 block text-xs font-bold text-[#0B1E3D]">
                PIN Admin
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="admin-pin"
                  type="password"
                  required
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN admin"
                  className="min-h-[46px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] pl-10 pr-4 text-sm text-[#0B1E3D]"
                />
              </div>
            </div>

            {loginError && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0F3D91] text-sm font-extrabold text-white transition-colors hover:bg-[#092966] disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Masuk Dashboard
            </button>

            <div className="pt-1 text-center">
              <Link href="/" className="text-xs font-semibold text-[#52637A] hover:text-[#0F3D91]">
                Kembali ke Toko CoreBit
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
      {/* Sticky Top Admin Bar */}
      <header className="sticky top-0 z-30 bg-[#0F3D91] text-white shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7DD3FC] text-sm font-extrabold text-[#08214D]">
              CB
            </span>
            <div>
              <p className="text-sm font-extrabold leading-tight sm:text-base">CoreBit Admin</p>
              <p className="flex items-center gap-1.5 text-[11px] text-sky-100">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                Live sinkron otomatis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchAdminData(false)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-xs font-bold text-white hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Toko</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-[#0F3D91] hover:bg-[#EAF3FD]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div
            className={`rounded-2xl p-4 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] ${
              summary.pendingCount > 0 ? 'bg-[#0F3D91] text-white' : 'bg-white text-[#0B1E3D]'
            }`}
          >
            <p
              className={`text-xs font-semibold ${
                summary.pendingCount > 0 ? 'text-sky-100' : 'text-[#64748B]'
              }`}
            >
              Menunggu Konfirmasi
            </p>
            <p className="font-mono-num mt-1.5 text-2xl font-extrabold">{summary.pendingCount}</p>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]">
            <p className="text-xs font-semibold text-[#64748B]">Terkonfirmasi</p>
            <p className="font-mono-num mt-1.5 text-2xl font-extrabold text-[#0369A1]">
              {summary.approvedCount}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]">
            <p className="text-xs font-semibold text-[#64748B]">Ditolak (Masuk Saldo)</p>
            <p className="font-mono-num mt-1.5 text-2xl font-extrabold text-amber-700">
              {summary.rejectedCount}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]">
            <p className="text-xs font-semibold text-[#64748B]">Total Terkonfirmasi</p>
            <p className="font-mono-num mt-1.5 truncate text-xl font-extrabold text-[#0B1E3D] sm:text-2xl">
              {formatRupiah(summary.confirmedRevenue)}
            </p>
          </div>
        </div>

        {actionFeedback && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#7DD3FC] bg-[#E8F3FF] px-4 py-3 text-xs font-bold text-[#0F3D91]">
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={() => setActionFeedback('')}
              aria-label="Tutup notifikasi"
              className="rounded-full p-1 hover:bg-white/70"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              ['PENDING', `Menunggu (${summary.pendingCount})`],
              ['ALL', `Semua Order (${summary.totalOrders})`],
              ['APPROVED', `Terkonfirmasi (${summary.approvedCount})`],
              ['REJECTED', `Masuk Saldo (${summary.rejectedCount})`],
              ['STOCK', 'Kelola Stok'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-bold transition-colors ${
                tab === id
                  ? 'bg-[#0F3D91] text-white shadow-xs'
                  : 'bg-white text-[#475569] shadow-[0_1px_4px_rgba(15,23,42,0.06)] hover:text-[#0F3D91]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Orders View */}
        {tab !== 'STOCK' ? (
          visibleOrders.length === 0 ? (
            <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]">
              <Clock className="mx-auto h-9 w-9 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-3 text-sm font-extrabold text-[#0B1E3D]">
                {tab === 'PENDING'
                  ? 'Belum ada pembayaran yang menunggu konfirmasi'
                  : 'Belum ada data pesanan pada kategori ini'}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Pesanan baru dari halaman checkout akan muncul otomatis di sini dalam beberapa
                detik.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleOrders.map((order) => {
                const isPending = order.status === 'PENDING_ADMIN'
                const isApproved = order.status === 'APPROVED'
                const busy = actionBusyRef === order.orderRef

                return (
                  <article
                    key={order.orderRef}
                    className={`overflow-hidden rounded-3xl bg-white p-5 shadow-[0_4px_18px_-8px_rgba(15,23,42,0.08)] sm:p-6 ${
                      isPending ? 'ring-2 ring-[#0F3D91]/25' : ''
                    }`}
                  >
                    {/* Order Top Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-sm font-extrabold text-[#0B1E3D]">
                          #{order.orderRef}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            isPending
                              ? 'bg-amber-100 text-amber-800'
                              : isApproved
                                ? 'bg-[#E0F2FE] text-[#0369A1]'
                                : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {isPending
                            ? 'Menunggu Konfirmasi'
                            : isApproved
                              ? 'Terkonfirmasi'
                              : 'Ditolak -> Masuk Saldo'}
                        </span>
                        <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#475569]">
                          {order.paymentMethod === 'CRYPTO'
                            ? `Crypto ${order.cryptoNetwork || 'TRC20'}`
                            : order.paymentMethod === 'BALANCE'
                              ? 'Saldo CoreBit'
                              : 'QRIS'}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          {formatTime(order.createdAt)}
                        </span>
                      </div>
                      <p className="font-mono-num text-lg font-extrabold text-[#0F3D91]">
                        {formatRupiah(order.totalAmount)}
                      </p>
                    </div>

                    {/* Order Body Grid */}
                    <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
                      {/* Left: Buyer Info + Items */}
                      <div className="space-y-4 lg:col-span-7">
                        <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-2">
                          <div>
                            <p className="text-[11px] font-semibold text-[#64748B]">Pembeli</p>
                            <p className="mt-0.5 font-extrabold text-[#0B1E3D]">
                              {order.customerName}
                            </p>
                            <a
                              href={formatWaLink(order.customerWhatsapp, order.orderRef)}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex items-center gap-1 font-mono-num text-[11px] font-bold text-[#0369A1] hover:underline"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              {order.customerWhatsapp}
                            </a>
                          </div>

                          <div>
                            <p className="text-[11px] font-semibold text-[#64748B]">Opsi Akun</p>
                            <p className="mt-0.5 inline-flex items-center gap-1.5 font-bold text-[#0B1E3D]">
                              {order.accountMode === 'OWN_EMAIL' ? (
                                <>
                                  <Mail className="h-3.5 w-3.5 text-[#0F3D91]" aria-hidden="true" />
                                  Email Sendiri
                                </>
                              ) : (
                                <>
                                  <UserPlus
                                    className="h-3.5 w-3.5 text-[#0F3D91]"
                                    aria-hidden="true"
                                  />
                                  Dibuatkan Akun Baru
                                </>
                              )}
                            </p>
                            {order.accountMode === 'OWN_EMAIL' && order.customerEmail && (
                              <p className="mt-0.5 truncate text-[11px] font-semibold text-[#475569]">
                                {order.customerEmail}
                              </p>
                            )}
                            {order.accountMode === 'MANAGED_ACCOUNT' && order.preferredNote && (
                              <p className="mt-0.5 text-[11px] text-[#475569]">
                                Catatan: {order.preferredNote}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Items & Live Stock */}
                        <div className="space-y-2">
                          <p className="text-xs font-extrabold text-[#0B1E3D]">
                            Paket Dipesan ({order.items.length})
                          </p>
                          {order.items.map((item) => {
                            const currentStock =
                              typeof stock[item.productId] === 'number' ? stock[item.productId] : 0
                            return (
                              <div
                                key={`${item.productId}-${item.durationLabel}`}
                                className="flex items-center justify-between gap-2 rounded-xl border border-[#E6EAF0] px-3.5 py-2.5 text-xs"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span className="h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                                    <ServiceLogo productId={item.productId} className="h-8 w-8" />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate font-bold text-[#0B1E3D]">
                                      {item.name} ({item.durationLabel}) x{item.quantity}
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`font-mono-num shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                    currentStock >= item.quantity
                                      ? 'bg-[#E0F2FE] text-[#0369A1]'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  Stok live: {currentStock}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* Right: Payment Proof Preview + Action Controls */}
                      <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
                        {order.proof?.previewDataUrl ? (
                          <div className="overflow-hidden rounded-2xl border border-[#E6EAF0] bg-[#F8FAFC]">
                            <button
                              type="button"
                              onClick={() =>
                                setZoomedProof({
                                  url: order.proof!.previewDataUrl!,
                                  label: `Bukti #${order.orderRef} (${order.proof!.fileName})`,
                                })
                              }
                              className="group relative block w-full bg-white p-2.5 text-left"
                            >
                              <img
                                src={order.proof.previewDataUrl}
                                alt={`Bukti pembayaran #${order.orderRef}`}
                                className="mx-auto max-h-40 w-auto rounded-xl object-contain transition-transform group-hover:scale-[1.02]"
                              />
                              <span className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-bold text-[#0F3D91]">
                                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                                Klik untuk perbesar bukti ({order.proof.id})
                              </span>
                            </button>
                            {order.proof.referenceNote && (
                              <p className="border-t border-[#E6EAF0] px-3 py-2 text-[11px] text-[#475569]">
                                Catatan pengirim:{' '}
                                <span className="font-bold text-[#0B1E3D]">
                                  {order.proof.referenceNote}
                                </span>
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 rounded-2xl border border-[#E6EAF0] bg-[#F8FAFC] p-4 text-xs text-[#475569]">
                            <Wallet className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                            <span>Dibayar langsung menggunakan Saldo CoreBit.</span>
                          </div>
                        )}

                        {isPending ? (
                          <div className="space-y-2.5">
                            <input
                              type="text"
                              value={notesByRef[order.orderRef] || ''}
                              onChange={(e) =>
                                setNotesByRef((prev) => ({
                                  ...prev,
                                  [order.orderRef]: e.target.value,
                                }))
                              }
                              placeholder="Catatan untuk pembeli / alasan tolak (opsional)"
                              className="min-h-[40px] w-full rounded-xl border border-[#DCE8F8] bg-[#F8FBFF] px-3 text-xs text-[#0B1E3D]"
                            />
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleOrderDecision(order.orderRef, 'APPROVE')}
                                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0F3D91] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#092966] disabled:opacity-60"
                              >
                                {busy ? (
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                )}
                                Konfirmasi & Proses
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleOrderDecision(order.orderRef, 'REJECT')}
                                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 text-xs font-extrabold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-60"
                              >
                                <XCircle className="h-4 w-4" aria-hidden="true" />
                                Tolak (Masuk Saldo)
                              </button>
                            </div>
                          </div>
                        ) : (
                          order.adminNote && (
                            <p className="rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569]">
                              Catatan Admin:{' '}
                              <span className="font-semibold text-[#0B1E3D]">
                                {order.adminNote}
                              </span>
                            </p>
                          )
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )
        ) : (
          /* Kelola Stok Tab */
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SUBSCRIPTIONS.map((prod) => {
              const qty = typeof stock[prod.id] === 'number' ? stock[prod.id] : 0
              const busy = stockBusyId === prod.id
              return (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                      <ServiceLogo productId={prod.id} className="h-11 w-11" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#0B1E3D]">{prod.name}</p>
                      <p className="text-[11px] text-[#64748B]">{prod.category}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy || qty <= 0}
                      onClick={() => void handleUpdateStock(prod.id, qty - 1)}
                      aria-label={`Kurangi stok ${prod.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0B1E3D] hover:bg-[#EAF3FD] disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono-num flex min-w-[36px] items-center justify-center text-sm font-extrabold text-[#0F3D91]">
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        qty
                      )}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleUpdateStock(prod.id, qty + 1)}
                      aria-label={`Tambah stok ${prod.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F3D91] text-white hover:bg-[#092966] disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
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
            className="relative max-h-[92dvh] max-w-2xl overflow-hidden rounded-3xl bg-white p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0B1E3D]">
                <Package className="h-4 w-4 text-[#0F3D91]" aria-hidden="true" />
                {zoomedProof.label}
              </p>
              <button
                type="button"
                onClick={() => setZoomedProof(null)}
                aria-label="Tutup preview bukti"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0B1E3D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={zoomedProof.url}
              alt={zoomedProof.label}
              className="max-h-[78dvh] w-auto rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  )
}
