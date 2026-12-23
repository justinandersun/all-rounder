// Offline support. Network first, so visitors always get the latest page when
// online; every successful response refreshes the cache, which serves as the
// fallback when offline. The shell is precached on install so the page works
// offline after a single visit.
//
// The ?v= on the CSS and JS must match index.html. Bump it in both files, along
// with CACHE, when any of them change: otherwise a browser can pair the new
// page with an old script from its own HTTP cache.
const CACHE = "all-rounder-v4";
const SHELL = [
  "./",
  "styles.css?v=4",
  "standard.js?v=4",
  "scoring.js?v=4",
  "script.js?v=4",
  "favicon.svg",
  "manifest.webmanifest",
  "fonts/archivo-latin-var.woff2",
  "fonts/ibm-plex-mono-latin-400.woff2",
  "fonts/ibm-plex-mono-latin-600.woff2",
  "icons/favicon-32.png",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  // Share links carry results in the query string, but every page load is the
  // same document, so navigations are cached under the bare shell URL.
  const key = request.mode === "navigate" ? new URL("./", self.location).href : request;

  event.respondWith(
    fetch(request, { cache: "no-cache" }) // always revalidate with the server
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(key, copy));
        }
        return response;
      })
      .catch(() => caches.match(key).then((cached) => cached || Response.error()))
  );
});
