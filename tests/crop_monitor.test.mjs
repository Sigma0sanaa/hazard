/* Watching many fields (js/crop/monitor.js): which image a field is judged on up to a picked day, and the change. */
import { TREND, clearUpTo, fieldSummary, trendOf } from "../js/crop/monitor.js";

export async function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const field = { id: "a", sown: null, ring: [[50, 106], [50.01, 106], [50.01, 106.01]] };
  const passes = [
    { date: "2026-06-01", share: 0.95 }, { date: "2026-06-10", share: 0.3 }, { date: "2026-06-20", share: 0.9 },
    { date: "2026-07-05", share: null }, { date: "2026-07-15", share: 1 },
  ];
  const means = { "2026-06-01": 0.4, "2026-06-20": 0.55, "2026-07-15": 0.5 };
  const io = { ix: "ndvi", meanOf: async (p) => means[p.date] };

  yes("clear passes up to a day, newest first, cloudy and unjudged ones left out",
    clearUpTo(passes, "2026-07-10").map((p) => p.date).join() === "2026-06-20,2026-06-01");
  const s = await fieldSummary(field, "2026-07-10", passes, io);
  yes("the picked day decides the image", s.date === "2026-06-20" && s.prev === "2026-06-01" && Math.abs(s.delta - 0.15) < 1e-9 && s.day === "2026-07-10");
  const t = await fieldSummary(field, "2026-07-31", passes, io);
  yes("a later day moves to the newer image", t.date === "2026-07-15" && Math.abs(t.delta + 0.05) < 1e-9);
  const one = await fieldSummary(field, "2026-06-05", passes, io);
  yes("one clear image: a mean, no change", one.mean === 0.4 && one.delta === null && !one.none);
  const none = await fieldSummary(field, "2026-05-01", passes, io);
  yes("no clear image yet", none.none && none.mean === null && none.date === null);
  const inf = await fieldSummary(field, "2026-07-31", passes, { ix: "reci", meanOf: async (p) => (p.date === "2026-07-15" ? 2 : Infinity) });
  yes("an infinite earlier mean gives no change, not Infinity", inf.mean === 2 && inf.delta === null);
  yes("trend: down, up, steady and none", trendOf(-TREND) === "down" && trendOf(TREND) === "up" && trendOf(0.005) === "flat" && trendOf(null) === "none" && trendOf(-Infinity) === "none");
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: watching many fields", async () => assert.deepEqual((await check()).filter((r) => !r.ok), []));
}
