/**
 * Draws the paper-cut pop-up scenes for gift cards and saves them as images in public/gifts/scenes.
 * Each occasion has four stacked sheets (sky, back, mid, front) plus Dormo wearing its paper prop.
 *
 *   node scripts/gifts/scenes.mjs [occasion ...]
 */
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

const W = 1200, H = 1000, OUT = 'public/gifts/scenes'
mkdirSync(OUT, { recursive: true })

let seed = 1
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a) }
const n = v => Math.round(v * 10) / 10
const range = (c, f) => Array.from({ length: c }, (_, i) => f(i)).join('')
const polar = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]

/** Smooth closed curve through points. */
function blob(pts) {
  const L = pts.length
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`
  for (let i = 0; i < L; i++) {
    const [p0, p1, p2, p3] = [pts[(i - 1 + L) % L], pts[i], pts[(i + 1) % L], pts[(i + 2) % L]]
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`
  }
  return d + 'Z'
}
const poly = pts => `M${pts.map(p => p.map(n).join(' ')).join('L')}Z`
const star = (cx, cy, R, r, k, rot = -Math.PI / 2) => poly(Array.from({ length: k * 2 }, (_, i) => polar(cx, cy, i % 2 ? r : R, rot + (i * Math.PI) / k)))
const heart = (x, y, s) => `M${x} ${y + s * 0.95}C${x - s * 1.5} ${y + s * 0.1} ${x - s * 1.05} ${y - s} ${x - s * 0.45} ${y - s * 0.85}C${x - s * 0.15} ${y - s * 0.8} ${x} ${y - s * 0.55} ${x} ${y - s * 0.4}C${x} ${y - s * 0.55} ${x + s * 0.15} ${y - s * 0.8} ${x + s * 0.45} ${y - s * 0.85}C${x + s * 1.05} ${y - s} ${x + s * 1.5} ${y + s * 0.1} ${x} ${y + s * 0.95}Z`
/** A row of hills or drifts across the sheet, filled to the bottom. */
const ground = (y, amp, waves, phase = 0) => {
  let d = `M-20 ${H + 20}L-20 ${n(y)}`
  for (let x = -20; x <= W + 20; x += 20) d += `L${x} ${n(y + Math.sin((x / W) * Math.PI * waves + phase) * amp)}`
  return d + `L${W + 20} ${H + 20}Z`
}

const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const c = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`
const r = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" ${extra}/>`
const line = (d, stroke, w, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
/** One piece of cut paper: everything inside casts a single shadow. */
const cut = (s, k = 1) => `<g filter="url(#s${k})">${s}</g>`
const at = (x, y, s, rot, body) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${s})">${body}</g>`

