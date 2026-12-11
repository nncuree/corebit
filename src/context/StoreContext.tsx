'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { SUBSCRIPTIONS, type SubscriptionProduct } from '@/data/subscriptions'
import { INITIAL_STOCK } from '@/lib/stockStore'
import {
  detectFallbackLocale,
  getGeoCookieLocale,
  LOCALE_STORAGE_KEY,
  type Locale,
} from '@/lib/i18n'

const WALLET_STORAGE_KEY = 'corebit_wallet_v1'
const USER_STORAGE_KEY = 'corebit_user_v1'
const ACCOUNTS_STORAGE_KEY = 'corebit_accounts_v1'
const ORDERS_STORAGE_KEY = 'corebit_orders_v1'

export interface StoreUser {
  name: string
  email: string
}

export interface LocalOrderEntry {
  orderRef: string
  status: 'APPROVED' | 'REJECTED_TO_BALANCE'
  customerEmail: string
  accountMode: 'OWN_EMAIL' | 'MANAGED_ACCOUNT'
  paymentMethod: 'QRIS' | 'CRYPTO' | 'BALANCE'
  totalAmount: number
  items: Array<{
    productId: string
    name: string
    durationLabel: string
    quantity: number
    slotCodes?: string[]
  }>
  note?: string
  createdAt: string
}

export interface CartItem {
  productId: string
  name: string
  durationLabel: string
  accessType: SubscriptionProduct['accessType']
  unitPrice: number
  quantity: number
  monogram: string
  accentFrom: string
  accentTo: string
}

export interface WalletTransaction {
  id: string
  orderRef: string
  type: 'CREDIT_REFUND' | 'DEBIT_PURCHASE'
  amount: number
  reason: string
  createdAt: string
}

export interface FlyParticle {
  id: string
  product: Pick<
    SubscriptionProduct,
    'id' | 'name' | 'monogram' | 'durationLabel' | 'accessType' | 'accentFrom' | 'accentTo' | 'inkOnCard'
  >
  startX: number
  startY: number
  endX: number
  endY: number
}

interface StoreContextValue {
  locale: Locale
  setLocale: (next: Locale) => void
  products: SubscriptionProduct[]
  cart: CartItem[]
  wishlist: string[]
  stockMap: Record<string, number>
  walletBalance: number
  walletHistory: WalletTransaction[]
  walletModalOpen: boolean
  walletBumpKey: number
  promoCode: string
  discountRate: number
  totalItems: number
  subtotal: number
  discountAmount: number
  grandTotal: number
  cartDrawerOpen: boolean
  checkoutOpen: boolean
  cartBumpKey: number
  flyParticles: FlyParticle[]
  cartButtonRef: React.RefObject<HTMLButtonElement | null>
  setCartDrawerOpen: (open: boolean) => void
  setCheckoutOpen: (open: boolean) => void
  setWalletModalOpen: (open: boolean) => void
  creditWallet: (entry: { orderRef: string; amount: number; reason: string }) => number
  debitWallet: (entry: { orderRef: string; amount: number; reason: string }) => boolean
  resetWallet: () => void
  addToCart: (
    product: SubscriptionProduct,
    options?: {
      durationLabel?: string
      customPrice?: number
      sourceEl?: HTMLElement | null
    },
  ) => void
  addBundleToCart: (productIds: string[], sourceEl?: HTMLElement | null) => void
  decrementItem: (productId: string, durationLabel?: string) => void
  removeItem: (productId: string, durationLabel?: string) => void
  clearCart: () => void
  getQuantity: (productId: string, durationLabel?: string) => number
  getStock: (productId: string) => number
  applyStockSnapshot: (nextStock: Record<string, number>) => void
  toggleWishlist: (productId: string) => void
  applyPromoCode: (code: string) => { ok: boolean; message: string }
  user: StoreUser | null
  loginUser: (identifier: string, password: string) => { ok: boolean; message: string }
  registerUser: (name: string, email: string, password: string) => { ok: boolean; message: string }
  logoutUser: () => void
  orderHistory: LocalOrderEntry[]
  recordCompletedOrder: (entry: LocalOrderEntry) => void
}

