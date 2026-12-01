import React from 'react'
import type { SubscriptionProduct } from '@/data/subscriptions'
import { ServiceLogo } from './ServiceLogo'

interface BrandPassArtProps {
  product: Pick<
    SubscriptionProduct,
    'id' | 'name' | 'monogram' | 'durationLabel' | 'accessType' | 'accentFrom' | 'accentTo' | 'inkOnCard'
  >
  size?: 'sm' | 'md' | 'lg'
}

export const BrandPassArt: React.FC<BrandPassArtProps> = ({ product, size = 'md' }) => {
  if (size === 'sm') {
    return (
      <div
        className="h-14 w-14 overflow-hidden rounded-2xl shadow-[0_12px_24px_-8px_rgba(15,61,145,0.4)]"
        aria-hidden="true"
      >
        <ServiceLogo productId={product.id} className="h-14 w-14" />
      </div>
    )
  }

  if (size === 'lg') {
    return (
      <div
        className="relative h-56 w-full overflow-hidden rounded-2xl sm:h-72"
        aria-hidden="true"
      >
        <ServiceLogo productId={product.id} fillStage />
      </div>
    )
  }

  // Default 'md': crisp full-bleed logo stage matching video card silhouette
  return (
    <div
      className="relative h-30 w-full overflow-hidden rounded-xl transition-transform duration-300 group-hover:scale-[1.03] sm:h-36 sm:rounded-2xl"
      aria-hidden="true"
    >
      <ServiceLogo productId={product.id} fillStage />
    </div>
  )
}
