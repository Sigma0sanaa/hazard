/* Relative wetness of the field's surface from Sentinel-1 radar, by change detection (Wagner et al. 1999, the method of
 * the TU Wien / Copernicus surface soil moisture products): each pixel's latest VV backscatter in dB is placed between
 * its own driest (5th percentile) and wettest (95th percentile) look of the past 12 months on the same orbit, 0–100 %.
 *
 * It is the top ~5 cm, relative to the pixel itself, not soil moisture in m3/m3: independent tests of such methods give
 * errors of about 0.05–0.09 m3/m3. Frozen ground and snow change backscatter for reasons other than water, so those
 * days are left out of the history and no wetness is shown on them. Tillage changes roughness and can show as a step. */
import { bandOnGrid, search } from "../aoi/stac.js";
import { makeGrid } from "../aoi/raster.js";
import { fieldBox, fieldMask } from "./field.js";

export const RADAR = { months: 12, minScenes: 3, lo: 5, hi: 95, scale: 20 };

/** p-th percentile (0–100) with linear interpolation between ranks; NaN when empty. */
export function percentile(values, p) {
  const v = values.filter((x) => !Number.isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return NaN;
  const x = (p / 100) * (v.length - 1), k = Math.floor(x);
  return k + 1 < v.length ? v[k] + (x - k) * (v[k + 1] - v[k]) : v[k];
}

/** 0–100 % per pixel from the history `stack` (arrays of dB) and the `latest` look; NaN where fewer than
 * RADAR.minScenes looks exist or the pixel never changed. */
export function relativeWetness(stack, latest) {
  const out = new Float32Array(latest.length).fill(NaN);
  for (let i = 0; i < latest.length; i++) {
    if (Number.isNaN(latest[i])) continue;
    const h = [];
    for (const s of stack) if (!Number.isNaN(s[i])) h.push(s[i]);
    if (h.length < RADAR.minScenes) continue;
    const lo = percentile(h, RADAR.lo), hi = percentile(h, RADAR.hi);
    if (!(hi > lo)) continue;
    out[i] = Math.min(100, Math.max(0, (100 * (latest[i] - lo)) / (hi - lo)));
  }
  return out;
}

const VV_DB = { expression: "10*log10(vv)", asset_as_band: "True", rescale: "-40,10" };
const fromDb = (v) => -40 + (v * 50) / 255;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

async function vvOn(g, items) {
  let out = null;
  for (const it of items) out = await bandOnGrid(g, it, VV_DB, fromDb, out);
  return out ?? new Float32Array(g.w * g.h).fill(NaN);
}

/** Wetness of the field on the latest Sentinel-1 look. `frozenOn(date)` (js/crop/weather.js) says whether the ground
 * was frozen or snow-covered that day. Returns `{ date, orbit, values, grid, mask, looks }` or `{ reason }`:
 * "none" (no radar look), "frozen" (the latest look fell on frozen ground or snow), "few_scenes" (history too short). */
export async function wetnessFor(field, now = Date.now(), frozenOn = async () => false) {
  const box = fieldBox(field), to = iso(now), from = iso(now - RADAR.months * 30.44 * 86400000);
  const items = (await search("sentinel-1-rtc", box, from, to)).sort((a, b) => Date.parse(b.properties.datetime) - Date.parse(a.properties.datetime));
  if (!items.length) return { reason: "none" };
  const orbit = items[0].properties["sat:relative_orbit"];
  const byDate = new Map();
  for (const it of items) {
    if (it.properties["sat:relative_orbit"] !== orbit) continue;
    const d = it.properties.datetime.slice(0, 10);
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d).push(it);
  }
  const dates = [...byDate.keys()]; // newest first
  if (await frozenOn(dates[0])) return { reason: "frozen", date: dates[0] };
  const usable = [];
  for (const d of dates) if (!(await frozenOn(d))) usable.push(d);
  if (usable.length < RADAR.minScenes + 1) return { reason: "few_scenes", date: dates[0] };
  const g = makeGrid(box, RADAR.scale), mask = fieldMask(field, g);
  const looks = await Promise.all(usable.map((d) => vvOn(g, byDate.get(d))));
  const values = relativeWetness(looks.slice(1), looks[0]);
  for (let i = 0; i < values.length; i++) if (!mask[i]) values[i] = NaN;
  return { date: usable[0], orbit, values, grid: g, mask, looks: usable.length };
}
