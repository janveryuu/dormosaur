// Browser build of notifications.ts (Metro picks this file for web).
// expo-notifications isn't imported here: on web it only logs warnings, and class
// and deadline reminders arrive as Web Push from the server instead of local alarms.
import type { Change } from './live'
import type { Alarm, ClassEntry } from './repo'
import { removeWebPush, requestWebPermission, syncWebPush } from './web-push'

/** Asks for permission, then subscribes this browser. Call it from a tap. */
export async function ensurePermission() {
  const granted = await requestWebPermission()
  if (granted) await syncWebPush().catch(() => {})
  return granted
}

/** Browsers answer this themselves; see AlarmNotice. */
export async function alarmAccess(): Promise<'on' | 'ask' | 'blocked'> {
  return 'on'
}

/** Alarms live on the server for web; nothing to schedule in the browser. */
export function syncAlarmNotifications(_alarms: Alarm[], _classes: ClassEntry[], _changes: Change[] = []) {
  return Promise.resolve()
}

export function updateKitchenNotification(_identifier: string, _title: string, _step: number, _endsAt: number) {}

export async function clearScheduledAlarms() {}

/** On sign-out: this browser stops getting the previous account's reminders. */
export async function unregisterServerPush() {
  await removeWebPush().catch(() => {})
}

/** On launch: re-syncs an existing grant only. Browsers block permission prompts without a tap. */
export async function registerForServerPush() {
  await syncWebPush().catch(() => {})
}
