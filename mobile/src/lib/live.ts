export type Change = {
  id: string
  date: string
  movedTo?: string
  cancel?: boolean
  room?: string
  start?: string
  end?: string
}
export const dateKey = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
export function resolveDay<
  T extends { id: string; days: string[]; start: string; end: string; room: string },
>(classes: T[], day: string, date: string, changes: Change[]) {
  return classes
    .filter((c) => c.days.includes(day) || changes.some((x) => x.id === c.id && x.movedTo === date))
    .flatMap((c) => {
      const change = changes.find((x) => x.id === c.id && (x.date === date || x.movedTo === date))
      if (!change) return [c]
      if (change.cancel || (change.movedTo && change.movedTo !== date)) return []
      return [{ ...c, start: change.start ?? c.start, end: change.end ?? c.end, room: change.room ?? c.room }]
    })
    .sort((a, b) => a.start.localeCompare(b.start))
}
export function money(input: string) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(input.trim())) return 0
  return Math.round(Number(input) * 100)
}
export function allowance(balance: number, days: number) {
  return Math.max(0, Math.floor(balance / Math.max(1, days)))
}
export function overlaps(a: number, b: number, c: number, d: number) {
  return a < d && c < b
}

export function freeSlots(busy: [number, number][], from: number, to: number) {
  const result: number[] = []
  for (let t = Math.ceil(from / 1800000) * 1800000; t + 1800000 <= to; t += 1800000) {
    if (!busy.some(([a, b]) => overlaps(a, b, t, t + 1800000))) result.push(t)
  }
  return result
}
export function commonSlots(groups: number[][]) {
  return [...new Set(groups[0] ?? [])].filter((x) => groups.every((g) => g.includes(x))).sort((a, b) => a - b)
}

export type ChangeKind = 'cancel' | 'move' | 'room' | 'online'
/** What kind of change this is, for badges and icons. */
export function changeKind(x: Change, original?: { start: string; end: string; room: string }): ChangeKind {
  if (x.cancel) return 'cancel'
  if (x.room && /online/i.test(x.room) && x.room !== original?.room) return 'online'
  if ((x.movedTo && x.movedTo !== x.date) || (original && (x.start !== original.start || x.end !== original.end))) return 'move'
  return 'room'
}

