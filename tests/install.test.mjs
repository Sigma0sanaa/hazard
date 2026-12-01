// Installing the site as an app: manifest, icons, service worker, and which way the button offers on each browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { installWay } from "../js/install.js";
import { ICONS } from "../scripts/build-icons.mjs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root));

/** Width and height of a PNG from its IHDR chunk. */
function pngSize(buf) {
  assert.equal(buf.toString("ascii", 1, 4), "PNG");
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

test("manifest has what Chrome, Edge and Android need to install", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.ok(m.name && m.short_name && m.short_name.length <= 12);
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

test("the maskable mark stays inside the safe circle (radius 40% of the width)", () => {
  const { h } = ICONS.find((i) => i.file === "icon-maskable-512.png");
  const w = (h * 464.4) / 515.5; // the mark's box keeps its proportions
  const corner = Math.hypot(w / 2, h / 2); // even the corners of its box
  assert.ok(corner <= 0.4 * 512, `${corner.toFixed(1)} > ${0.4 * 512}`);
});

test("the page links the manifest and the icons, and both deploys publish them", () => {
  const html = read("index.html").toString();
  for (const s of ['rel="manifest" href="manifest.webmanifest"', 'rel="apple-touch-icon" href="icons/apple-touch-icon.png"', 'id="install"']) assert.ok(html.includes(s), s);
  for (const f of [".github/workflows/pages.yml", "scripts/vercel-build.sh"]) {
    assert.match(read(f).toString(), /cp -r manifest\.webmanifest sw\.js icons /, f);
  }
});

test("the service worker leaves data and other hosts alone", () => {
  const sw = read("sw.js").toString();
  assert.match(sw, /SKIP = \/\\\/\(data\|docs\)\\\/\//);
  assert.match(sw, /url\.origin !== self\.location\.origin/);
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
