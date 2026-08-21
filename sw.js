// Orbit Jump service worker — network-first so the app auto-updates on every launch,
// with an offline cache fallback. Same pattern as Ghost Loop.
var CACHE = 'orbitjump-cache-v8';
var PRECACHE = ['./', 'index.html', 'manifest.webmanifest', 'icon.png'];

self.addEventListener('install', function (e) {
  // warm the cache so first offline launch works even if pages were never revisited
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); }).catch(function () {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  // drop stale caches from older versions
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) { return hit || Response.error(); });
    })
  );
});
