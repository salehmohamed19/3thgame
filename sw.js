/* Digital Heroes service worker — network-first so game updates always show,
   with offline fallback to the last cached copy. Bump CACHE version on big releases. */
const CACHE = "digital-heroes-v13";
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./skulpt.min.js", "./skulpt-stdlib.js"];

self.addEventListener("install", (e) => {
  // تحميل متسامح: لو ملف ناقص (مثل نسخة index.html فقط) التثبيت ما يفشلش
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => { try { c.put(req, copy); } catch (_) {} });
        }
        if (res && res.ok) return res;
        // Server error (5xx) while offline: prefer the cached copy if we have one.
        return caches.match(req, { ignoreSearch: true }).then((hit) => hit || res);
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
