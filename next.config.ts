import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['@lobehub/icons', 'lucide-react', 'simple-icons', 'framer-motion'],
  },
}

export default nextConfig
