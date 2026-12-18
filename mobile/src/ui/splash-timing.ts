export type Launch = 'story' | 'quick' | 'direct'
export const SEEN = 'dormosaur.wake-intro.v1'

// A root URL is also supplied by browsers and Expo Go on ordinary launches.
export function launchMode(seen: boolean, url: string | null, notification: boolean): Launch {
  const target = url?.replace(/^https?:\/\/[^/]+|^exps?:\/\/[^/]+(?:\/--)?|^dormosaur:\/\//i, '').replace(/^\/+/, '')
  if (notification || target) return 'direct'
  return seen ? 'quick' : 'story'
}

export const STORY = { intro: 2700, reveal: 800 }
export const QUICK = { intro: 440, reveal: 440 }

// One clock samples all cels, including after a slow frame or a delayed handoff.
export function poseAt(ms: number, quick: boolean) {
  'worklet'
  if (quick) return ms < 110 ? 'sleep' : ms < 225 ? 'wake' : 'wave'
  if (ms < 730) return 'sleep'
  if (ms < 1070) return 'wake'
  if (ms < 1320) return 'tip'
  if (ms < 1740) return 'jump'
  if (ms < 1900) return 'tip'
  if (ms < 2110) return 'wave'
  if (ms < 2330) return 'wink'
  return 'wave'
}

// Conservative rectangle inside the bevels of the opening, centred on (0,0).
export function coverScale(width: number, height: number, unit: number) {
  return Math.max(width / 28, height / 48) / unit + 1
}
