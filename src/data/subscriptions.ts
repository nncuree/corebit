export type SubscriptionCategory = 'AI Tools' | 'Design & Creative' | 'Entertainment'
export type PlanAccessType = 'Private' | 'Shared'

export interface DurationOption {
  label: string
  months: number
  price: number
  originalPrice: number
}

export interface SubscriptionProduct {
  id: string
  slug: string
  name: string
  shortLabel: string
  category: SubscriptionCategory
  accessType: PlanAccessType
  durationLabel: string
  price: number
  originalPrice: number
  deliveryNote: string
  warranty: string
  badgeText?: string
  accentFrom: string
  accentTo: string
  inkOnCard: string
  monogram: string
  description: string
  highlights: string[]
  featured?: boolean
  bestSeller?: boolean
  justForYou?: boolean
  durations?: DurationOption[]
}

export interface FeaturedBundle {
  id: string
  title: string
  subtitle: string
  deliveryLabel: string
  bgColor: string
  badgeBg: string
  productIds: string[]
  bundlePrice: number
  originalTotal: number
}

export const SUBSCRIPTION_CATEGORIES: Array<{
  id: SubscriptionCategory | 'ALL'
  title: string
  subtitle: string
  countLabel: string
}> = [
  {
    id: 'AI Tools',
    title: 'AI Tools',
    subtitle: 'Claude, ChatGPT, Gemini',
    countLabel: '5 Paket',
  },
  {
    id: 'Design & Creative',
    title: 'Design & Creative',
    subtitle: 'Canva, CapCut, Midjourney',
    countLabel: '5 Paket',
  },
  {
    id: 'Entertainment',
    title: 'Entertainment',
    subtitle: 'Netflix, Spotify, YouTube',
    countLabel: '4 Paket',
  },
]

