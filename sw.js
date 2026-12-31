const CACHE_VERSION = 'mm-v6.0.0-r218';
const THUMB_CACHE = 'mm-thumbs-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './styles-v2.css',
  './styles-v3.css',
  './styles-v6.css',
  './src/idb-cache.js',
  './src/ihsg.js',
  './src/v6-i18n.js',
  './src/v6-beta.js',
  './app.js',
  './i18n.js',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('mm-v') && k !== CACHE_VERSION)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isDriveThumb = (url.hostname === 'drive.google.com' && url.pathname === '/thumbnail')
    || url.hostname.endsWith('.googleusercontent.com');
  if (isDriveThumb) {
    event.respondWith(
      caches.open(THUMB_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && (res.ok || res.type === 'opaque')) {
          cache.put(req, res.clone()).then(async () => {
            const keys = await cache.keys();
            if (keys.length > 180) {
              for (let i = 0; i < keys.length - 180; i++) {
                await cache.delete(keys[i]);
              }
            }
          }).catch(() => {});
        }
        return res;
      })
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json') || url.pathname === '/version.json') return;

  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      if (req.mode === 'navigate') {
        try {
          const fresh = await fetch(new Request(req.url, { cache: 'reload' }));
          if (fresh && fresh.redirected) {
            return Response.redirect(fresh.url, 302);
          }
          if (fresh && fresh.ok && fresh.type === 'basic') {
            cache.put(req, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch (_) {
          const cachedNav = await cache.match(req) || await cache.match('./index.html');
          if (cachedNav) return cachedNav;
          throw _;
        }
      }
      const cached = await cache.match(req, { ignoreSearch: false });
      const fetchPromise = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      }).catch(() => null);
      if (cached) {
        event.waitUntil(fetchPromise);
        return cached;
      }
      const networkRes = await fetchPromise;
      if (networkRes) return networkRes;
      return Response.error();
    })
  );
});

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }
  const title = payload.title || 'ManageMoney';
  const options = {
    body: payload.body || 'Ada notifikasi baru.',
    icon: payload.icon || './apple-touch-icon.png',
    badge: payload.badge || './apple-touch-icon.png',
    tag: payload.tag || undefined,
    data: payload.data || payload,
  };
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'PUSH_RECEIVED', title, body: options.body, data: options.data });
        });
      }),
    ])
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || './?openNotif=' + encodeURIComponent(data.id || '');
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.postMessage({ type: 'OPEN_SUBSCRIPTION_RECEIPT', notification: data });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return null;
    })
  );
});
