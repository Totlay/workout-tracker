/* Service worker — the whole point is that the gym has no signal.
   Everything the app needs is precached at install, so a cold launch in
   airplane mode is served entirely from disk. Your log itself lives in
   localStorage and never touches this cache.

   Bump VERSION whenever a shipped file changes: it names a fresh cache,
   and the old one is deleted on activate. */
const VERSION = "mesocycle-v11";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./vendor/anthropic-sdk.js",
  "./vendor/google-genai.js"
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
