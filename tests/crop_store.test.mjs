/* Field store of the crop section (js/crop/store.js), on the memory backend that has the IndexedDB backend's shape. */
import { createStore, memoryBackend } from "../js/crop/store.js";

export async function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });

  const st = createStore(memoryBackend());
  const f = { id: "a1", name: "Нэг", ring: [[50, 106], [50.01, 106], [50.01, 106.01]], created: 1, updated: 1 };
  await st.put(f);
  yes("one field after put", (await st.list()).length === 1);
  await st.put({ ...f, name: "Нэг-2" });
  const got = await st.get("a1");
  yes("put again replaces and moves the update time on", got.name === "Нэг-2" && got.updated > 1 && (await st.list()).length === 1);

  await st.cachePut("a1:ndvi:2026", [{ date: "2026-07-01", mean: 0.5 }]);
  await st.cachePut("b2:ndvi:2026", [1]);
  yes("cache returns what was put", (await st.cacheGet("a1:ndvi:2026"))[0].mean === 0.5);
  yes("missing cache key is undefined", (await st.cacheGet("zz")) === undefined);

  await st.remove("a1");
  yes("remove leaves no field", (await st.list()).length === 0 && (await st.get("a1")) === undefined);
  yes("remove drops the field's cache", (await st.cacheGet("a1:ndvi:2026")) === undefined);
  yes("and keeps other fields' cache", (await st.cacheGet("b2:ndvi:2026"))[0] === 1);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: field store", async () => assert.deepEqual((await check()).filter((r) => !r.ok), []));
}
