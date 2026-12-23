import { FilterMode, MipmapMode, PaintStyle, ClipOp, Skia, SkiaPictureView, StrokeJoin, loadData, matchFont, type SkCanvas, type SkFont, type SkImage } from '@shopify/react-native-skia'
import { useEffect, useRef } from 'react'
import { Platform, View } from 'react-native'
import { SHEETS, type Painter, type Sheet, type SurfaceProps } from './paint'

/** Installed by the library's native half. Used directly, because it is the one way to hand a view a new picture without a React render. */
declare const SkiaViewApi: { setJsiProperty: (view: number, name: string, value: unknown) => void; requestRedraw: (view: number) => void }

type Art = Record<Sheet, SkImage>
let art: Promise<Art> | null = null
async function load(source: number) {
  const packed = await loadData(source, d => Skia.Image.MakeImageFromEncoded(d))
  if (!packed) throw new Error('missing art')
  // Unpack now, so the first big explosion doesn't stutter.
  const s = Skia.Surface.Make(packed.width(), packed.height())
  if (!s) return packed
  s.getCanvas().drawImage(packed, 0, 0)
  s.flush()
  return s.makeImageSnapshot().makeNonTextureImage() ?? packed
}
/** Loads the drawings ahead of time. Safe to call as often as you like. */
export function readyArt() {
  art ??= Promise.all((Object.keys(SHEETS) as Sheet[]).map(async k => [k, await load(SHEETS[k] as number)] as const)).then(all => Object.fromEntries(all) as Art)
  art.catch(() => { art = null })
  return art
}

/** Answers the drawing calls on whichever canvas is being recorded. */
export function makePainter(art: Art, face = matchFont({ fontFamily: Platform.OS === 'ios' ? 'Helvetica Neue' : 'sans-serif', fontWeight: '900', fontSize: 16 }).getTypeface()) {
  let c!: SkCanvas
  const paint = Skia.Paint(), stroke = Skia.Paint(), glass = Skia.Paint()
  paint.setAntiAlias(true); stroke.setAntiAlias(true); stroke.setStyle(PaintStyle.Stroke); stroke.setStrokeJoin(StrokeJoin.Round)
  const colors = new Map<string, Float32Array>(), fonts = new Map<number, SkFont>()
  const ink = (s: string) => { let v = colors.get(s); if (!v) colors.set(s, v = Skia.Color(s)); return v }
  const font = (size: number) => {
    const at = Math.round(size * 4) / 4
    let f = fonts.get(at)
    if (!f) { f = Skia.Font(face ?? undefined, at); f.setSubpixel(true); fonts.set(at, f) }
    return f
  }
  const box = (x: number, y: number, width: number, height: number) => ({ x, y, width, height })
  const image: Painter['image'] = (s, sx, sy, sw, sh, x, y, w, h, a = 1) => {
    if (a <= 0) return
    if (a < 1) glass.setAlphaf(a)
    c.drawImageRectOptions(art[s], box(sx, sy, sw, sh), box(x, y, w, h), FilterMode.Linear, MipmapMode.None, a < 1 ? glass : null)
  }
  const measure: Painter['measure'] = (t, size) => { const f = font(size); return f.getGlyphWidths(f.getGlyphIDs(t)).reduce((n, w) => n + w, 0) }
  const p: Painter = {
    save: () => { c.save() }, restore: () => c.restore(), move: (x, y) => c.translate(x, y), turn: r => c.rotate(r * 180 / Math.PI, 0, 0), scale: s => c.scale(s, s),
    clipCircle: (x, y, r) => c.clipRRect({ rect: box(x - r, y - r, r * 2, r * 2), rx: r, ry: r }, ClipOp.Intersect, true),
    image,
    whole: (s, x, y, w, h, a) => image(s, 0, 0, art[s].width(), art[s].height(), x, y, w, h, a),
    rect: (x, y, w, h, color, a = 1) => { if (a <= 0) return; paint.setColor(ink(color)); if (a < 1) paint.setAlphaf(a); c.drawRect(box(x, y, w, h), paint) },
    line: (x0, y0, x1, y1, width, color) => { stroke.setColor(ink(color)); stroke.setStrokeWidth(width); c.drawLine(x0, y0, x1, y1, stroke) },
    text: (t, x, y, size, color, outline, a = 1) => {
      if (a <= 0) return
      const f = font(size), left = x - measure(t, size) / 2
      if (outline) { stroke.setColor(ink(outline)); stroke.setStrokeWidth(size * 0.26); if (a < 1) stroke.setAlphaf(a); c.drawText(t, left, y, stroke, f) }
      paint.setColor(ink(color)); if (a < 1) paint.setAlphaf(a)
      c.drawText(t, left, y, paint, f)
    },
    measure,
  }
  return { on: (canvas: SkCanvas) => { c = canvas; return p } }
}

export function Surface({ draw, calm, paused }: SurfaceProps) {
  const view = useRef<SkiaPictureView>(null), box = useRef({ w: 0, h: 0 })
  const now = useRef({ draw, calm })
  useEffect(() => { now.current = { draw, calm } })
  useEffect(() => {
    if (paused) return
    let raf = 0, last = 0, live = true
    readyArt().then(all => {
      if (!live) return
      const tools = makePainter(all), recorder = Skia.PictureRecorder()
      const loop = (t: number) => {
        raf = requestAnimationFrame(loop)
        const { w, h } = box.current
        if (!w || !view.current || (t - last < 30 && now.current.calm())) return
        last = t
        const bounds = { x: 0, y: 0, width: w, height: h }
        now.current.draw(tools.on(recorder.beginRecording(bounds)), w, h, t)
        // Straight to the view: React has nothing to do while the battle moves.
        SkiaViewApi.setJsiProperty(view.current.nativeId, 'picture', recorder.finishRecordingAsPicture())
        SkiaViewApi.requestRedraw(view.current.nativeId)
      }
      raf = requestAnimationFrame(loop)
    }).catch(() => {})
    return () => { live = false; cancelAnimationFrame(raf) }
  }, [paused])
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: '#071614' }}
      onLayout={e => { box.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height } }}>
      <SkiaPictureView ref={view} style={{ flex: 1 }} />
    </View>
  )
}
