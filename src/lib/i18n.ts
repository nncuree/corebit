import {
  formatRupiah,
  type FeaturedBundle,
  type PlanAccessType,
  type SubscriptionProduct,
} from '@/data/subscriptions'

export type Locale = 'id' | 'en'

export const IDR_PER_USD = 16000
export const LOCALE_STORAGE_KEY = 'corebit_locale_v1'
export const GEO_LOCALE_COOKIE = 'corebit_geo_locale'

const ID_TIMEZONES = new Set([
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
  'Asia/Pontianak',
])

export function formatUsdFromIdr(amountIdr: number): string {
  const usd = amountIdr / IDR_PER_USD
  return `$${usd.toFixed(2)}`
}

export function formatPrice(amountIdr: number, locale: Locale): string {
  return locale === 'en' ? formatUsdFromIdr(amountIdr) : formatRupiah(amountIdr)
}

export function formatDurationLabel(label: string, locale: Locale): string {
  if (locale === 'id') return label
  const match = label.trim().match(/^(\d+)\s*Bulan$/i)
  if (match) {
    const count = Number(match[1])
    return count === 1 ? '1 Month' : `${count} Months`
  }
  return label
}

export function formatAccessLabel(access: PlanAccessType, locale: Locale): string {
  if (locale === 'en') {
    return access === 'Private' ? 'Private Account' : 'Shared Account'
  }
  return `Akun ${access}`
}

