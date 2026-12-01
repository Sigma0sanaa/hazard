/* Watching many fields at once. For each field the farmer ticked: the newest clear Sentinel-2 image up to the day of the
 * date bar, the field mean of its index and the change since the clear image before it. A field is read at 20 m (as
 * the season curve), so the whole list updates in seconds; the field's own view reads it at full detail. */
import { CLEAR_MIN, fieldStats, indexRaster } from "./scenes.js";
import { defaultIndex, indexById } from "./indices.js";

export const SUMMARY_M = 20;
/** A change of the index smaller than this is steady: about the spread of one field's mean between two clear days
 * without any change on the ground (atmosphere, view angle). */
export const TREND = 0.02;

/** "down", "up", "flat", or "none" when there is no change to tell. */
export function trendOf(delta) {
  if (!Number.isFinite(delta)) return "none";
  return delta <= -TREND ? "down" : delta >= TREND ? "up" : "flat";
}

/** The clear passes up to `day`, newest first. */
export const clearUpTo = (passes, day) =>
  passes.filter((p) => p.date <= day && p.share !== null && p.share >= CLEAR_MIN).sort((a, b) => (a.date < b.date ? 1 : -1));

/** Summary of one field up to `day` from its season's passes: `{ ix, day, date, share, prev, mean, delta, none }`.
 * `io.meanOf(pass, ix)` replaces the image reads in the tests. */
export async function fieldSummary(field, day, passes, io = {}) {
  const ix = io.ix ?? defaultIndex({ sown: field.sown, day });
  const clear = clearUpTo(passes, day);
  if (!clear.length) return { ix, day, date: null, share: null, prev: null, mean: null, delta: null, none: true };
  const meanOf = io.meanOf ?? (async (p, id) => {
    const r = await indexRaster(field, p, id, Math.max(SUMMARY_M, indexById(id).scale));
    return fieldStats(r.values, r.mask)?.mean ?? null;
  });
  const [a, b] = await Promise.all([meanOf(clear[0], ix), clear[1] ? meanOf(clear[1], ix) : null]);
  const ok = Number.isFinite(a);
  return { ix, day, date: clear[0].date, share: clear[0].share, prev: clear[1]?.date ?? null,
    mean: ok ? a : null, delta: ok && Number.isFinite(b) ? a - b : null, none: !ok };
}
