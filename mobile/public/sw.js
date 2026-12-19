// Dormosaur web app service worker: offline app shell + Web Push reminders.
// scripts/web-precache.mjs fills in VERSION and PRECACHE at build time; each deploy
// gets a new VERSION, so installed copies drop the previous deploy's caches.
const VERSION = 'dev'
const PRECACHE = []
const SHELL = `dormosaur-shell-${VERSION}`
const STATIC = `dormosaur-static-${VERSION}`
const SHELL_FILES = ['/', '/manifest.webmanifest', '/apple-touch-icon.png', '/android-chrome-192x192.png', '/badge-96.png']

self.addEventListener('install', event => {
  event.waitUntil(
    Promise.all([
      caches.open(SHELL).then(cache => cache.addAll(SHELL_FILES)),
      caches.open(STATIC).then(cache => cache.addAll(PRECACHE)),
    ]),
  )
  // No skipWaiting: an open tab may still lazy-load chunks from its own deploy, so a
  // new version takes over the next time the app is opened, never mid-session.
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('dormosaur-') && k !== SHELL && k !== STATIC).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  // Only this site's files. Supabase and the API always go to the network.
  if (url.origin !== self.location.origin) return

  // Pages: newest version when online, last good copy when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put('/', copy)) }
          return res
        })
        .catch(() => caches.match('/', { cacheName: SHELL })),
    )
    return
  }

  // Bundles, fonts and images have content hashes in their names: cache forever.
  if (url.pathname.startsWith('/_expo/') || url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(STATIC).then(cache =>
        cache.match(request).then(hit => hit || fetch(request).then(res => {
          if (res.ok) cache.put(request, res.clone())
          return res
        })),
      ),
    )
  }
})

// Server reminder links come from the old web app; map them to this app's screens.
const ROUTES = { '/deadlines': '/tasks', '/dashboard': '/', '/alarms': '/alarms', '/schedule': '/schedule' }

self.addEventListener('push', event => {
  let data = { title: 'Dormosaur', body: 'You have a new reminder.', tag: 'dormosaur', data: { url: '/' } }
  if (event.data) {
    try { data = { ...data, ...event.data.json() } } catch { data.body = event.data.text() || data.body }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Dormosaur', {
      body: data.body,
      icon: '/android-chrome-192x192.png',
      badge: '/badge-96.png',
      tag: data.tag || 'dormosaur',
      data: data.data || { url: '/' },
    }),
  )
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  let path = '/'
  try {
    const requested = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin)
    if (requested.origin === self.location.origin) path = ROUTES[requested.pathname] || requested.pathname
  } catch { /* Bad link: open home. */ }
  const target = new URL(path, self.location.origin).href

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const open = list.find(client => new URL(client.url).origin === self.location.origin)
      if (open) return open.focus().then(client => client.navigate ? client.navigate(target) : client)
      return self.clients.openWindow(target)
    }),
  )
})
