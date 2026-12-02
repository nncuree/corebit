import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'CoreBit Admin | Panel Verifikasi & Stok',
  description: 'Panel internal verifikasi pesanan dan manajemen stok CoreBit.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children
}
