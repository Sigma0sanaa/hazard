/* Soil of a field from the cropland soil map (data/soil.geojson.gz, made by pipeline/build_soil.py).
 *
 * What the codes mean is read from the map itself, no legend was found (reports/Тариалангийн хөрсний зургийн код.md):
 *  - S_mech (mech): 63 heavy loam, 64 light loam, 65 medium loam, 66 sandy loam, 67 probably sand, from the old Kachinskii
 *    indices beside them (хш/лс → 64, дш/сс → 65, хүш → 63, эл/сп → 66); 60–62 unknown.
 *  - Wind_deg 10xx and Wat_deg 11xx: xx = 00 not recorded, 01–05 a degree, weakest first (inferred). Erosion is filled
 *    in for only 4.8 % of the map, so 00 is "not recorded", never "no erosion".
 * Water a soil holds for plants is the class mean of Saxton & Rawls (2006), a general table, not measured in Mongolia. */
import { bytes } from "../dataset.js";
import { pointInPolygon } from "../geo.js";
import { fieldMask } from "./field.js";

export const MECH = { 63: "heavy_loam", 64: "light_loam", 65: "medium_loam", 66: "sandy_loam", 67: "sand" };
/** Plant-available water, % of volume (Saxton & Rawls 2006 class means at 2.5 % organic matter). */
export const PAW_PCT = { sand: 5, sandy_loam: 10, light_loam: 14, medium_loam: 14, heavy_loam: 14, clay: 12 };

export const textureOf = (mech) => MECH[mech] ?? "unknown";

/** Water (mm) plants could use in the top `depthCm` at relative wetness `wetPct` (radar), or null for unknown texture. */
export function topWaterMm(wetPct, mech, depthCm = 20) {
  const paw = PAW_PCT[textureOf(mech)];
  return paw === undefined ? null : (wetPct / 100) * (paw / 100) * depthCm * 10;
}

/** "none_recorded", or the wind and water degrees (1–5, null where not recorded). */
export function erosionLabel(wind, wat) {
  const w = wind % 100, a = wat % 100;
  if (!w && !a) return "none_recorded";
  return { wind: w || null, water: a || null };
}

export async function loadSoil(url = "data/soil.geojson.gz") {
  try { return JSON.parse(new TextDecoder().decode(await bytes(url))); } catch { return null; }
}

/** Outer and inner rings of a feature as arrays of [lat, lon] polygons with holes. */
function polysOf(geom) {
  const list = geom.type === "Polygon" ? [geom.coordinates] : geom.type === "MultiPolygon" ? geom.coordinates : [];
  return list.map((rings) => rings.map((r) => r.map(([lo, la]) => [la, lo])));
}
const inPoly = (lat, lon, rings) => pointInPolygon(lat, lon, rings[0]) && !rings.slice(1).some((h) => pointInPolygon(lat, lon, h));

const boxes = new WeakMap();
function boxOf(f) {
  if (!boxes.has(f)) {
    let s = 90, n = -90, w = 180, e = -180;
    for (const rings of polysOf(f.geometry)) for (const [la, lo] of rings[0]) { s = Math.min(s, la); n = Math.max(n, la); w = Math.min(w, lo); e = Math.max(e, lo); }
    boxes.set(f, { s, n, w, e, polys: polysOf(f.geometry) });
  }
  return boxes.get(f);
}

/** Soils inside a field by the share of its pixels on grid `g`, largest first, with the strongest recorded erosion.
 * null when the field lies off the map. */
export function soilOfField(fc, field, g) {
  const mask = fieldMask(field, g), fb = { s: g.north - g.h * g.dy, n: g.north, w: g.west, e: g.west + g.w * g.dx };
  const cand = fc.features.filter((f) => { const b = boxOf(f); return b.s <= fb.n && b.n >= fb.s && b.w <= fb.e && b.e >= fb.w; });
  const count = new Map();
  let all = 0;
  for (let r = 0; r < g.h; r++) for (let c = 0; c < g.w; c++) {
    if (!mask[r * g.w + c]) continue;
    all++;
    const lat = g.north - (r + 0.5) * g.dy, lon = g.west + (c + 0.5) * g.dx;
    const f = cand.find((x) => { const b = boxOf(x); return lat >= b.s && lat <= b.n && lon >= b.w && lon <= b.e && b.polys.some((p) => inPoly(lat, lon, p)); });
    if (f) count.set(f, (count.get(f) ?? 0) + 1);
  }
  if (!count.size) return null;
  const merged = new Map();
  for (const [f, k] of count) {
    const p = f.properties, key = `${p.sub}:${p.mech}`;
    const m = merged.get(key) ?? { sub: p.sub, name: p.name, mech: p.mech, texture: textureOf(p.mech), share: 0 };
    m.share += k / all;
    merged.set(key, m);
  }
  let wind = null, water = null;
  for (const f of count.keys()) {
    const e = erosionLabel(f.properties.wind, f.properties.wat);
    if (e === "none_recorded") continue;
    if (e.wind && (!wind || e.wind > wind)) wind = e.wind;
    if (e.water && (!water || e.water > water)) water = e.water;
  }
  return { parts: [...merged.values()].sort((a, b) => b.share - a.share), erosion: wind || water ? { wind, water } : "none_recorded" };
}
