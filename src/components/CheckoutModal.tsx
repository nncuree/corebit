'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useStore } from '@/context/StoreContext'

/**
 * Bridge component: whenever any storefront button opens checkout via
 * setCheckoutOpen(true), smoothly route to the dedicated 4-step /checkout page.
 */
export const CheckoutModal: React.FC = () => {
  const router = useRouter()
  const { checkoutOpen, setCheckoutOpen, setCartDrawerOpen } = useStore()

  useEffect(() => {
    if (!checkoutOpen) return
    setCheckoutOpen(false)
    setCartDrawerOpen(false)
    router.push('/checkout')
  }, [checkoutOpen, setCheckoutOpen, setCartDrawerOpen, router])

  return null
}
