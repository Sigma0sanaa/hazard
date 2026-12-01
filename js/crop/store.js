/* Where the farmer's fields are kept. For now in this browser only (IndexedDB): nothing leaves the device. A backend is
 * five calls on two tables, "fields" and "cache", so the server copy of the later login step can take its place
 * without touching the rest. Cache keys start with the field id and a colon, so removing a field removes its cache. */

const TABLES = ["fields", "cache"];

/** Backend in memory: for the tests, and the shape any other backend follows. */
export function memoryBackend() {
  const t = Object.fromEntries(TABLES.map((n) => [n, new Map()]));
  return {
    get: async (n, k) => t[n].get(k),
    put: async (n, k, v) => { t[n].set(k, structuredClone(v)); },
    del: async (n, k) => { t[n].delete(k); },
    all: async (n) => [...t[n].values()].map((v) => structuredClone(v)),
    keys: async (n) => [...t[n].keys()],
  };
}

/** Backend in this browser's IndexedDB, database "hw-crop". */
export function idbBackend(env = globalThis) {
  let db = null;
  const open = () => (db ??= new Promise((ok, fail) => {
    const rq = env.indexedDB.open("hw-crop", 1);
    rq.onupgradeneeded = () => { for (const n of TABLES) if (!rq.result.objectStoreNames.contains(n)) rq.result.createObjectStore(n); };
    rq.onsuccess = () => ok(rq.result);
    rq.onerror = () => fail(rq.error);
  }));
  const run = async (n, mode, fn) => {
    const d = await open();
    return new Promise((ok, fail) => {
      const rq = fn(d.transaction(n, mode).objectStore(n));
      rq.onsuccess = () => ok(rq.result);
      rq.onerror = () => fail(rq.error);
    });
  };
  return {
    get: (n, k) => run(n, "readonly", (s) => s.get(k)),
    put: (n, k, v) => run(n, "readwrite", (s) => s.put(v, k)),
    del: (n, k) => run(n, "readwrite", (s) => s.delete(k)),
    all: (n) => run(n, "readonly", (s) => s.getAll()),
    keys: (n) => run(n, "readonly", (s) => s.getAllKeys()),
  };
}

export function createStore(backend = idbBackend()) {
  return {
    list: async () => (await backend.all("fields")).sort((a, b) => a.created - b.created),
    get: (id) => backend.get("fields", id),
    async put(field) {
      const prev = await backend.get("fields", field.id);
      const updated = prev ? Math.max(Date.now(), prev.updated + 1) : field.updated ?? Date.now();
      const f = { ...field, updated };
      await backend.put("fields", f.id, f);
      return f;
    },
    async remove(id) {
      await backend.del("fields", id);
      for (const k of await backend.keys("cache")) if (String(k).startsWith(id + ":")) await backend.del("cache", k);
    },
    cacheGet: (key) => backend.get("cache", key),
    cachePut: (key, value) => backend.put("cache", key, value),
  };
}
