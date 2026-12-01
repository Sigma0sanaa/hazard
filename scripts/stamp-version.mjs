#!/usr/bin/env node
/* Stamps the published site with its version, so a browser never mixes the files of two versions.
 *
 * GitHub Pages sends every file with max-age=600: after a new version, a plain reload fetched the new index.html but took
 * css/app.css and js/app.js from the browser's own copy for up to 10 minutes, and the page showed new markup with old
 * styles and scripts (2026-12-01, the hazard bar after the floating notch). With the version in each address
 * (css/app.css?v=<version>), a new version is a new address: the browser has no copy of it and must fetch it.
 *
 * Stamped: the styles and scripts index.html loads from css/ and js/, and every relative module import inside js/
 * (static `from "./x.js"` and dynamic `import("../x.js")`). Every file imports a module with the same stamp, so each
 * module is still loaded once. Run on the assembled folder, never on the repository itself:
 *   node scripts/stamp-version.mjs _site <version>      (pages.yml, vercel-build.sh) */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const tag = (v) => `?v=${encodeURIComponent(v)}`;

/** index.html: href="css/….css" and src="js/….js" (relative, not yet stamped). */
export function stampHtml(html, v) {
  return html.replace(/(\s(?:href|src)=")((?:\.\/)?(?:css|js)\/[^"?#]+\.(?:css|js))(")/g, (_, a, path, b) => a + path + tag(v) + b);
}

/** A module: relative specifiers of `from "…"`, `import "…"` and `import("…")`. */
export function stampJs(code, v) {
  return code.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"'?#\n]+\.js)\2/g, (_, a, q, path) => a + q + path + tag(v) + q);
}

async function jsFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await jsFiles(p)));
    else if (e.name.endsWith(".js")) out.push(p);
  }
  return out;
}

export async function stampSite(site, v) {
  if (!v || /[\s"'<>]/.test(v)) throw new Error("stamp-version: a version without spaces or quotes is needed");
  const index = join(site, "index.html");
  const html = await readFile(index, "utf8"), stamped = stampHtml(html, v);
  if (stamped === html) throw new Error("stamp-version: index.html loads nothing from css/ or js/ (already stamped?)");
  await writeFile(index, stamped);
  let files = 0, specs = 0;
  for (const f of await jsFiles(join(site, "js"))) {
    const code = await readFile(f, "utf8"), out = stampJs(code, v);
    if (out !== code) { files++; specs += out.split(tag(v)).length - 1; await writeFile(f, out); }
  }
  return { files, specs };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [site, v] = process.argv.slice(2);
  if (!site || !v) { console.error("usage: node scripts/stamp-version.mjs <site folder> <version>"); process.exit(2); }
  const { files, specs } = await stampSite(site, v);
  console.log(`Stamped version ${v}: index.html and ${specs} imports in ${files} modules`);
}
