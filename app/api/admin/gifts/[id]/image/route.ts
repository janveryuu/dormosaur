import { requireAdminApi } from '@/lib/admin-auth'
import { InputError, apiError } from '@/lib/api-security'
import { renderGiftImage } from '@/lib/gifts/image'
import { getGiftById, giftUrl } from '@/lib/gifts/server'

export const runtime = 'nodejs'

/** The downloadable card with its QR code: ?format=story (1080x1920) or square (1080x1080). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdminApi(req)
    const gift = await getGiftById((await params).id)
    if (!gift) throw new InputError('This gift no longer exists.', 404)
    const format = new URL(req.url).searchParams.get('format') === 'square' ? 'square' : 'story'
    return await renderGiftImage(gift, giftUrl(gift.token), format)
  } catch (error) {
    return apiError(error, 'The card image could not be made. Please try again.')
  }
}
