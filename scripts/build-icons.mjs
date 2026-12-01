// Writes the app icons in icons/: the mark that draws itself while something is computed (js/logo.js), standing still,
// in gold on green. Run once after the mark or the colours change, then commit icons/:
//   node scripts/build-icons.mjs
// The PNGs are drawn by Chromium through Playwright (require('playwright') must resolve; it is not a dependency of the site).
//
// Sizes and safe areas:
//   icon-192.png, icon-512.png    manifest "any": rounded square, used by desktop Chrome/Edge and Android without masks
//   icon-maskable-512.png         manifest "maskable": full bleed; Android crops it to its own shape, so the mark stays
//                                 inside the centred circle of radius 40% of the width (web.dev, "maskable icon")
//   apple-touch-icon.png (180)    iPhone/iPad home screen: full bleed square, iOS rounds the corners itself
//   favicon-32.png, icon.svg      browser tab
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { S, A1, A2, SAT } from "../js/logo.js";

export const GREEN = "#14573A";
export const GREEN_DARK = "#0D3F29";
export const GOLD = "#E8B830";

// The mark's own box (the viewBox of js/logo.js): x 30.8–495.2, y 32.6–548.1.
const BOX = { x: 30.8, y: 32.6, w: 464.4, h: 515.5 };

/** The mark in gold, `h` units tall in a square of side 512, centred. */
function mark(h) {
  const k = h / BOX.h;
  const tx = 256 - (BOX.x + BOX.w / 2) * k;
  const ty = 256 - (BOX.y + BOX.h / 2) * k;
  const sat = SAT.replace('stroke="#B8965A"', `stroke="${GOLD}" stroke-width="6.5"`).replace('class="bl-body"', `fill="${GOLD}"`);
  return `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})">
<g fill="${GOLD}" stroke="${GOLD}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path mask="url(#gap)" d="${A1}"/><path mask="url(#gap)" d="${A2}"/><path d="${S}"/>
</g>${sat}</g>`;
}

/** A 512×512 icon. `round` is the corner radius of the green square (0 = full bleed), `h` the height of the mark. */
export function iconSvg({ round = 0, h = 320 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GREEN}"/><stop offset="1" stop-color="${GREEN_DARK}"/></linearGradient>
<mask id="gap" maskUnits="userSpaceOnUse" x="0" y="0" width="520" height="560"><rect width="520" height="560" fill="#fff"/><path d="${S}" fill="#000" stroke="#000" stroke-width="15" stroke-linejoin="round"/></mask>
</defs>
<rect width="512" height="512" rx="${round}" fill="url(#bg)"/>
${mark(h)}
</svg>
`;
}

// Mark heights (of 512): "any" fills the rounded square like an app icon; maskable keeps every point of the mark inside
// the 40% safe circle (checked in tests/icons.test.mjs); iOS rounds only the corners, so it sits between the two.
export const ICONS = [
  { file: "icon-192.png", size: 192, round: 112, h: 330 },
  { file: "icon-512.png", size: 512, round: 112, h: 330 },
  { file: "icon-maskable-512.png", size: 512, round: 0, h: 290 },
  { file: "apple-touch-icon.png", size: 180, round: 0, h: 320 },
  { file: "favicon-32.png", size: 32, round: 96, h: 380 },
];

async function main() {
  const out = new URL("../icons/", import.meta.url);
  await mkdir(out, { recursive: true });
  await writeFile(new URL("icon.svg", out), iconSvg({ round: 112, h: 330 }));
  const require = createRequire(import.meta.url);
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const { file, size, round, h } of ICONS) {
    await page.setViewportSize({ width: size, height: size });
    const svg = iconSvg({ round, h }).replace('width="512" height="512"', `width="${size}" height="${size}"`);
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.locator("svg").screenshot({ path: new URL(file, out).pathname, omitBackground: true });
    console.log("icons/" + file, size + "×" + size);
  }
  await browser.close();
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
