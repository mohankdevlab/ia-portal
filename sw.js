// Tiny service worker: opens the start screen at once from the phone; the portal itself always loads live from Google.
const CACHE = "ia-portal-shell-v7";
const SHELL = ["./", "./index.html", "./config.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const live = (req, key) => fetch(req, { cache: "no-cache" }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return r; });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== "GET") return;   // never touch Google traffic
  if (e.request.destination === "document") {                                   // start screen: saved copy first, newest copy fetched behind for next time
    const fresh = live(u.href, "./index.html"); e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match("./index.html").then(m => m || fresh)); return;
  }
  if (u.pathname.endsWith("/config.js")) { e.respondWith(live(e.request, "./config.js").catch(() => caches.match("./config.js"))); return; }   // portal link: always the newest
  e.respondWith(caches.match(e.request).then(m => m || live(e.request, e.request)));
});
