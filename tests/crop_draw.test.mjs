/* Drawing a field corner by corner, and finding where the phone is (js/crop/draw.js), on a stand-in map. */
import { initPolyDraw, locate, nearestOnSegment } from "../js/crop/draw.js";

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
    // a flat screen of 10 000 pixels per degree, enough for distances of a few pixels
    project: (p) => ({ x: p[1] * 1e4, y: -p[0] * 1e4 }),
    unproject: ([x, y]) => ({ lat: -y / 1e4, lng: x / 1e4 }),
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

  // magnetic corners: 1 px = 0.0001°; the mouse pulls from 14 px
  done = null;
  d.start(); f.fire("click", 50.1, 106.2); f.fire("click", 50.11, 106.2); f.fire("click", 50.11, 106.21);
  f.fire("click", 50.1008, 106.2005); // 9 px from the first corner
  yes("a click near the first corner closes the field without a fourth corner", done?.length === 3 && done[0][0] === 50.1 && !d.active());

  done = null;
  d.start(); f.fire("click", 50.1, 106.2); f.fire("click", 50.1003, 106.2002);
  yes("a second click within reach of the last corner is the same corner", d.corners() === 1);
  d.stop();

  const other = [[50.2, 106.3], [50.21, 106.3], [50.21, 106.31], [50.2, 106.31]];
  const g = fakeMap();
  const e = initPolyDraw(g.map, { onDone: (r) => { done = r; }, snapTo: () => [other], env: g.env });
  done = null;
  e.start();
  g.fire("click", 50.2006, 106.3007); // 9 px from a corner of the other field
  g.fire("click", 50.205, 106.3009); // 9 px east of its west edge
  g.fire("click", 50.205, 106.29);  // far from everything
  g.fire("dblclick", 50.205, 106.29);
  yes("a corner near another field's corner lands on it", done?.[0][0] === 50.2 && done[0][1] === 106.3);
  yes("a corner near another field's edge lands on the edge", Math.abs(done?.[1][1] - 106.3) < 1e-9 && Math.abs(done?.[1][0] - 50.205) < 1e-9);
  yes("a corner far from everything stays where it was put", done?.[2][0] === 50.205 && done[2][1] === 106.29);

  const q = nearestOnSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 }), end = nearestOnSegment({ x: 15, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 });
  yes("nearest point of a segment, inside and past its end", q.x === 5 && q.y === 0 && end.x === 10 && end.y === 0);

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
