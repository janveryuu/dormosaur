export type Change = {
  id: string
  date: string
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
    .filter((c) => c.days.includes(day))
    .flatMap((c) => {
      const change = changes.find((x) => x.id === c.id && x.date === date)
      if (!change) return [c]
      if (change.cancel) return []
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
