/* Late answers in the crop panel (js/crop/guard.js): an answer counts only if no newer request of its kind was made
 * and the view it was asked for (field, tab, index) is still the one on screen. */
import { createGuard } from "../js/crop/guard.js";

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });

  const view = { id: "a", tab: "index", ix: "ndvi" };
  const g = createGuard(() => [view.id, view.tab, view.ix]);
  const first = g.ticket("raster");
  yes("a fresh ticket is valid", first());
  const second = g.ticket("raster");
  yes("a newer ticket of the same kind makes the older one stale", !first() && second());
  const other = g.ticket("series");
  yes("tickets of other kinds do not interfere", second() && other());
  view.ix = "ndre";
  yes("changing the index makes earlier tickets stale", !second() && !other());
  const t3 = g.ticket("raster");
  view.tab = "change";
  yes("changing the tab too", !t3());
  view.tab = "index";
  yes("coming back to the same view is fine: the answer fits it again", t3());
  const t4 = g.ticket("wet", ["id"]);
  view.tab = "wet"; view.ix = "msavi2";
  yes("a ticket may watch the field only", t4());
  view.id = "b";
  yes("and goes stale when the field changes", !t4());
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: stale answers", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
