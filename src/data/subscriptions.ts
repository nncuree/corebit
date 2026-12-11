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
    title: 'AI Assistant & Dev',
    subtitle: 'Gemini, ChatGPT, Claude, Cursor, Kiro',
    countLabel: '14 Paket',
  },
  {
    id: 'Design & Creative',
    title: 'AI Image, Kreatif & Cloud',
    subtitle: 'Leonardo, Higgsfield, CapCut, iCloud',
    countLabel: '6 Paket',
  },
  {
    id: 'Entertainment',
    title: 'Hiburan & Streaming',
    subtitle: 'Netflix 4K, YouTube, Spotify, Prime',
    countLabel: '5 Paket',
  },
]

export const SUBSCRIPTIONS: SubscriptionProduct[] = [
  // ==================== AI ASSISTANT & DEVELOPER (EXACT ONETOOLSAI PRICING) ====================
  {
    id: 'gemini-ultra-20x-24m',
    slug: 'gemini-ultra-20x-24-bulan',
    name: 'Gemini Ultra 20x',
    shortLabel: 'Tier tertinggi 24 bulan — kapasitas 20x',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '24 Bulan',
    price: 1200100,
    originalPrice: 81576000,
    badgeText: 'NEW 20X',
    accentFrom: '#0F3D91',
    accentTo: '#1D4ED8',
    inkOnCard: '#FFFFFF',
    monogram: 'GM',
    description:
      'Tier tertinggi Gemini Ultra 20x durasi 24 bulan — kapasitas maksimal, akun private tanpa sharing.',
    highlights: [
      'Private · No Sharing',
      'Kapasitas 20x lipat AI Pro',
      'Masa aktif 24 bulan penuh',
    ],
    featured: true,
    bestSeller: true,
    durations: [
      { label: '3 Bulan', months: 3, price: 250000, originalPrice: 10197000 },
      { label: '6 Bulan', months: 6, price: 551000, originalPrice: 20394000 },
      { label: '24 Bulan', months: 24, price: 1200100, originalPrice: 81576000 },
    ],
  },
  {
    id: 'gemini-ultra-5x-6m',
    slug: 'gemini-ultra-5x-6-bulan',
    name: 'Gemini Ultra 5x',
    shortLabel: 'Kapasitas 5x AI Pro + Veo & Deep Think',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '6 Bulan',
    price: 250000,
    originalPrice: 9400100,
    badgeText: 'FLASH SALE',
    accentFrom: '#0F3D91',
    accentTo: '#0284C7',
    inkOnCard: '#FFFFFF',
    monogram: 'GM',
    description:
      'Promo spesial Gemini Ultra 5x durasi 6 bulan — kapasitas 5x AI Pro + Veo, Deep Think, dan agentic tools.',
    highlights: [
      'Private · No Sharing',
      'Limit 5x lebih tinggi dari AI Pro',
      'Akses Veo, Deep Think & agentic tools',
    ],
    featured: true,
    bestSeller: true,
    durations: [
      { label: '1 Bulan', months: 1, price: 1629000, originalPrice: 1850000 },
      { label: '6 Bulan', months: 6, price: 250000, originalPrice: 9400100 },
    ],
  },
  {
    id: 'gemini-ultra-20x-3m',
    slug: 'gemini-ultra-20x-3-bulan',
    name: 'Gemini Ultra 20x',
    shortLabel: 'Google AI Ultra 20x durasi 3 bulan',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '3 Bulan',
    price: 250000,
    originalPrice: 10197000,
    badgeText: 'NEW 20X',
    accentFrom: '#1D4ED8',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'GM',
    description:
      'Tier tertinggi Google AI Ultra 20x durasi 3 bulan — limit 20x lebih besar, akun private resmi.',
    highlights: [
      'Private · No Sharing',
      'Limit 20x lebih besar dari AI Pro',
      'Garansi penuh 3 bulan',
    ],
    featured: true,
    bestSeller: true,
    durations: [
      { label: '3 Bulan', months: 3, price: 250000, originalPrice: 10197000 },
      { label: '6 Bulan', months: 6, price: 551000, originalPrice: 20394000 },
      { label: '24 Bulan', months: 24, price: 1200100, originalPrice: 81576000 },
    ],
  },
  {
    id: 'gemini-pro-1m',
    slug: 'gemini-pro-1-bulan',
    name: 'Gemini Pro',
    shortLabel: 'Gemini Pro private pemakaian 1 bulan',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 80000,
    originalPrice: 3520800,
    badgeText: 'FLASH SALE',
    accentFrom: '#0F3D91',
    accentTo: '#38BDF8',
    inkOnCard: '#FFFFFF',
    monogram: 'GM',
    description:
      'Gemini Pro akun private untuk pemakaian 1 bulan, terintegrasi ekosistem Google dan penyimpanan cloud.',
    highlights: [
      'Private · No Sharing',
      'Aktif di akun Google atau akun baru',
      'Garansi penuh 1 bulan',
    ],
    featured: true,
    bestSeller: true,
    durations: [
      { label: '1 Bulan', months: 1, price: 80000, originalPrice: 3520800 },
      { label: '12 Bulan', months: 12, price: 3520800, originalPrice: 4200000 },
      { label: '18 Bulan', months: 18, price: 30000, originalPrice: 90000 },
    ],
  },
  {
    id: 'gemini-pro-head-18m',
    slug: 'gemini-pro-private-head-18-bulan',
    name: 'Gemini Pro Private Head',
    shortLabel: 'Gemini Pro akun private Head 18 bulan',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '18 Bulan',
    price: 30000,
    originalPrice: 90000,
    badgeText: 'BEST SELLER',
    accentFrom: '#0B1E3D',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'GM',
    description:
      'Gemini Pro akun private Head dengan masa aktif 18 bulan penuh, super hemat dan bergaransi.',
    highlights: [
      'Private · No Sharing',
      'Masa aktif 18 bulan',
      'Best Seller CoreBit',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'google-ai-pro-12m',
    slug: 'google-ai-pro-12-bulan',
    name: 'Google AI Pro',
    shortLabel: 'Gemini 3 Pro + integrasi penuh Google',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '12 Bulan',
    price: 3520800,
    originalPrice: 4200000,
    accentFrom: '#1D4ED8',
    accentTo: '#0284C7',
    inkOnCard: '#FFFFFF',
    monogram: 'GM',
    description:
      'Gemini 3 Pro dengan integrasi penuh ekosistem Google Workspace, Gmail, Docs, dan cloud 12 bulan.',
    highlights: [
      'Private · No Sharing',
      'Masa aktif 12 bulan penuh',
      'Integrasi penuh Google Workspace',
    ],
  },
  {
    id: 'chatgpt-plus-1m',
    slug: 'chatgpt-plus-1-bulan',
    name: 'ChatGPT Plus',
    shortLabel: 'GPT-5.5 limit tinggi, Sora & Agent Mode',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 326000,
    originalPrice: 390000,
    badgeText: 'POPULER',
    accentFrom: '#0B1E3D',
    accentTo: '#1E3A8A',
    inkOnCard: '#FFFFFF',
    monogram: 'GP',
    description:
      'Akses GPT-5.5 dengan limit tinggi, Sora, image generation, file analysis, dan Agent Mode tanpa antrean.',
    highlights: [
      'Private · No Sharing',
      'Web, iOS, Android & Desktop',
      'Email sendiri atau akun baru',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'chatgpt-pro-1m',
    slug: 'chatgpt-pro-1-bulan',
    name: 'ChatGPT Pro',
    shortLabel: 'GPT-5.5 Pro untuk pekerjaan paling kompleks',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 3260000,
    originalPrice: 3800000,
    badgeText: 'PRO',
    accentFrom: '#071A38',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'GP',
    description:
      'GPT-5.5 Pro untuk pekerjaan profesional paling kompleks dengan limit prioritas tertinggi dan akses penuh.',
    highlights: [
      'Private · No Sharing',
      'Akses GPT-5.5 Pro & Deep Research',
      'Garansi penuh 1 bulan',
    ],
  },
  {
    id: 'claude-pro-1m',
    slug: 'claude-pro-1-bulan',
    name: 'Claude Pro',
    shortLabel: 'Asisten AI cerdas untuk riset & koding',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 326000,
    originalPrice: 390000,
    badgeText: 'POPULER',
    accentFrom: '#0F3D91',
    accentTo: '#0B1E3D',
    inkOnCard: '#FFFFFF',
    monogram: 'CL',
    description:
      'Asisten AI paling cerdas untuk riset, koding, dan menulis dengan limit prioritas dan Projects.',
    highlights: [
      'Private · No Sharing',
      'Akses model terbaru & Projects',
      'Email sendiri atau akun baru',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'claude-max-5x-1m',
    slug: 'claude-max-5x-1-bulan',
    name: 'Claude Max 5x',
    shortLabel: 'Kapasitas 5x lipat Claude Pro',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 1630000,
    originalPrice: 1950000,
    badgeText: 'MAX 5X',
    accentFrom: '#0B1E3D',
    accentTo: '#1D4ED8',
    inkOnCard: '#FFFFFF',
    monogram: 'CL',
    description:
      'Kapasitas 5x lipat Claude Pro untuk pengguna intensif, developer, dan riset panjang harian.',
    highlights: [
      'Private · No Sharing',
      '5x lipat limit Claude Pro',
      'Akses prioritas model teratas',
    ],
  },
  {
    id: 'claude-max-20x-1m',
    slug: 'claude-max-20x-1-bulan',
    name: 'Claude Max 20x',
    shortLabel: 'Kelas power user — kapasitas 20x Claude Pro',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 3260000,
    originalPrice: 3800000,
    badgeText: 'MAX 20X',
    accentFrom: '#071A38',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'CL',
    description:
      'Kelas power user — kapasitas 20x lipat Claude Pro untuk produktivitas maksimal tanpa batas cepat.',
    highlights: [
      'Private · No Sharing',
      '20x lipat kapasitas Claude Pro',
      'Garansi penuh 1 bulan',
    ],
  },
  {
    id: 'cursor-pro-1m',
    slug: 'cursor-pro-1-bulan',
    name: 'Cursor Pro',
    shortLabel: 'AI code editor dengan Agent & tab completion',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 326000,
    originalPrice: 390000,
    accentFrom: '#0B1E3D',
    accentTo: '#1E3A8A',
    inkOnCard: '#FFFFFF',
    monogram: 'CR',
    description:
      'AI code editor tercepat dengan Agent & tab completion pintar untuk developer modern.',
    highlights: [
      'Private · No Sharing',
      'Agent Mode & Tab completion penuh',
      'Panduan login langsung setelah aktif',
    ],
    featured: true,
    justForYou: true,
  },
  {
    id: 'kiro-ai-pro-1m',
    slug: 'kiro-ai-pro-1-bulan',
    name: 'Kiro AI',
    shortLabel: 'AI IDE spec-driven (Pro — 1.000 Kredit)',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 326000,
    originalPrice: 390000,
    badgeText: 'DEV',
    accentFrom: '#0F3D91',
    accentTo: '#0284C7',
    inkOnCard: '#FFFFFF',
    monogram: 'KR',
    description:
      'AI IDE spec-driven bertenaga Opus 4.8 dari AWS dengan kuota Pro 1.000 kredit per bulan.',
    highlights: [
      'Private · No Sharing',
      'Pro — 1.000 Kredit bulanan',
      'Spec-driven AI IDE dari AWS',
    ],
    justForYou: true,
  },
  {
    id: 'qoder-pro-1m',
    slug: 'qoder-pro-1-bulan',
    name: 'Qoder',
    shortLabel: 'Platform coding agentik Quest Mode & Wiki',
    category: 'AI Tools',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 326000,
    originalPrice: 390000,
    badgeText: 'DEV',
    accentFrom: '#0369A1',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'QD',
    description:
      'Platform coding agentik dengan Quest Mode & Repo Wiki untuk pengembangan aplikasi skala cepat.',
    highlights: [
      'Private · No Sharing',
      'Quest Mode & Repo Wiki',
      'Akun Pro 1 bulan penuh',
    ],
  },

  // ==================== DESIGN, AI IMAGE & CLOUD STORAGE ====================
  {
    id: 'higgsfield-pro-1m',
    slug: 'higgsfield-pro-1-bulan',
    name: 'Higgsfield Pro',
    shortLabel: 'AI video & sinematik kelas pro 1 bulan',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 312000,
    originalPrice: 511850,
    badgeText: 'FLASH SALE',
    accentFrom: '#0B1E3D',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'HF',
    description:
      'Akses Higgsfield Pro 1 bulan untuk generasi video AI sinematik & kontrol kamera presisi.',
    highlights: [
      'Private · No Sharing',
      'Diskon Flash Sale 39%',
      'Garansi penuh 1 bulan',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'leonardo-ai-pro-1m',
    slug: 'leonardo-ai-pro-1-bulan',
    name: 'Leonardo AI Pro',
    shortLabel: 'Image generation kelas pro + Seedance 2.0',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 489000,
    originalPrice: 590000,
    accentFrom: '#1D4ED8',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'LN',
    description:
      'Image generation kelas pro dengan akses penuh model terbaru + Seedance 2.0 untuk kreator visual.',
    highlights: [
      'Private · No Sharing',
      'Akses Seedance 2.0 & model Pro',
      'Resolusi tinggi tanpa watermark',
    ],
  },
  {
    id: 'icloud-1tb-1y',
    slug: 'icloud-1tb-1-tahun',
    name: 'iCloud 1TB',
    shortLabel: 'Penyimpanan cloud 1 TB untuk 1 tahun',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Tahun',
    price: 320000,
    originalPrice: 588000,
    badgeText: '1 TAHUN',
    accentFrom: '#0284C7',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'iC',
    description:
      'Penyimpanan iCloud+ 1 TB selama 1 tahun penuh untuk backup foto, video, dan file Apple kamu.',
    highlights: [
      'Private · No Sharing',
      'Kapasitas 1 TB penuh',
      'Masa aktif 1 tahun',
    ],
  },
  {
    id: 'capcut-pro-1m',
    slug: 'capcut-pro-7-hari',
    name: 'CapCut Pro',
    shortLabel: 'Edit video tanpa watermark seluruh fitur Pro',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '7 Hari',
    price: 11000,
    originalPrice: 35000,
    badgeText: '7 HARI',
    accentFrom: '#0B1E3D',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'CC',
    description:
      'Edit video tanpa watermark dengan seluruh fitur Pro, efek premium, auto-caption, dan ekspor 4K.',
    highlights: [
      'Private · No Sharing',
      'Aktif di mobile & desktop CapCut',
      'Ekspor 4K tanpa watermark',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'alight-motion-1y',
    slug: 'alight-motion-pro-1-tahun',
    name: 'Alight Motion Pro',
    shortLabel: 'Motion graphics & video editing Pro 1 tahun',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Tahun',
    price: 5000,
    originalPrice: 59000,
    badgeText: '1 TAHUN',
    accentFrom: '#0369A1',
    accentTo: '#0284C7',
    inkOnCard: '#FFFFFF',
    monogram: 'AM',
    description:
      'Motion graphics dan video editing versi Pro tanpa watermark selama 1 tahun penuh.',
    highlights: [
      'Private · No Sharing',
      'Bebas watermark & semua efek Pro',
      'Masa aktif 1 tahun',
    ],
    justForYou: true,
  },
  {
    id: 'canva-pro-1m',
    slug: 'canva-pro-1-bulan',
    name: 'Canva Pro',
    shortLabel: 'Invite email resmi tanpa watermark',
    category: 'Design & Creative',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 15000,
    originalPrice: 95000,
    accentFrom: '#0284C7',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'CV',
    description:
      'Upgrade akun Canva milikmu langsung via invite tim resmi. Semua template premium dan hapus background terbuka.',
    highlights: [
      'Pakai akun Canva pribadi milikmu',
      'Desain tetap aman dan privat',
      'Background Remover & Magic Resize',
    ],
    justForYou: true,
  },

  // ==================== ENTERTAINMENT / HIBURAN ====================
  {
    id: 'youtube-prem-1m',
    slug: 'youtube-premium-30-hari',
    name: 'YouTube Premium',
    shortLabel: 'Tanpa iklan, background play & offline',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '30 Hari',
    price: 10000,
    originalPrice: 69000,
    badgeText: '30 HARI',
    accentFrom: '#991B1B',
    accentTo: '#DC2626',
    inkOnCard: '#FFFFFF',
    monogram: 'YT',
    description:
      'YouTube tanpa iklan, background play saat layar mati, download offline, dan YouTube Music.',
    highlights: [
      'Private · No Sharing',
      'Termasuk YouTube Music Premium',
      'Background play & download offline',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'netflix-4k-1m',
    slug: 'netflix-premium-4k-1-bulan',
    name: 'Netflix Premium 4K',
    shortLabel: 'Streaming film & serial hingga kualitas 4K',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '1 Bulan',
    price: 35000,
    originalPrice: 186000,
    badgeText: '1 PROFIL',
    accentFrom: '#0B1E3D',
    accentTo: '#B91C1C',
    inkOnCard: '#FFFFFF',
    monogram: 'NF',
    description:
      'Streaming film dan serial Netflix hingga kualitas 4K UHD dengan 1 profil private terkunci PIN.',
    highlights: [
      'Private · No Sharing',
      '1 Profil Private + PIN',
      'Kualitas Ultra HD 4K HDR',
    ],
    featured: true,
    bestSeller: true,
  },
  {
    id: 'prime-video-30d',
    slug: 'prime-video-30-hari',
    name: 'Prime Video',
    shortLabel: 'Streaming film & serial Amazon Prime Video',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '30 Hari',
    price: 23000,
    originalPrice: 59000,
    badgeText: '30 HARI',
    accentFrom: '#0284C7',
    accentTo: '#0F3D91',
    inkOnCard: '#FFFFFF',
    monogram: 'PV',
    description:
      'Streaming film dan serial eksklusif Amazon Prime Video dengan subtitle Indonesia lengkap.',
    highlights: [
      'Private · No Sharing',
      'Subtitle Indonesia lengkap',
      'Masa aktif 30 hari penuh',
    ],
  },
  {
    id: 'viu-prem-1y',
    slug: 'viu-premium-1-tahun',
    name: 'Viu Premium',
    shortLabel: 'Nonton drama Asia favorit tanpa iklan 1 thn',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '1 Tahun',
    price: 25000,
    originalPrice: 200000,
    badgeText: '1 TAHUN',
    accentFrom: '#B45309',
    accentTo: '#D97706',
    inkOnCard: '#FFFFFF',
    monogram: 'VU',
    description:
      'Nonton drama Asia, drakor, dan variety show favorit tanpa gangguan iklan selama 1 tahun.',
    highlights: [
      'Private · No Sharing',
      'Tanpa iklan & kualitas Full HD',
      'Masa aktif 1 tahun',
    ],
  },
  {
    id: 'spotify-ind-1m',
    slug: 'spotify-premium-3-bulan',
    name: 'Spotify Premium',
    shortLabel: 'Musik tanpa iklan & download offline 3 bln',
    category: 'Entertainment',
    accessType: 'Private',
    durationLabel: '3 Bulan',
    price: 20000,
    originalPrice: 165000,
    badgeText: '3 BULAN',
    accentFrom: '#14532D',
    accentTo: '#16A34A',
    inkOnCard: '#FFFFFF',
    monogram: 'SP',
    description:
      'Dengarkan musik tanpa iklan dan bisa diputar offline selama 3 bulan penuh.',
    highlights: [
      'Private · No Sharing',
      'Masa aktif 3 bulan penuh',
      'Download lagu offline & bebas iklan',
    ],
    featured: true,
    bestSeller: true,
  },
]

export const FEATURED_BUNDLES: FeaturedBundle[] = [
  {
    id: 'bundle-ai-pro',
    title: 'AI Power Pack',
    subtitle: 'Claude Pro + ChatGPT Plus (1 Bulan)',
    bgColor: '#0B1E3D',
    badgeBg: '#38BDF8',
    productIds: ['claude-pro-1m', 'chatgpt-plus-1m'],
    bundlePrice: 599000,
    originalTotal: 652000,
  },
  {
    id: 'bundle-creator',
    title: 'Creator Studio Pack',
    subtitle: 'Gemini Pro + CapCut Pro + Alight Motion 1 Thn',
    bgColor: '#0F3D91',
    badgeBg: '#38BDF8',
    productIds: ['gemini-pro-1m', 'capcut-pro-1m', 'alight-motion-1y'],
    bundlePrice: 89000,
    originalTotal: 96000,
  },
  {
    id: 'bundle-chill',
    title: 'Stream & Chill Pack',
    subtitle: 'Netflix 4K + Spotify 3 Bln + YouTube Premium',
    bgColor: '#0369A1',
    badgeBg: '#38BDF8',
    productIds: ['netflix-4k-1m', 'spotify-ind-1m', 'youtube-prem-1m'],
    bundlePrice: 55000,
    originalTotal: 65000,
  },
]

export const PROMO_HIGHLIGHTS = [
  {
    id: 'promo-1',
    kicker: 'Flash Sale',
    headline: 'Rp 80rb',
    description: 'Gemini Pro akun private 1 bulan hemat 98%.',
    topBg: '#FFFFFF',
    waveBg: '#0F3D91',
    accentText: '#0F3D91',
    productId: 'gemini-pro-1m',
  },
  {
    id: 'promo-2',
    kicker: 'Best Seller',
    headline: 'Rp 30rb',
    description: 'Gemini Pro Private Head masa aktif 18 bulan.',
    topBg: '#FFFFFF',
    waveBg: '#0B1E3D',
    accentText: '#0B1E3D',
    productId: 'gemini-pro-head-18m',
  },
  {
    id: 'promo-3',
    kicker: '30 Hari',
    headline: 'Rp 10rb',
    description: 'YouTube Premium tanpa iklan & offline.',
    topBg: '#FFFFFF',
    waveBg: '#0F3D91',
    accentText: '#0F3D91',
    productId: 'youtube-prem-1m',
  },
  {
    id: 'promo-4',
    kicker: '4K UHD',
    headline: 'Rp 35rb',
    description: 'Netflix Premium 4K 1 profil private.',
    topBg: '#FFFFFF',
    waveBg: '#0B1E3D',
    accentText: '#0B1E3D',
    productId: 'netflix-4k-1m',
  },
]

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}
