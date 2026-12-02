import { NextRequest, NextResponse } from 'next/server'

const ADMIN_SUBDOMAIN = (process.env.ADMIN_SUBDOMAIN || 'admin').trim().toLowerCase()
const EXPLICIT_ADMIN_HOST = (process.env.ADMIN_HOST || '').trim().toLowerCase()
const STRICT_SUBDOMAIN = process.env.ADMIN_STRICT_SUBDOMAIN === 'true'

function normalizeHost(rawHost: string): string {
  return rawHost.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '')
}

function isLocalOrPreviewHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.vercel.app')
  )
}

function isAdminHost(hostname: string): boolean {
  if (!hostname) return false
  if (EXPLICIT_ADMIN_HOST && hostname === EXPLICIT_ADMIN_HOST) return true
  if (hostname === `${ADMIN_SUBDOMAIN}.localhost`) return true
  if (hostname.startsWith(`${ADMIN_SUBDOMAIN}.`)) {
    const rest = hostname.slice(ADMIN_SUBDOMAIN.length + 1)
    return rest.includes('.')
  }
  return false
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const rawHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || ''
  const hostname = normalizeHost(rawHost)
  const onAdminDomain = isAdminHost(hostname)

  if (onAdminDomain) {
    // Allow API routes on admin subdomain with noindex header
    if (pathname.startsWith('/api/')) {
      const res = NextResponse.next()
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
      return res
    }

    // Keep URL clean at root "/" instead of "/admin"
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      const cleanUrl = request.nextUrl.clone()
      cleanUrl.pathname = '/'
      return NextResponse.redirect(cleanUrl, 307)
    }

    // Serve Admin UI at "/" on admin.<domain>
    if (pathname === '/') {
      const rewriteUrl = request.nextUrl.clone()
      rewriteUrl.pathname = '/admin'
      const res = NextResponse.rewrite(rewriteUrl)
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
      return res
    }

    // Any other non-asset route on admin subdomain redirects back to "/"
    const rootUrl = request.nextUrl.clone()
    rootUrl.pathname = '/'
    return NextResponse.redirect(rootUrl, 307)
  }

  // On custom storefront domains (or when strict mode is enabled), block direct /admin & /api/admin access
  const shouldBlockAdminOnMain = STRICT_SUBDOMAIN || !isLocalOrPreviewHost(hostname)
  if (shouldBlockAdminOnMain) {
    if (pathname.startsWith('/api/admin')) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      const notFoundUrl = request.nextUrl.clone()
      notFoundUrl.pathname = '/not-found'
      return NextResponse.rewrite(notFoundUrl, { status: 404 })
    }
  }

  const res = NextResponse.next()

  // Auto-detect visitor country from Vercel / Cloudflare geo headers
  const country = (
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('cf-ipcountry') ||
    ''
  )
    .trim()
    .toUpperCase()

  if (country && !pathname.startsWith('/api/')) {
    const geoLocale = country === 'ID' ? 'id' : 'en'
    if (request.cookies.get('corebit_geo_locale')?.value !== geoLocale) {
      res.cookies.set('corebit_geo_locale', geoLocale, {
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
        sameSite: 'lax',
        httpOnly: false,
      })
    }
  }

  return res
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images/).*)',
  ],
}
