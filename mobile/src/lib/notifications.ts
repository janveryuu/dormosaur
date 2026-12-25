import { dateKey, resolveDay, type Change } from './live'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { registerExpoPushToken, unregisterExpoPushToken } from './api'
import type { Alarm, ClassEntry } from './repo'
import { DAYS } from './repo'
import { dayOf, formatTime, minutesOf } from './time'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

const CHANNELS: Record<string, Notifications.NotificationChannelInput> = {
  classes: { name: 'Class alarms', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250] },
  deadlines: { name: 'Deadline reminders', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250] },
  pro: { name: 'Account & Pro updates', importance: Notifications.AndroidImportance.DEFAULT },
}

export async function ensurePermission() {
  if (Platform.OS === 'android') {
    // A channel that can't be made must not stop the permission prompt: Expo rings on its fallback channel instead.
    await Promise.allSettled(Object.entries(CHANNELS).map(([id, channel]) => Notifications.setNotificationChannelAsync(id, channel)))
  }
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return true
  const next = await Notifications.requestPermissionsAsync()
  return next.granted
}

/** Whether alarms can ring: allowed, still able to ask, or only fixable in the phone's settings. */
export async function alarmAccess(): Promise<'on' | 'ask' | 'blocked'> {
  const now = await Notifications.getPermissionsAsync()
  return now.granted ? 'on' : now.canAskAgain ? 'ask' : 'blocked'
}

/**
 * Keep ordinary weekly alerts recurring and expand edited classes for the next 35 days.
 * Local scheduling keeps alarms working offline and without a server round-trip.
 */
let queue = Promise.resolve()
export function syncAlarmNotifications(alarms: Alarm[], classes: ClassEntry[], changes: Change[] = []) {
  const job = queue.then(() => reconcile(alarms, classes, changes))
  queue = job.catch(() => {})
  return job
}
async function reconcile(alarms: Alarm[], classes: ClassEntry[], changes: Change[]) {
  if (Platform.OS === 'web') return
  const enabled = alarms.filter((a) => a.enabled)
  if(enabled.length && !(await ensurePermission()))throw new Error("Notification permission required")
  const scheduled = await Notifications.getAllScheduledNotificationsAsync()
  await Promise.all(
    scheduled
      .filter((notification) => notification.content.data?.alarmId)
      .map((notification) => Notifications.cancelScheduledNotificationAsync(notification.identifier)),
  )


  for (const alarm of enabled) {
    const cls = classes.find((c) => c.id === alarm.classId)
    if (
      cls &&
      changes.some(
        (x) => x.id === cls.id && (x.date >= dateKey(new Date()) || (x.movedTo ?? '') >= dateKey(new Date())),
      )
    ) {
      const now = new Date()
      for (let i = 0; i <= 35; i++) {
        const date = new Date(now)
        date.setDate(now.getDate() + i)
        const [entry] = resolveDay([cls], dayOf(date), dateKey(date), changes)
        if (!entry) continue
        date.setHours(0, minutesOf(entry.start) - alarm.lead, 0, 0)
        if (date <= now) continue
        await Notifications.scheduleNotificationAsync({
          content: {
            title: entry.subject,
            body: [formatTime(entry.start), entry.room].filter(Boolean).join(' · '),
            data: { alarmId: alarm.id, classId: cls.id },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'classes' },
        })
      }
      continue
    }
    const days = cls ? cls.days : DAYS.includes(alarm.day as never) ? [alarm.day] : []
    const start = cls?.start || alarm.time
    if (!start) continue
    const fireAt = minutesOf(start) - alarm.lead
    const dayShift = fireAt < 0 ? -1 : 0
    const minutes = (fireAt + 1440) % 1440

    for (const day of days) {
      const index = (DAYS.indexOf(day as never) + dayShift + 7) % 7
      await Notifications.scheduleNotificationAsync({
        content: {
          title: alarm.subject || cls?.subject || 'Class',
          body: `${formatTime(start)}${cls?.room ? ` · ${cls.room}` : ''}`,
          data: { alarmId: alarm.id, classId: alarm.classId },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          // Expo weekday: 1 = Sunday … 7 = Saturday. DAYS index: 0 = Monday.
          weekday: ((index + 1) % 7) + 1,
          hour: Math.floor(minutes / 60),
          minute: minutes % 60,
          channelId: 'classes',
        },
      })
    }
  }
}

const kitchenNotificationQueues = new Map<string, Promise<void>>()

export function updateKitchenNotification(identifier: string, title: string, step: number, endsAt: number) {
  if (Platform.OS === 'web') return
  const previous = kitchenNotificationQueues.get(identifier) ?? Promise.resolve()
  const ready = previous
    .then(async () => {
      await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => {})
      if (endsAt - Date.now() < 1000 || !(await Notifications.getPermissionsAsync()).granted) return
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('kitchen-timers', {
          name: 'Kitchen timers',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 150, 250],
        })
      }
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title,
          body: `Step ${step + 1} timer finished`,
          sound: 'default',
          data: { kitchenTimer: true },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(endsAt),
          channelId: 'kitchen-timers',
        },
      })
    })
    .catch(() => {})
  kitchenNotificationQueues.set(identifier, ready)
  void ready.then(() => {
    if (kitchenNotificationQueues.get(identifier) === ready) kitchenNotificationQueues.delete(identifier)
  })
}

/**
 * Registers for server push (deadline reminders from the Vercel cron).
 * Class alarms stay local; the server skips class reminders for Expo devices.
 * Needs FCM credentials uploaded to EAS for Android; failures are silent.
 */
export async function clearScheduledAlarms() {
  if (Platform.OS === 'web') return
  await queue
  const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => [])
  await Promise.all(
    scheduled
      .filter((notification) => notification.content.data?.alarmId)
      .map((notification) =>
        Notifications.cancelScheduledNotificationAsync(notification.identifier).catch(() => {}),
      ),
  )
}

export async function unregisterServerPush() {
  try {
    if (!Device.isDevice) return
    const current = await Notifications.getPermissionsAsync()
    if (!current.granted) return
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined
    if (!projectId) return
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId })
    if (token) await unregisterExpoPushToken(token)
  } catch (e) {
    console.warn('[push] unregistration skipped', (e as Error)?.message)
  }
}

export async function registerForServerPush() {
  try {
    if (!Device.isDevice || !(await ensurePermission())) return
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined
    if (!projectId) return
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId })
    await registerExpoPushToken(token, Device.modelName ?? 'Android')
  } catch (e) {
    console.warn('[push] registration skipped', (e as Error)?.message)
  }
}
