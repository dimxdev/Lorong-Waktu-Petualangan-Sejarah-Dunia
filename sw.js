// Service worker: lets the game start and play offline after the first visit.
// Files are fetched from the network first (so a new deploy shows up right away)
// and the last good copy is used when the network is down or very slow.
// Keep CORE in sync when you add or rename files.

const CACHE = 'lorong-waktu-v2';
const SLOW_MS = 4000;

const CORE = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'favicon.ico',
  'js/levels.js',
  'js/audio.js',
  'js/game.js',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'assets/player.png',
  'assets/item_ankh.png',
  'assets/item_laurel.png',
  'assets/item_scroll.png',
  'assets/enemy_scarab.png',
  'assets/enemy_goose.png',
  'assets/enemy_rat.png',
  'assets/bg_egypt.jpg',
  'assets/bg_rome.jpg',
  'assets/bg_medieval.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function networkFirst(request) {
  const network = fetch(request).then((res) => {
    if (res.ok) {
      const copy = res.clone(); // clone before the page starts reading the body
      caches.open(CACHE).then((c) => c.put(request, copy));
    }
    return res;
  });
  const tooSlow = new Promise((_, reject) => setTimeout(reject, SLOW_MS));
  return Promise.race([network, tooSlow]).catch(() =>
    caches.match(request, { ignoreSearch: true }).then((hit) => hit || network));
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(request));
});
