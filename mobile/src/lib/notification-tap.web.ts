// Web: notification taps are handled by the service worker (public/sw.js).
export const getLastNotificationResponse = () => null
export const addNotificationResponseReceivedListener = (_listener: () => void) => ({ remove() {} })
