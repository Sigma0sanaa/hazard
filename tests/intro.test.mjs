// The opening of the site (js/intro.js): where the mark settles, when it plays, and that the page never stays behind the veil.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mercatorCentroid, outerRings, shouldPlay, INTRO_KEY } from "../js/intro.js";
import { INTRO_CENTER } from "../js/config.js";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");

test("the mark settles at the middle of the country as the map draws it", () => {
  const rings = outerRings(JSON.parse(read("data/mongolia.geojson")));
  assert.equal(rings.length, 1);
  const [lat, lon] = mercatorCentroid(rings[0]);
  assert.ok(Math.abs(lat - INTRO_CENTER[0]) < 0.002 && Math.abs(lon - INTRO_CENTER[1]) < 0.002, `${lat}, ${lon}`);
});

test("centroid of a simple square is its middle", () => {
  const [lat, lon] = mercatorCentroid([[100, -1], [102, -1], [102, 1], [100, 1], [100, -1]]);
  assert.ok(Math.abs(lat) < 1e-9 && Math.abs(lon - 101) < 1e-9);
});

test("outer rings of polygons and multipolygons", () => {
  const sq = [[0, 0], [1, 0], [1, 1], [0, 0]];
  assert.equal(outerRings({ type: "Polygon", coordinates: [sq, sq] }).length, 1);
  assert.equal(outerRings({ type: "FeatureCollection", features: [{ geometry: { type: "MultiPolygon", coordinates: [[sq], [sq, sq]] } }] }).length, 2);
  assert.deepEqual(outerRings(null), []);
});

test("plays once per tab, only on a visible page with a real map", () => {
  const size = { x: 1280, y: 800 };
  assert.equal(shouldPlay({ seen: false, hidden: false, size }), true);
  assert.equal(shouldPlay({ seen: true, hidden: false, size }), false);
  assert.equal(shouldPlay({ seen: false, hidden: true, size }), false); // a tab opened in the background
  assert.equal(shouldPlay({ seen: false, hidden: false, size: { x: 0, y: 0 } }), false);
});

test("the veil is there from the first paint and lifts alone if the scripts never run", () => {
  const html = read("index.html");
  assert.match(html, /<body[^>]*>\s*<!--[^>]*-->\s*<div id="intro" class="intro"/);
  assert.ok(html.includes(`sessionStorage.getItem("${INTRO_KEY}")`), "a reload in the same tab skips the veil before any module loads");
  const css = read("css/app.css");
  assert.match(css, /\.intro \{[^}]*animation: intro-out [^}]*\}/, "fallback: the veil fades by itself");
  assert.match(css, /\.no-intro \.intro \{ display: none; \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.intro/);
});
