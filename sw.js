const APP_VERSION = '5.1.0-beta.1';
const BUILD_ID = '__BUILD_ID__';
const PUBLIC_VAPID_KEY = ''; // Isi dengan VAPID public key dari backend sebelum mengaktifkan Web Push.

const CACHE_VERSION = `mm-${APP_VERSION}-${BUILD_ID}`;
const CORE_ASSETS = ['./','./index.html','./styles.css','./styles-v2.css','./styles-v3.css','./src/idb-cache.js','./src/ihsg.js','./app.js','./i18n.js','./manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(CORE_ASSETS.map(u => new Request(u,{cache:'reload'})))).then(() => self.skipWaiting()).catch(() => {})));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mm-') && k !== CACHE_VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (_) {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'ManageMoney';
  const options = {
    body: payload.body || 'Anda menerima pesan baru.',
    icon: payload.icon || './assets/icon-192.png',
    badge: payload.badge || './assets/icon-192.png',
    tag: payload.tag || 'managemoney-push',
    renotify: Boolean(payload.renotify),
    data: payload.data || { url: './' },
    actions: Array.isArray(payload.actions) ? payload.actions : [],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});


self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('/version.json') || url.pathname === '/version.json') return;
  e.respondWith(caches.open(CACHE_VERSION).then(async cache => {
    if (req.mode === 'navigate') {
      try { const fresh = await fetch(new Request(req.url,{cache:'no-store'})); if (fresh.ok) cache.put(req,fresh.clone()); return fresh; }
      catch (_) { return cache.match(req) || cache.match('./index.html'); }
    }
    const cached = await cache.match(req);
    const refresh = fetch(req).then(res => { if (res.ok && res.type === 'basic') cache.put(req,res.clone()); return res; }).catch(() => null);
    if (cached) { e.waitUntil(refresh); return cached; }
    return (await refresh) || Response.error();
  }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.openWindow(e.notification.data?.url || './')); });
