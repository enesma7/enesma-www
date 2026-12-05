/* ENESMA Realty service worker.
   - Pages (HTML): network first, always revalidated with the server (cache: "no-cache"),
     cached copy only when offline.
   - Images, CSS, JS, fonts: cached. URLs with ?v= are cache-first (the version is
     the cache key); the rest are stale-while-revalidate.
   - data/*.json: network first, cached copy only when offline.
   - NEVER touches video/audio, Range requests, cross-origin requests or non-GET
     requests: those go straight to the network exactly as without a worker.
   Bump VERSION on any deploy that should drop old caches. */
const VERSION = "v1";
const STATIC = "enesma-www-static-" + VERSION;
const PAGES = "enesma-www-pages-" + VERSION;
const DATA = "enesma-www-data-" + VERSION;
const PRECACHE = [
  "assets/logo-white.webp?v=1",
  "assets/fonts/inter-latin-400.woff2",
  "assets/fonts/inter-latin-500.woff2",
  "assets/fonts/inter-latin-600.woff2",
  "assets/fonts/inter-latin-700.woff2"
];
const MEDIA_EXT = /\.(mp4|m4v|mov|webm|ogv|m3u8|ts|mp3|m4a|aac|wav|ogg)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC).then((cache) =>
      Promise.all(PRECACHE.map((p) => cache.add(new Request(new URL(p, self.registration.scope), { cache: "reload" })).catch(() => {})))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = [STATIC, PAGES, DATA];
    for (const key of await caches.keys()) {
      if (key.indexOf("enesma-www-") === 0 && keep.indexOf(key) === -1) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

function cacheable(res) {
  return res && res.ok && res.status === 200 && res.type === "basic";
}

async function networkFirst(event, cacheName, isPage) {
  const req = event.request;
  const cache = await caches.open(cacheName);
  try {
    const res = isPage ? await fetch(req.url, { cache: "no-cache", redirect: "follow", credentials: "same-origin" }) : await fetch(req);
    if (res.redirected && isPage) return Response.redirect(res.url, 302);
    if (cacheable(res) && !res.redirected) event.waitUntil(cache.put(req, res.clone()).catch(() => {}));
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(event) {
  const req = event.request;
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (cacheable(res)) event.waitUntil(cache.put(req, res.clone()).catch(() => {}));
  return res;
}

async function staleWhileRevalidate(event) {
  const req = event.request;
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  const update = fetch(req).then((res) => {
    if (cacheable(res)) cache.put(req, res.clone()).catch(() => {});
    return res;
  });
  if (hit) { event.waitUntil(update.catch(() => {})); return hit; }
  return update;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.destination === "video" || req.destination === "audio" || req.destination === "track" || MEDIA_EXT.test(url.pathname)) return;

  if (req.mode === "navigate") {
    const last = url.pathname.split("/").pop();
    if (last && last.indexOf(".") === -1) return; // /buy -> /buy/ redirect: leave to the browser
    event.respondWith(networkFirst(event, PAGES, true));
    return;
  }
  if (/\/data\/[^/]+\.json$/.test(url.pathname)) {
    event.respondWith(networkFirst(event, DATA, false));
    return;
  }
  if (url.pathname.endsWith("/sw.js")) return;
  if (/\.(webp|avif|jpe?g|png|gif|svg|ico|css|js|woff2?)$/i.test(url.pathname)) {
    event.respondWith(url.search.indexOf("v=") !== -1 ? cacheFirst(event) : staleWhileRevalidate(event));
  }
});