export const SUBSCRIPTIONS: SubscriptionProduct[] = [
  {
    id: 'claude-pro-1m',
    slug: 'claude-pro-1-bulan',
    name: 'Claude Pro',
    shortLabel: 'Akses Opus & Sonnet',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 249000,
    originalPrice: 325000,
    deliveryNote: 'Aktivasi 5-15 menit',
    warranty: 'Garansi full 30 hari',
    badgeText: 'Paling Dicari',
    accentFrom: '#1D4ED8',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'CL',
    description:
      'Langganan Claude Pro resmi untuk coding, analisis dokumen panjang, dan riset harian dengan limit prioritas.',
    highlights: [
      'Akses model terbaru & Projects workspace',
      'Akun Private atas email pilihanmu',
      'Garansi penuh selama masa aktif 30 hari',
    ],
    featured: true,
    bestSeller: true,
    durations: [
      { label: '1 Bulan', months: 1, price: 249000, originalPrice: 325000 },
      { label: '3 Bulan', months: 3, price: 699000, originalPrice: 975000 },
      { label: '6 Bulan', months: 6, price: 1349000, originalPrice: 1950000 },
    ],
  },
  {
    id: 'chatgpt-plus-1m',
    slug: 'chatgpt-plus-1-bulan',
    name: 'ChatGPT Plus',
    shortLabel: 'GPT-4o & Deep Research',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 235000,
    originalPrice: 320000,
    deliveryNote: 'Aktivasi 5-15 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#0369A1',
    accentTo: '#0C4A6E',
    inkOnCard: '#FFFFFF',
    monogram: 'GP',
    description:
      'Akses ChatGPT Plus lengkap dengan image generation, file analysis, dan voice mode tanpa antrean sibuk.',
    highlights: [
      'Akun Private aman tanpa campur riwayat',
      'Support web, iOS, Android, dan desktop app',
      'Garansi penggantian jika ada kendala billing',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'gemini-pro-1m',
    slug: 'gemini-pro-1-bulan',
    name: 'Gemini AI Pro',
    shortLabel: 'Gemini + 2TB Google One',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 115000,
    originalPrice: 309000,
    deliveryNote: 'Aktivasi 10 menit',
    warranty: 'Garansi full 30 hari',
    badgeText: 'Hemat 62%',
    accentFrom: '#2563EB',
    accentTo: '#0284C7',
    inkOnCard: '#FFFFFF',
    monogram: 'GM',
    description:
      'Gemini AI Pro terintegrasi langsung dengan Gmail, Google Docs, NotebookLM Plus, dan penyimpanan 2TB.',
    highlights: [
      'Langsung aktif di akun Google kamu',
      'Termasuk penyimpanan cloud 2TB',
      'Integrasi penuh di Google Workspace',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'cursor-pro-1m',
    slug: 'cursor-pro-1-bulan',
    name: 'Cursor Pro',
    shortLabel: 'AI Code Editor Unlimited',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 259000,
    originalPrice: 330000,
    deliveryNote: 'Aktivasi 10 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#0F172A',
    accentTo: '#1E3A8A',
    inkOnCard: '#FFFFFF',
    monogram: 'CR',
    description:
      'Cursor Pro untuk developer yang ingin autocomplete cepat dan agentic coding menggunakan Claude & GPT.',
    highlights: [
      'Fast requests & Tab completion penuh',
      'Akun Private khusus 1 pengguna',
      'Panduan login langsung setelah pembayaran',
    ],
    featured: true,
    justForYou: true,
  },
  {
    id: 'perplexity-pro-1m',
    slug: 'perplexity-pro-1-bulan',
    name: 'Perplexity Pro',
    shortLabel: 'Riset Real-Time + Sitasi',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 129000,
    originalPrice: 320000,
    deliveryNote: 'Aktivasi 10 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#0E7490',
    accentTo: '#155E75',
    inkOnCard: '#FFFFFF',
    monogram: 'PX',
    description:
      'Mesin riset instan dengan sumber valid, unggah PDF tak terbatas, dan pilihan model AI dalam satu tempat.',
    highlights: [
      'Pilihan multi-model di satu dashboard',
      'Cocok untuk riset skripsi, bisnis, & konten',
      'Garansi penuh selama masa langganan',
    ],
    featured: true,
    justForYou: true,
  },
  {
    id: 'canva-pro-1m',
    slug: 'canva-pro-1-bulan',
    name: 'Canva Pro',
    shortLabel: 'Invite Email Resmi',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 29000,
    originalPrice: 95000,
    deliveryNote: 'Aktivasi 5 menit',
    warranty: 'Garansi full 30 hari',
    badgeText: 'Best Value',
    accentFrom: '#0284C7',
    accentTo: '#0EA5E9',
    inkOnCard: '#FFFFFF',
    monogram: 'CV',
    description:
      'Upgrade akun Canva milikmu langsung via invite tim resmi. Semua template premium, Brand Kit, dan hapus background terbuka.',
    highlights: [
      'Pakai akun Canva pribadi milikmu sendiri',
      'Desain tetap aman dan privat',
      'Background Remover & Magic Resize aktif',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'capcut-pro-1m',
    slug: 'capcut-pro-1-bulan',
    name: 'CapCut Pro',
    shortLabel: 'Edit Video Tanpa Watermark',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 59000,
    originalPrice: 139000,
    deliveryNote: 'Aktivasi 10 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#1E293B',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'CC',
    description:
      'Buka semua efek pro, auto-caption akurat, dan ekspor 4K 60fps di HP maupun laptop untuk kebutuhan Reels & TikTok.',
    highlights: [
      'Aktif di mobile & desktop CapCut',
      'Auto-caption & transisi Pro terbuka',
      'Garansi ganti akun bila terkendala',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'midjourney-std-1m',
    slug: 'midjourney-standard-1-bulan',
    name: 'Midjourney Standard',
    shortLabel: 'Generate Visual HD',
    category: 'Design & Creative',
    accessType: 'Shared',
    durationLabel: '1 Bulan',
    price: 139000,
    originalPrice: 480000,
    deliveryNote: 'Aktivasi 15 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#1E3A8A',
    accentTo: '#1D4ED8',
    inkOnCard: '#FFFFFF',
    monogram: 'MJ',
    description:
      'Akses Midjourney Web & Discord untuk membuat aset visual produk, poster, dan konsep desain resolusi tinggi.',
    highlights: [
      'Akses Midjourney v6+ melalui web & Discord',
      'Fast & Relax GPU hours tersedia',
      'Panduan pemakaian rapi untuk pemula',
    ],
    featured: true,
    justForYou: true,
  },
  {
    id: 'figma-pro-1m',
    slug: 'figma-professional-1-bulan',
    name: 'Figma Professional',
    shortLabel: 'Unlimited Files & Dev Mode',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 99000,
    originalPrice: 240000,
    deliveryNote: 'Aktivasi 15 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#0369A1',
    accentTo: '#2563EB',
    inkOnCard: '#FFFFFF',
    monogram: 'FG',
    description:
      'Figma Professional aktif untuk proyek UI/UX tanpa batas halaman, team library, dan prototyping lanjutan.',
    highlights: [
      'Upgrade di email Figma pribadi',
      'Unlimited pages & shared design libraries',
      'Cocok untuk freelancer UI/UX & tim kecil',
    ],
    justForYou: true,
  },
  {
    id: 'adobe-cc-1m',
    slug: 'adobe-creative-cloud-1-bulan',
    name: 'Adobe Creative Cloud',
    shortLabel: 'Photoshop, Premiere, Illustrator',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 159000,
    originalPrice: 820000,
    deliveryNote: 'Aktivasi 15 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#1D4ED8',
    accentTo: '#1E40AF',
    inkOnCard: '#FFFFFF',
    monogram: 'AC',
    description:
      'Paket All Apps resmi mencakup Photoshop, Illustrator, Premiere Pro, After Effects, dan cloud 100GB.',
    highlights: [
      '20+ aplikasi kreatif Adobe resmi',
      'Aktif di Windows dan macOS (2 perangkat)',
      'Cloud storage & Adobe Fonts aktif',
    ],
    bestSeller: true,
  },
  {
    id: 'netflix-4k-1m',
    slug: 'netflix-premium-4k-1-bulan',
    name: 'Netflix Premium 4K',
    shortLabel: '1 Profil Private + PIN',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 45000,
    originalPrice: 186000,
    deliveryNote: 'Aktivasi 5 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#0F3D91',
    accentTo: '#1D4ED8',
    inkOnCard: '#FFFFFF',
    monogram: 'NF',
    description:
      'Streaming kualitas Ultra HD 4K HDR dengan 1 profil khusus terkunci PIN sehingga riwayat tontonan tetap rapi.',
    highlights: [
      'Resolusi 4K UHD & Dolby Atmos',
      '1 Profil Private dengan kunci PIN sendiri',
      'Bisa di TV, laptop, maupun smartphone',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'spotify-ind-1m',
    slug: 'spotify-premium-1-bulan',
    name: 'Spotify Premium',
    shortLabel: 'Bebas Iklan & Offline',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 32000,
    originalPrice: 54990,
    deliveryNote: 'Aktivasi 5-10 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#0369A1',
    accentTo: '#0284C7',
    inkOnCard: '#FFFFFF',
    monogram: 'SP',
    description:
      'Dengarkan musik dan podcast tanpa jeda iklan, download lagu offline, dan kualitas audio tertinggi di akunmu.',
    highlights: [
      'Upgrade di akun pribadi atau akun baru',
      'Bebas iklan & skip tanpa batas',
      'Garansi penuh 30 hari pemakaian',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'youtube-prem-1m',
    slug: 'youtube-premium-1-bulan',
    name: 'YouTube Premium',
    shortLabel: 'Tanpa Iklan + YT Music',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 28000,
    originalPrice: 69000,
    deliveryNote: 'Aktivasi 5 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#0284C7',
    accentTo: '#0369A1',
    inkOnCard: '#FFFFFF',
    monogram: 'YT',
    description:
      'Nonton YouTube tanpa iklan, putar di latar belakang saat layar mati, dan bonus penuh YouTube Music.',
    highlights: [
      'Invite resmi ke email Google milikmu',
      'Termasuk YouTube Music Premium',
      'Background play & download video aktif',
    ],
    justForYou: true,
    bestSeller: true,
  },
  {
    id: 'disney-plus-1m',
    slug: 'disney-plus-1-bulan',
    name: 'Disney+ Hotstar',
    shortLabel: 'Film Marvel, Pixar & Series',
    category: 'Entertainment',
    accessType: 'Shared',
    durationLabel: '1 Bulan',
    price: 39000,
    originalPrice: 119000,
    deliveryNote: 'Aktivasi 10 menit',
    warranty: 'Garansi full 30 hari',
    accentFrom: '#1E3A8A',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'D+',
    description:
      'Tonton katalog lengkap Disney, Pixar, Marvel, Star Wars, dan serial eksklusif dengan kualitas Full HD / 4K.',
    highlights: [
      'Subtitle Indonesia lengkap',
      'Bisa ditonton di HP, tablet, dan browser',
      'Support penggantian jika terjadi kendala',
    ],
    justForYou: true,
  },
]

export const FEATURED_BUNDLES: FeaturedBundle[] = [
  {
    id: 'bundle-ai-pro',
    title: 'AI Power Pack',
    subtitle: 'Claude Pro + ChatGPT Plus (1 Bulan)',
    deliveryLabel: 'Aktivasi cepat dalam 15 menit',
    bgColor: '#F97316',
    badgeBg: '#FFEDD5',
    productIds: ['claude-pro-1m', 'chatgpt-plus-1m'],
    bundlePrice: 449000,
    originalTotal: 484000,
  },
  {
    id: 'bundle-creator',
    title: 'Creator Studio Pack',
    subtitle: 'Canva Pro + CapCut Pro + Gemini Pro',
    deliveryLabel: 'Aktivasi cepat dalam 15 menit',
    bgColor: '#2563EB',
    badgeBg: '#DBEAFE',
    productIds: ['canva-pro-1m', 'capcut-pro-1m', 'gemini-pro-1m'],
    bundlePrice: 185000,
    originalTotal: 203000,
  },
  {
    id: 'bundle-chill',
    title: 'Stream & Chill Pack',
    subtitle: 'Netflix 4K + Spotify + YouTube Premium',
    deliveryLabel: 'Aktivasi cepat dalam 15 menit',
    bgColor: '#0D9488',
    badgeBg: '#CCFBF1',
    productIds: ['netflix-4k-1m', 'spotify-ind-1m', 'youtube-prem-1m'],
    bundlePrice: 95000,
    originalTotal: 105000,
  },
]

export const PROMO_HIGHLIGHTS = [
  {
    id: 'promo-1',
    kicker: 'Hemat',
    headline: 'Rp 76rb',
    description: 'Langganan Claude Pro 1 bulan akun private bergaransi.',
    topBg: '#FCE8EC',
    waveBg: '#6B1248',
    accentText: '#881337',
    productId: 'claude-pro-1m',
  },
  {
    id: 'promo-2',
    kicker: 'Diskon',
    headline: '62%',
    description: 'Gemini AI Pro + Google One 2TB aktif di email sendiri.',
    topBg: '#FDF0E4',
    waveBg: '#C2571A',
    accentText: '#9A3412',
    productId: 'gemini-pro-1m',
  },
  {
    id: 'promo-3',
    kicker: 'Mulai Dari',
    headline: 'Rp 28rb',
    description: 'YouTube Premium & Canva Pro tanpa kartu kredit.',
    topBg: '#E3F2FD',
    waveBg: '#0F4C81',
    accentText: '#0F3D91',
    productId: 'canva-pro-1m',
  },
  {
    id: 'promo-4',
    kicker: 'Kode Promo',
    headline: 'COREBIT10',
    description: 'Potongan ekstra 10% langsung saat checkout QRIS.',
    topBg: '#F0E8FB',
    waveBg: '#5B21B6',
    accentText: '#5B21B6',
    productId: 'chatgpt-plus-1m',
  },
]

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}
