/* The field in 3D: the chosen index of the latest clear image laid on the ground (Copernicus DEM GLO-30) inside the
 * field, the clearest Sentinel-2 colour picture of the same days around it. A view of slopes and hollows where water
 * gathers, not a model run. Uses the 3D scene of the hazard models (js/sim3d/scene.js). */
import { el } from "../dom.js";
import { fieldBox } from "./field.js";
import { indexById } from "./indices.js";
import { indexRaster } from "./scenes.js";
import { PALETTES, paint, scaleFor, toCanvas } from "./colors.js";
import { CT } from "./text.js";

const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

/** The field's box widened by `k` of its height and width on every side. */
export function marginBox(field, k = 0.2) {
  const b = fieldBox(field), dy = (b.n - b.s) * k, dx = (b.e - b.w) * k;
  return { s: b.s - dy, n: b.n + dy, w: b.w - dx, e: b.e + dx };
}

/** Values of grid `src` taken onto grid `dst` by the nearest cell; NaN outside `src`. */
export function resampleTo(values, src, dst) {
  const out = new Float32Array(dst.w * dst.h).fill(NaN);
  for (let r = 0; r < dst.h; r++) {
    const sr = Math.floor((src.north - (dst.north - (r + 0.5) * dst.dy)) / src.dy);
    if (sr < 0 || sr >= src.h) continue;
    for (let c = 0; c < dst.w; c++) {
      const sc = Math.floor((dst.west + (c + 0.5) * dst.dx - src.west) / src.dx);
      if (sc >= 0 && sc < src.w) out[r * dst.w + c] = values[sr * src.w + sc];
    }
  }
  return out;
}

/** Opens the 3D window for `field` on `pass` with index `id`. */
export async function openField3d(field, pass, id, { lang = "mn" } = {}) {
  const t = CT[lang] ?? CT.mn;
  const [{ createScene, autoExaggeration }, { grid3d, terrain, cellMetres }, { backdrop }] = await Promise.all([
    import("../sim3d/scene.js"), import("../sim3d/inputs.js"), import("../aoi/backdrop.js")]);
  const steps = el("div", { class: "crop3d-steps", role: "status", "aria-live": "polite" });
  const view = el("div", { class: "crop3d-view" }, steps), status = el("p", { class: "note", text: t.loading });
  /** One grey line per step at the foot of the dark view; a finished step gets a tick and dims. */
  const step = (k) => steps.appendChild(el("p", { text: t.s3d[k] }));
  const done = (p) => { p.classList.add("done"); p.textContent = "✓ " + p.textContent; };
  const track = (k, work) => { const p = step(k); return work.then((v) => (done(p), v)); };
  let scene = null, raf = 0;
  const close = () => { cancelAnimationFrame(raf); scene?.dispose(); box.remove(); };
  const box = el("section", { class: "crop3d glass", role: "dialog", "aria-label": t.open3d },
    el("header", {}, el("b", { text: `${indexById(id).name[lang] ?? indexById(id).name.mn} · ${pass.date}` }), el("button", { type: "button", class: "av-btn", text: "×", "aria-label": "×", onclick: close })),
    view, status);
  document.body.append(box);
  const tick = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)));
  try {
    const g = grid3d(marginBox(field));
    const [{ z }, r, sat] = await Promise.all([
      track("dem", terrain(g)),
      track("calc", indexRaster(field, pass, id)),
      track("img", backdrop(g, iso(Date.parse(pass.date) - 3 * DAY), iso(Date.parse(pass.date) + 4 * DAY)).catch(() => null)),
    ]);
    if (!box.isConnected) return;
    step("draw"); await tick();
    const values = resampleTo(r.values, r.grid, g), mask = resampleTo(Float32Array.from(r.mask), r.grid, g).map((v) => (v === 1 ? 1 : 0));
    const pal = id === "mndwi" || id === "ndwi" || id === "ndmi" ? PALETTES.water : PALETTES.veg;
    const idx = toCanvas(paint(values, mask, { palette: pal, ...scaleFor("absolute", values, mask, indexById(id).range) }), g, window);
    const ground = sat?.canvas ?? Object.assign(document.createElement("canvas"), { width: g.w, height: g.h });
    ground.getContext("2d").drawImage(idx, 0, 0);
    if (!box.isConnected) return;
    scene = createScene(view, { north: lang === "en" ? "N" : "Х" });
    scene.resize();
    let zmin = Infinity, zmax = -Infinity; for (const v of z) { if (v < zmin) zmin = v; if (v > zmax) zmax = v; }
    const m = cellMetres(g);
    scene.setExaggeration(autoExaggeration(zmax - zmin, Math.max(g.w * m.x, g.h * m.y)));
    scene.setGround(g, z, ground);
    status.textContent = ""; steps.remove();
    const loop = (now) => { raf = requestAnimationFrame(loop); scene.render(now / 1000); };
    raf = requestAnimationFrame(loop);
  } catch (e) { steps.remove(); status.textContent = t.failed + e.message; }
}
