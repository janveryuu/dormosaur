/** Browsers can't snapshot a React view, so the web app draws the same poster on a canvas. */
export async function drawPoster(words: string): Promise<Blob> {
  const { Asset } = await import('expo-asset')
  const load = async (id: number) => {
    const img = document.createElement('img')
    img.src = Asset.fromModule(id).uri
    await img.decode()
    return img
  }
  const [cape, dormo] = await Promise.all([load(require('@/assets/event/cape.png')), load(require('@/assets/event/doom-royal.png')), document.fonts.load('40px Jacquard24')])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const g = canvas.getContext('2d')!
  g.fillStyle = '#F3E9C9'
  g.fillRect(0, 0, 1080, 1350)
  g.strokeStyle = '#A67522'
  g.lineWidth = 9
  g.strokeRect(32, 32, 1016, 1286)
  g.imageSmoothingEnabled = false
  g.drawImage(cape, 0, 0, 1080, 230)
  g.drawImage(dormo, -30, 750, 560, 560)
  const size = words.length > 62 ? 84 : words.length > 40 ? 98 : 114
  g.font = `${size}px Jacquard24`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#0E1C15'
  const lines = ['']
  for (const w of words.split(/\s+/)) {
    const next = (lines.at(-1) + ' ' + w).trim()
    if (g.measureText(next).width > 900 && lines.at(-1)) lines.push(w)
    else lines[lines.length - 1] = next
  }
  lines.forEach((l, i) => g.fillText(l, 540, 525 + (i - (lines.length - 1) / 2) * size * 0.98))
  g.textAlign = 'right'
  g.fillStyle = '#4A3A12'
  g.font = '36px system-ui, sans-serif'
  g.fillText('By order of', 1000, 1075)
  g.font = '700 36px system-ui, sans-serif'
  g.fillText('dormosaur.xyz', 1000, 1225)
  g.fillStyle = '#1B5637'
  g.font = '92px Jacquard24'
  g.fillText('Doomosaur', 1000, 1150)
  return new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('Your browser couldn’t make the image.'))), 'image/png'))
}
