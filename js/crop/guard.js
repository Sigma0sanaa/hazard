/* Late answers in the crop panel. Requests take seconds and the farmer may meanwhile pick another field, tab or index,
 * or ask again; an answer is used only if no newer request of its kind was made and the view it was asked for is the
 * one on screen. `view()` returns [field id, tab, index, picked day, season]; a ticket may watch only some of them. */
const SLOT = { id: 0, tab: 1, ix: 2, day: 3, yr: 4 };

export function createGuard(view) {
  const last = new Map();
  return {
    ticket(kind, watch = ["id", "tab", "ix"]) {
      const n = (last.get(kind) ?? 0) + 1, at = view();
      last.set(kind, n);
      return () => last.get(kind) === n && watch.every((k) => view()[SLOT[k]] === at[SLOT[k]]);
    },
  };
}
