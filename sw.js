const CACHE_NAME = 'hanzimochi-v21';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './favicon.svg',
  './css/style.css',
  './js/pinyin.js',
  './js/words.js',
  './js/data.js',
  './js/gameState.js',
  './js/storage.js',
  './js/mapGen.js',
  './js/audio.js',
  './js/input.js',
  './js/renderer.js',
  './js/main.js',
  './hanzilist.csv',
  './audio/bgm-happy-lullaby.mp3',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k !== CACHE_NAME; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with offline fallback to cached index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(function (resp) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
          return resp;
        })
        .catch(function () {
          return caches.match('./index.html');
        })
    );
    return;
  }

  // Static app assets: stale-while-revalidate for fast offline boot + automatic updates
  event.respondWith(
    caches.match(req).then(function (cached) {
      const networkFetch = fetch(req)
        .then(function (resp) {
          if (resp && resp.status === 200) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
          }
          return resp;
        })
        .catch(function () {
          return cached;
        });

      return cached || networkFetch;
    })
  );
});
