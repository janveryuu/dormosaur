import QRCode from 'qrcode'

/** QR code as an SVG with soft modules and rounded corners, in the card's own ink. Quiet zone included. */
export function qrSvg(text: string, ink: string, paper: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'Q' })
  const n = modules.size, quiet = 4, size = n + quiet * 2
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && !!modules.get(y, x)
  const inFinder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
  let d = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!on(x, y) || inFinder(x, y)) continue
    // Merge runs sideways so there are no hairline gaps for a camera to trip on.
    let end = x
    while (on(end + 1, y) && !inFinder(end + 1, y)) end++
    d += `<rect x="${x + quiet}" y="${y + quiet + 0.02}" width="${end - x + 1}" height=".96" rx=".42"/>`
    x = end
  }
  const eye = (x: number, y: number) => `<rect x="${x + quiet + 0.5}" y="${y + quiet + 0.5}" width="6" height="6" rx="1.7" fill="none" stroke="${ink}" stroke-width="1"/><rect x="${x + quiet + 2}" y="${y + quiet + 2}" width="3" height="3" rx=".9"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size * 16}" height="${size * 16}"><rect width="${size}" height="${size}" rx="2.4" fill="${paper}"/><g fill="${ink}">${d}${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}</g></svg>`
}
