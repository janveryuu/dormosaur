import { NextResponse } from 'next/server'
import { assertSameOrigin } from '@/lib/admin-auth'
import { apiError, clientIp, consumeRateLimit } from '@/lib/api-security'
import { GIFT_TOKEN } from '@/lib/gifts/occasions'
import { markOpened } from '@/lib/gifts/server'

export const runtime = 'nodejs'

/** Called when someone taps the envelope, so the admin can see it was opened. It never uses the gift up. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    assertSameOrigin(req)
    consumeRateLimit(`gift-open:${clientIp(req)}`, 30)
    const { token } = await params
    if (GIFT_TOKEN.test(token)) await markOpened(token)
    return NextResponse.json({ success: true })
  } catch (error) {
    return apiError(error, 'Please try again.')
  }
}
