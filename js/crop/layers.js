/* Field layers beyond the indices, after the layers of farm apps (OneSoil: productivity map, soil brightness,
 * elevation, soil sampling zones), each with its method written out.
 *  - Productivity zones: OneSoil describes them as the parts of a field that keep a high or low NDVI season after season,
 *    read at the stage when NDVI follows yield best, from at least two seasons (help.onesoil.ai, "Analyzing field data").
 *    Here each season's image is its clear pass of highest field NDVI; each pixel's yearly NDVI is taken relative to the
 *    field median of that year (so a dry year does not lower every pixel), averaged over the years, and split into
 *    thirds of the field: low, middle, high. Stability is the share of years in which the pixel fell in the same third.
 *    The exact OneSoil algorithm is not published; this is our reading of it.
 *  - Soil sampling points: as many as asked, shared among the zones by area (at least one per zone), placed in each zone
 *    by farthest-point sampling, starting from the point deepest inside the zone.
 *  - Soil brightness: mean visible reflectance (B2, B3, B4) on dates when the field is bare (field NDVI < 0.2), as
 *    OneSoil reads soil on ploughed images; darker soil usually holds more humus. Relative to the field only.
 *  - Elevation: Copernicus DEM GLO-30 on the field. */
import { ref } from "./indices.js";

export const ZONES = { low: 1, mid: 2, high: 3 };
export const BARE_NDVI = 0.2;

const quantile = (sorted, p) => { const x = p * (sorted.length - 1), k = Math.floor(x); return k + 1 < sorted.length ? sorted[k] + (x - k) * (sorted[k + 1] - sorted[k]) : sorted[k]; };
const inMask = (v, mask) => { const a = []; for (let i = 0; i < v.length; i++) if (mask[i] && Number.isFinite(v[i])) a.push(v[i]); return a.sort((x, y) => x - y); };
const third = (v, lo, hi) => (v < lo ? ZONES.low : v > hi ? ZONES.high : ZONES.mid);

/** Zones from one peak-NDVI raster per season on the same grid. null with fewer than 2 seasons that have data. */
export function productivityZones(years, mask) {
  const use = years.filter((v) => inMask(v, mask).length >= 0.5 * mask.reduce((a, b) => a + b, 0) && inMask(v, mask).length > 0);
  if (use.length < 2) return null;
  const n = mask.length, score = new Float32Array(n).fill(NaN), count = new Uint8Array(n);
  const yearly = use.map((v) => {
    const s = inMask(v, mask), med = quantile(s, 0.5), lo = quantile(s, 1 / 3), hi = quantile(s, 2 / 3);
    return { v, med, lo, hi };
  });
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue;
    let sum = 0, k = 0;
    for (const y of yearly) if (Number.isFinite(y.v[i])) { sum += y.v[i] / y.med - 1; k++; }
    if (k) { score[i] = sum / k; count[i] = k; }
  }
  const s = inMask(score, mask), lo = quantile(s, 1 / 3), hi = quantile(s, 2 / 3);
  const zone = new Uint8Array(n), stable = new Float32Array(n).fill(NaN);
  for (let i = 0; i < n; i++) {
    if (!mask[i] || Number.isNaN(score[i])) continue;
    zone[i] = third(score[i], lo, hi);
    let same = 0;
    for (const y of yearly) if (Number.isFinite(y.v[i]) && third(y.v[i], y.lo, y.hi) === zone[i]) same++;
    stable[i] = same / count[i];
  }
  return { zone, stable, score, years: use.length };
}

