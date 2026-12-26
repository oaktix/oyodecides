// Oyo State Election Monitoring & Verification Platform - Service Worker (sw.js)
const CACHE_NAME = 'oyo-election-monitor-v2';
// The agent portal and every file it needs, so it opens with no internet
const PORTAL_CACHE = 'oyo-portal-v1';
const PRECACHE_ASSETS = [
  '/',
  '/favicon.ico',
  '/manifest.json',
  '/oyo-state-lg-map.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // One at a time, so one missing file does not stop the others being saved
      return Promise.all(PRECACHE_ASSETS.map((asset) => cache.add(asset).catch(() => {})));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== PORTAL_CACHE) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// The portal page sends the list of files it loaded. The first visit happens before this worker
// is in control, so without this a phone that went offline early could not reopen the page.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'SAVE_PORTAL') return;
  event.waitUntil(savePortal(event.data.files));
});

async function savePortal(files) {
  const cache = await caches.open(PORTAL_CACHE);
  await Promise.all(
    files.map(async (file) => {
      if (!(await cache.match(file, { ignoreVary: true }))) await cache.add(file);
    })
  );
  // Saved last: the page is only replaced once everything it needs is here
  await cache.add(new Request('/portal', { cache: 'reload' }));
  const wanted = new Set([...files, '/portal'].map((file) => new URL(file, self.location.origin).href));
  for (const request of await cache.keys()) {
    if (!wanted.has(request.url)) await cache.delete(request);
  }
}

self.addEventListener('fetch', (event) => {
  // Only cache GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Skip API, Cloudinary uploads, and Supabase auth calls from static cache
  if (url.pathname.startsWith('/api/') || url.hostname.includes('supabase') || url.hostname.includes('cloudinary')) {
    return;
  }

  event.respondWith(respond(event.request, url));
});

// On a weak signal a request can hang for minutes. After this long a saved copy is used instead.
const PAGE_WAIT_MS = 4000;
const FONT_WAIT_MS = 2500;

const after = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchAndSave(request) {
  const response = await fetch(request);
  if (response.status === 200) {
    const copy = response.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
  }
  return response;
}

async function savedPage(request, url) {
  if (url.pathname === '/portal') {
    const portal = await caches.match('/portal', { cacheName: PORTAL_CACHE, ignoreVary: true });
    if (portal) return portal;
  }
  // Old shortcut to the agent desk; the server would redirect it
  if (url.pathname === '/field-agent') return Response.redirect('/portal', 302);
  return caches.match(request, { ignoreVary: true });
}

async function respond(request, url) {
  // Build files never change under the same name, so a saved one is always right
  if (url.origin === self.location.origin && url.pathname.startsWith('/_next/static/')) {
    return (await caches.match(request, { ignoreVary: true })) || fetchAndSave(request);
  }

  const network = fetchAndSave(request);
  network.catch(() => {}); // may fail after a saved copy was already used

  // The page waits for this stylesheet, so give up on it and use the phone's own font
  if (url.hostname === 'fonts.googleapis.com') {
    return Promise.race([network, after(FONT_WAIT_MS).then(() => Response.error())]).catch(() => Response.error());
  }

  if (request.mode !== 'navigate') {
    return network.catch(async () => (await caches.match(request, { ignoreVary: true })) || Response.error());
  }

  const first = await Promise.race([network.catch(() => null), after(PAGE_WAIT_MS)]);
  if (first && first.status < 500) return first;
  const saved = await savedPage(request, url);
  if (saved) return saved;
  return network.catch(async () => (await caches.match('/', { ignoreVary: true })) || Response.error());
}

// PUSH NOTIFICATION DISPATCH HANDLER (Task 15)
self.addEventListener('push', (event) => {
  let data = {
    title: 'Oyo State Election Monitoring Alert',
    body: 'Urgent election monitoring update received from Oyo Situation Room.',
    url: '/portal',
    tag: 'oyo-general-alert',
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text() || data.body;
    }
  }

  const options = {
    body: data.body,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: data.tag || 'oyo-notification',
    data: {
      url: data.url || '/portal',
    },
    vibrate: [200, 100, 200],
    requireInteraction: true,
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
