import 'server-only'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { OCCASIONS, giftDate, type OccasionId } from './occasions'
import { qrSvg } from './qr'

/** Shareable pictures of a gift: a tall one for chats and Stories, a square one for posts, and the link preview. */
export type GiftImage = 'story' | 'square' | 'preview'
type ImageGift = { occasion: OccasionId; recipient_name: string; sender_name: string; expires_at: string | null }

const root = process.cwd()
const FACES: Record<OccasionId, string> = {
  christmas: 'BerkshireSwash', newyear: 'Limelight', valentines: 'PetitFormalScript', birthday: 'Shrikhand', graduation: 'IMFell', justbecause: 'CherrySwash',
}
const font = (name: string) => readFile(join(root, 'assets/gift-fonts', `${name}.ttf`))
const uri = (buf: Buffer, type: string) => `data:${type};base64,${buf.toString('base64')}`

/** Stacks the paper sheets, covering the frame, with Dormo placed where the layout needs him. */
async function scene(id: OccasionId, w: number, h: number, dormo: { scale: number; dx: number; onTop?: boolean }) {
  const file = (layer: string) => join(root, 'public/gifts/scenes', `${id}-${layer}.webp`)
  const k = Math.max(w / 1200, h / 1000), sw = Math.round(1200 * k), sh = Math.round(1000 * k)
  const left = Math.round((sw - w) / 2), top = sh - h // keep the ground, crop the sky
  const sheet = (layer: string) => sharp(file(layer)).resize(sw, sh).extract({ left, top, width: w, height: h }).png({ compressionLevel: 1 }).toBuffer()
  const dw = Math.round(1200 * dormo.scale), dh = Math.round(1000 * dormo.scale)
  const x = Math.round((w - dw) / 2 + dormo.dx), y = Math.round(h - 38 * k - dh * 0.962)
  const cropX = Math.max(0, -x), cropY = Math.max(0, -y)
  const him = sharp(file('dormo-paws')).resize(dw, dh).extract({ left: cropX, top: cropY, width: Math.min(dw - cropX, w - Math.max(0, x)), height: Math.min(dh - cropY, h - Math.max(0, y)) }).png({ compressionLevel: 1 }).toBuffer()
  const [sky, back, mid, front, d] = await Promise.all([sheet('sky'), sheet('back'), sheet('mid'), sheet('front'), him])
  const placed = { input: d, left: Math.max(0, x), top: Math.max(0, y) }
  // Off to one side he would stand behind the presents, so there he steps in front of them.
  return uri(await sharp(sky).composite([{ input: back }, { input: mid }, ...(dormo.onTop ? [{ input: front }, placed] : [placed, { input: front }])]).flatten().jpeg({ quality: 90 }).toBuffer(), 'image/jpeg')
}

/** Long names shrink instead of wrapping awkwardly. */
const fit = (text: string, size: number, room: number) => Math.min(size, Math.floor((room / Math.max(6, [...text].length)) * 1.85))

