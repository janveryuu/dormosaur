import { Berkshire_Swash, Cherry_Swash, IM_Fell_Double_Pica, Limelight, Mynerve, Petit_Formal_Script, Shrikhand } from 'next/font/google'
import type { OccasionId } from '@/lib/gifts/occasions'

// Each occasion has its own display face. preload is off so a visitor downloads only the one their card uses.
const christmas = Berkshire_Swash({ weight: '400', subsets: ['latin'], preload: false, display: 'swap', variable: '--gift-display' })
const newyear = Limelight({ weight: '400', subsets: ['latin'], preload: false, display: 'swap', variable: '--gift-display' })
const valentines = Petit_Formal_Script({ weight: '400', subsets: ['latin'], preload: false, display: 'swap', variable: '--gift-display' })
const birthday = Shrikhand({ weight: '400', subsets: ['latin'], preload: false, display: 'swap', variable: '--gift-display' })
const graduation = IM_Fell_Double_Pica({ weight: '400', subsets: ['latin'], preload: false, display: 'swap', variable: '--gift-display' })
const justbecause = Cherry_Swash({ weight: '700', subsets: ['latin'], preload: false, display: 'swap', variable: '--gift-display' })
const hand = Mynerve({ weight: '400', subsets: ['latin'], preload: false, display: 'swap', variable: '--gift-hand' })

const DISPLAY: Record<OccasionId, string> = {
  christmas: christmas.variable, newyear: newyear.variable, valentines: valentines.variable,
  birthday: birthday.variable, graduation: graduation.variable, justbecause: justbecause.variable,
}
export const giftFonts = (id: OccasionId) => `${DISPLAY[id]} ${hand.variable}`
