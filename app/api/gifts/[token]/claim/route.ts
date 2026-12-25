import { NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/admin-auth'
import { logActivity } from '@/lib/activity-logger'
import { InputError, apiError, requireAuthenticated } from '@/lib/api-security'
import { GIFT_TOKEN } from '@/lib/gifts/occasions'
import { claimGift, type ClaimResult } from '@/lib/gifts/server'

export const runtime = 'nodejs'

const REFUSED: Record<Exclude<ClaimResult, 'claimed' | 'yours'>, [string, number]> = {
  taken: ['This gift was already claimed by another account.', 409],
  expired: ['This gift passed its claim-by date.', 410],
  cancelled: ['This gift is no longer available.', 410],
  wrong_email: ['This gift is saved for a different email address. Switch accounts to claim it.', 403],
  has_lifetime: ['This account already has Pro for life. Share the link with a friend who could use it.', 409],
  not_found: ['We couldn’t find this gift. Check the link and try again.', 404],
}

/** Turns on Pro for the signed-in account. One account per gift; the database decides who was first. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    assertSameOrigin(req)
    const { user } = await requireAuthenticated('gift-claim', 10)
    if (!user.email || !user.email_confirmed_at) throw new InputError('Confirm your email address first, then claim your gift.', 403)
    const { token } = await params
    const row = GIFT_TOKEN.test(token) ? await claimGift(token, user) : { result: 'not_found' as const, plan: null, ends_at: null }
    if (row.result !== 'claimed' && row.result !== 'yours') {
      const [error, status] = REFUSED[row.result]
      return NextResponse.json({ success: false, result: row.result, error }, { status })
    }
    if (row.result === 'claimed') await logActivity({ eventType: 'gift_claimed', description: `Claimed a ${row.plan} gift card.`, relatedUserId: user.id, metadata: { plan: row.plan } })
    return NextResponse.json({ success: true, result: row.result, plan: row.plan, endsAt: row.ends_at, email: user.email }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return apiError(error, 'We couldn’t claim your gift. Check your connection and try again. It’s still yours.')
  }
}
