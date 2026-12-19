import { Platform } from 'react-native'
import { registerWebPush, unregisterWebPush } from './api'

/**
 * Web Push for the browser build (app.dormosaur.xyz).
 * The server already sends class and deadline reminders to web subscriptions;
 * this file only connects the browser to it.
 * iPhone: push works only after the app is added to the Home Screen (iOS 16.4+).
 */
const VAPID_PUBLIC_KEY = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY ?? ''
const SENT_KEY = 'dormosaur.webpush.endpoint'

export const webPushSupported = () =>
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window &&
  Boolean(VAPID_PUBLIC_KEY)

/** iPhone/iPad Safari outside the Home Screen app: push is unavailable until installed. */
export const needsInstallForPush = () => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return ios && !isStandalone()
}

export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true)

function keyBytes(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, ch => ch.charCodeAt(0))
}

function deviceLabel() {
  const ua = navigator.userAgent
  const device = /iphone/i.test(ua) ? 'iPhone' : /ipad/i.test(ua) ? 'iPad' : /android/i.test(ua) ? 'Android' : /mac/i.test(ua) ? 'Mac' : /windows/i.test(ua) ? 'Windows' : 'Browser'
  return `${device} (web app)`
}

/** Asks for permission. Call only from a tap: Safari ignores requests without one. */
export async function requestWebPermission(): Promise<boolean> {
  if (!webPushSupported()) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  return (await Notification.requestPermission()) === 'granted'
}

/** Subscribes this browser and tells the server, only when the subscription is new. */
export async function syncWebPush(): Promise<void> {
  if (!webPushSupported() || Notification.permission !== 'granted') return
  const reg = await navigator.serviceWorker.ready
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }))
  const json = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } }
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return
  if (localStorage.getItem(SENT_KEY) === json.endpoint) return
  await registerWebPush({ endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth }, deviceLabel: deviceLabel() })
  localStorage.setItem(SENT_KEY, json.endpoint)
}

/** On sign-out: stop reminders for this browser so the next person doesn't get them. */
export async function removeWebPush(): Promise<void> {
  if (!webPushSupported()) return
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  localStorage.removeItem(SENT_KEY)
  if (!sub) return
  await unregisterWebPush(sub.endpoint).catch(() => {})
  await sub.unsubscribe().catch(() => {})
}