export function getGeoCookieLocale(): Locale | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${GEO_LOCALE_COOKIE}=(id|en)(?:;|$)`))
  if (match && (match[1] === 'id' || match[1] === 'en')) {
    return match[1]
  }
  return null
}

export function detectFallbackLocale(): Locale {
  if (typeof window === 'undefined') return 'id'
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && ID_TIMEZONES.has(tz)) {
      return 'id'
    }
    const lang = (navigator.language || '').toLowerCase()
    if (lang.startsWith('id')) {
      return 'id'
    }
    if (lang.startsWith('en') || (tz && !ID_TIMEZONES.has(tz))) {
      return 'en'
    }
  } catch {
    // Fallback to Indonesian
  }
  return 'id'
}

const PRODUCT_EN: Record<
  string,
  { shortLabel: string; description: string; highlights: string[] }
> = {
  'claude-pro-1m': {
    shortLabel: 'Opus & Sonnet Access',
    description:
      'Official Claude Pro plan for coding, document analysis, and daily research with priority usage limits.',
    highlights: [
      'Latest models & Projects access',
      'Private Account',
      'Use your own email or get a ready account',
    ],
  },
  'chatgpt-plus-1m': {
    shortLabel: 'GPT-4o & Deep Research',
    description:
      'Full ChatGPT Plus access with image generation, file analysis, and voice mode without peak-hour queues.',
    highlights: [
      'Private Account',
      'Web, iOS, Android & Desktop',
      'Use your own email or get a ready account',
    ],
  },
  'gemini-pro-1m': {
    shortLabel: 'Gemini + 2TB Google One',
    description:
      'Gemini AI Pro integrated directly with Gmail, Google Docs, NotebookLM Plus, and 2TB cloud storage.',
    highlights: [
      'Activated on your Google account',
      '2TB cloud storage',
      'Integrated with Google Workspace',
    ],
  },
  'cursor-pro-1m': {
    shortLabel: 'AI Code Editor Pro',
    description:
      'Cursor Pro for developers who want fast autocomplete and agentic coding powered by Claude & GPT.',
    highlights: [
      'Fast requests & full Tab completion',
      'Private account for 1 user',
      'Login guide sent right after order processing',
    ],
  },
  'perplexity-pro-1m': {
    shortLabel: 'Real-Time Research + Citations',
    description:
      'Instant AI research engine with verified citations, unlimited PDF uploads, and multi-model switching.',
    highlights: [
      'Multi-model choices in one dashboard',
      'Ideal for academic, business, & content research',
      'Use your own email or get a ready account',
    ],
  },
  'canva-pro-1m': {
    shortLabel: 'Official Email Invite',
    description:
      'Upgrade your own Canva account via official team invite. Unlock premium templates, Brand Kit, and background remover.',
    highlights: [
      'Activated on your personal Canva account',
      'Your designs stay private and safe',
      'Background Remover & Magic Resize unlocked',
    ],
  },
  'capcut-pro-1m': {
    shortLabel: 'Watermark-Free Video Editing',
    description:
      'Unlock pro effects, accurate auto-captions, and 4K 60fps exports on mobile and desktop for Reels & TikTok.',
    highlights: [
      'Works on mobile & desktop CapCut',
      'Pro transitions & auto-captions unlocked',
      '4K 60fps export without watermark',
    ],
  },
  'midjourney-std-1m': {
    shortLabel: 'HD Visual Generation',
    description:
      'Midjourney Web & Discord access to generate high-resolution product visuals, posters, and design concepts.',
    highlights: [
      'Midjourney v6+ access on web & Discord',
      'Fast & Relax GPU hours included',
      'Clear usage guide for beginners',
    ],
  },
  'figma-pro-1m': {
    shortLabel: 'Unlimited Files & Dev Mode',
    description:
      'Figma Professional for UI/UX workflows with unlimited pages, shared team libraries, and advanced prototyping.',
    highlights: [
      'Upgraded on your personal Figma email',
      'Unlimited pages & shared design libraries',
      'Great for UI/UX freelancers & small teams',
    ],
  },
  'adobe-cc-1m': {
    shortLabel: 'Photoshop, Premiere, Illustrator',
    description:
      'Official All Apps suite including Photoshop, Illustrator, Premiere Pro, After Effects, and 100GB cloud storage.',
    highlights: [
      '20+ official Adobe creative apps',
      'Works on Windows & macOS (2 devices)',
      'Cloud storage & Adobe Fonts included',
    ],
  },
  'netflix-4k-1m': {
    shortLabel: '1 Private Profile + PIN',
    description:
      'Ultra HD 4K HDR streaming with 1 dedicated PIN-locked profile to keep your watch history tidy.',
    highlights: [
      '4K UHD & Dolby Atmos quality',
      '1 Private Profile with your own PIN',
      'Watch on TV, laptop, or smartphone',
    ],
  },
  'spotify-ind-1m': {
    shortLabel: 'Ad-Free & Offline Downloads',
    description:
      'Listen to music and podcasts ad-free with offline downloads and highest audio quality on your account.',
    highlights: [
      'Personal account upgrade or new account',
      'Ad-free listening & unlimited skips',
      'Offline downloads & high audio quality',
    ],
  },
  'youtube-prem-1m': {
    shortLabel: 'Ad-Free + YT Music',
    description:
      'Watch YouTube ad-free, play in the background with screen off, plus full YouTube Music Premium.',
    highlights: [
      'Official invite to your Google email',
      'Includes YouTube Music Premium',
      'Background play & offline videos enabled',
    ],
  },
  'disney-plus-1m': {
    shortLabel: 'Marvel, Pixar & Series',
    description:
      'Stream the complete Disney, Pixar, Marvel, Star Wars catalog and exclusive series in Full HD / 4K.',
    highlights: [
      'Multi-language subtitles included',
      'Stream on phone, tablet, and browser',
      'Full HD up to 4K streaming quality',
    ],
  },
}

const BUNDLE_EN: Record<string, { title: string; subtitle: string }> = {
  'bundle-ai-pro': {
    title: 'AI Power Pack',
    subtitle: 'Claude Pro + ChatGPT Plus (1 Month)',
  },
  'bundle-creator': {
    title: 'Creator Studio Pack',
    subtitle: 'Canva Pro + CapCut Pro + Gemini Pro',
  },
  'bundle-chill': {
    title: 'Stream & Chill Pack',
    subtitle: 'Netflix 4K + Spotify + YouTube Premium',
  },
}

const PROMO_EN: Record<string, { kicker: string; headline: string; description: string }> = {
  'promo-1': {
    kicker: 'Save',
    headline: '$4.38',
    description: 'Claude Pro 1-month plan at 22% off official retail pricing.',
  },
  'promo-2': {
    kicker: 'Discount',
    headline: '23%',
    description: 'Gemini AI Pro + Google One 2TB activated on your own email.',
  },
  'promo-3': {
    kicker: 'Discount',
    headline: '24%',
    description: 'Canva Pro official invite starting at $4.50 per month.',
  },
  'promo-4': {
    kicker: 'Discount',
    headline: '22%',
    description: 'ChatGPT Plus 1-month private account below official retail price.',
  },
}

export function getLocalizedProduct(product: SubscriptionProduct, locale: Locale) {
  if (locale === 'id') {
    return {
      shortLabel: product.shortLabel,
      description: product.description,
      highlights: product.highlights,
    }
  }
  const en = PRODUCT_EN[product.id]
  return {
    shortLabel: en?.shortLabel ?? product.shortLabel,
    description: en?.description ?? product.description,
    highlights: en?.highlights ?? product.highlights,
  }
}

export function getLocalizedBundle(bundle: FeaturedBundle, locale: Locale) {
  if (locale === 'id') {
    return { title: bundle.title, subtitle: bundle.subtitle }
  }
  const en = BUNDLE_EN[bundle.id]
  return {
    title: en?.title ?? bundle.title,
    subtitle: en?.subtitle ?? bundle.subtitle,
  }
}

export function getLocalizedPromo(
  promo: { id: string; kicker: string; headline: string; description: string },
  locale: Locale,
) {
  if (locale === 'id') {
    return {
      kicker: promo.kicker,
      headline: promo.headline,
      description: promo.description,
    }
  }
  const en = PROMO_EN[promo.id]
  return {
    kicker: en?.kicker ?? promo.kicker,
    headline: en?.headline ?? promo.headline,
    description: en?.description ?? promo.description,
  }
}
