import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

// The student experience lives in the native app (mobile/). The web keeps:
//   /          public APK download page
//   /sign-in   admin sign-in
//   /admin     admin console (also guarded server-side by lib/admin-auth.ts)
//   /gift/…    gift cards; public, but keeps a signed-in visitor's session fresh
const PROTECTED_ROUTES = ['/admin']
const AUTH_ROUTES = ['/sign-in']
const SESSION_ROUTES = ['/gift']
// Retired student pages; old bookmarks and notification links land on the download page.
const RETIRED_ROUTES = ['/dashboard', '/schedule', '/alarms', '/deadlines', '/kitchen', '/profile', '/onboarding', '/sign-up', '/video']

const matches = (pathname: string, routes: string[]) =>
  routes.some(route => pathname === route || pathname.startsWith(`${route}/`))

function isAllowedAdminEmail(email: string | undefined | null): boolean {
  const normalized = (email || '').trim().toLowerCase()
  if (!normalized) return false
  return (process.env.ADMIN_ALLOWED_EMAILS || 'janvermanlapaz@gmail.com')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized)
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (matches(pathname, RETIRED_ROUTES)) {
    const url = request.nextUrl.clone()
    url.pathname = '/'
    url.search = ''
    return NextResponse.redirect(url)
  }

  // Without a session cookie this makes no network call.
  if (matches(pathname, SESSION_ROUTES)) return (await updateSession(request)).supabaseResponse

  // Public pages (landing, docs, support) need no session. Skipping the Supabase auth
  // round-trip there keeps every visitor and crawler from spending function CPU.
  if (!matches(pathname, PROTECTED_ROUTES) && !matches(pathname, AUTH_ROUTES)) {
    return NextResponse.next({ request })
  }

  const { supabaseResponse, user } = await updateSession(request)
  const redirectWithCookies = (url: URL) => {
    const response = NextResponse.redirect(url)
    for (const cookie of supabaseResponse.cookies.getAll()) response.cookies.set(cookie)
    return response
  }

  if (matches(pathname, PROTECTED_ROUTES) && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/sign-in'
    url.searchParams.set('next', pathname)
    return redirectWithCookies(url)
  }

  // An error on the sign-in page (e.g. not_admin) must stay visible; bouncing to /admin would loop.
  if (matches(pathname, AUTH_ROUTES) && user && isAllowedAdminEmail(user.email) && !request.nextUrl.searchParams.has('error')) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin'
    url.search = ''
    return redirectWithCookies(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    // Skip Next.js internals, static files, and API routes
    '/((?!_next/static|_next/image|\\.well-known|site\\.webmanifest|sw\\.js|favicon.ico|icon.*|apple-icon.*|public|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|apk)$).*)',
  ],
}
