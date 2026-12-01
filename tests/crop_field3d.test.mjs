/* The pure steps of the 3D field view (js/crop/field3d.js): the box around the field, an index taken onto the 3D grid. */
import { marginBox, resampleTo } from "../js/crop/field3d.js";

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });

  const f = { ring: [[50.0, 106.0], [50.01, 106.0], [50.01, 106.02], [50.0, 106.02]] };
  const b = marginBox(f, 0.2);
  near("south 20 % of the height below", b.s, 50.0 - 0.002, 1e-12);
  near("east 20 % of the width beyond", b.e, 106.02 + 0.004, 1e-12);

  // a 2 x 2 source over the whole box onto a 4 x 4 target: each source cell fills one quarter
  const src = { west: 0, north: 2, dx: 1, dy: 1, w: 2, h: 2 }, dst = { west: 0, north: 2, dx: 0.5, dy: 0.5, w: 4, h: 4 };
  const v = resampleTo(Float32Array.from([1, 2, 3, 4]), src, dst);
  yes("top left quarter from the first cell", v[0] === 1 && v[1] === 1 && v[4] === 1 && v[5] === 1);
  yes("bottom right from the last", v[15] === 4 && v[10] === 4);
  const wide = { west: -1, north: 3, dx: 1, dy: 1, w: 4, h: 4 };
  const w = resampleTo(Float32Array.from([1, 2, 3, 4]), src, wide);
  yes("outside the source is NaN", Number.isNaN(w[0]) && w[1 * 4 + 1] === 1);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: 3D field view steps", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
