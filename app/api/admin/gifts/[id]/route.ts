import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/admin-auth'
import { logActivity } from '@/lib/activity-logger'
import { InputError, apiError, readJson } from '@/lib/api-security'
import { sendGiftEmails } from '@/lib/gifts/email'
import { giftState } from '@/lib/gifts/occasions'
import { cancelGift, getGiftById } from '@/lib/gifts/server'

export const runtime = 'nodejs'

/** Cancels an unclaimed gift, or emails it to the saved address. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const adminUser = await requireAdminApi(req)
    const body = await readJson(req, 1024)
    const gift = await getGiftById((await params).id)
    if (!gift) throw new InputError('This gift no longer exists.', 404)
    if (body.action === 'cancel') {
      if (!(await cancelGift(gift.id))) throw new InputError('This gift was already claimed or cancelled. Refresh to see its status.', 409)
      await logActivity({ eventType: 'gift_cancelled', description: 'Cancelled an unclaimed gift card.', performedBy: adminUser.id, metadata: { gift: gift.id } })
    } else if (body.action === 'email') {
      if (!gift.recipient_email) throw new InputError('This gift has no email address.')
      if (giftState(gift) !== 'unclaimed') throw new InputError('Only unclaimed gifts can be emailed.', 409)
      if (gift.emailed_at && Date.now() - Date.parse(gift.emailed_at) < 60_000) throw new InputError('This gift was just emailed. Wait a minute before sending it again.', 429)
      const { sent } = await sendGiftEmails([gift])
      if (!sent) throw new InputError('The email could not be sent. Copy the link and share it yourself.', 502)
      await logActivity({ eventType: 'gift_emailed', description: 'Emailed a gift card.', performedBy: adminUser.id, metadata: { gift: gift.id } })
    } else throw new InputError('Choose cancel or email.')
    return NextResponse.json({ success: true })
  } catch (error) {
    return apiError(error, 'The gift could not be updated. Please try again.')
  }
}
