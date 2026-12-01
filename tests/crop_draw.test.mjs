/* Drawing a field corner by corner, and finding where the phone is (js/crop/draw.js), on a stand-in map. */
import { initPolyDraw, locate } from "../js/crop/draw.js";

/** The parts of a Leaflet map the drawing tool uses, with a way to fire its events. */
function fakeMap() {
  const on = new Map(), keys = new Map();
  const layer = () => ({ addTo() { return this; }, setLatLngs() { return this; }, remove() {} });
  const env = {
    L: { polyline: layer, polygon: layer, circleMarker: layer },
    addEventListener: (k, fn) => keys.set(k, fn), removeEventListener: (k) => keys.delete(k),
  };
  const map = {
    on: (k, fn) => k.split(" ").forEach((e) => on.set(e, fn)), off: (k) => k.split(" ").forEach((e) => on.delete(e)),
    doubleClickZoom: { disable() { map.dbl = false; }, enable() { map.dbl = true; } }, dbl: true,
    getContainer: () => ({ classList: { toggle() {} } }),
  };
  const fire = (k, lat, lng) => on.get(k)?.({ latlng: { lat, lng }, originalEvent: { preventDefault() {} } });
  const key = (k) => keys.get("keydown")?.({ key: k });
  return { map, env, fire, key, listening: () => on.size };
}

export async function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });

  let done = null, cancelled = 0;
  const f = fakeMap();
  const d = initPolyDraw(f.map, { onDone: (r) => { done = r; }, onCancel: () => { cancelled++; }, env: f.env });
  d.start();
  yes("drawing turns off double-click zoom", d.active() && f.map.dbl === false);
  f.fire("click", 50.1, 106.2); f.fire("click", 50.11, 106.2); f.fire("click", 50.11, 106.21);
  f.fire("click", 50.11, 106.21); // Leaflet sends the clicks of a double click before it
  f.fire("dblclick", 50.11, 106.21);
  yes("three corners and a double click make a field", done?.length === 3 && done[2][0] === 50.11 && done[2][1] === 106.21);
  yes("the tool stops and gives the map back", !d.active() && f.map.dbl === true && f.listening() === 0);

  done = null;
  d.start(); f.fire("click", 50.1, 106.2); f.fire("click", 50.11, 106.2); f.fire("dblclick", 50.11, 106.2);
  yes("two corners are not a field", done === null && d.active());
  d.finish();
  yes("finish with two corners does nothing either", done === null && d.active());
  f.key("Escape");
  yes("Esc cancels", cancelled === 1 && !d.active());

  // the phone's position sharpens over a few readings; the first one of 30 m or better is used
  const geo = (readings, fail = null) => ({
    watchPosition(ok, bad) { if (fail) setTimeout(() => bad({ code: fail }), 0); else readings.forEach((r, k) => setTimeout(() => ok({ coords: r }), k)); return 7; },
    clearWatch() {},
  });
  const p = await locate({ geo: geo([{ latitude: 50, longitude: 106, accuracy: 100 }, { latitude: 50.1, longitude: 106.2, accuracy: 20 }]) });
  yes("waits for a reading of 30 m", p.lat === 50.1 && p.lon === 106.2 && p.acc === 20);
  const denied = await locate({ geo: geo([], 1) });
  yes("permission refused", denied.reason === "denied");
  const coarse = await locate({ geo: geo([{ latitude: 50, longitude: 106, accuracy: 400 }]), timeoutMs: 30 });
  yes("only coarse readings until the time runs out", coarse.reason === "coarse" && coarse.best.acc === 400);
  const none = await locate({ geo: null });
  yes("no location service", none.reason === "unavailable");
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: drawing a field and locating the phone", async () => assert.deepEqual((await check()).filter((r) => !r.ok), []));
}
