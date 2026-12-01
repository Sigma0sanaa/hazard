// Writes the app icons in icons/: a white satellite over a dark Mongolia with a thin white border, on black.
// Run once after the design changes, then commit icons/:
//   node scripts/build-icons.mjs
// The map is drawn from the site's own border (data/mongolia.geojson). The PNGs are drawn by Chromium through Playwright
// (require('playwright') must resolve; it is not a dependency of the site).
//
// Sizes and safe areas:
//   icon-192.png, icon-512.png    manifest "any": rounded square, used by desktop Chrome/Edge and Android without masks
//   icon-maskable-512.png         manifest "maskable": full bleed; Android crops it to its own shape, so every point of the
//                                 drawing stays inside the centred circle of radius 40% of the width (web.dev, "maskable icon")
//   apple-touch-icon.png (180)    iPhone/iPad home screen: full bleed square, iOS rounds the corners itself
//   favicon-32.png, icon.svg      browser tab
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

export const COLORS = { bg: "#000000", land: "#1d2228", border: "#ffffff", borderOpacity: 0.4, sat: "#ffffff" };

const ROOT = new URL("../", import.meta.url);
const BBOX = [87.7, 41.55, 119.95, 52.2]; // west, south, east, north of Mongolia with a little margin
const KX = Math.cos((47 * Math.PI) / 180); // equirectangular, true to scale at 47°N

/** The border of Mongolia as [lon, lat] points (the outer ring of data/mongolia.geojson). */
export async function loadOutline() {
  const g = JSON.parse(await readFile(new URL("data/mongolia.geojson", ROOT), "utf8"));
  return g.features[0].geometry.coordinates[0];
}

/** Douglas–Peucker: drops points closer than `eps` to the line of their neighbours. */
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  let far = 0, dist = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const d = len ? Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / len : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > dist) { dist = d; far = i; }
  }
  return dist > eps ? [...simplify(pts.slice(0, far + 1), eps).slice(0, -1), ...simplify(pts.slice(far), eps)] : [a, b];
}

/** The border in icon pixels: `w` wide, centred on (256, cy), simplified to about a pixel. A closed ring is simplified in
 * two halves, since its first and last points are the same. */
export function mapPoints(outline, { w, cy }) {
  const s = w / ((BBOX[2] - BBOX[0]) * KX), h = (BBOX[3] - BBOX[1]) * s;
  const ring = outline.map(([lo, la]) => [256 - w / 2 + (lo - BBOX[0]) * KX * s, cy - h / 2 + (BBOX[3] - la) * s]);
  const half = ring.length >> 1;
  return [...simplify(ring.slice(0, half + 1), 1.2).slice(0, -1), ...simplify(ring.slice(half), 1.2)];
}

// The satellite in its own frame, centred at 0,0: two panels with their cells, arms, body, dish below, antenna above.
const SAT_PARTS = `<rect x="-192" y="-34" width="130" height="68" rx="6"/><rect x="62" y="-34" width="130" height="68" rx="6"/>
<rect x="-64" y="-6" width="128" height="12"/><rect x="-34" y="-46" width="68" height="92" rx="10"/>
<rect x="-5" y="44" width="10" height="20"/><path d="M-36 64 Q0 106 36 64Z"/><rect x="-4" y="-68" width="8" height="24"/><circle cx="0" cy="-76" r="9"/>`;
const SAT_CELLS = [-192, 62].map((x) => `<line x1="${x + 43.3}" y1="-34" x2="${x + 43.3}" y2="34"/><line x1="${x + 86.7}" y1="-34" x2="${x + 86.7}" y2="34"/><line x1="${x}" y1="0" x2="${x + 130}" y2="0"/>`).join("");
// the corners of the satellite's outline, for the safe-area check
const SAT_CORNERS = [[-192, -34], [-192, 34], [192, -34], [192, 34], [-36, 100], [36, 100], [-9, -85], [9, -85]];
const SAT_ANGLE = -35;

/** Icon layouts. `map` is the map width, `cy` its centre; the satellite is `k` times its own size at (256, `sy`). */
export const LAYOUT = {
  any: { round: 112, map: 440, cy: 262, k: 0.72, sy: 250 },
  maskable: { round: 0, map: 360, cy: 260, k: 0.6, sy: 250 },
  apple: { round: 0, map: 420, cy: 262, k: 0.7, sy: 250 },
  tab: { round: 96, map: 480, cy: 262, k: 0.8, sy: 250 },
};

/** Every drawn point of a layout in icon pixels: the map border and the satellite's corners (for tests). */
export function drawnPoints(outline, L) {
  const r = (SAT_ANGLE * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const sat = SAT_CORNERS.map(([x, y]) => [256 + L.k * (x * c - y * s), L.sy + L.k * (x * s + y * c)]);
  return [...mapPoints(outline, { w: L.map, cy: L.cy }), ...sat];
}

/** A 512×512 icon. */
export function iconSvg(outline, L = LAYOUT.any, C = COLORS) {
  const d = "M" + mapPoints(outline, { w: L.map, cy: L.cy }).map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
  const at = `translate(256 ${L.sy}) rotate(${SAT_ANGLE}) scale(${L.k})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" rx="${L.round}" fill="${C.bg}"/>
<path d="${d}" fill="${C.land}" stroke="${C.border}" stroke-opacity="${C.borderOpacity}" stroke-width="5" stroke-linejoin="round"/>
<g transform="${at}" fill="${C.bg}" stroke="${C.bg}" stroke-width="${(14 / L.k).toFixed(1)}" stroke-linejoin="round">${SAT_PARTS}</g>
<g transform="${at}"><g fill="${C.sat}">${SAT_PARTS}</g><g stroke="${C.bg}" stroke-width="6">${SAT_CELLS}</g></g>
</svg>
`;
}

export const ICONS = [
  { file: "icon-192.png", size: 192, layout: "any" },
  { file: "icon-512.png", size: 512, layout: "any" },
  { file: "icon-maskable-512.png", size: 512, layout: "maskable" },
  { file: "apple-touch-icon.png", size: 180, layout: "apple" },
  { file: "favicon-32.png", size: 32, layout: "tab" },
];

async function main() {
  const outline = await loadOutline();
  const out = new URL("icons/", ROOT);
  await mkdir(out, { recursive: true });
  await writeFile(new URL("icon.svg", out), iconSvg(outline, LAYOUT.any));
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const { file, size, layout } of ICONS) {
    await page.setViewportSize({ width: size, height: size });
    const svg = iconSvg(outline, LAYOUT[layout]).replace('width="512" height="512"', `width="${size}" height="${size}"`);
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.locator("svg").screenshot({ path: new URL(file, out).pathname, omitBackground: true });
    console.log("icons/" + file, size + "×" + size);
  }
  await browser.close();
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
