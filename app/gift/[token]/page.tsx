import { cache } from 'react'
import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import type { GiftStep } from '@/components/gift/claim-panel'
import { giftFonts } from '@/components/gift/fonts'
import { GiftClosed } from '@/components/gift/gift-closed'
import { GiftExperience } from '@/components/gift/gift-experience'
import { OCCASIONS, giftState } from '@/lib/gifts/occasions'
import { getGiftByToken, maskEmail, siteOrigin } from '@/lib/gifts/server'
import { getProStatus } from '@/lib/pro'
import { createClient } from '@/lib/supabase/server'

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ step?: string }> }
const load = cache(getGiftByToken)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params
  const gift = await load(token).catch(() => null)
  const base: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' }
  if (!gift || giftState(gift) !== 'unclaimed') return { ...base, title: 'A gift from Dormosaur' }
  const title = `${gift.recipient_name}, you have a gift`, description = `From ${gift.sender_name}. Tap to open it.`
  const images = [{ url: `${siteOrigin()}/gift/${token}/card`, width: 1200, height: 630, alt: `A paper pop-up card with Dormo, for ${gift.recipient_name}` }]
  return { ...base, title, description, openGraph: { title, description, images, siteName: 'Dormosaur', type: 'website' }, twitter: { card: 'summary_large_image', title, description, images } }
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const gift = await load((await params).token).catch(() => null)
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light', themeColor: OCCASIONS[gift?.occasion ?? 'justbecause'].table }
}

/** Only asks Supabase who is visiting when there is a session cookie to check. */
async function visitor() {
  if (!(await cookies()).getAll().some(c => c.name.startsWith('sb-') && c.name.includes('-auth-token'))) return null
  const { data: { user } } = await (await createClient()).auth.getUser()
  return user && !user.is_anonymous && user.email ? user : null
}

export default async function GiftPage({ params, searchParams }: Props) {
  const [{ token }, query] = await Promise.all([params, searchParams])
  const [gift, user] = await Promise.all([load(token), visitor()])
  if (!gift) notFound()

  const state = giftState(gift), mine = !!user && gift.claimed_by === user.id
  const step: GiftStep = query.step === 'claim' || query.step === 'signin' || query.step === 'reset' ? query.step : null

  if (state === 'cancelled') return <GiftClosed occasion={gift.occasion} title="This gift isn’t available" body="The person who sent it took it back. If you think that’s a mistake, ask them for a new link." />
  if (state === 'expired') return <GiftClosed occasion={gift.occasion} title="This gift has expired" body="Its claim-by date has passed. Ask the person who sent it for a new one." />
  if (state === 'claimed' && !mine) return <GiftClosed occasion={gift.occasion} title="This gift was already claimed" body="Each gift works for one account. If that was you, open Dormosaur and sign in with the account you used. Pro is already on." />

  const claimed = mine ? { email: user.email!, endsAt: (await getProStatus(user.id)).endsAt } : null
  const email = user?.email?.toLowerCase() ?? ''
  return (
    <GiftExperience
      key={email || 'guest'} token={token} occasion={gift.occasion} plan={gift.plan} name={gift.recipient_name} sender={gift.sender_name} message={gift.message}
      expiresAt={gift.expires_at} fonts={giftFonts(gift.occasion)} startOpen={mine || step !== null} step={step} claimed={claimed}
      user={user ? { email: user.email!, confirmed: !!user.email_confirmed_at } : null}
      lockedTo={gift.email_locked && gift.recipient_email ? maskEmail(gift.recipient_email) : null}
      lockedOut={gift.email_locked && !!user && gift.recipient_email !== email}
    />
  )
}
