/* Where the crop helper sits (js/crop/helper.js): the free spot of the screen nearest to where it already is, clear of the
 * panels, the open windows and the field's results. Pure: rectangles in, a corner out, so it is tested without a browser.
 *
 * A spot's cost is the area it would cover of each obstacle times the obstacle's weight (a result counts more than a
 * button), plus a small pull towards where the helper is now, so it only moves when something new covers it, and moves
 * as little as it can. A spot that covers nothing always wins over one that covers anything. */

/** Area shared by two rectangles {x, y, w, h}. */
export const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Weighted area of `obstacles` a box at `r` covers. */
export const covered = (r, obstacles) => obstacles.reduce((c, o) => c + overlap(r, o) * (o.weight ?? 1), 0);

const steps = (lo, hi, step) => {
  const out = [];
  for (let v = lo; v < hi; v += step) out.push(v);
  out.push(hi); // the far edge itself, whatever the step
  return out;
};

/** Top-left corner for a box of `size` {w, h} inside `view` {w, h}, avoiding `obstacles` [{x, y, w, h, weight}].
 * `from`: where the box is now (null: no pull, the lower right corner is preferred, where people look last).
 * Returns { x, y, cost, clear } — clear when the box covers no obstacle at all. */
export function freeSpot({ view, size, obstacles, from = null, margin = 12, step = 16, pull = 6 }) {
  const maxX = view.w - size.w - margin, maxY = view.h - size.h - margin;
  if (maxX < margin || maxY < margin) { // the screen is smaller than the box: the lower right, as far as it goes
    const x = Math.max(0, Math.min(margin, maxX)), y = Math.max(0, maxY);
    return { x, y, cost: covered({ x, y, ...size }, obstacles), clear: false };
  }
  const xs = steps(margin, maxX, step), ys = steps(margin, maxY, step);
  if (from) { // the spot where it is now is always a candidate, so a helper already clear never moves by rounding
    const fx = Math.min(maxX, Math.max(margin, from.x)), fy = Math.min(maxY, Math.max(margin, from.y));
    xs.push(fx); ys.push(fy);
  }
  let best = null;
  for (const x of xs) for (const y of ys) {
    const area = covered({ x, y, w: size.w, h: size.h }, obstacles);
    const move = from ? Math.hypot(x - from.x, y - from.y) * pull : (maxX - x) + (maxY - y) * 0.5;
    // an uncovered spot beats any covered one: the move only decides among spots of the same kind
    const cost = area > 0 ? 1e9 + area + move : move;
    if (!best || cost < best.cost) best = { x, y, cost, area };
  }
  return { x: best.x, y: best.y, cost: best.area, clear: best.area === 0 };
}

/** The largest of `sizes` (largest first) that fits somewhere without covering anything weighted `heavy` or more; the
 * last size when none does. Returns { size, spot, index }. */
export function fitFirst({ view, sizes, obstacles, from = null, heavy = 2, ...opts }) {
  const strong = obstacles.filter((o) => (o.weight ?? 1) >= heavy);
  for (let i = 0; i < sizes.length; i++) {
    const s = freeSpot({ view, size: sizes[i], obstacles, from, ...opts });
    const hits = covered({ x: s.x, y: s.y, ...sizes[i] }, strong);
    if (hits === 0 || i === sizes.length - 1) return { size: sizes[i], spot: s, index: i };
  }
  return null; // unreachable: the loop returns at the last size
}
