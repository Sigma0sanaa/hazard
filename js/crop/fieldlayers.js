/* Network side of the field layers of js/crop/layers.js: satellite picture, elevation, bare-soil brightness and
 * productivity zones of one field, from the Planetary Computer (only the field's box is sent). */
import { floatOnGrid, rgbOnGrid, search } from "../aoi/stac.js";
import { CLOUDY_SCL, makeGrid } from "../aoi/raster.js";
import { fieldBox, fieldMask } from "./field.js";
import { CLEAR_MIN, indexRaster, mapLimit, seasonPasses, seasonSeries } from "./scenes.js";
import { bareSoilDates, brightnessQuery, elevationStats, peakDate, productivityZones } from "./layers.js";

export const PRODUCTIVITY = { firstYear: 2017, scale: 20 }; // 20 m: zones are field parts of hectares, not single pixels
const SOIL = { seasons: 3, maxPasses: 6, scale: 20 };

/** True-colour picture of a pass on the field (10 m), transparent outside the field. */
export async function satelliteImage(field, pass) {
  const g = makeGrid(fieldBox(field), 10), mask = fieldMask(field, g);
  let rgba = null;
  for (const it of pass.items) rgba = await rgbOnGrid(g, it, { assets: "visual" }, rgba);
  for (let i = 0; i < mask.length; i++) if (!mask[i]) rgba[i * 4 + 3] = 0;
  return { grid: g, rgba, mask };
}

/** Copernicus DEM GLO-30 on the field at 30 m, with its statistics. */
export async function elevation(field) {
  const box = fieldBox(field), g = makeGrid(box, 30), mask = fieldMask(field, g);
  let z = null;
  for (const it of await search("cop-dem-glo-30", box)) z = await floatOnGrid(g, it, { assets: "data" }, z);
  z ??= new Float32Array(g.w * g.h).fill(NaN);
  for (let i = 0; i < z.length; i++) if (!mask[i]) z[i] = NaN;
  return { grid: g, values: z, mask, stats: elevationStats(z, mask) };
}

const median = (a) => { const v = a.filter(Number.isFinite).sort((x, y) => x - y); if (!v.length) return NaN; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };

/** Bare-soil brightness: per-pixel median of the visible reflectance on the latest bare, clear passes of the last
 * three seasons. null when the field was never seen bare. */
export async function soilBrightness(field, store, year) {
  const bare = [];
  for (let y = year; y > year - SOIL.seasons && bare.length < SOIL.maxPasses; y--) {
    const series = await seasonSeries(field, "ndvi", y, store), dates = new Set(bareSoilDates(series));
    const passes = (await seasonPasses(field, y, Date.now(), store)).filter((p) => dates.has(p.date) && p.share >= CLEAR_MIN);
    bare.push(...passes.reverse().slice(0, SOIL.maxPasses - bare.length));
  }
  if (!bare.length) return null;
  const g = makeGrid(fieldBox(field), SOIL.scale), mask = fieldMask(field, g);
  const looks = await mapLimit(bare, 4, async (p) => {
    let v = null, scl = null;
    for (const it of p.items) v = await floatOnGrid(g, it, brightnessQuery(it), v);
    for (const it of p.items) scl = await floatOnGrid(g, it, { assets: "SCL" }, scl);
    for (let i = 0; i < v.length; i++) if (!scl || Number.isNaN(scl[i]) || CLOUDY_SCL.has(scl[i])) v[i] = NaN;
    return v;
  });
  const values = new Float32Array(g.w * g.h).fill(NaN);
  for (let i = 0; i < values.length; i++) if (mask[i]) values[i] = median(looks.map((l) => l[i]));
  return { grid: g, values, mask, dates: bare.map((p) => p.date) };
}

/** Productivity zones from the NDVI peak of every past season since 2017; `step(year)` reports progress. */
export async function productivity(field, store, year, step = () => {}) {
  const rasters = [], dates = [];
  for (let y = year; y >= PRODUCTIVITY.firstYear; y--) {
    step(y);
    const peak = peakDate(await seasonSeries(field, "ndvi", y, store));
    if (!peak) continue;
    const pass = (await seasonPasses(field, y, Date.now(), store)).find((p) => p.date === peak);
    if (!pass) continue;
    const r = await indexRaster(field, pass, "ndvi", PRODUCTIVITY.scale);
    rasters.push(r);
    dates.push(peak);
  }
  if (rasters.length < 2) return null;
  const z = productivityZones(rasters.map((r) => r.values), rasters[0].mask);
  return z && { ...z, grid: rasters[0].grid, mask: rasters[0].mask, dates };
}
