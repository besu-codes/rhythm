/* Rhythm — offline service worker.
   Caches the app shell AND the Google Fonts (CSS + font files) at runtime,
   so Fraunces keeps loading offline instead of falling back to the system serif.
   Bump CACHE when you change index.html so installed phones pick up the new version. */

const CACHE = "rhythm-v1";
const SHELL = ["./", "./index.html", "./manifest.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const isFont =
    url.host.indexOf("fonts.googleapis.com") !== -1 ||
    url.host.indexOf("fonts.gstatic.com") !== -1;
  // only handle same-origin requests and the Google Fonts (so the font survives offline)
  if (url.origin !== self.location.origin && !isFont) return;

  // cache-first, fall back to network, and keep the cache fresh
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request)
        .then((res) => {
          if (res && (res.status === 200 || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
