// Bump this when you change the file list below.
const CACHE = 'onlygoops-v2';

const PRECACHE = [
  './',
  'index.html',
  'streams.html',
  'stats.html',
  'guestbook.html',
  'offline.html',
  'config.js',
  'css/style.css',
  'js/main.js',
  'js/stats.js',
  'js/twitch.js',
  'js/guestbook.js',
  'js/filter.js',
  'data/clips.js',
  'data/guestbook.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/goop.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(req) {
  try {
    const res = await fetch(req);
    const cache = await caches.open(CACHE);
    cache.put(req, res.clone());
    return res;
  } catch {
    return (await caches.match(req)) ?? caches.match('offline.html');
  }
}

async function staleWhileRevalidate(req) {
  const cached = await caches.match(req);
  const update = fetch(req).then(async (res) => {
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  }).catch(() => cached);
  return cached ?? update;
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  // leave third-party stuff (YouTube, Twitch, web3forms) alone
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  e.respondWith(request.mode === 'navigate' ? networkFirst(request) : staleWhileRevalidate(request));
});