export async function renderGiftImage(gift: ImageGift, url: string, kind: GiftImage) {
  const o = OCCASIONS[gift.occasion]
  const size = { story: { width: 1080, height: 1920 }, square: { width: 1080, height: 1080 }, preview: { width: 1200, height: 630 } }[kind]
  const [display, hand, medium, bold, art] = await Promise.all([
    font(FACES[gift.occasion]), font('Mynerve'), font('Geist500'), font('Geist700'),
    kind === 'story' ? scene(gift.occasion, 1080, 1010, { scale: 0.95, dx: 0 })
      : kind === 'square' ? scene(gift.occasion, 1080, 1080, { scale: 0.8, dx: -245, onTop: true })
        : scene(gift.occasion, 1200, 630, { scale: 0.62, dx: -330, onTop: true }),
  ])
  const qr = kind === 'preview' ? '' : uri(await sharp(Buffer.from(qrSvg(url, o.ink, '#FFFFFF')), { density: 72 }).resize(800).png().toBuffer(), 'image/png')
  const name = gift.recipient_name
  const shadow = '0 18px 40px rgba(20,16,10,.28)'

  const body = kind === 'story' ? (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: o.card }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={art} width={1080} height={1010} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, padding: '44px 70px 0', boxShadow: '0 -14px 30px rgba(20,16,10,.22)', background: o.card }}>
        <div style={{ display: 'flex', fontFamily: 'Display', fontSize: 88, lineHeight: 1.1, color: o.ink }}>{o.greeting}</div>
        <div style={{ display: 'flex', fontFamily: 'Hand', fontSize: fit(name, 72, 860), color: o.accent, marginTop: 14 }}>{name}</div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={qr} width={420} height={420} style={{ marginTop: 26, borderRadius: 30, boxShadow: '0 8px 28px rgba(20,16,10,.16)' }} />
        <div style={{ display: 'flex', fontFamily: 'Geist', fontWeight: 700, fontSize: 38, color: o.ink, marginTop: 34 }}>Scan to open your gift</div>
        <div style={{ display: 'flex', fontFamily: 'Geist', fontWeight: 500, fontSize: 28, color: o.soft, marginTop: 10 }}>{`From ${gift.sender_name}${gift.expires_at ? `. Open it by ${giftDate(gift.expires_at)}` : ''}`}</div>
      </div>
    </div>
  ) : (
    <div style={{ display: 'flex', width: '100%', height: '100%', position: 'relative' }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={art} width={size.width} height={size.height} style={{ position: 'absolute', top: 0, left: 0 }} />
      {kind === 'square' ? (
        <div style={{ position: 'absolute', right: 56, top: 150, width: 470, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 34px 38px', borderRadius: 34, background: o.card, boxShadow: shadow }}>
          <div style={{ display: 'flex', fontFamily: 'Display', fontSize: Math.min(58, Math.floor(600 / o.greeting.length)), color: o.ink, textAlign: 'center' }}>{o.greeting}</div>
          <div style={{ display: 'flex', fontFamily: 'Hand', fontSize: fit(name, 52, 400), color: o.accent, marginTop: 8 }}>{name}</div>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={qr} width={390} height={390} style={{ marginTop: 14 }} />
          <div style={{ display: 'flex', fontFamily: 'Geist', fontWeight: 700, fontSize: 30, color: o.ink, marginTop: 12 }}>Scan to open your gift</div>
          <div style={{ display: 'flex', fontFamily: 'Geist', fontWeight: 500, fontSize: 23, color: o.soft, marginTop: 8, textAlign: 'center' }}>{`From ${gift.sender_name}`}</div>
        </div>
      ) : (
        <div style={{ position: 'absolute', right: 60, top: 115, width: 600, height: 400, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 52px', borderRadius: 30, background: o.card, boxShadow: shadow }}>
          <div style={{ display: 'flex', fontFamily: 'Hand', fontSize: fit(name, 58, 480), color: o.accent }}>{name},</div>
          <div style={{ display: 'flex', fontFamily: 'Display', fontSize: 54, lineHeight: 1.15, color: o.ink, marginTop: 8 }}>you have a gift</div>
          <div style={{ display: 'flex', fontFamily: 'Geist', fontWeight: 500, fontSize: 28, color: o.soft, marginTop: 24 }}>{`From ${gift.sender_name}. Tap to open it.`}</div>
        </div>
      )}
    </div>
  )

  return new ImageResponse(body, {
    ...size,
    fonts: [
      { name: 'Display', data: display, weight: 400, style: 'normal' },
      { name: 'Hand', data: hand, weight: 400, style: 'normal' },
      { name: 'Geist', data: medium, weight: 500, style: 'normal' },
      { name: 'Geist', data: bold, weight: 700, style: 'normal' },
    ],
    headers: { 'Cache-Control': 'private, max-age=3600' },
  })
}
