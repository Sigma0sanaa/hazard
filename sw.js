/* Service worker: lets the site be installed as an app on a phone or a laptop and open its own screen without a network.
 *
 * Network first, always: every page, script and style is fetched fresh and only a copy is kept, so a new version of the
 * site is seen at the first visit after it is published, and a page never mixes old and new scripts. The copy is used
 * only when the network fails (no signal). Hazard data (data/, docs/) and other hosts (map tiles, satellite archives,
 * Open-Meteo) are not touched: they come from the network as before and are not stored, so the phone does not fill up
 * with hundreds of megabytes and the map never shows an old day as if it were today. */
const CACHE = "hw-shell-v1";
const SHELL = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/icon.svg"];
const SKIP = /\/(data|docs)\//;

// If the start files cannot be stored, the install fails and the worker already running (with its own copy) stays in charge;
// the browser tries again at a later visit. Only a worker that holds a whole copy takes over and removes the old one.
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

/** Whether a same-site address is part of the app (not data, not docs). */
const own = (url) => url.origin === self.location.origin && !SKIP.test(url.pathname);

// The page sends the scripts and styles it loaded before this worker was in charge (the first visit), so the very first
// launch of the installed app without a network still finds them. Each is stored on its own: one that fails is left out.
self.addEventListener("message", (e) => {
  if (e.data?.type !== "keep" || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.map((u) => { try { return new URL(u, self.location.href); } catch { return null; } }).filter((u) => u && own(u));
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.match(u).then((hit) => hit || c.add(u)).catch(() => {})))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("hw-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!own(url) || req.headers.has("range")) return;
  const nav = req.mode === "navigate";
  // Scripts and styles: "no-cache" checks the browser's own copy with the site each time (a short 304 when unchanged).
  // Without it a script stays up to 10 minutes in the HTTP cache after a new version is published (GitHub Pages:
  // max-age=600). The page itself is fetched as asked: a navigation cannot be re-made with other options.
  e.respondWith((nav ? fetch(req) : fetch(req, { cache: "no-cache" })).then((res) => {
    if (res.ok && res.type === "basic") {
      const copy = res.clone();
      // every address of the page (with ?query or #hash) is kept as the one start page
      e.waitUntil(caches.open(CACHE).then((c) => c.put(nav ? "./" : req, copy)).catch(() => {}));
    }
    return res;
  }).catch(async () => {
    const hit = await caches.match(nav ? "./" : req, { ignoreSearch: nav });
    if (hit) return hit;
    throw new Error("offline and not stored: " + url.pathname);
  }));
});
