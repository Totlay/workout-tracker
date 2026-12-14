/* Service worker — the whole point is that the gym has no signal.
   Everything the app needs is precached at install, so a cold launch in
   airplane mode is served entirely from disk. Your log itself lives in
   localStorage and never touches this cache.

   Bump VERSION whenever a shipped file changes: it names a fresh cache,
   and the old one is deleted on activate. */
const VERSION = "mesocycle-v15";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./vendor/anthropic-sdk.js",
  "./vendor/google-genai.js",
  "./vendor/fonts/fell-regular.woff2",
  "./vendor/fonts/fell-italic.woff2",
  "./vendor/fonts/fell-sc.woff2",
  "./vendor/cytoscape-bundle.js",
  "./tree/badges/back-bronze.svg",
  "./tree/badges/back-gold.svg",
  "./tree/badges/back-iron.svg",
  "./tree/badges/back-radiant.svg",
  "./tree/badges/back-stone.svg",
  "./tree/badges/finish-bronze.svg",
  "./tree/badges/finish-gold.svg",
  "./tree/badges/finish-iron.svg",
  "./tree/badges/finish-radiant.svg",
  "./tree/badges/finish-stone.svg",
  "./tree/badges/guard-bronze.svg",
  "./tree/badges/guard-gold.svg",
  "./tree/badges/guard-iron.svg",
  "./tree/badges/guard-radiant.svg",
  "./tree/badges/guard-stone.svg",
  "./tree/badges/half-bronze.svg",
  "./tree/badges/half-gold.svg",
  "./tree/badges/half-iron.svg",
  "./tree/badges/half-radiant.svg",
  "./tree/badges/half-stone.svg",
  "./tree/badges/mount-bronze.svg",
  "./tree/badges/mount-gold.svg",
  "./tree/badges/mount-iron.svg",
  "./tree/badges/mount-radiant.svg",
  "./tree/badges/mount-stone.svg",
  "./tree/badges/rune-bronze.svg",
  "./tree/badges/rune-gold.svg",
  "./tree/badges/rune-iron.svg",
  "./tree/badges/rune-radiant.svg",
  "./tree/badges/rune-stone.svg",
  "./tree/badges/side-bronze.svg",
  "./tree/badges/side-gold.svg",
  "./tree/badges/side-iron.svg",
  "./tree/badges/side-radiant.svg",
  "./tree/badges/side-stone.svg",
  "./tree/badges/standing-bronze.svg",
  "./tree/badges/standing-gold.svg",
  "./tree/badges/standing-iron.svg",
  "./tree/badges/standing-radiant.svg",
  "./tree/badges/standing-stone.svg"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Cache first — offline is the normal case, not the fallback. A background
   refetch keeps the copy current for next launch when there is a network.
   Navigations fall back to the cached page so a deep link still opens cold. */
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  e.respondWith(
    caches.match(req).then(hit => {
      const live = fetch(req).then(res => {
        if(res && res.ok) caches.open(VERSION).then(c => c.put(req, res.clone()));
        return res;
      }).catch(() => hit || caches.match("./index.html"));
      return hit || live;
    })
  );
});
