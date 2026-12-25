import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { getUserProfile, seedNewUser } from '@/lib/db'
import { giftNextPath, safeNextPath } from '@/lib/auth-errors'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const tokenHash = requestUrl.searchParams.get('token_hash')
  const type = requestUrl.searchParams.get('type')
  const nextParam = requestUrl.searchParams.get('next')
  const defaultNext = safeNextPath(nextParam)
  const origin = requestUrl.origin
  // Sign-ins started from the web sign-in page always return to the admin console; the
  // admin guard decides access there. Onboarding state belongs to the app, not the console.
  const wantsAdmin = Boolean(nextParam?.startsWith('/admin'))
  const gift = giftNextPath(nextParam)
  const afterSignIn = gift ? `${origin}${gift}${gift.includes('?') ? '' : '?step=claim'}`
    : wantsAdmin ? `${origin}${defaultNext}` : `${origin}/?confirmed=1`
  // A gift visitor whose link was opened in another browser is confirmed but not signed in here: let them sign in.
  const onFailure = gift ? `${origin}${gift.split('?')[0]}?step=signin` : `${origin}/sign-in?error=confirmation_expired`

  const emailLink = type === 'email' || type === 'signup' || (type === 'recovery' && gift) ? type : null

  if (!code && !(tokenHash && emailLink)) {
    return NextResponse.redirect(onFailure)
  }

  try {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options),
              )
            } catch {
              // Ignore cookie set errors in server context
            }
          },
        },
      },
    )

    const { error, data } = tokenHash && emailLink
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: emailLink })
      : await supabase.auth.exchangeCodeForSession(code!)

    if (!error && data?.user) {
      const userId = data.user.id

      try {
        const existing = await getUserProfile(supabase, userId)
        const isFullyOnboarded = Boolean(
          existing && existing.onboarding_completed === true,
        )

        if (!isFullyOnboarded) {
          if (!existing) {
            const meta = data.user.user_metadata
            const fullName: string = meta?.full_name || meta?.name || 'Student'
            const parts = fullName.trim().split(' ')
            const initials =
              parts.length >= 2
                ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
                : fullName.slice(0, 2).toUpperCase() || '??'

            await seedNewUser(supabase, userId, {
              name: fullName,
              school: '',
              dorm: 'Dorm Room',
              year: '',
              initials,
              onboarding_completed: false,
            })
          }

          return NextResponse.redirect(afterSignIn)
        }

        // Students confirm here, then continue in the app; only explicit admin destinations stay on the web.
        return NextResponse.redirect(afterSignIn)
      } catch {
        console.warn('[Auth Callback]', { category: 'profile_unavailable' })
        return NextResponse.redirect(afterSignIn)
      }
    } else {
      console.warn('[Auth Callback]', { category: 'confirmation_failed' })
      // If code was already used or expired, user is likely already signed in -> check session
      const { data: sessionData } = await supabase.auth.getUser()
      if (sessionData?.user) {
        return NextResponse.redirect(afterSignIn)
      }
    }
  } catch {
    console.warn('[Auth Callback]', { category: 'callback_failed' })
  }

  // Graceful fallback redirect on any code failure
  return NextResponse.redirect(onFailure)
}
