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
  cart: CartItem[]
  wishlist: string[]
  stockMap: Record<string, number>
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
}

const StoreContext = createContext<StoreContextValue | null>(null)

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([])
  const [wishlist, setWishlist] = useState<string[]>([])
  const [stockMap, setStockMap] = useState<Record<string, number>>(INITIAL_STOCK)
  const [promoCode, setPromoCode] = useState('')
  const [discountRate, setDiscountRate] = useState(0)
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [cartBumpKey, setCartBumpKey] = useState(0)
  const [flyParticles, setFlyParticles] = useState<FlyParticle[]>([])
  const cartButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/stock', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stock?: Record<string, number> } | null) => {
        if (active && data?.stock) {
          setStockMap(data.stock)
        }
      })
      .catch(() => {
        // Fallback to INITIAL_STOCK if offline
      })
    return () => {
      active = false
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

  const applyPromoCode = useCallback((rawCode: string) => {
    const clean = rawCode.trim().toUpperCase()
    if (!clean) {
      setPromoCode('')
      setDiscountRate(0)
      return { ok: false, message: 'Masukkan kode promo terlebih dahulu.' }
    }
    if (clean === 'COREBIT10' || clean === 'HEMAT10' || clean === 'SUBWAVE10') {
      setPromoCode(clean)
      setDiscountRate(0.1)
      return { ok: true, message: `Kode ${clean} aktif: potongan 10% diterapkan.` }
    }
    return { ok: false, message: 'Kode promo tidak ditemukan atau tidak berlaku.' }
  }, [])

  const totals = useMemo(() => {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)
    const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    const discountAmount = Math.round(subtotal * discountRate)
    const grandTotal = Math.max(0, subtotal - discountAmount)
    return { totalItems, subtotal, discountAmount, grandTotal }
  }, [cart, discountRate])

  const value: StoreContextValue = {
    cart,
    wishlist,
    stockMap,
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
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
