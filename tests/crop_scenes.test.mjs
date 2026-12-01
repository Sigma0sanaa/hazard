/* Clear-scene choice and field statistics of the crop section (js/crop/scenes.js). */
import { CLEAR_MIN, ITEM_LIMIT, clearShare, fieldStats, latestClear, seasonPasses, seasonSeries } from "../js/crop/scenes.js";
import { passes } from "../js/aoi/stac.js";
import { createStore, memoryBackend } from "../js/crop/store.js";

export async function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });

  // scene classes: 4 vegetation, 5 bare, 9 cloud high, 3 cloud shadow; only pixels in the mask count
  const scl = Float32Array.from([4, 4, 5, 4, 9, 4, 5, 4, 4, 3, 9, 9]);
  const mask = Uint8Array.from([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0]);
  near("8 of 10 field pixels clear", clearShare(scl, mask), 0.8, 1e-12);
  yes("no data in the field gives null", clearShare(new Float32Array(4).fill(NaN), Uint8Array.from([1, 1, 0, 0])) === null);
  yes("clear means at least 80 %", CLEAR_MIN === 0.8);

  const list = [{ date: "2026-07-02", share: 0.95 }, { date: "2026-07-20", share: 0.79 }, { date: "2026-07-12", share: 0.8 }];
  yes("latest clear skips 0.79", latestClear(list).date === "2026-07-12");
  yes("an empty season has no clear scene", latestClear([]) === null);
  yes("only cloudy scenes give none", latestClear([{ date: "2026-07-20", share: 0.3 }]) === null);

  const v = Float32Array.from([0.1, 0.2, 0.3, 0.4, NaN, 0.9]), m = Uint8Array.from([1, 1, 1, 1, 1, 0]);
  const s = fieldStats(v, m);
  near("mean leaves out NaN and the outside", s.mean, 0.25, 1e-6);
  near("median of four", s.median, 0.25, 1e-6);
  yes("counted pixels", s.n === 4);
  yes("no pixel gives null", fieldStats(Float32Array.from([NaN]), Uint8Array.from([1])) === null);
  yes("±Infinity pixels (a ratio over a zero band) are left out", fieldStats(Float32Array.from([1, Infinity, -Infinity, 3]), Uint8Array.from([1, 1, 1, 1])).mean === 2);

  // two tiles of one satellite pass arrive seconds apart and are one pass; the next pass is days later
  const it = (t) => ({ properties: { datetime: t } });
  const ps = passes([it("2026-07-12T04:01:10Z"), it("2026-07-12T04:01:30Z"), it("2026-07-15T04:11:00Z")]);
  yes("tiles of one pass group together", ps.length === 2 && ps[0].items.length === 2);

  // the season series reads only the dates it has not read before
  const store = createStore(memoryBackend()), field = { id: "f1" };
  let reads = 0;
  const io = (dates) => ({
    listPasses: async () => dates.map((d) => ({ date: d, share: 0.9, items: [] })),
    meanOf: async (_f, p) => { reads++; return { mean: Number(p.date.slice(8)) / 100 }; },
  });
  const a = await seasonSeries(field, "ndvi", 2026, store, io(["2026-06-01", "2026-06-11"]));
  yes("first call reads two dates", reads === 2 && a.length === 2);
  const b = await seasonSeries(field, "ndvi", 2026, store, io(["2026-06-01", "2026-06-11", "2026-06-21"]));
  yes("second call reads only the new date", reads === 3 && b.length === 3 && b[2].mean === 0.21);
  const c = await seasonSeries(field, "ndvi", 2026, store, { listPasses: async () => [{ date: "2026-07-01", share: 0.3, items: [] }], meanOf: async () => { reads++; return { mean: 1 }; } });
  yes("cloudy passes are not read", reads === 3 && c.every((r) => r.date !== "2026-07-01"));

  // new passes are read several at a time, not one after another
  let now = 0, most = 0;
  const slow = { listPasses: async () => ["06-01", "06-05", "06-09", "06-13", "06-17", "06-21"].map((d) => ({ date: `2025-${d}`, share: 1, items: [] })),
    meanOf: async () => { now++; most = Math.max(most, now); await new Promise((r) => setTimeout(r, 5)); now--; return { mean: 0.5 }; } };
  const par = await seasonSeries({ id: "f2" }, "ndvi", 2025, store, slow);
  yes("reads run side by side", most > 1 && par.length === 6);

  // a field on the corner of four tiles has about 420 items a season: the search must not stop at 200
  let asked = 0;
  const sq = { id: "f3", ring: [[49.05, 105.1], [49.09, 105.1], [49.09, 105.16], [49.05, 105.16]] };
  const item = (t) => ({ properties: { datetime: t } });
  const ioP = (failOn) => ({
    search: async (_c, _b, _f, _t, limit) => { asked = limit; return [item("2025-05-01T04:00:00Z"), item("2025-05-06T04:00:00Z"), item("2025-05-11T04:00:00Z")]; },
    shareOf: async (p) => { if (p.t0 === Date.parse(failOn)) throw new Error("502 data API"); return 0.9; },
  });
  const ps1 = await seasonPasses(sq, 2025, Date.parse("2025-12-01T00:00:00Z"), store, ioP("2025-05-06T04:00:00Z"));
  yes("the season search asks for every item", asked >= ITEM_LIMIT && ITEM_LIMIT >= 2000);
  yes("one failed pass leaves the others judged", ps1.length === 3 && ps1[0].share === 0.9 && ps1[1].share === null && ps1[2].share === 0.9);
  const ps2 = await seasonPasses(sq, 2025, Date.parse("2025-12-01T00:00:00Z"), store, ioP("none"));
  yes("the failed pass is judged again next time", ps2[1].share === 0.9);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: clear scenes and field statistics", async () => assert.deepEqual((await check()).filter((r) => !r.ok), []));
}
