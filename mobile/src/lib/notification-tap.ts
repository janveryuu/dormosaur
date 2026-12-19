// Whether the app was opened from a notification. Split from splash.tsx so the
// web build (notification-tap.web.ts) never imports expo-notifications.
export { addNotificationResponseReceivedListener, getLastNotificationResponse } from 'expo-notifications'
