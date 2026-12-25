import { dateKey, resolveDay, type Change } from './live'

// Kept free of ./repo, types included: the website's tests check this file without the mobile packages installed.
type AlarmLike = { classId: string; day: string; time: string; lead: number; enabled: boolean }
type ClassLike = { id: string; days: string[]; start: string; end: string; room: string }

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const minutesOf = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0) }

/** The clock time an alarm goes off, in minutes after midnight. Early classes can ring the night before. */
export const ringMinutes = (start: string, lead: number) => (minutesOf(start) - lead + 1440) % 1440

export type NextRing<A> = { alarm: A; at: Date; startsAt: Date }

/** The next alarm that will really go off: skips cancelled classes and follows moved ones, like the scheduled notifications do. */
export function nextRing<A extends AlarmLike>(alarms: A[], classes: ClassLike[], changes: Change[], now: Date): NextRing<A> | null {
  let best: NextRing<A> | null = null
  for (const alarm of alarms) {
    if (!alarm.enabled) continue
    const known = classes.find(c => c.id === alarm.classId)
    const entry: ClassLike = known ?? { id: alarm.classId, days: [alarm.day], start: alarm.time, end: alarm.time, room: '' }
    if (!entry.start) continue
    for (let offset = 0; offset <= 14; offset++) {
      const date = new Date(now)
      date.setDate(now.getDate() + offset)
      const [session] = resolveDay([entry], WEEK[date.getDay()], dateKey(date), changes)
      if (!session) continue
      const startsAt = new Date(date); startsAt.setHours(0, minutesOf(session.start), 0, 0)
      const at = new Date(startsAt.getTime() - alarm.lead * 60000)
      if (at <= now) continue
      if (!best || at < best.at) best = { alarm, at, startsAt }
      break
    }
  }
  return best
}
