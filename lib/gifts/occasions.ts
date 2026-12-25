/** Gift card occasions: the look and the words for each. Shared by the admin page, the gift page, images and email. */

export const OCCASION_IDS = ['christmas', 'newyear', 'valentines', 'birthday', 'graduation', 'justbecause'] as const
export type OccasionId = (typeof OCCASION_IDS)[number]
export type GiftPlan = 'monthly' | 'semester' | 'lifetime'

export type Occasion = {
  id: OccasionId
  label: string
  /** Big line on the opened card. */
  greeting: string
  /** Prefilled message; the admin can rewrite it. */
  message: string
  table: string      // surface the envelope rests on
  tableDeep: string
  onTable: string    // text on that surface
  envelope: string
  envelopeDeep: string
  onEnvelope: string
  seal: string
  sealDeep: string
  card: string
  ink: string        // text on the card
  soft: string       // quieter text on the card
  accent: string     // buttons
  onAccent: string
  confetti: string[]
}

export const OCCASIONS: Record<OccasionId, Occasion> = {
  christmas: {
    id: 'christmas', label: 'Christmas', greeting: 'Merry Christmas',
    message: 'Wishing you a warm, restful break. Here’s something to make next semester a little lighter.',
    table: '#1D5A55', tableDeep: '#113F3C', onTable: '#FFF6DC', envelope: '#C42F3C', envelopeDeep: '#A02230', onEnvelope: '#FFF6E2',
    seal: '#E2B04A', sealDeep: '#A8752A', card: '#FFFDF6', ink: '#4A1219', soft: '#7B4A4B', accent: '#B42633', onAccent: '#FFFFFF',
    confetti: ['#FFFFFF', '#F4C24F', '#E8505B', '#7FC4A4'],
  },
  newyear: {
    id: 'newyear', label: 'New Year', greeting: 'Happy New Year',
    message: 'New year, fresh planner, zero missed classes. Let’s make this one your best yet.',
    table: '#2B3479', tableDeep: '#1A2158', onTable: '#FFF1C9', envelope: '#F3D27A', envelopeDeep: '#DDB552', onEnvelope: '#232C6B',
    seal: '#C9476B', sealDeep: '#8E2A49', card: '#FBFAFF', ink: '#1F2760', soft: '#565D90', accent: '#3A4395', onAccent: '#FFFFFF',
    confetti: ['#FFD970', '#F58CA8', '#8FE3E0', '#FFFFFF'],
  },
  valentines: {
    id: 'valentines', label: 'Valentine’s', greeting: 'Happy Valentine’s',
    message: 'A little something because you deserve looking after too.',
    table: '#F4B9BE', tableDeep: '#E99AA4', onTable: '#64102B', envelope: '#FFF1EE', envelopeDeep: '#F9D8D6', onEnvelope: '#7A1433',
    seal: '#C4264A', sealDeep: '#86122F', card: '#FFFAF9', ink: '#64102B', soft: '#8C4A5C', accent: '#BE2347', onAccent: '#FFFFFF',
    confetti: ['#D93A56', '#F28A99', '#FFD3D0', '#FFFFFF'],
  },
  birthday: {
    id: 'birthday', label: 'Birthday', greeting: 'Happy Birthday',
    message: 'Another year older, another semester conquered. Eat the cake first, then open the app.',
    table: '#FFCF5C', tableDeep: '#F7B93A', onTable: '#173F63', envelope: '#1F78A8', envelopeDeep: '#176089', onEnvelope: '#FFFFFF',
    seal: '#F0553A', sealDeep: '#B53319', card: '#FFFEFA', ink: '#173F63', soft: '#4F6D86', accent: '#D2432A', onAccent: '#FFFFFF',
    confetti: ['#F0553A', '#46AEDB', '#FFC83D', '#2F9C76', '#F58CB4'],
  },
  graduation: {
    id: 'graduation', label: 'Graduation', greeting: 'Congratulations',
    message: 'You did the work, and it shows. So proud of you.',
    table: '#D9B666', tableDeep: '#C39A44', onTable: '#2A2350', envelope: '#FFFBEF', envelopeDeep: '#EFE3C2', onEnvelope: '#26356A',
    seal: '#2D3E73', sealDeep: '#17224A', card: '#FFFEF8', ink: '#232F5E', soft: '#5C6283', accent: '#2D3E73', onAccent: '#FFFFFF',
    confetti: ['#2D3E73', '#E1BD67', '#FFFFFF', '#A4423A'],
  },
  justbecause: {
    id: 'justbecause', label: 'Just because', greeting: 'Just because',
    message: 'No special reason. You came to mind, and I hope this makes your week easier.',
    table: '#A9D69A', tableDeep: '#8CC583', onTable: '#143F2B', envelope: '#2F7356', envelopeDeep: '#225A42', onEnvelope: '#FFFBE4',
    seal: '#F2C445', sealDeep: '#B98717', card: '#FEFFF8', ink: '#164431', soft: '#4C6F5D', accent: '#256547', onAccent: '#FFFFFF',
    confetti: ['#FFD766', '#F79FB2', '#FFFFFF', '#8FB7EE'],
  },
}

export const GIFT_PLANS: Record<GiftPlan, { label: string; title: string; length: string }> = {
  monthly: { label: 'Monthly', title: 'One month of Dormosaur Pro', length: '30 days' },
  semester: { label: 'Semester', title: 'One semester of Dormosaur Pro', length: '183 days' },
  lifetime: { label: 'Lifetime', title: 'Dormosaur Pro, for life', length: 'Yours forever' },
}

export const isOccasion = (v: unknown): v is OccasionId => typeof v === 'string' && (OCCASION_IDS as readonly string[]).includes(v)
export const isGiftPlan = (v: unknown): v is GiftPlan => typeof v === 'string' && Object.hasOwn(GIFT_PLANS, v)

export const GIFT_TOKEN = /^[A-Za-z0-9_-]{22}$/
export const LIMITS = { name: 40, message: 400, bulk: 100 } as const

export type GiftState = 'unclaimed' | 'claimed' | 'expired' | 'cancelled'
export function giftState(g: { claimed_at: string | null; cancelled_at: string | null; expires_at: string | null }, now = Date.now()): GiftState {
  if (g.claimed_at) return 'claimed'
  if (g.cancelled_at) return 'cancelled'
  return g.expires_at && Date.parse(g.expires_at) <= now ? 'expired' : 'unclaimed'
}

/** One "Name" or "Name, email" per line. Names may hold apostrophes, accents and spaces. */
export function parseRecipients(text: string): { name: string; email: string }[] {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
    const cut = l.lastIndexOf(',')
    const tail = cut < 0 ? '' : l.slice(cut + 1).trim()
    return tail.includes('@') ? { name: l.slice(0, cut).trim(), email: tail.toLowerCase() } : { name: l, email: '' }
  })
}

const DATE = { timeZone: 'Asia/Manila', year: 'numeric', month: 'long', day: 'numeric' } as const
export const giftDate = (iso: string) => new Intl.DateTimeFormat('en-US', DATE).format(new Date(iso))