const shadow = (id, dy, blur, o, ink) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="b"/><feOffset in="b" dy="${dy}" result="o"/>
  <feFlood flood-color="${ink}" flood-opacity="${o}"/><feComposite in2="o" operator="in" result="sh"/>
  <feOffset in="SourceAlpha" dy="2" result="d"/><feComposite in="SourceAlpha" in2="d" operator="out" result="edge"/>
  <feFlood flood-color="#fff" flood-opacity=".38"/><feComposite in2="edge" operator="in" result="hi"/>
  <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="hi"/></feMerge></filter>`
const GRAIN = `<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 1.1 -.42"/></filter>`
const doc = (body, ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${shadow('s1', 5, 5, 0.32, ink)}${shadow('s2', 12, 12, 0.36, ink)}${shadow('s3', 3, 2, 0.3, ink)}</defs>${body}</svg>`

/** Stacked sheets with a shaped window cut in each: light deep inside, dark at the rim. */
const tunnel = (colors, hole) => r(0, 0, W, H, colors[0]) + colors.slice(1).map((col, i) => {
  const outer = `M-60 -60H${W + 60}V${H + 60}H-60Z`
  return cut(`<path fill-rule="evenodd" d="${outer}${hole(i, colors.length - 1)}" fill="${col}"/>`, 2)
}).join('')

// ── Reusable pieces ─────────────────────────────────────────────────────────
const pine = (x, y, s, [a, b, d], snow) => at(x, y, s, 0, cut(r(-9, -20, 18, 40, '#7A4A2B') +
  [[0, 78, 96], [-52, 64, 84], [-102, 48, 74]].map(([dy, w, h], i) => p(`M0 ${dy - 20 - h}L${w} ${dy - 18}Q${w / 2} ${dy - 4} 0 ${dy - 14}Q${-w / 2} ${dy - 4} ${-w} ${dy - 18}Z`, [a, b, d][i]) +
    (snow ? p(`M0 ${dy - 20 - h}L${w * 0.42} ${dy - 20 - h * 0.58}Q${w * 0.2} ${dy - h * 0.5 - 20} ${w * 0.1} ${dy - 20 - h * 0.64}Q${-w * 0.1} ${dy - h * 0.42 - 20} ${-w * 0.2} ${dy - 20 - h * 0.62}Q${-w * 0.34} ${dy - h * 0.46 - 20} ${-w * 0.42} ${dy - 20 - h * 0.58}Z`, snow) : '')).join('')))
const present = (x, y, w, h, box, rib, rot = 0) => at(x, y, 1, rot, cut(r(-w / 2, -h, w, h, box, 5) + r(-w / 2 - 7, -h - 10, w + 14, 26, box, 5) + r(-w / 2 - 7, -h + 14, w + 14, 4, '#000', 0, 'opacity=".12"') +
  r(-11, -h - 10, 22, h + 10, rib)) + cut(p(`M0 ${-h - 10}C-20 ${-h - 62} -66 ${-h - 52} -46 ${-h - 20}C-36 ${-h - 8} -14 ${-h - 8} 0 ${-h - 10}C20 ${-h - 62} 66 ${-h - 52} 46 ${-h - 20}C36 ${-h - 8} 14 ${-h - 8} 0 ${-h - 10}Z`, rib) + c(0, -h - 13, 10, rib), 3))
const flower = (x, y, s, petal, heartC, k = 6) => at(x, y, s, rnd(0, 60), cut(range(k, i => `<ellipse cx="0" cy="-27" rx="15" ry="25" fill="${petal}" transform="rotate(${(360 / k) * i})"/>`) + c(0, 0, 14, heartC), 3))
const tulip = (x, y, s, col) => at(x, y, s, 0, cut(p('M-26 -34C-30 4 -16 16 0 16C16 16 30 4 26 -34L12 -16L0 -40L-12 -16Z', col), 3))
const leafStem = (x, y, h, lean, col) => line(`M${x} ${y}Q${x + lean * 0.2} ${y - h * 0.6} ${x + lean} ${y - h}`, col, 9) +
  [0.35, 0.58].map((t, i) => at(x + lean * t * 0.6, y - h * t, 1, i ? 48 : -48, `<ellipse cx="0" cy="-26" rx="12" ry="28" fill="${col}"/>`)).join('')
const rose = (x, y, s, [a, b, d]) => at(x, y, s, rnd(0, 90), cut(range(5, i => { const [px, py] = polar(0, 0, 24, (i * Math.PI * 2) / 5); return c(px, py, 25, a) })) +
  cut(range(4, i => { const [px, py] = polar(0, 0, 13, 0.5 + (i * Math.PI) / 2); return c(px, py, 17, b) }), 3) + cut(c(0, 0, 13, d), 3) + line('M-5 2C-6 -8 8 -8 7 1C6 7 0 7 0 3', a, 3))
const bunting = (y, sag, cols, k = 11) => {
  const f = t => y + sag * 4 * t * (1 - t)
  return line(`M-10 ${y}Q${W / 2} ${y + sag * 2} ${W + 10} ${y}`, '#fff', 4) + range(k, i => { const t = (i + 0.5) / k, x = t * W; return at(x, f(t), 1, (0.5 - t) * -((sag * 8) / W) * 57 * -1, cut(p('M-38 0H38L0 74Z', cols[i % cols.length]), 3)) })
}
const balloon = (x, y, s, col, len = 260) => line(`M${x} ${y + 84 * s}Q${x + 26} ${y + 84 * s + len / 2} ${x - 8} ${y + 84 * s + len}`, '#fff', 3.5, 'opacity=".85"') + at(x, y, s, 0, cut(`<ellipse cx="0" cy="0" rx="62" ry="76" fill="${col}"/>` + p('M-11 88L11 88L0 72Z', col)) + `<ellipse cx="-24" cy="-30" rx="11" ry="20" fill="#fff" opacity=".45" transform="rotate(24 -24 -30)"/>`)
const firework = (x, y, R, cols) => cut(range(16, i => { const a = (i * Math.PI) / 8; const [x1, y1] = polar(x, y, R * 0.28, a), [x2, y2] = polar(x, y, i % 2 ? R * 0.72 : R, a); return line(`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`, cols[i % cols.length], 11) }) + range(16, i => { const [px, py] = polar(x, y, R * (i % 2 ? 0.9 : 1.2), (i * Math.PI) / 8); return c(px, py, 8, cols[(i + 1) % cols.length]) }), 3)
const cap = (x, y, s, rot, col, dark, gold) => at(x, y, s, rot, cut(p('M-46 4V40Q0 66 46 40V4Z', dark) + p('M0 -40L100 0L0 40L-100 0Z', col)) + line('M0 0Q50 14 74 16V54', gold, 5) + c(0, 0, 6, gold) + p('M66 52H82L86 84H62Z', gold))
const scroll = (x, y, rot, ribbon) => at(x, y, 1, rot, cut(r(-70, -22, 140, 44, '#FFFDF4', 10) + `<ellipse cx="70" cy="0" rx="11" ry="22" fill="#EADFC2"/><ellipse cx="70" cy="0" rx="5" ry="11" fill="#CDBD93"/>`) + r(-12, -23, 24, 46, ribbon) + cut(p('M0 0L-22 44L-6 38L0 52L6 38L22 44Z', ribbon) + c(0, 0, 13, ribbon), 3))

// ── Occasions ───────────────────────────────────────────────────────────────
const round = (cx, cy, base, step, k, wob) => i => blob(Array.from({ length: k }, (_, j) => polar(cx, cy, (base + step * i) * (1 + (j % 2 ? wob : -wob)), (j / k) * Math.PI * 2 + i * 0.35)))

const SCENES = {
  christmas: {
    ink: '#04211F', pose: 'show',
    sky: () => tunnel(['#FBEFC9', '#A9D3C8', '#6FB0A6', '#3F8A84', '#23655F', '#164A47'], round(600, 400, 190, 105, 22, 0.035)) + cut(c(600, 330, 120, '#FFF9E6'), 2) + range(26, () => { const x = rnd(20, 1180), y = rnd(20, 620); return Math.hypot(x - 600, y - 330) < 210 ? '' : cut(p(star(x, y, rnd(9, 17), 4, 4), '#FFF3CF'), 3) }),
    back: () => { const g = ['#2F7D63', '#37906F', '#43A37E']; return cut(p(ground(690, 26, 2.2, 0.6), '#CFE7E3'), 2) + [[90, 700, 1.25], [235, 690, 1], [980, 690, 1.1], [1115, 705, 1.35]].map(([x, y, s]) => pine(x, y, s, g, '#F7FCFB')).join('') +
      // small chapel-like campus tower
      at(365, 700, 1, 0, cut(r(-52, -90, 104, 100, '#D9785B') + p('M-66 -88L0 -150L66 -88Z', '#F7FCFB') + r(-16, -40, 32, 50, '#7C2F2A', 14) + r(-40, -68, 18, 22, '#FFE08A') + r(22, -68, 18, 22, '#FFE08A'))) },
    mid: () => { const g = ['#17573F', '#1E6A4C', '#267D59']; return cut(p(ground(790, 22, 2.6, 2.4), '#E6F4F2'), 2) + [[60, 830, 1.9], [1140, 830, 2]].map(([x, y, s]) => pine(x, y, s, g, '#FFFFFF')).join('') + range(12, i => { const l = i < 6; const x = (l ? 60 : 1140) + rnd(-85, 85), y = 800 - rnd(0, 170); return cut(c(x, y, 11, ['#E8505B', '#F4C24F', '#FFF6DC'][i % 3]), 3) }) },
    front: () => cut(p(ground(905, 16, 3.1, 0.9), '#FFFFFF'), 2) + present(170, 940, 150, 120, '#D93A46', '#F6CF6B', -3) + present(305, 962, 100, 82, '#2F8C6A', '#FFF3D6', 4) + present(1035, 945, 170, 105, '#F1B93F', '#C92F3D', 3) + present(905, 966, 92, 90, '#FFF3D6', '#D93A46', -5) + cut(p(ground(972, 10, 4, 2), '#EAF5F4'), 1),
    // Santa hat perched on his cap
    prop: () => at(352, 74, 1, 10, cut(p('M-82 0C-70 -86 -8 -146 74 -118C112 -104 128 -66 122 -34C104 -20 92 0 78 0Z', '#D42F3E') + p('M-10 -124C30 -96 50 -60 52 0L78 0C92 0 104 -20 122 -34C128 -66 112 -104 74 -118C44 -128 14 -130 -10 -124Z', '#B32231')) + cut(blobRow(-98, 96, 2, 20, '#FFFFFF'), 3) + cut(c(124, -22, 25, '#FFFFFF'), 3)),
  },
  newyear: {
    ink: '#080F33', pose: 'cheer',
    sky: () => tunnel(['#FFE9A8', '#F2A9B4', '#A779C6', '#6157B4', '#3A4395', '#26306F'], i => star(600, 400, 260 + i * 125, 205 + i * 112, 18, i * 0.09)) + firework(210, 190, 108, ['#FFD970', '#FFF4CF', '#F58CA8']) + firework(985, 165, 122, ['#8FE3E0', '#FFF4CF', '#FFD970']) + firework(600, 120, 74, ['#F58CA8', '#FFD970', '#FFF4CF']),
    back: () => { const B = (x, w, h, col, win) => cut(r(x, 760 - h, w, h + 260, col, 4) + range(Math.floor(h / 40), j => range(Math.floor(w / 32), i => ((i * 7 + j * 5 + x) % 3 ? r(x + 14 + i * 30, 776 - h + j * 38, 13, 18, win, 2) : '')))); return B(20, 120, 250, '#4C54A8', '#FFE08A') + B(160, 90, 360, '#5A62B8', '#FFE9B0') + B(262, 120, 210, '#444B9C', '#FFE08A') + B(820, 110, 240, '#444B9C', '#FFE08A') + B(944, 100, 380, '#5A62B8', '#FFE9B0') + B(1060, 130, 270, '#4C54A8', '#FFE08A') },
    mid: () => {
      // campus clock tower a minute to midnight
      const B = (x, w, h, col) => cut(r(x, 830 - h, w, h + 200, col, 4) + range(Math.floor(h / 44), j => range(Math.floor(w / 36), i => ((i * 3 + j * 7 + x) % 4 ? r(x + 14 + i * 34, 850 - h + j * 42, 15, 21, '#FFD970', 2) : ''))))
      return B(-10, 150, 190, '#2E3784') + B(150, 90, 120, '#353F92') + B(960, 100, 130, '#353F92') + B(1066, 150, 220, '#2E3784') },
    front: () => cut(p(ground(925, 8, 2, 1), '#1E2763'), 2) + range(9, i => { const x = [70, 170, 265, 350, 860, 940, 1030, 1110, 1165][i]; return i % 2 ? cut(p(star(x, 945, 42, 18, 5), ['#FFD970', '#F58CA8'][i % 4 === 1 ? 0 : 1]), 1) : cut(c(x, 950, 34, ['#8FE3E0', '#F58CA8', '#FFD970'][i % 3]) + p(star(x, 950, 18, 8, 5), '#1E2763'), 1) }) + cut(p(ground(985, 5, 3, 0), '#2A3478'), 1),
    prop: () => at(360, 64, 1, -4, cut(p('M-92 0L-108 -92L-58 -48L-32 -112L0 -54L32 -112L58 -48L108 -92L92 0Z', '#F6C64B') + p('M-92 0L-94 -14H94L92 0Z', '#D99A22')) + [[-108, -92], [-32, -112], [32, -112], [108, -92]].map(([x, y]) => cut(c(x, y, 11, '#F58CA8'), 3)).join('')),
  },
  valentines: {
    ink: '#5A0A22', pose: 'wink',
    sky: () => tunnel(['#FFF3EC', '#FFD3D0', '#FBAEB2', '#F2828F', '#E25A70', '#C93A58'], i => heart(600, 430, 235 + i * 118)) + cut(line('M600 -10V92', '#FFF3EC', 4) + p(heart(600, 130, 40), '#FFF3EC'), 3) + [[150, 210, 34], [1040, 170, 30], [250, 70, 24], [945, 50, 26]].map(([x, y, s]) => cut(line(`M${x} -10V${y - s * 0.4}`, '#FFF3EC', 3) + p(heart(x, y, s), '#FFF3EC'), 3)).join(''),
    back: () => cut(p(ground(740, 20, 2, 1), '#F7B4B8'), 2) + range(9, i => { const x = [40, 130, 225, 320, 415, 800, 900, 1010, 1130][i], y = 700 + (i % 3) * 22; return cut(leafStem(x, 860, 860 - y, 0, '#5E9C76'), 3) + tulip(x, y, 1.35, ['#FFF3EC', '#E9566F', '#FBC3C3'][i % 3]) }),
    mid: () => cut(p(ground(815, 18, 2.6, 2), '#EE8593'), 2) + range(8, i => { const x = [55, 160, 262, 355, 850, 945, 1045, 1150][i], y = 780 + (i % 2) * 40; return cut(leafStem(x, 960, 960 - y, 0, '#3F7F5E'), 3) + rose(x, y, 1.35, i % 2 ? ['#D93A56', '#EE6478', '#B71F42'] : ['#FFE3E0', '#FFC6C6', '#F29AA3']) }),
    front: () => cut(p(ground(920, 14, 3, 0.4), '#FFE6E2'), 2) + range(12, i => { const x = 40 + i * 102; return Math.abs(x - 600) < 170 ? '' : cut(p(heart(x, 940 + (i % 2) * 14, 34), ['#C4264A', '#F08A99', '#FFFFFF'][i % 3]), 1) }) +
      // the letter he brought
      at(905, 935, 1, 7, cut(r(-82, -58, 164, 112, '#FFFFFF', 6) + p('M-82 -54L0 16L82 -54', '#FFE9E6')) + line('M-80 -54L0 16L80 -54', '#F2A9AF', 4) + cut(p(heart(0, 10, 21), '#C4264A'), 3)) + cut(p(ground(985, 6, 4, 1), '#FBD0CF'), 1),
    prop: () => at(552, 215, 1, 16, cut(p(heart(0, 0, 50), '#D42F4F')) + line('M-26 -22C-22 -34 -12 -34 -8 -30', '#fff', 6, 'opacity=".7"')),
  },
  birthday: {
    ink: '#123A5C', pose: 'cheer',
    sky: () => tunnel(['#FFF6DA', '#FFE39A', '#FFCB66', '#7CCBE8', '#46AEDB', '#2A93C8'], i => { const R = 250 + i * 118, k = 18; let d = ''; for (let j = 0; j < k; j++) { const [x, y] = polar(600, 420, R, (j / k) * Math.PI * 2), [x2, y2] = polar(600, 420, R, ((j + 1) / k) * Math.PI * 2); d += `${j ? '' : `M${n(x)} ${n(y)}`}A${n(R * 0.18)} ${n(R * 0.18)} 0 0 1 ${n(x2)} ${n(y2)}` } return d + 'Z' }) + bunting(26, 46, ['#F0553A', '#FFFFFF', '#FFC83D', '#2F9C76', '#F58CB4']),
    back: () => balloon(150, 330, 1.25, '#F0553A') + balloon(275, 250, 1.05, '#FFFFFF') + balloon(60, 480, 1, '#FFC83D') + balloon(1050, 310, 1.3, '#F58CB4') + balloon(930, 230, 1, '#2F9C76') + balloon(1140, 480, 1.05, '#FFFFFF') + cut(p(ground(800, 14, 2, 1), '#BFE6F2'), 2),
    mid: () => cut(p(ground(860, 12, 2.5, 2), '#F7FCFD'), 2) + present(95, 905, 150, 130, '#7A62C9', '#FFE39A', -2) + present(1105, 905, 160, 140, '#2F9C76', '#FFF6DA', 2),
    front: () => {
      const tier = (x, y, w, h, col, ice) => cut(r(x - w / 2, y - h, w, h, col, 10) + `<path d="M${x - w / 2} ${y - h + 10}q0 -10 10 -10h${w - 20}q10 0 10 10v18${range(6, () => `q${-w / 24} 26 ${-w / 12} 0q${-w / 24} -14 ${-w / 12} 0`)}z" fill="${ice}"/>`)
      return cut(p(ground(930, 8, 3, 0), '#FFE39A'), 2) + cut(`<ellipse cx="265" cy="962" rx="165" ry="20" fill="#fff"/>`) + tier(265, 958, 260, 92, '#F9B9CF', '#FFFFFF') + tier(265, 868, 180, 78, '#F58CB4', '#FFF6DA') + range(3, i => cut(r(215 + i * 43, 745, 14, 52, ['#46AEDB', '#FFC83D', '#2F9C76'][i], 4) + r(215 + i * 43, 758, 14, 7, '#fff') + r(215 + i * 43, 777, 14, 7, '#fff'), 3)) + present(935, 965, 130, 104, '#F0553A', '#FFFFFF', 4) + range(16, i => { const x = rnd(420, 1190), y = rnd(955, 992); return at(x, y, 1, rnd(0, 90), cut(r(-9, -4, 18, 8, ['#F0553A', '#46AEDB', '#2F9C76', '#F58CB4'][i % 4], 2), 3)) }) },
    prop: () => at(358, 62, 1, -9, cut(p('M-66 8L0 -152L66 8Q0 30 -66 8Z', '#F0553A') + p('M-47 -38L-27 -87L43 -45L56 -14Z', '#FFC83D') + p('M-16 -113L0 -152L22 -98Z', '#FFFFFF')) + cut(p(star(0, -154, 34, 15, 8), '#FFC83D'), 3)),
  },
  graduation: {
    ink: '#3B2A0A', pose: 'calm',
    sky: () => tunnel(['#FFFDF4', '#F8EBC6', '#EFD798', '#E1BD67', '#CB9F40', '#AE8129'], i => { const w = 250 + i * 98, top = 330 - i * 92; return `M${600 - w} ${H + 80}V${top + w * 0.72}C${600 - w} ${top - w * 0.12} ${600 - w * 0.5} ${top - w * 0.3} 600 ${top - w * 0.34}C${600 + w * 0.5} ${top - w * 0.3} ${600 + w} ${top - w * 0.12} ${600 + w} ${top + w * 0.72}V${H + 80}Z` }) + cap(190, 190, 1, -22, '#2D3E73', '#1F2C57', '#FFE9A8') + cap(1010, 160, 1.1, 18, '#2D3E73', '#1F2C57', '#FFE9A8') + cap(355, 88, 0.72, 14, '#3C5190', '#26356A', '#FFE9A8') + cap(850, 74, 0.7, -16, '#3C5190', '#26356A', '#FFE9A8'),
    back: () => cut(r(330, 560, 540, 300, '#FFFDF4') + p('M300 566L600 430L900 566Z', '#F3E3B8') + r(300, 556, 600, 26, '#FFFDF4') + range(6, i => r(362 + i * 87, 590, 34, 250, '#EAD9AC', 4)) + c(600, 510, 26, '#C6993C')) + cut(p(ground(800, 14, 2, 1), '#A9C08A'), 2) + [70, 175, 1025, 1130].map((x, i) => cut(r(x - 9, 720, 18, 110, '#8B6236') + c(x, 680 - (i % 2) * 18, 66, i % 2 ? '#7FA167' : '#92B278'))).join(''),
    mid: () => cut(p(ground(860, 10, 2.5, 2), '#C5D6A2'), 2) + [[95, 1], [1105, -1]].map(([x, f]) => {
      // one laurel branch each side, curving in towards him
      const at2 = t => [x - f * 60 * Math.sin(t * 2.4), 900 - t * 430]
      const leaf = (t, side) => { const [lx, ly] = at2(t); return at(lx, ly, 1 - t * 0.35, side * 48 + f * 22 * (t - 0.4), cut('<path d="M0 0C-24 -24 -20 -62 0 -84C20 -62 24 -24 0 0Z" fill="' + (side > 0 ? '#DDB55A' : '#C6993C') + '"/>', 3)) }
      return line(`M${range(12, i => at2(i / 11).map(n).join(' ') + (i < 11 ? 'L' : ''))}`, '#A67C28', 7) + range(8, i => leaf(i / 8, -1) + leaf(i / 8 + 0.05, 1)) + leaf(1, 0)
    }).join(''),
    front: () => cut(p(ground(930, 8, 3, 0), '#FFFDF4'), 2) + at(215, 960, 1, 0, cut(r(-115, -44, 230, 44, '#2D3E73', 6) + r(-100, -36, 205, 28, '#FFFDF4')) + cut(r(-100, -84, 200, 40, '#A4423A', 6) + r(-86, -77, 180, 26, '#FFFDF4')) + cut(r(-108, -122, 212, 38, '#4F7F5E', 6) + r(-94, -115, 192, 24, '#FFFDF4'))) + scroll(215, 814, -6, '#A4423A') + scroll(960, 940, 9, '#2D3E73') + cut(p(ground(985, 5, 4, 0), '#F3E3B8'), 1),
    prop: () => cap(360, 34, 1.4, 5, '#2D3E73', '#1F2C57', '#F2C24E'),
  },
  justbecause: {
    ink: '#0F3521', pose: 'wave',
    sky: () => tunnel(['#FFFBE4', '#F6F0B4', '#CFE5A0', '#9BCB8B', '#66AE7B', '#3F8E67'], round(600, 420, 230, 112, 14, 0.06)) + cut(c(600, 300, 92, '#FFD766'), 2) + cut(range(12, i => at(600, 300, 1, i * 30, p('M-12 -112L12 -112L0 -146Z', '#FFD766'))), 3) + [[170, 190, 1], [980, 150, 1.15]].map(([x, y, s]) => at(x, y, s, 0, cut(c(-44, 8, 34, '#fff') + c(0, -10, 46, '#fff') + c(48, 8, 36, '#fff') + r(-78, 6, 162, 38, '#fff', 19)))).join(''),
    back: () => cut(p(ground(700, 34, 2, 0.4), '#8CC583'), 2) + cut(p(ground(765, 26, 2.4, 2.6), '#6FB374'), 2) + range(10, i => { const x = [40, 120, 210, 300, 390, 810, 900, 1000, 1085, 1165][i], y = 650 + (i % 3) * 30; return cut(leafStem(x, 860, 860 - y, 0, '#4B9560'), 3) + flower(x, y, 1.1, ['#FFFFFF', '#FFD766', '#F79FB2'][i % 3], i % 3 === 1 ? '#C9762E' : '#FFC23D') }),
    mid: () => cut(p(ground(840, 20, 2.8, 1), '#4E9C66'), 2) + range(8, i => { const x = [50, 150, 250, 345, 865, 960, 1055, 1155][i], y = 760 + (i % 2) * 52; return cut(leafStem(x, 960, 960 - y, 0, '#2C7550'), 3) + (i % 3 === 1 ? tulip(x, y, 1.7, '#F0705A') : flower(x, y, 1.6, ['#F79FB2', '#fff', '#8FB7EE'][i % 3], '#FFC23D', 7)) }),
    front: () => cut(p(ground(930, 14, 3.4, 0), '#2F7F56'), 2) + range(46, i => { const x = i * 27 + rnd(-8, 8), h = rnd(30, 72); return cut(p(`M${n(x - 9)} 1000Q${n(x)} ${n(960 - h * 0.6)} ${n(x + rnd(-16, 16))} ${n(950 - h)}Q${n(x + 9)} ${n(960 - h * 0.5)} ${n(x + 11)} 1000Z`, i % 2 ? '#276F4A' : '#3A8F62'), 3) }) + range(8, i => { const x = [70, 180, 285, 380, 850, 930, 1040, 1140][i]; return flower(x, 945 + (i % 2) * 18, 0.85, ['#FFD766', '#fff', '#F79FB2'][i % 3], '#C9762E') }),
    prop: () => at(545, 205, 1, 0, range(7, i => `<g transform="rotate(${i * 51.4})">${cut('<ellipse cx="0" cy="-38" rx="20" ry="32" fill="#FFFFFF"/>', 3)}</g>`) + cut(c(0, 0, 21, '#FFC23D'), 3)),
  },
}
function blobRow(x1, x2, y, rad, col) { const k = 7; return range(k, i => c(x1 + ((x2 - x1) * i) / (k - 1), y + Math.sin(i * 2) * 3, rad + (i % 2) * 3, col)) + r(x1, y - rad * 0.8, x2 - x1, rad * 1.6, col) }

/** Dormo as a die-cut sticker: his render, a cream paper rim, his prop, one shadow. */
async function dormo(s) {
  const src = `public/landing/pose/${s.pose}.webp`, scale = 760 / 720, w = 760, h = Math.round(656 * scale), pad = 190
  const base = await sharp(src).resize(w, h).extend({ top: pad, bottom: 40, left: 40, right: 40, background: '#0000' }).png().toBuffer()
  const m = await sharp(base).metadata()
  const prop = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}"><defs>${shadow('s1', 5, 5, 0.32, s.ink)}${shadow('s2', 12, 12, 0.36, s.ink)}${shadow('s3', 3, 2, 0.3, s.ink)}</defs><g transform="translate(40 ${pad}) scale(${scale})">${s.prop()}</g></svg>`)).png().toBuffer()
  const whole = await sharp(base).composite([{ input: prop }]).png().toBuffer()
  const grow = await sharp(whole).extractChannel('alpha').threshold(150).blur(7).threshold(24).blur(1).toColourspace('b-w').raw().toBuffer()
  const rim = await sharp({ create: { width: m.width, height: m.height, channels: 3, background: '#FFFCF2' } }).joinChannel(grow, { raw: { width: m.width, height: m.height, channels: 1 } }).png().toBuffer()
  const sticker = await sharp(rim).composite([{ input: whole }]).png().toBuffer()
  const href = `data:image/png;base64,${sticker.toString('base64')}`
  // feet on the front sheet
  return `<g filter="url(#s2)"><image href="${href}" x="${600 - m.width / 2}" y="${962 - (m.height - 40 - 22 * scale)}" width="${m.width}" height="${m.height}"/></g>`
}

