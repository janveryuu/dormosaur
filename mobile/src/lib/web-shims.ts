import { Alert, Platform } from 'react-native'
import { notice } from '@/ui/notice'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

/** Chrome/Edge/Android's install prompt, kept so the in-app banner can fire it from a tap. */
export const installPrompt: { event: InstallEvent | null; listeners: Set<() => void> } = { event: null, listeners: new Set() }

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  // React Native Web ships Alert.alert as a no-op, so every confirmation and error
  // dialog would silently vanish in the browser. Use the browser dialogs notice() uses.
  Alert.alert = notice

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    installPrompt.event = e as InstallEvent
    installPrompt.listeners.forEach(fn => fn())
  })
  window.addEventListener('appinstalled', () => {
    installPrompt.event = null
    installPrompt.listeners.forEach(fn => fn())
  })

  // Offline app shell and Web Push. Only in production builds: a dev server's
  // unhashed bundles would be cached and served stale.
  if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
    // Routes load as lazy chunks, so the page's load event may already have fired.
    const register = () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) }
    if (document.readyState === 'complete') register()
    else window.addEventListener('load', register, { once: true })
  }
}
