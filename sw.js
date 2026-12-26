// sw.js — offline shell + fast takeover on new deployments
const CACHE = 'life-os-v17';
const ASSETS = [
  './', './index.html', './styles.css', './app.js', './views.js', './forms.js', './crud.js',
  './state.js', './extra.js', './db.js', './util.js', './i18n.js', './eco.js', './life.js',
  './pray.js', './foot.js', './mem.js', './work.js', './masters.js', './english.js', './happy.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

async function networkFirst(req, fallbackUrl) {
  try {
    const res = await fetch(req, { cache: 'no-store' });
    if (res && res.status === 200) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(fallbackUrl || req, copy)).catch(() => {});
    }
    return res;
  } catch (err) {
    const cached = await caches.match(fallbackUrl || req);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) {
    // refresh in the background so the next load is current
    fetch(req).then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
    }).catch(() => {});
    return cached;
  }
  const res = await fetch(req);
  if (res && res.status === 200) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;

  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req, './index.html'));
    return;
  }
  if (sameOrigin || url.hostname.includes('fonts.g')) {
    e.respondWith(cacheFirst(req).catch(() => caches.match('./index.html')));
  }
});
