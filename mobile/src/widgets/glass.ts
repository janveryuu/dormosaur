import type { Aura, GlassStyle } from './data'

/** Text and accent colours for each glass style. `label` is for small headings: Aura's accent disappears on the wallpaper it came from. */
export function palette(style: GlassStyle, aura: Aura) {
  if (style === 'midnight') return { ink: '#F2F6F3', soft: '#B8C6BE', accent: '#7DF0B5', label: '#7DF0B5', track: '#FFFFFF', warn: '#FFC53D', shadow: false }
  if (style === 'aura') return { ink: '#FFFFFF', soft: '#F1E8EE', accent: aura.accent, label: '#FFFFFF', track: '#FFFFFF', warn: '#FFD66B', shadow: true }
  return { ink: '#FFFFFF', soft: '#F2F5F3', accent: '#FFFFFF', label: '#FFFFFF', track: '#FFFFFF', warn: '#FFD66B', shadow: true }
}

const n = (v: number) => Math.round(v * 10) / 10

/**
 * The glass itself. Android widgets can't blur what's behind them, so the glass is built
 * from a see-through tint, a diagonal sheen, a lit hairline edge and (for Midnight) a glow.
 */
export function glassSvg(style: GlassStyle, aura: Aura, w: number, h: number, radius = 26) {
  const r = Math.min(radius, h / 2)
  const base =
    style === 'midnight'
      ? `<linearGradient id="b" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#141916" stop-opacity="0.68"/><stop offset="1" stop-color="#050706" stop-opacity="0.82"/></linearGradient>`
      : style === 'aura'
        ? `<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${aura.from}" stop-opacity="0.42"/><stop offset="1" stop-color="${aura.to}" stop-opacity="0.55"/></linearGradient>`
        : `<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.20"/><stop offset="1" stop-color="#0B120E" stop-opacity="0.16"/></linearGradient>`
  const sheen = `<linearGradient id="s" x1="0" y1="0" x2="0.75" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${style === 'midnight' ? 0.16 : 0.3}"/><stop offset="0.42" stop-color="#FFFFFF" stop-opacity="0.04"/><stop offset="0.62" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.07"/></linearGradient>`
  const edge = `<linearGradient id="e" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${style === 'midnight' ? 0.34 : 0.6}"/><stop offset="0.5" stop-color="#FFFFFF" stop-opacity="${style === 'midnight' ? 0.08 : 0.18}"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="${style === 'midnight' ? 0.12 : 0.28}"/></linearGradient>`
  const glowColor = style === 'midnight' ? '#2FAE6B' : style === 'aura' ? aura.accent : '#FFFFFF'
  const glowOpacity = style === 'midnight' ? 0.5 : style === 'aura' ? 0.32 : 0.14
  const glow = `<radialGradient id="g" cx="${n(w * 0.92)}" cy="${n(-h * 0.08)}" r="${n(Math.max(w, h) * 0.62)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${glowColor}" stop-opacity="${glowOpacity}"/><stop offset="1" stop-color="${glowColor}" stop-opacity="0"/></radialGradient>`
  const rect = (fill: string, inset = 0, extra = '') =>
    `<rect x="${inset}" y="${inset}" width="${n(w - inset * 2)}" height="${n(h - inset * 2)}" rx="${n(r - inset)}" ry="${n(r - inset)}" ${fill} ${extra}/>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(w)} ${n(h)}"><defs>${base}${sheen}${edge}${glow}</defs>` +
    rect('fill="url(#b)"') +
    rect('fill="url(#g)"') +
    rect('fill="url(#s)"') +
    rect('fill="none"', 0.6, 'stroke="url(#e)" stroke-width="1.2"') +
    `</svg>`
  )
}

/** Progress ring: share of today's classes done. */
export function ringSvg(size: number, progress: number, color: string, label: string, ink: string) {
  const sw = Math.max(4, size * 0.11)
  const r = (size - sw) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(1, progress))
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<circle cx="${size / 2}" cy="${size / 2}" r="${n(r)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="${n(sw)}"/>` +
    (p > 0
      ? `<circle cx="${size / 2}" cy="${size / 2}" r="${n(r)}" fill="none" stroke="${color}" stroke-width="${n(sw)}" stroke-linecap="round" stroke-dasharray="${n(c * p)} ${n(c)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`
      : '') +
    `<text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif" font-weight="800" font-size="${n(size * 0.28)}" fill="${ink}">${label}</text>` +
    `</svg>`
  )
}

/** Day timeline 7 AM – 8 PM: class blocks, past ones dimmed, plus a glowing "now" line. */
export function timelineSvg(w: number, h: number, blocks: { start: number; end: number; color: string; past: boolean; live: boolean }[], nowMin: number, accent: string) {
  const from = 7 * 60
  const to = 20 * 60
  const x = (m: number) => n(((Math.max(from, Math.min(to, m)) - from) / (to - from)) * w)
  const pad = h * 0.18
  let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" viewBox="0 0 ${n(w)} ${n(h)}">`
  out += `<rect x="0" y="0" width="${n(w)}" height="${n(h)}" rx="${n(h * 0.3)}" fill="#FFFFFF" fill-opacity="0.12"/>`
  for (const b of blocks) {
    const bx = x(b.start)
    const bw = Math.max(4, x(b.end) - bx - 2)
    out += `<rect x="${bx}" y="${n(pad)}" width="${n(bw)}" height="${n(h - pad * 2)}" rx="${n(h * 0.2)}" fill="${b.live ? accent : b.color}" fill-opacity="${b.past ? 0.35 : 0.95}"/>`
  }
  if (nowMin >= from && nowMin <= to) {
    const nx = x(nowMin)
    out += `<rect x="${n(nx - 3)}" y="0" width="6" height="${n(h)}" rx="3" fill="${accent}" fill-opacity="0.3"/>`
    out += `<rect x="${n(nx - 1)}" y="0" width="2" height="${n(h)}" rx="1" fill="#FFFFFF"/>`
  }
  return out + `</svg>`
}

/** Soft glowing dot for "live" states. */
export function dotSvg(size: number, color: string) {
  const c = size / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${c}" cy="${c}" r="${c}" fill="${color}" fill-opacity="0.25"/><circle cx="${c}" cy="${c}" r="${n(c * 0.5)}" fill="${color}"/></svg>`
}
