/* Colours of the field rasters. "absolute" spreads the index's own range over the palette, so two fields and two
 * dates compare; "relative" centres the palette on the field's median, so the weaker and stronger parts of one field
 * stand out (as the zone views of farm apps do). Pixels without a value or outside the field stay transparent. */
import { fieldStats } from "./scenes.js";

export const PALETTES = {
  veg: [[166, 97, 26], [223, 194, 125], [245, 245, 200], [128, 205, 120], [26, 140, 60]],   // bare soil → dense green
  water: [[245, 240, 225], [199, 233, 180], [127, 205, 187], [44, 127, 184], [37, 52, 148]], // dry → water
  change: [[202, 0, 32], [244, 165, 130], [247, 247, 247], [146, 197, 222], [5, 113, 176]],  // fell → rose
};

/** Palette colour at t in 0..1 (clamped), linear between stops. */
export function colorAt(pal, t) {
  const x = Math.min(1, Math.max(0, t)) * (pal.length - 1), k = Math.min(pal.length - 2, Math.floor(x)), f = x - k;
  return pal[k].map((v, i) => Math.round(v + f * (pal[k + 1][i] - v)));
}

/** { lo, hi } of the colour scale. `range` is the index's own range. */
export function scaleFor(mode, values, mask, range) {
  if (mode !== "relative") return { lo: range[0], hi: range[1] };
  const s = fieldStats(values, mask);
  if (!s) return { lo: range[0], hi: range[1] };
  const half = Math.max(Math.abs(s.p90 - s.median), Math.abs(s.median - s.p10), 0.02);
  return { lo: s.median - half, hi: s.median + half };
}

/** RGBA bytes of a raster. */
export function paint(values, mask, { palette, lo, hi, alpha = 255 }) {
  const out = new Uint8ClampedArray(values.length * 4);
  for (let i = 0; i < values.length; i++) {
    if (!mask[i] || Number.isNaN(values[i])) continue;
    const [r, g, b] = colorAt(palette, (values[i] - lo) / (hi - lo));
    out.set([r, g, b, alpha], i * 4);
  }
  return out;
}

/** A canvas of the raster on grid `g`, for a map overlay or the 3D ground. */
export function toCanvas(rgba, g, env = globalThis) {
  const cv = typeof env.OffscreenCanvas !== "undefined" && !env.document ? new env.OffscreenCanvas(g.w, g.h) : Object.assign(env.document.createElement("canvas"), { width: g.w, height: g.h });
  cv.getContext("2d").putImageData(new ImageData(rgba, g.w, g.h), 0, 0);
  return cv;
}
