/* Field layers beyond the indices (js/crop/layers.js): productivity zones, soil sampling points, bare-soil brightness,
 * elevation. */
import { BARE_NDVI, ZONES, bareSoilDates, brightnessQuery, elevationStats, peakDate, productivityZones, samplingPoints } from "../js/crop/layers.js";

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });

  // three years on 6 pixels: 0–1 always weak, 5 always strong; 4 is strong in two years of three, weak in the middle one
  const mask = Uint8Array.from([1, 1, 1, 1, 1, 1]);
  const years = [[0.3, 0.32, 0.5, 0.6, 0.8, 0.82], [0.2, 0.22, 0.78, 0.45, 0.42, 0.75], [0.4, 0.41, 0.55, 0.5, 0.9, 0.85]].map((a) => Float32Array.from(a));
  const z = productivityZones(years, mask);
  yes("weak pixels are the low zone, strong ones the high", z.zone[0] === ZONES.low && z.zone[1] === ZONES.low && z.zone[4] === ZONES.high && z.zone[5] === ZONES.high);
  yes("steady pixels agree in every year", z.stable[0] === 1 && z.stable[5] === 1);
  near("a pixel out of its zone in one year of three is 2/3 stable", z.stable[4], 2 / 3, 1e-6); // stored as float32
  yes("years used", z.years === 3);
  yes("fewer than 2 years make no zones", productivityZones(years.slice(0, 1), mask) === null);
  const nanYear = Float32Array.from([NaN, NaN, NaN, NaN, NaN, NaN]);
  yes("a year with no data does not count", productivityZones([years[0], nanYear], mask) === null);

  // sampling points: as many as asked, spread by zone area, inside the field
  const w = 20, h = 10, grid = { west: 106, north: 50.1, dx: 0.001, dy: 0.001, w, h };
  const zone = new Uint8Array(w * h), m = new Uint8Array(w * h).fill(1);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) zone[r * w + c] = c < 5 ? ZONES.low : c < 15 ? ZONES.mid : ZONES.high;
  const pts = samplingPoints(zone, grid, m, 8);
  yes("eight points", pts.length === 8);
  const per = (k) => pts.filter((p) => p.zone === k).length;
  yes("split by zone area 25/50/25 %", per(ZONES.low) === 2 && per(ZONES.mid) === 4 && per(ZONES.high) === 2);
  yes("points lie in their zone", pts.every((p) => zone[p.r * w + p.c] === p.zone));
  yes("points are numbered from 1", pts.map((p) => p.n).join() === "1,2,3,4,5,6,7,8");
  const d = (a, b) => Math.hypot(a.r - b.r, a.c - b.c);
  const mid = pts.filter((p) => p.zone === ZONES.mid);
  yes("points of a zone are spread, not bunched", d(mid[0], mid[1]) >= 3 && d(mid[2], mid[3]) >= 3);
  yes("a point carries its position", Math.abs(pts[0].lat - (50.1 - (pts[0].r + 0.5) * 0.001)) < 1e-12);

  // bare-soil brightness reads the visible bands in reflectance, offset by baseline
  const q = brightnessQuery({ properties: { "s2:processing_baseline": "05.10" } });
  yes("brightness is the mean of B2, B3, B4 without the offset", q.expression.includes("B02") && q.expression.includes("B03") && q.expression.includes("B04") && q.expression.includes("-1000"));
  const series = [{ date: "2025-04-20", mean: 0.12 }, { date: "2025-05-05", mean: 0.18 }, { date: "2025-06-20", mean: 0.6 }, { date: "2025-09-25", mean: 0.15 }];
  yes("bare dates are those with field NDVI below the limit", BARE_NDVI === 0.2 && bareSoilDates(series).join() === "2025-04-20,2025-05-05,2025-09-25");
  yes("the peak date of a season", peakDate(series) === "2025-06-20" && peakDate([]) === null);

  const zz = Float32Array.from([600, 602, 610, NaN]), mm = Uint8Array.from([1, 1, 1, 1]);
  const e = elevationStats(zz, mm);
  yes("elevation range of the field", e.min === 600 && e.max === 610 && e.range === 10);
  near("mean elevation", e.mean, 604, 1e-9);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: productivity, sampling, soil brightness, elevation", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
