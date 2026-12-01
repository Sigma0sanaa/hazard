/* Drawing a field corner by corner, and finding where the phone is (js/crop/draw.js), on a stand-in map. */
import { initPolyDraw, locate } from "../js/crop/draw.js";

/** The parts of a Leaflet map the drawing tool uses, with a way to fire its events. A screen pixel is 1e-5 degree. */
function fakeMap() {
  const on = new Map(), keys = new Map(), markers = [];
  const layer = () => ({ addTo() { return this; }, setLatLngs() { return this; }, setStyle() { return this; }, remove() {} });
  const px = (lat, lng) => ({ x: lng * 1e5, y: -lat * 1e5 });
  const env = {
    L: {
      polyline: layer, polygon: layer, circleMarker: layer, layerGroup: layer, divIcon: (o) => o,
      latLng: (lat, lng) => ({ lat, lng }),
      marker(p) {
        const h = {}, m = { ll: { lat: p[0], lng: p[1] }, on(k, fn) { h[k] = fn; return m; }, addTo() { markers.push(m); return m; }, remove() { markers.splice(markers.indexOf(m), 1); },
          getLatLng: () => m.ll, setLatLng(p) { m.ll = { lat: p[0], lng: p[1] }; return m; }, drag(lat, lng) { m.ll = { lat, lng }; h.drag?.({ target: m }); } };
        return m;
      },
    },
    addEventListener: (k, fn) => keys.set(k, fn), removeEventListener: (k) => keys.delete(k),
  };
  const map = {
    on: (k, fn) => k.split(" ").forEach((e) => on.set(e, fn)), off: (k) => k.split(" ").forEach((e) => on.delete(e)),
    doubleClickZoom: { disable() { map.dbl = false; }, enable() { map.dbl = true; } }, dbl: true,
    getContainer: () => ({ classList: { toggle() {} } }),
    latLngToContainerPoint: (ll) => px(ll.lat, ll.lng),
  };
  const fire = (k, lat, lng) => on.get(k)?.({ latlng: { lat, lng }, containerPoint: px(lat, lng), originalEvent: { preventDefault() {} } });
  const key = (k, extra = {}) => keys.get("keydown")?.({ key: k, preventDefault() {}, ...extra });
  return { map, env, fire, key, markers, listening: () => on.size };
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

  // snapping to the first corner, taking a corner back, and mending a field that is too large
  const area = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][1] * r[i][0] - r[i][1] * r[j][0]; return Math.abs(a) / 2 * 1e6; }; // ha, flat
  const g = fakeMap(), seen = [];
  done = null;
  const e = initPolyDraw(g.map, { onDone: (r) => { done = r; }, onChange: (i) => seen.push(i), areaHa: area, maxHa: 50, env: g.env });
  e.start();
  g.fire("click", 0, 0); g.fire("click", 0, 0.001); g.fire("click", 0.001, 0.001);
  g.fire("mousemove", 0.0005, 0.0005);
  yes("away from the first corner nothing snaps", seen.at(-1).snapped === false);
  g.fire("mousemove", 0.0000005, 0.0000008); // under a pixel from the first corner
  yes("near the first corner the line snaps to it", seen.at(-1).snapped === true && seen.at(-1).ha === 0.5);
  g.key("Backspace");
  yes("Backspace takes the last corner back", e.corners() === 2 && e.active());
  g.fire("click", 0.001, 0.001); g.fire("click", 0.0010001, 0.0010001); // a second corner a pixel away from the third
  g.fire("click", 0.00000001, 0.00000001); // a tap on the snapped first corner closes the field
  yes("a tap on the first corner closes the field without adding a corner", done?.length === 4 && done[0][0] === 0 && done[3][0] === 0.0010001);

  done = null;
  e.start();
  g.fire("click", 0, 0); g.fire("click", 0, 0.01); g.fire("click", 0.01, 0.01); g.fire("click", 0.01, 0); // 100 ha
  g.fire("click", 0, 0);
  yes("a field over the limit is not handed over: mending opens by itself", done === null && e.mode() === "edit" && seen.at(-1).big === true && g.markers.length === 4);
  e.finish();
  yes("finish does nothing while it is still too large", done === null && e.mode() === "edit");
  g.fire("click", 0.02, 0.02);
  yes("while mending, a tap on the map adds no corner", e.corners() === 4);
  const keep = e.corners();
  // shrinking at once: the same shape, just inside the limit, handles moved with it; undone here by drawing it again
  e.redraw(); g.fire("click", 0, 0); g.fire("click", 0, 0.01); g.fire("click", 0.01, 0.01); g.fire("click", 0.01, 0); g.fire("click", 0, 0);
  const small = e.shrink();
  yes("shrink keeps the shape and comes just inside the limit", keep === 4 && small.length === 4 && area(small) <= 50 && area(small) > 49 && Math.abs((small[2][0] - small[0][0]) - (small[2][1] - small[0][1])) < 1e-12
    && g.markers[2].ll.lat === small[2][0] && e.mode() === "edit" && seen.at(-1).big === false);
  e.redraw(); g.fire("click", 0, 0); g.fire("click", 0, 0.01); g.fire("click", 0.01, 0.01); g.fire("click", 0.01, 0); g.fire("click", 0, 0);
  g.markers[2].drag(0.005, 0.005); g.markers[1].drag(0, 0.005); g.markers[3].drag(0.005, 0);
  yes("dragging the corners measures the field again", seen.at(-1).mode === "edit" && seen.at(-1).ha === 25 && seen.at(-1).big === false);
  e.finish();
  yes("once small enough the mended field is handed over", done?.length === 4 && done[2][0] === 0.005 && !e.active() && g.markers.length === 0 && g.map.dbl === true);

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
