/* Radar relative wetness of the crop section (js/crop/radar.js): change detection between each pixel's own driest
 * and wettest look of the past year. */
import { RADAR, percentile, relativeWetness } from "../js/crop/radar.js";

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });

  yes("settings", RADAR.months === 12 && RADAR.minScenes === 3 && RADAR.lo === 5 && RADAR.hi === 95);
  near("5th percentile of -20..-12 by steps of 2", percentile([-20, -18, -16, -14, -12], 5), -19.6, 1e-9);
  near("95th percentile", percentile([-12, -14, -16, -18, -20], 95), -12.4, 1e-9);

  const stack = [-20, -18, -16, -14, -12].map((v) => Float32Array.from([v, v, -15, v]));
  stack[0][3] = NaN;
  const w = relativeWetness(stack, Float32Array.from([-16, -25, -15, -13]));
  near("-16 sits halfway: 50 %", w[0], 50, 1e-4);
  yes("below the driest look stays at 0 %", w[1] === 0);
  yes("a pixel that never changed has no wetness", Number.isNaN(w[2]));
  yes("missing looks are left out, the rest still count", Number.isFinite(w[3]) && w[3] > 50);
  const two = relativeWetness(stack.slice(0, 2), Float32Array.from([-19, -19, -19, -19]));
  yes("fewer than 3 looks give no wetness", two.every(Number.isNaN));
  yes("a missing latest look gives no wetness", Number.isNaN(relativeWetness(stack, Float32Array.from([NaN, -16, -16, -16]))[0]));
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: radar relative wetness", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
