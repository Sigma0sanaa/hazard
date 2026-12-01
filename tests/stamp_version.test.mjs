import { test } from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stampHtml, stampJs, stampSite } from "../scripts/stamp-version.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("index.html: styles and scripts from css/ and js/ get the version, other addresses do not", () => {
  const html = '<link rel="stylesheet" href="vendor/leaflet/leaflet.css">\n<link rel="stylesheet" href="css/app.css">\n'
    + '<link rel="icon" href="icons/icon.svg">\n<script type="module" src="js/app.js" onerror="x()"></script>\n<a href="https://x.org/js/a.js">';
  const out = stampHtml(html, "abc123");
  assert.match(out, /href="css\/app\.css\?v=abc123"/);
  assert.match(out, /src="js\/app\.js\?v=abc123"/);
  assert.match(out, /href="vendor\/leaflet\/leaflet\.css"/);
  assert.match(out, /href="icons\/icon\.svg"/);
  assert.match(out, /href="https:\/\/x\.org\/js\/a\.js"/);
});

test("modules: static, side-effect and dynamic relative imports get the version; text and packages do not", () => {
  const code = 'import { a } from "./a.js";\nexport { b } from \'../b/b.js\';\nimport "./side.js";\n'
    + 'const m = await import("../sim3d/scene.js");\nconst s = "from ./x.js";\nimport fs from "node:fs";\nconst t = t("from");';
  const out = stampJs(code, "v1");
  assert.match(out, /from "\.\/a\.js\?v=v1"/);
  assert.match(out, /from '\.\.\/b\/b\.js\?v=v1'/);
  assert.match(out, /import "\.\/side\.js\?v=v1"/);
  assert.match(out, /import\("\.\.\/sim3d\/scene\.js\?v=v1"\)/);
  assert.match(out, /"from \.\/x\.js"/);
  assert.match(out, /from "node:fs"/);
  assert.equal(stampJs(out, "v1").split("?v=v1").length, out.split("?v=v1").length, "an import already stamped is left alone");
});

test("the real site: every relative module address in js/ is stamped, so no module is loaded under two addresses", async () => {
  const site = await mkdtemp(join(tmpdir(), "stamp-"));
  try {
    await cp(join(root, "index.html"), join(site, "index.html"));
    await cp(join(root, "js"), join(site, "js"), { recursive: true });
    const { specs } = await stampSite(site, "t1");
    assert.ok(specs > 50, `only ${specs} imports stamped`);
    const html = await readFile(join(site, "index.html"), "utf8");
    assert.match(html, /src="js\/app\.js\?v=t1"/);
    assert.match(html, /href="css\/app\.css\?v=t1"/);
    const walk = async (d) => (await readdir(d, { withFileTypes: true })).flatMap((e) => (e.isDirectory() ? [] : [join(d, e.name)]))
      .concat(...(await Promise.all((await readdir(d, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => walk(join(d, e.name))))));
    for (const f of (await walk(join(site, "js"))).filter((f) => f.endsWith(".js"))) {
      const left = (await readFile(f, "utf8")).match(/["']\.{1,2}\/[^"'\n]+\.js["']/g) ?? [];
      assert.deepEqual(left, [], `${f}: relative module addresses left without the version`);
    }
    await assert.rejects(stampSite(site, "t1"), /already stamped/);
  } finally {
    await rm(site, { recursive: true, force: true });
  }
});
