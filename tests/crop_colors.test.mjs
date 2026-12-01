/* Colours of field rasters (js/crop/colors.js): palettes, relative-to-median scale, transparent outside the field. */
import { PALETTES, colorAt, paint, scaleFor } from "../js/crop/colors.js";

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });

  const veg = PALETTES.veg;
  yes("lowest value takes the first colour", colorAt(veg, 0).join() === veg[0].join());
  yes("highest takes the last", colorAt(veg, 1).join() === veg[veg.length - 1].join());
  yes("out of range is clamped", colorAt(veg, 2).join() === veg[veg.length - 1].join() && colorAt(veg, -1).join() === veg[0].join());

  const v = Float32Array.from([0.2, 0.5, 0.8, NaN]), mask = Uint8Array.from([1, 1, 1, 1]);
  const abs = scaleFor("absolute", v, mask, [0, 1]);
  yes("absolute scale keeps the index range", abs.lo === 0 && abs.hi === 1);
  const rel = scaleFor("relative", v, mask, [0, 1]);
  yes("relative scale is centred on the field median", Math.abs((rel.lo + rel.hi) / 2 - 0.5) < 1e-6 && rel.hi > 0.5);

  const px = paint(v, mask, { palette: veg, lo: 0, hi: 1 });
  yes("one RGBA per pixel", px.length === 16);
  yes("pixels without value are transparent", px[15] === 0 && px[3] === 255);
  const outside = paint(Float32Array.from([0.5]), Uint8Array.from([0]), { palette: veg, lo: 0, hi: 1 });
  yes("pixels outside the field are transparent", outside[3] === 0);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: raster colours", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
