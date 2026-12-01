// The opening of the site (js/intro.js): it places the mark and the border on its own, before Leaflet and the app have loaded,
// so its view must be the one the map opens with; and the page must never stay behind the veil.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mercatorCentroid, firstView, firstViewPadding } from "../js/intro.js";
import { INTRO_RING } from "../js/intro_outline.js";
import { introRing, moduleText } from "../scripts/build-intro-outline.mjs";
import { INTRO_CENTER } from "../js/config.js";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

test("the mark settles at the middle of the country", () => {
  const ring = JSON.parse(read("data/mongolia.geojson")).features[0].geometry.coordinates[0];
  const [lat, lon] = mercatorCentroid(ring);
  assert.ok(Math.abs(lat - INTRO_CENTER[0]) < 0.002 && Math.abs(lon - INTRO_CENTER[1]) < 0.002, `${lat}, ${lon}`);
});

test("centroid of a simple square is its middle", () => {
  const [lat, lon] = mercatorCentroid([[100, -1], [102, -1], [102, 1], [100, 1], [100, -1]]);
  assert.ok(Math.abs(lat) < 1e-9 && Math.abs(lon - 101) < 1e-9);
});

// Where Leaflet's fitBounds put the country's middle on the published site (measured in Chromium with the map's own projection).
test("the first view is the one the map opens with", () => {
  for (const [w, h, x, y] of [[1280, 800, 720, 388], [390, 844, 187, 447]]) {
    const [px, py] = firstView(w, h).at(...INTRO_CENTER);
    assert.ok(Math.abs(px - x) <= 1.5 && Math.abs(py - y) <= 1.5, `${w}x${h}: ${px}, ${py}`);
  }
  assert.ok(firstView(300, 500).zoom >= 4, "minZoom of the map");
});

test("the app fits the country with the same paddings as the opening", () => {
  assert.deepEqual(firstViewPadding(1280), { tl: [270, 70], br: [70, 110] });
  assert.deepEqual(firstViewPadding(800), { tl: [10, 70], br: [10, 110] });
  assert.match(read("js/app.js"), /firstViewPadding\(window\.innerWidth\)/);
});

test("the opening's border is current with data/mongolia.geojson", () => {
  assert.equal(read("js/intro_outline.js"), moduleText(introRing(read("data/mongolia.geojson"))), "run: node scripts/build-intro-outline.mjs");
  assert.ok(INTRO_RING.length > 200 && INTRO_RING.length < 1000);
});

test("the opening starts at once, not after the app's scripts", () => {
  const html = read("index.html");
  const body = html.slice(html.indexOf("<body"));
  assert.match(body, /<body[^>]*>\s*(<!--[^>]*-->\s*)?<div id="intro" class="intro"[^>]*><\/div>\s*<script type="module" async src="js\/intro\.js"><\/script>/);
  assert.ok(body.indexOf("js/intro.js") < body.indexOf("vendor/leaflet/leaflet.js"), "before Leaflet, which blocks the page");
  for (const f of ["js/logo.js", "js/config.js", "js/intro_outline.js"]) assert.ok(html.includes(`<link rel="modulepreload" href="${f}">`), f);
  assert.ok(!html.includes("hw.intro"), "it plays at every opening of the site");
});

test("the veil lifts alone if the opening's script never runs", () => {
  const css = read("css/app.css");
  assert.match(css, /\.intro \{[^}]*animation: intro-out [^}]*\}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.intro/);
});

// Phones stuttered and flickered (2026-12-01): the opening repainted, at every frame, a mask over the mark scaled up 11 times and
// a blurred full-screen border, and the app's start-up (hundreds of ms on a phone) froze the drawing half way.
test("the opening draws nothing that is costly at every frame", async () => {
  const { markSvg } = await import("../js/logo.js");
  const halo = markSvg({ id: "m", halo: "#0b0f13" });
  assert.ok(!halo.includes("mask"), "the gap is painted, not masked");
  assert.match(halo, /class="bl-a"[^]*class="bl-halo"[^]*class="bl-s"/, "the A, then the gap, then the S over it");
  assert.ok(markSvg({ id: "m" }).includes('mask="url(#m)"'), "the small marks keep their mask");
  assert.match(read("js/intro.js"), /drawingMark\(\{ halo: VEIL \}\)/);
  const css = read("css/app.css"), intro = css.slice(css.indexOf("/* the opening (js/intro.js)"), css.indexOf("@keyframes intro-fly"));
  assert.ok(!/filter:|will-change/.test(intro), "no filter and no will-change on the opening");
});

test("the app starts after the mark has drawn itself", () => {
  assert.match(read("js/app.js"), /^introDrawn\.then\(boot\);/m);
  assert.ok(!/^boot\(\);/m.test(read("js/app.js")));
});