const StoreContext = createContext<StoreContextValue | null>(null)

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>('id')
  const [products, setProducts] = useState<SubscriptionProduct[]>(SUBSCRIPTIONS)
  const [cart, setCart] = useState<CartItem[]>([])
  const [wishlist, setWishlist] = useState<string[]>([])
  const [stockMap, setStockMap] = useState<Record<string, number>>(INITIAL_STOCK)
  const [walletBalance, setWalletBalance] = useState(0)
  const [walletHistory, setWalletHistory] = useState<WalletTransaction[]>([])
  const [walletHydrated, setWalletHydrated] = useState(false)
  const [walletModalOpen, setWalletModalOpen] = useState(false)
  const [walletBumpKey, setWalletBumpKey] = useState(0)
  const [promoCode, setPromoCode] = useState('')
  const [discountRate, setDiscountRate] = useState(0)
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [cartBumpKey, setCartBumpKey] = useState(0)
  const [flyParticles, setFlyParticles] = useState<FlyParticle[]>([])
  const cartButtonRef = useRef<HTMLButtonElement | null>(null)
  const [user, setUser] = useState<StoreUser | null>(null)
  const [orderHistory, setOrderHistory] = useState<LocalOrderEntry[]>([])

  // Hydrate user session & order history from localStorage
  useEffect(() => {
    try {
      const savedUser = window.localStorage.getItem(USER_STORAGE_KEY)
      if (savedUser) {
        const parsed = JSON.parse(savedUser) as StoreUser
        if (parsed?.email) setUser(parsed)
      }
      const savedOrders = window.localStorage.getItem(ORDERS_STORAGE_KEY)
      if (savedOrders) {
        const parsedOrders = JSON.parse(savedOrders) as LocalOrderEntry[]
        if (Array.isArray(parsedOrders)) setOrderHistory(parsedOrders)
      }
    } catch {
      // Ignore storage errors
    }
  }, [])

  const registerUser = useCallback(
    (name: string, email: string, password: string): { ok: boolean; message: string } => {
      const cleanName = name.trim()
      const cleanEmail = email.trim().toLowerCase()
      if (cleanName.length < 2) {
        return {
          ok: false,
          message: locale === 'en' ? 'Name must be at least 2 characters.' : 'Nama minimal 2 karakter.',
        }
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return {
          ok: false,
          message: locale === 'en' ? 'Enter a valid email address.' : 'Masukkan alamat email yang valid.',
        }
      }
      if (password.length < 6) {
        return {
          ok: false,
          message: locale === 'en' ? 'Password must be at least 6 characters.' : 'Password minimal 6 karakter.',
        }
      }
      try {
        const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY)
        const accounts = raw ? (JSON.parse(raw) as Array<{ name: string; email: string; password: string }>) : []
        if (accounts.some((a) => a.email === cleanEmail)) {
          return {
            ok: false,
            message:
              locale === 'en'
                ? 'Email is already registered. Please sign in.'
                : 'Email sudah terdaftar. Silakan langsung masuk.',
          }
        }
        accounts.push({ name: cleanName, email: cleanEmail, password })
        window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts))
        const nextUser: StoreUser = { name: cleanName, email: cleanEmail }
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
        setUser(nextUser)
        return {
          ok: true,
          message: locale === 'en' ? 'Account created successfully.' : 'Akun berhasil dibuat.',
        }
      } catch {
        return { ok: false, message: 'Gagal menyimpan sesi akun.' }
      }
    },
    [locale],
  )

  const loginUser = useCallback(
    (identifier: string, password: string): { ok: boolean; message: string } => {
      const cleanId = identifier.trim().toLowerCase()
      if (!cleanId || !password) {
        return {
          ok: false,
          message:
            locale === 'en'
              ? 'Please enter email/username and password.'
              : 'Masukkan email/username dan password terlebih dahulu.',
        }
      }
      try {
        const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY)
        const accounts = raw ? (JSON.parse(raw) as Array<{ name: string; email: string; password: string }>) : []
        const matched = accounts.find(
          (a) =>
            (a.email.toLowerCase() === cleanId || a.name.toLowerCase() === cleanId) &&
            a.password === password,
        )
        if (!matched) {
          return {
            ok: false,
            message:
              locale === 'en'
                ? 'Invalid email/username or password.'
                : 'Email/username atau password tidak sesuai.',
          }
        }
        const nextUser: StoreUser = { name: matched.name, email: matched.email }
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser))
        setUser(nextUser)
        return {
          ok: true,
          message: locale === 'en' ? 'Signed in successfully.' : 'Berhasil masuk ke akun.',
        }
      } catch {
        return { ok: false, message: 'Gagal membaca sesi akun.' }
      }
    },
    [locale],
  )

  const logoutUser = useCallback(() => {
    setUser(null)
    try {
      window.localStorage.removeItem(USER_STORAGE_KEY)
    } catch {
      // Ignore storage error
    }
  }, [])

  const recordCompletedOrder = useCallback((entry: LocalOrderEntry) => {
    setOrderHistory((prev) => {
      const deduped = [entry, ...prev.filter((o) => o.orderRef !== entry.orderRef)].slice(0, 50)
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(deduped))
      } catch {
        // Ignore storage error
      }
      return deduped
    })
  }, [])

  // Resolve initial language: explicit user choice -> country geo cookie -> browser/timezone
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY)
      if (saved === 'id' || saved === 'en') {
        setLocaleState(saved)
        document.documentElement.lang = saved
        return
      }
    } catch {
      // Ignore storage errors
    }

    const fromGeo = getGeoCookieLocale()
    const resolved = fromGeo ?? detectFallbackLocale()
    setLocaleState(resolved)
    document.documentElement.lang = resolved
  }, [])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next
    }
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next)
    } catch {
      // Ignore storage errors
    }
  }, [])

  // Hydrate persistent wallet balance from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(WALLET_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as {
          balance?: number
          history?: WalletTransaction[]
        }
        if (typeof parsed.balance === 'number' && parsed.balance >= 0) {
          setWalletBalance(Math.round(parsed.balance))
        }
        if (Array.isArray(parsed.history)) {
          setWalletHistory(parsed.history.slice(0, 30))
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setWalletHydrated(true)
    }
  }, [])

  // Persist wallet balance changes
  useEffect(() => {
    if (!walletHydrated) return
    try {
      window.localStorage.setItem(
        WALLET_STORAGE_KEY,
        JSON.stringify({ balance: walletBalance, history: walletHistory }),
      )
    } catch {
      // Ignore quota errors
    }
  }, [walletBalance, walletHistory, walletHydrated])

  useEffect(() => {
    let active = true
    fetch('/api/products', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { products?: SubscriptionProduct[]; stock?: Record<string, number> } | null) => {
        if (!active || !data) return
        if (Array.isArray(data.products) && data.products.length > 0) {
          setProducts(data.products)
        }
        if (data.stock) {
          setStockMap(data.stock)
        }
      })
      .catch(() => {
        // Fallback to static SUBSCRIPTIONS & INITIAL_STOCK if offline
      })
    return () => {
      active = false
    }
  }, [])

  const creditWallet = useCallback(
    (entry: { orderRef: string; amount: number; reason: string }) => {
      const cleanAmount = Math.max(0, Math.round(entry.amount))
      if (cleanAmount <= 0) return walletBalance

      const nextBalance = walletBalance + cleanAmount
      setWalletBalance(nextBalance)
      setWalletHistory((prev) => [
        {
          id: `WLT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          orderRef: entry.orderRef,
          type: 'CREDIT_REFUND',
          amount: cleanAmount,
          reason: entry.reason,
          createdAt: new Date().toISOString(),
        },
        ...prev.slice(0, 29),
      ])
      setWalletBumpKey((k) => k + 1)
      return nextBalance
    },
    [walletBalance],
  )

  const debitWallet = useCallback(
    (entry: { orderRef: string; amount: number; reason: string }) => {
      const cleanAmount = Math.max(0, Math.round(entry.amount))
      if (cleanAmount <= 0 || cleanAmount > walletBalance) return false

      setWalletBalance((prev) => Math.max(0, prev - cleanAmount))
      setWalletHistory((prev) => [
        {
          id: `WLT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          orderRef: entry.orderRef,
          type: 'DEBIT_PURCHASE',
          amount: cleanAmount,
          reason: entry.reason,
          createdAt: new Date().toISOString(),
        },
        ...prev.slice(0, 29),
      ])
      setWalletBumpKey((k) => k + 1)
      return true
    },
    [walletBalance],
  )

  const resetWallet = useCallback(() => {
    setWalletBalance(0)
    setWalletHistory([])
    try {
      window.localStorage.removeItem(WALLET_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }, [])

  const triggerFly = useCallback(
    (
      product: Pick<
        SubscriptionProduct,
        'id' | 'name' | 'monogram' | 'durationLabel' | 'accessType' | 'accentFrom' | 'accentTo' | 'inkOnCard'
      >,
      sourceEl?: HTMLElement | null,
    ) => {
      if (!sourceEl || !cartButtonRef.current) {
        setCartBumpKey((k) => k + 1)
        return
      }
      const startRect = sourceEl.getBoundingClientRect()
      const endRect = cartButtonRef.current.getBoundingClientRect()
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

      setFlyParticles((prev) => [
        ...prev,
        {
          id,
          product,
          startX: startRect.left + startRect.width / 2,
          startY: startRect.top + startRect.height / 2,
          endX: endRect.left + endRect.width / 2,
          endY: endRect.top + endRect.height / 2,
        },
      ])

      window.setTimeout(() => {
        setCartBumpKey((k) => k + 1)
      }, 520)

      window.setTimeout(() => {
        setFlyParticles((prev) => prev.filter((p) => p.id !== id))
      }, 680)
    },
    [],
  )

  const addToCart = useCallback(
    (
      product: SubscriptionProduct,
      options?: {
        durationLabel?: string
        customPrice?: number
        sourceEl?: HTMLElement | null
      },
    ) => {
      const durationLabel = options?.durationLabel ?? product.durationLabel
      const unitPrice = options?.customPrice ?? product.price

      setCart((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === product.id && item.durationLabel === durationLabel,
        )
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 }
          return next
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            durationLabel,
            accessType: product.accessType,
            unitPrice,
            quantity: 1,
            monogram: product.monogram,
            accentFrom: product.accentFrom,
            accentTo: product.accentTo,
          },
        ]
      })

      triggerFly({ ...product, durationLabel }, options?.sourceEl)
    },
    [triggerFly],
  )

  const addBundleToCart = useCallback(
    (productIds: string[], sourceEl?: HTMLElement | null) => {
      const matched = productIds
        .map((id) => SUBSCRIPTIONS.find((p) => p.id === id))
        .filter((p): p is SubscriptionProduct => Boolean(p))
      matched.forEach((product, idx) => {
        addToCart(product, { sourceEl: idx === 0 ? sourceEl : null })
      })
    },
    [addToCart],
  )

  const decrementItem = useCallback((productId: string, durationLabel?: string) => {
    setCart((prev) =>
      prev
        .map((item) => {
          const matches =
            item.productId === productId &&
            (durationLabel ? item.durationLabel === durationLabel : true)
          if (!matches) return item
          return { ...item, quantity: item.quantity - 1 }
        })
        .filter((item) => item.quantity > 0),
    )
  }, [])

  const removeItem = useCallback((productId: string, durationLabel?: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            (durationLabel ? item.durationLabel === durationLabel : true)
          ),
      ),
    )
  }, [])

  const clearCart = useCallback(() => {
    setCart([])
    setPromoCode('')
    setDiscountRate(0)
  }, [])

  const getQuantity = useCallback(
    (productId: string, durationLabel?: string) => {
      return cart
        .filter(
          (item) =>
            item.productId === productId &&
            (durationLabel ? item.durationLabel === durationLabel : true),
        )
        .reduce((sum, item) => sum + item.quantity, 0)
    },
    [cart],
  )

  const getStock = useCallback(
    (productId: string) => {
      return typeof stockMap[productId] === 'number' ? stockMap[productId] : 0
    },
    [stockMap],
  )

  const applyStockSnapshot = useCallback((nextStock: Record<string, number>) => {
    setStockMap(nextStock)
  }, [])

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    )
  }, [])

  const applyPromoCode = useCallback(
    (rawCode: string) => {
      const clean = rawCode.trim().toUpperCase()
      if (!clean) {
        setPromoCode('')
        setDiscountRate(0)
        return {
          ok: false,
          message:
            locale === 'en'
              ? 'Please enter a promo code first.'
              : 'Masukkan kode promo terlebih dahulu.',
        }
      }
      if (clean === 'COREBIT10' || clean === 'HEMAT10' || clean === 'SUBWAVE10') {
        setPromoCode(clean)
        setDiscountRate(0.1)
        return {
          ok: true,
          message:
            locale === 'en'
              ? `Code ${clean} applied: 10% discount active.`
              : `Kode ${clean} aktif: potongan 10% diterapkan.`,
        }
      }
      return {
        ok: false,
        message:
          locale === 'en'
            ? 'Promo code not found or expired.'
            : 'Kode promo tidak ditemukan atau tidak berlaku.',
      }
    },
    [locale],
  )

  const totals = useMemo(() => {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)
    const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const discountAmount = Math.round(subtotal * discountRate)
    const grandTotal = Math.max(0, subtotal - discountAmount)
    return { totalItems, subtotal, discountAmount, grandTotal }
  }, [cart, discountRate])

  const value: StoreContextValue = {
    locale,
    setLocale,
    products,
    cart,
    wishlist,
    stockMap,
    walletBalance,
    walletHistory,
    walletModalOpen,
    walletBumpKey,
    promoCode,
    discountRate,
    ...totals,
    cartDrawerOpen,
    checkoutOpen,
    cartBumpKey,
    flyParticles,
    cartButtonRef,
    setCartDrawerOpen,
    setCheckoutOpen,
    setWalletModalOpen,
    creditWallet,
    debitWallet,
    resetWallet,
    addToCart,
    addBundleToCart,
    decrementItem,
    removeItem,
    clearCart,
    getQuantity,
    getStock,
    applyStockSnapshot,
    toggleWishlist,
    applyPromoCode,
    user,
    loginUser,
    registerUser,
    logoutUser,
    orderHistory,
    recordCompletedOrder,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
