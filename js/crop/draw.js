/* Drawing a field corner by corner on the map, and finding where the phone is.
 * A tap or click adds a corner; a double click, or the finish button, closes the field once it has three corners; Esc
 * cancels. Leaflet sends the two clicks of a double click before it, so a corner repeated in place is dropped. */

export function initPolyDraw(map, { onDone, onCancel = () => {}, env = window }) {
  const L = env.L, style = { color: "#ffeb3b", weight: 2, dashArray: "4 4", interactive: false };
  let pts = [], line = null, active = false;
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];

  const redraw = (hover = null) => {
    const ll = hover ? [...pts, hover] : pts;
    if (!line) line = L.polyline(ll, style).addTo(map); else line.setLatLngs(ll);
  };
  const onClick = (e) => {
    const p = [e.latlng.lat, e.latlng.lng];
    if (!same(p, pts[pts.length - 1])) pts.push(p);
    redraw();
  };
  const onMove = (e) => { if (pts.length) redraw([e.latlng.lat, e.latlng.lng]); };
  const onDbl = (e) => { e.originalEvent?.preventDefault?.(); finish(); };
  const onKey = (e) => { if (e.key === "Escape") { stop(); onCancel(); } };

  function start() {
    if (active) return;
    active = true; pts = [];
    map.doubleClickZoom.disable();
    map.on("click", onClick); map.on("dblclick", onDbl); map.on("mousemove", onMove);
    env.addEventListener("keydown", onKey);
    map.getContainer().classList.toggle("is-poly", true);
  }
  function stop() {
    if (!active) return;
    active = false;
    map.off("click", onClick); map.off("dblclick", onDbl); map.off("mousemove", onMove);
    env.removeEventListener("keydown", onKey);
    map.doubleClickZoom.enable();
    map.getContainer().classList.toggle("is-poly", false);
    line?.remove(); line = null;
  }
  function finish() {
    if (pts.length < 3) return;
    const ring = pts.slice();
    stop();
    onDone(ring);
  }
  return { start, stop, finish, active: () => active, corners: () => pts.length };
}

/** Where the phone is: watches the position until a reading is as good as `wantM` metres, or the time runs out.
 * Returns { lat, lon, acc } or { reason: "denied" | "unavailable" | "coarse" | "timeout", best }. */
export function locate({ timeoutMs = 30000, wantM = 30, geo = globalThis.navigator?.geolocation } = {}) {
  if (!geo) return Promise.resolve({ reason: "unavailable", best: null });
  return new Promise((ok) => {
    let best = null, id = null, over = false;
    const end = (v) => { if (over) return; over = true; clearTimeout(timer); if (id !== null) geo.clearWatch(id); ok(v); };
    const timer = setTimeout(() => end(best ? { reason: "coarse", best } : { reason: "timeout", best: null }), timeoutMs);
    id = geo.watchPosition((pos) => {
      const r = { lat: pos.coords.latitude, lon: pos.coords.longitude, acc: pos.coords.accuracy };
      if (!best || r.acc < best.acc) best = r;
      if (r.acc <= wantM) end(r);
    }, (err) => end({ reason: err.code === 1 ? "denied" : "unavailable", best }), { enableHighAccuracy: true, maximumAge: 0, timeout: timeoutMs });
  });
}