const only = process.argv.slice(2)
for (const [id, s] of Object.entries(SCENES)) {
  if (only.length && !only.includes(id)) continue
  const render = body => sharp(Buffer.from(doc(body, s.ink)), { unlimited: true })
  for (const layer of ['sky', 'back', 'mid', 'front']) {
    seed = 7 + layer.length * 31
    let img = render(s[layer]())
    if (layer === 'sky') {
      const grain = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${GRAIN}<rect width="100%" height="100%" filter="url(#g)" opacity=".22"/></svg>`)).png().toBuffer()
      img = sharp(await img.png().toBuffer()).composite([{ input: grain, blend: 'soft-light' }]).removeAlpha()
    }
    await img.webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/${id}-${layer}.webp`)
  }
  await render(await dormo(s)).webp({ quality: 86, alphaQuality: 92, effort: 6 }).toFile(`${OUT}/${id}-dormo-paws.webp`)
  // One flat picture for email, where stacked sheets are not possible.
  mkdirSync('public/gifts/email', { recursive: true })
  const flat = await sharp(`${OUT}/${id}-sky.webp`).composite(['back', 'mid', 'dormo-paws', 'front'].map(l => ({ input: `${OUT}/${id}-${l}.webp` }))).png().toBuffer()
  await sharp(flat).extract({ left: 0, top: 130, width: W, height: H - 130 }).resize(1040).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/gifts/email/${id}.jpg`)
  console.log(id)
}
