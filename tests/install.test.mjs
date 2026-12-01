// Installing the site as an app: manifest, icons, service worker, and which way the button offers on each browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { installWay, inAppWindow } from "../js/install.js";
import vm from "node:vm";
import { ICONS, LAYOUT, drawnPoints, loadOutline } from "../scripts/build-icons.mjs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root));

/** Width and height of a PNG from its IHDR chunk. */
function pngSize(buf) {
  assert.equal(buf.toString("ascii", 1, 4), "PNG");
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

test("manifest has what Chrome, Edge and Android need to install", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.equal(m.name, "San Satellite");
  assert.equal(m.short_name, "San Satellite");
  assert.equal(m.start_url, "./"); // relative: the site lives at /hazard/ on GitHub Pages and at / on Vercel
  assert.equal(m.scope, "./");
  assert.ok(["standalone", "fullscreen", "minimal-ui"].includes(m.display));
  const sizes = m.icons.filter((i) => i.type === "image/png").map((i) => i.sizes);
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"));
  assert.ok(m.icons.some((i) => i.purpose === "maskable"));
  for (const i of m.icons) {
    assert.ok(existsSync(new URL(i.src, root)), i.src);
    if (i.type === "image/png") assert.equal(pngSize(read(i.src)).join("x"), i.sizes, i.src);
  }
});

test("every icon file has its size", () => {
  for (const { file, size } of ICONS) assert.deepEqual(pngSize(read("icons/" + file)), [size, size], file);
});

test("the maskable icon keeps every drawn point inside the safe circle (radius 40% of the width)", async () => {
  const far = Math.max(...drawnPoints(await loadOutline(), LAYOUT.maskable).map(([x, y]) => Math.hypot(x - 256, y - 256)));
  assert.ok(far <= 0.4 * 512, `${far.toFixed(1)} > ${0.4 * 512}`);
});

test("the page links the manifest and the icons, and both deploys publish them", () => {
  const html = read("index.html").toString();
  for (const s of ['rel="manifest" href="manifest.webmanifest"', 'rel="apple-touch-icon" href="icons/apple-touch-icon.png"', 'id="install"']) assert.ok(html.includes(s), s);
  for (const f of [".github/workflows/pages.yml", "scripts/vercel-build.sh"]) {
    assert.match(read(f).toString(), /cp -r manifest\.webmanifest sw\.js icons /, f);
  }
});

/** Runs sw.js in a bare worker scope with a fake cache store. `failAdd` makes storing the start files fail. */
function loadWorker({ failAdd = false } = {}) {
  const on = {}, store = new Map([["hw-shell-v0", new Map()]]), log = { skipWaiting: 0 };
  const cache = (name) => {
    if (!store.has(name)) store.set(name, new Map());
    const m = store.get(name);
    return {
      addAll: async (urls) => { if (failAdd) throw new TypeError("network"); urls.forEach((u) => m.set(String(u), 1)); },
      add: async (u) => { m.set(String(u), 1); },
      match: async (u) => m.get(String(u)),
      put: async (u) => { m.set(String(u), 1); },
    };
  };
  const self = {
    location: new URL("https://site.test/hazard/sw.js"),
    addEventListener: (t, f) => { on[t] = f; },
    skipWaiting: () => { log.skipWaiting++; },
    clients: { claim: async () => {} },
  };
  const caches = { open: async (n) => cache(n), keys: async () => [...store.keys()], delete: async (n) => store.delete(n), match: async () => undefined };
  vm.runInNewContext(read("sw.js").toString(), { self, caches, URL, fetch: async () => { throw new Error("offline"); }, Promise });
  /** Fires an event and waits for what it asked to wait for. */
  const fire = async (type, extra = {}) => { const waits = []; on[type]({ waitUntil: (p) => waits.push(p), ...extra }); return Promise.allSettled(waits); };
  return { on, store, log, fire };
}

test("a worker that cannot store the start files does not take over, and the old copy stays", async () => {
  const w = loadWorker({ failAdd: true });
  const [r] = await w.fire("install");
  assert.equal(r.status, "rejected"); // the browser keeps the worker already running
  assert.equal(w.log.skipWaiting, 0);
  assert.ok(w.store.has("hw-shell-v0"));
});

test("a worker that stored the start files takes over and removes the old copy", async () => {
  const w = loadWorker();
  const [r] = await w.fire("install");
  assert.equal(r.status, "fulfilled");
  assert.equal(w.log.skipWaiting, 1);
  await w.fire("activate");
  assert.ok(!w.store.has("hw-shell-v0"));
});

test("the scripts and styles of the first visit are kept, data and other hosts are not", async () => {
  const w = loadWorker();
  await w.fire("install");
  await w.fire("message", { data: { type: "keep", urls: [
    "https://site.test/hazard/js/app.js", "https://site.test/hazard/css/app.css",
    "https://site.test/hazard/data/gee/manifest.json", "https://tiles.example/1/2/3.png", "not a url::",
  ] } });
  const kept = [...w.store.get("hw-shell-v1").keys()];
  assert.ok(kept.includes("https://site.test/hazard/js/app.js") && kept.includes("https://site.test/hazard/css/app.css"));
  assert.ok(!kept.some((u) => u.includes("/data/") || u.includes("tiles.example")));
});

test("which way the install button offers", () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
  const chromeIos = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1";
  const macChrome = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
  const macSafari16 = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15";
  const firefox = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0";
  assert.equal(installWay({ hasPrompt: true, ua: macChrome }), "prompt");
  assert.equal(installWay({ standalone: true, hasPrompt: true, ua: macChrome }), null); // already installed
  assert.equal(installWay({ ua: iphone }), "ios");
  assert.equal(installWay({ ua: ipad, touch: 5 }), "ios"); // iPadOS calls itself a Mac
  assert.equal(installWay({ ua: ipad, touch: 0 }), "mac"); // a real Mac with Safari 18
  assert.equal(installWay({ ua: chromeIos }), "ios-other");
  assert.equal(installWay({ ua: macSafari16 }), null); // no Add to Dock before Safari 17
  assert.equal(installWay({ ua: macChrome }), null); // Chromium without a prompt yet: nothing to press
  assert.equal(installWay({ ua: firefox }), null);
});

test("the reload button shows only in the app's own window, which has no browser reload button", () => {
  const media = (on) => (q) => ({ matches: on.some((m) => q === `(display-mode: ${m})`) });
  assert.equal(inAppWindow(media(["standalone"]), {}), true);
  assert.equal(inAppWindow(media(["fullscreen"]), {}), true);
  assert.equal(inAppWindow(media(["window-controls-overlay"]), {}), true);
  assert.equal(inAppWindow(media(["minimal-ui"]), {}), false); // the browser keeps its own back and reload buttons
  assert.equal(inAppWindow(media(["browser"]), {}), false); // an ordinary tab
  assert.equal(inAppWindow(media([]), { standalone: true }), true); // iPhone/iPad Home Screen app
  assert.equal(inAppWindow(undefined, undefined), false); // no window (old browser, tests)
});