/** Distance (in cells, 8-neighbour chamfer) from each cell of `inside` to the nearest cell outside it. */
function depth(inside, w, h) {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = inside[i] ? 1e9 : 0;
  const pass = (r0, r1, dr, c0, c1, dc) => {
    for (let r = r0; r !== r1; r += dr) for (let c = c0; c !== c1; c += dc) {
      const i = r * w + c;
      if (!d[i]) continue;
      for (const [a, b, k] of [[-dr, 0, 1], [0, -dc, 1], [-dr, -dc, 1.414], [-dr, dc, 1.414]]) {
        const rr = r + a, cc = c + b, v = rr < 0 || rr >= h || cc < 0 || cc >= w ? 0 : d[rr * w + cc];
        if (v + k < d[i]) d[i] = v + k;
      }
    }
  };
  pass(0, h, 1, 0, w, 1);
  pass(h - 1, -1, -1, w - 1, -1, -1);
  return d;
}

/** `n` soil sampling points over the zones of grid `g`: [{ n, zone, r, c, lat, lon }]. */
export function samplingPoints(zone, g, mask, n) {
  const area = {};
  for (let i = 0; i < zone.length; i++) if (mask[i] && zone[i]) area[zone[i]] = (area[zone[i]] ?? 0) + 1;
  const kinds = Object.keys(area).map(Number).sort((a, b) => a - b), total = kinds.reduce((a, k) => a + area[k], 0);
  if (!total || n < 1) return [];
  // largest remainder, with at least one point per zone when there are enough points
  const want = kinds.map((k) => (n * area[k]) / total), take = want.map(Math.floor);
  if (n >= kinds.length) take.forEach((v, j) => { if (!v) take[j] = 1; });
  let left = n - take.reduce((a, b) => a + b, 0);
  const order = want.map((v, j) => [v - Math.floor(v), j]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0; k = (k + 1) % order.length) { take[order[k][1]]++; left--; }
  for (let k = order.length - 1; left < 0; k = (k + order.length - 1) % order.length) { const j = order[k][1]; if (take[j] > 1) { take[j]--; left++; } }
  const out = [];
  kinds.forEach((kind, j) => {
    const inside = new Uint8Array(zone.length);
    for (let i = 0; i < zone.length; i++) inside[i] = mask[i] && zone[i] === kind ? 1 : 0;
    const deep = depth(inside, g.w, g.h), cells = [];
    for (let i = 0; i < zone.length; i++) if (inside[i]) cells.push(i);
    const near = new Float32Array(cells.length).fill(Infinity);
    for (let p = 0; p < take[j]; p++) {
      let best = -1, bestScore = -1;
      cells.forEach((i, q) => { const s = Math.min(near[q], 1e6) * 1000 + deep[i]; if (s > bestScore) { bestScore = s; best = q; } });
      if (best < 0) break;
      const i = cells[best], r = Math.floor(i / g.w), c = i % g.w;
      out.push({ zone: kind, r, c, lat: g.north - (r + 0.5) * g.dy, lon: g.west + (c + 0.5) * g.dx });
      cells.forEach((k, q) => { const dd = Math.hypot(Math.floor(k / g.w) - r, (k % g.w) - c); if (dd < near[q]) near[q] = dd; });
    }
  });
  return out.map((p, k) => ({ n: k + 1, ...p }));
}

/** Data API query: mean visible reflectance of an L2A item. */
export function brightnessQuery(item) {
  const off = Number(item.properties["s2:processing_baseline"]) >= 4;
  return { expression: `((${ref("B02", off)}+${ref("B03", off)}+${ref("B04", off)})/3)`, asset_as_band: "True" };
}

/** Dates of a field's NDVI series when it was bare. */
export const bareSoilDates = (series) => series.filter((r) => r.mean < BARE_NDVI).map((r) => r.date);

/** Date of highest field NDVI of a season, or null. */
export const peakDate = (series) => (series.length ? series.reduce((a, b) => (b.mean > a.mean ? b : a)).date : null);

/** Lowest, highest, mean height and range of the field (m). */
export function elevationStats(z, mask) {
  const v = inMask(z, mask);
  if (!v.length) return null;
  return { min: v[0], max: v[v.length - 1], range: v[v.length - 1] - v[0], mean: v.reduce((a, b) => a + b, 0) / v.length };
}
