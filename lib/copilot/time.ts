import type { ClassItem, DeadlineItem, StudentContext } from './types'

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export type Clock = { timeZone: string; date: string; day: string; minutes: number; time: string }
export type ClassOccurrence = { class: ClassItem; date: string; day: string; daysAhead: number }

export function validTimeZone(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 80) return undefined
  try { new Intl.DateTimeFormat('en-US', { timeZone: value }).format(); return value } catch { return undefined }
}

export function clockAt(now: Date, deviceZone: unknown, profileZone?: string): Clock {
  const timeZone = validTimeZone(deviceZone) ?? validTimeZone(profileZone) ?? 'UTC'
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now)
  const part = (type: string) => parts.find(p => p.type === type)!.value
  return { timeZone, date: `${part('year')}-${part('month')}-${part('day')}`, day: part('weekday'),
    minutes: Number(part('hour')) * 60 + Number(part('minute')), time: `${part('hour')}:${part('minute')}` }
}

export function timeMinutes(value?: string): number | null {
  if (!value) return null
  const m = value.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i)
  if (!m) return null
  let h = Number(m[1]); const minute = Number(m[2])
  if (minute > 59 || (m[3] ? h < 1 || h > 12 : h > 23)) return null
  if (m[3]) h = h % 12 + (m[3].toUpperCase() === 'PM' ? 12 : 0)
  return h * 60 + minute
}

export function displayTime(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(m / 60)
  return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

export function addDays(date: string, offset: number): string {
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + offset)
  return d.toISOString().slice(0, 10)
}

export function classesOn(classes: ClassItem[], day: string,date?:string): ClassItem[] {
  return classes.flatMap(c=>{
    const edit=date?c.changes?.find(x=>x.date===date||x.movedTo===date):undefined
    if(edit?.cancel||(edit?.movedTo&&edit.movedTo!==date))return []
    if(!c.days.some(d=>d.slice(0,3).toLowerCase()===day.toLowerCase())&&!(date&&edit?.movedTo===date))return []
    return [edit?{...c,start:edit.start??c.start,end:edit.end??c.end,room:edit.room??c.room}:c]
  })
    .sort((a, b) => (timeMinutes(a.start) ?? 1440) - (timeMinutes(b.start) ?? 1440))
}

export function nextClass(classes: ClassItem[], clock: Clock, fromTomorrow = false): ClassOccurrence | null {
  for (let offset = fromTomorrow ? 1 : 0; offset <= 14; offset++) {
    const day = DAYS[(DAYS.indexOf(clock.day) + offset) % 7]
    const found = classesOn(classes, day,addDays(clock.date,offset)).find(c => {
      const start = timeMinutes(c.start)
      return start !== null && (offset > 0 || start >= clock.minutes)
    })
    if (found) return { class: found, day, date: addDays(clock.date, offset), daysAhead: offset }
  }
  return null
}

export function pendingDeadlines(deadlines: DeadlineItem[], clock: Clock, thisWeek: boolean, examsOnly = false): DeadlineItem[] {
  // This week means through Sunday in the student's local calendar, not seven days from now.
  const sunday = addDays(clock.date, (7 - DAYS.indexOf(clock.day)) % 7)
  return deadlines.filter(d => !d.completed && (!examsOnly || d.type === 'exam' || d.type === 'quiz') &&
    (!thisWeek || (!!d.dueDate && d.dueDate >= clock.date && d.dueDate <= sunday)))
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || (a.dueTime ?? '').localeCompare(b.dueTime ?? ''))
}

export function wakeUp(context: StudentContext, occurrence: ClassOccurrence | null): string {
  if (!occurrence) return 'I need a recorded class day and start time to work out a wake-up time.'
  const cls = occurrence.class, start = timeMinutes(cls.start)!
  // Alarm.time is the class anchor in this repository. Actual alarm = anchor minus lead.
  const alarm = context.alarms.find(a => a.enabled && (
    (a.classId && a.classId === cls.id) || (a.code && a.code === cls.code)
  ))
  const label = cls.code ?? cls.subject ?? 'your class'
  if (alarm?.lead !== undefined) {
    const offset = Math.floor((start - alarm.lead) / 1440)
    const wakeDate = addDays(occurrence.date, offset)
    return `For ${label} at ${displayTime(start)} on ${occurrence.date}, your configured ${alarm.lead}-minute lead gives ${displayTime(start - alarm.lead)} on ${wakeDate} (${context.sources.alarms === 'local' ? 'local alarm' : 'recorded alarm'}). Allow extra time if preparation or travel takes longer. I haven't changed any alarms.`
  }
  return `${label} starts at ${displayTime(start)} on ${occurrence.date}. I don't have a matching enabled alarm lead or preparation/travel settings. Choose a lead that covers getting ready and reaching class; for example, a 60-minute lead would mean ${displayTime(start - 60)}${start < 60 ? ' the previous day' : ''}. That's a suggestion, and I haven't set an alarm.`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Wed, Nov 25" from an ISO date. */
export function friendlyDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`)
  return `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`
}

/**
 * Free windows (≥ 30 min) between 7 AM and 10 PM for today through Sunday, in
 * 12-hour text. Precomputed so the model never does clock math or lists sleep hours.
 */
export function freeTimeThisWeek(classes: ClassItem[], clock: Clock): { day: string; classes: number; free: string[] }[] {
  const DAY_START = 7 * 60, DAY_END = 22 * 60, MIN_GAP = 30
  const todayIndex = DAYS.indexOf(clock.day)
  const left = todayIndex === 0 ? 0 : 7 - todayIndex // days remaining until Sunday
  const out: { day: string; classes: number; free: string[] }[] = []
  for (let offset = 0; offset <= left; offset++) {
    const day = DAYS[(todayIndex + offset) % 7]
    const busy = classesOn(classes, day,addDays(clock.date,offset))
      .map(c => [timeMinutes(c.start), timeMinutes(c.end)] as const)
      .filter((r): r is readonly [number, number] => r[0] !== null && r[1] !== null && r[1] > r[0])
    let cursor = Math.max(DAY_START, offset === 0 ? Math.ceil(clock.minutes / 15) * 15 : DAY_START)
    const free: string[] = []
    for (const [s, e] of busy) {
      if (s - cursor >= MIN_GAP) free.push(`${displayTime(cursor)} – ${displayTime(Math.min(s, DAY_END))}`)
      cursor = Math.max(cursor, e)
    }
    if (DAY_END - cursor >= MIN_GAP) free.push(`${displayTime(cursor)} – ${displayTime(DAY_END)}`)
    out.push({ day: friendlyDate(addDays(clock.date, offset)), classes: busy.length, free })
  }
  return out
}
