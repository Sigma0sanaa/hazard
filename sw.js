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

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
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
  if (url.origin !== self.location.origin || SKIP.test(url.pathname) || req.headers.has("range")) return;
  const nav = req.mode === "navigate";
  e.respondWith(fetch(req).then((res) => {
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
