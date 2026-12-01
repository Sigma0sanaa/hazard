/* Which Sentinel-2 passes saw a field clearly, the index raster of one pass, and the season curve of a field.
 * Clouds are judged inside the field by the scene classification (SCL), not by the tile's cloud cover: a tile 30 %
 * cloudy may still show the field clear, and a 5 % tile may have its one cloud over it. Measured in 2026 over
 * Selenge, Darkhan, Töv and Bulgan: about 2–4 clear looks a month, 0–1 in July (docs/LIMITATIONS.md). */
import { bandOnGrid, floatOnGrid, passes, search } from "../aoi/stac.js";
import { CLOUDY_SCL, makeGrid } from "../aoi/raster.js";
import { fieldBox, fieldMask } from "./field.js";
import { indexById, indexQuery } from "./indices.js";

export const CLEAR_MIN = 0.8;   // share of the field's pixels that must be clear
export const SEASON = { from: "04-01", to: "10-31" };
const COARSE_M = 60;            // the clear share is judged on a 60 m grid: SCL itself is 20 m, and the field is small

const SCL_QUERY = { assets: "SCL", rescale: "0,255" };
const PARALLEL = 6;
/** Items a season search may return: a field on the corner of four tiles has about 420 a season (the search's default
 * of 200 kept only August to October there, newest first). */
export const ITEM_LIMIT = 2000;      // requests to the data API at once
const SERIES_M = 20;     // the season curve is a field mean: 20 m pixels give the same mean for a quarter of the bytes

/** fn over `list`, at most `n` at a time; results in the order of `list`. */
export async function mapLimit(list, n, fn) {
  const out = new Array(list.length);
  let next = 0;
  const worker = async () => { while (next < list.length) { const k = next++; out[k] = await fn(list[k], k); } };
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, worker));
  return out;
}
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Share of the field's pixels (mask 1) whose scene class is not cloud, shadow, snow or missing; null with no data. */
export function clearShare(scl, mask) {
  let all = 0, seen = 0, clear = 0;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    all++;
    if (Number.isNaN(scl[i])) continue;
    seen++;
    if (!CLOUDY_SCL.has(scl[i])) clear++;
  }
  return seen ? clear / all : null;
}

/** The newest pass whose clear share reaches CLEAR_MIN, or null. */
export function latestClear(list) {
  return list.filter((p) => p.share !== null && p.share >= CLEAR_MIN).sort((a, b) => (a.date < b.date ? 1 : -1))[0] ?? null;
}

/** Mean, median, 10th and 90th percentile of the field's pixels with a value; null when none has one. */
export function fieldStats(values, mask) {
  const v = [];
  for (let i = 0; i < values.length; i++) if (mask[i] && Number.isFinite(values[i])) v.push(values[i]);
  if (!v.length) return null;
  v.sort((a, b) => a - b);
  const q = (p) => { const x = p * (v.length - 1), k = Math.floor(x); return k + 1 < v.length ? v[k] + (x - k) * (v[k + 1] - v[k]) : v[k]; };
  return { mean: v.reduce((a, b) => a + b, 0) / v.length, median: q(0.5), p10: q(0.1), p90: q(0.9), n: v.length };
}

const ensure = (out, g) => out ?? new Float32Array(g.w * g.h).fill(NaN);
async function sclOn(g, items) {
  let out = null;
  for (const it of items) out = await bandOnGrid(g, it, SCL_QUERY, (v) => v, out);
  return ensure(out, g);
}

/** The season's Sentinel-2 passes over the field with their clear share, oldest first. Shares already judged are kept
 * in `store` (key `<field id>:scl:<year>`) so a pass is judged once. */
export async function seasonPasses(field, year, now = Date.now(), store = null, io = null) {
  const today = iso(now), to = `${year}-${SEASON.to}` < today ? `${year}-${SEASON.to}` : today, from = `${year}-${SEASON.from}`;
  if (to < from) return [];
  const box = fieldBox(field);
  const items = await (io?.search ?? search)("sentinel-2-l2a", box, from, to, ITEM_LIMIT);
  const key = `${field.id}:scl:${year}`, known = (await store?.cacheGet(key)) ?? {};
  const cg = makeGrid(box, COARSE_M), cm = fieldMask(field, cg);
  const shareOf = io?.shareOf ?? (async (p) => clearShare(await sclOn(cg, p.items), cm));
  const ps = passes(items), fresh = {};
  // a pass whose request fails stays unjudged (null) and is not cached, so the next opening tries it again
  await mapLimit(ps, PARALLEL, async (p) => {
    const date = iso(p.t0);
    if (date in known) return;
    try { fresh[date] = await shareOf(p); } catch { fresh[date] = undefined; }
  });
  for (const [d, v] of Object.entries(fresh)) if (v !== undefined) known[d] = v;
  await store?.cachePut(key, known);
  return ps.map((p) => ({ date: iso(p.t0), items: p.items, share: known[iso(p.t0)] ?? null }));
}

/** Index `id` of one pass on the field's grid; pixels outside the field or under cloud are NaN. */
export async function indexRaster(field, pass, id, scale = indexById(id).scale) {
  const g = makeGrid(fieldBox(field), scale), mask = fieldMask(field, g);
  let values = null;
  for (const it of pass.items) values = await floatOnGrid(g, it, indexQuery(id, it), values);
  values = ensure(values, g);
  const scl = await sclOn(g, pass.items);
  // a ratio index (RECI, CIre, MTCI…) over a band that reads 0 gives ±Infinity: that pixel has no value either
  for (let i = 0; i < values.length; i++) if (!mask[i] || Number.isNaN(scl[i]) || CLOUDY_SCL.has(scl[i]) || !Number.isFinite(values[i])) values[i] = NaN;
  return { grid: g, values, mask };
}

/** Field mean of index `id` on every clear pass of the season, oldest first. Means already read stay in `store`
 * (key `<field id>:<index>:<year>`), so opening the field again reads only the new passes. `io` replaces the two
 * network steps in the tests. */
export async function seasonSeries(field, id, year, store, io = null) {
  const listPasses = io?.listPasses ?? ((f, y) => seasonPasses(f, y, Date.now(), store));
  const meanOf = io?.meanOf ?? (async (f, p, ix) => { const r = await indexRaster(f, p, ix, Math.max(SERIES_M, indexById(ix).scale)); return fieldStats(r.values, r.mask); });
  // means kept before ±Infinity pixels were dropped are read again
  const key = `${field.id}:${id}:${year}`, cached = ((await store.cacheGet(key)) ?? []).filter((r) => Number.isFinite(r.mean));
  const have = new Map(cached.map((r) => [r.date, r]));
  const todo = (await listPasses(field, year)).filter((p) => !have.has(p.date) && p.share !== null && p.share >= CLEAR_MIN);
  await mapLimit(todo, PARALLEL, async (p) => { const s = await meanOf(field, p, id); if (s) have.set(p.date, { date: p.date, mean: s.mean }); });
  const series = [...have.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  await store.cachePut(key, series);
  return series;
}
