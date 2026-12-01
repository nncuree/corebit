'use client'

import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '@/context/StoreContext'
import { BrandPassArt } from './BrandPassArt'

export const FlyToCartLayer: React.FC = () => {
  const { flyParticles } = useStore()

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {flyParticles.map((p) => {
          const midX = (p.startX + p.endX) / 2
          const midY = Math.min(p.startY, p.endY) - 110
          return (
            <motion.div
              key={p.id}
              initial={{
                x: p.startX - 48,
                y: p.startY - 32,
                scale: 1,
                opacity: 1,
                rotate: -4,
              }}
              animate={{
                x: [p.startX - 48, midX - 36, p.endX - 24],
                y: [p.startY - 32, midY, p.endY - 16],
                scale: [1, 0.78, 0.28],
                opacity: [1, 0.95, 0.25],
                rotate: [-4, 8, 18],
              }}
              exit={{ opacity: 0, scale: 0.15 }}
              transition={{
                duration: 0.58,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="fixed left-0 top-0"
            >
              <BrandPassArt product={p.product} size="sm" />
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
