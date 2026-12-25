import { apiError, InputError } from '@/lib/api-security'
import { giftState } from '@/lib/gifts/occasions'
import { renderGiftImage } from '@/lib/gifts/image'
import { getGiftByToken, giftUrl } from '@/lib/gifts/server'

export const runtime = 'nodejs'

/** Link preview picture for chat apps. No QR code and no plan, so the surprise stays inside the envelope. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const gift = await getGiftByToken(token)
    if (!gift || giftState(gift) !== 'unclaimed') throw new InputError('This gift is not available.', 404)
    const res = await renderGiftImage(gift, giftUrl(token), 'preview')
    // Drawing it is the costly part, so let the CDN keep one copy per link.
    res.headers.set('Cache-Control', 'public, max-age=3600, s-maxage=86400')
    res.headers.set('X-Robots-Tag', 'noindex')
    return res
  } catch (error) {
    return apiError(error, 'The picture could not be made.')
  }
}
