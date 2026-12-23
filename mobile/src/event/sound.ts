import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio'

const FILES = {
  clang: require('@/assets/event/sfx/clang.mp3'),
  launch: require('@/assets/event/sfx/launch.mp3'),
  thud: require('@/assets/event/sfx/thud.mp3'),
  bell: require('@/assets/event/sfx/bell.mp3'),
  win: require('@/assets/event/sfx/win.mp3'),
  blast: require('@/assets/event/sfx/blast.mp3'),
  thunder: require('@/assets/event/sfx/thunder.mp3'),
  portal: require('@/assets/event/sfx/portal.mp3'),
  incursion: require('@/assets/event/sfx/incursion.mp3'),
  glass: require('@/assets/event/sfx/glass.mp3'),
  wood: require('@/assets/event/sfx/wood.mp3'),
  stone: require('@/assets/event/sfx/stone.mp3'),
  shatter: require('@/assets/event/sfx/shatter.mp3'),
}
export type Sound = keyof typeof FILES

const players: Partial<Record<Sound, AudioPlayer>> = {}
const last: Partial<Record<Sound, number>> = {}
let muted = false
let mode = false
export const muteSounds = (off: boolean) => { muted = off }

/** Loads ahead of time so the first hit is not late. Sounds are a bonus: any failure stays silent. */
export function readySounds(names = Object.keys(FILES) as Sound[]) {
  try {
    // Respect the ring switch and never stop the student's music.
    if (!mode) { mode = true; setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {}) }
    for (const n of names) players[n] ??= createAudioPlayer(FILES[n])
  } catch { /* no audio on this device */ }
}
export function play(name: Sound, volume = 1) {
  const now = Date.now()
  if (muted || now - (last[name] ?? 0) < 70) return
  last[name] = now
  try {
    readySounds([name])
    const p = players[name]!
    p.volume = Math.max(0, Math.min(1, volume))
    p.seekTo(0).catch(() => {})
    p.play()
  } catch { /* no audio on this device */ }
}
