import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/admin-auth'
import { logActivity } from '@/lib/activity-logger'
import { apiError, readJson } from '@/lib/api-security'
import { sendGiftEmails } from '@/lib/gifts/email'
import { OCCASIONS } from '@/lib/gifts/occasions'
import { createGifts, readGiftInput } from '@/lib/gifts/server'

export const runtime = 'nodejs'
export const maxDuration = 60

/** Creates one gift, or up to 100 at once, and optionally emails them. */
export async function POST(req: Request) {
  try {
    const adminUser = await requireAdminApi(req)
    const input = readGiftInput(await readJson(req, 64 * 1024))
    const { gifts, repeated } = await createGifts(input, adminUser.id)
    if (!repeated) await logActivity({
      eventType: 'gift_created',
      description: `Created ${gifts.length === 1 ? 'a' : gifts.length} ${OCCASIONS[input.occasion].label} gift card${gifts.length === 1 ? '' : 's'} (${input.plan}).`,
      performedBy: adminUser.id,
      metadata: { gifts: gifts.map(g => g.id), plan: input.plan, occasion: input.occasion },
    })
    // The gifts exist either way; a mail problem is reported next to the links, never as a failed create.
    const email = input.send ? await sendGiftEmails(gifts.filter(g => !g.emailed_at)).catch(() => ({ sent: 0, failed: gifts.length })) : null
    return NextResponse.json({ success: true, gifts, email }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return apiError(error, 'The gift could not be created. Please try again.')
  }
}
