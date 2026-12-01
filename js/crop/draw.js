/* Drawing a field corner by corner on the map, and finding where the phone is.
 * A tap or click adds a corner; a double click, the finish button, or a click on the first corner closes the field once
 * it has three corners; Esc cancels. Leaflet sends the two clicks of a double click before it, so a corner repeated in
 * place (within the snap distance of the last one) is dropped.
 * Corners are magnetic: a click within a few screen pixels of the first corner closes the field, and one near a corner
 * or an edge of another field lands exactly on it, so neighbouring fields share their border without gaps or overlaps. */

const SNAP_PX = { mouse: 14, touch: 24 };

/** The point of segment ab nearest to p, all in screen pixels {x, y}. */
export function nearestOnSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return { x: a.x + t * dx, y: a.y + t * dy };
}

export function initPolyDraw(map, { onDone, onCancel = () => {}, snapTo = () => [], env = window }) {
  const L = env.L, style = { color: "#ffeb3b", weight: 2, dashArray: "4 4", interactive: false };
  const dot = { radius: 4, color: "#111", weight: 1, fillColor: "#ffeb3b", fillOpacity: 1, interactive: false };
  const hit = { radius: 9, color: "#ffeb3b", weight: 2, fill: false, interactive: false };
  const touch = !!env.matchMedia?.("(pointer: coarse)").matches;
  const R = touch ? SNAP_PX.touch : SNAP_PX.mouse;
  let pts = [], line = null, marks = [], aim = null, active = false;

  // map.project/unproject at the current zoom: screen pixels, but not rounded to whole ones as latLngToContainerPoint is,
  // so a point snapped to an edge lies on it, not up to half a pixel (metres, zoomed out) beside it
  const px = (p) => map.project(p);
  const ll = (q) => { const g = map.unproject([q.x, q.y]); return [g.lat, g.lng]; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /** Where a click at `p` lands: { p, kind } with kind "first" (closes the field), "last" (a repeat of the last
   * corner), "corner" or "edge" (of another field), or "free". Corners pull before edges; the nearest wins. */
  function snap(p) {
    const q = px(p);
    if (pts.length >= 3 && dist(q, px(pts[0])) <= R) return { p: pts[0], kind: "first" };
    if (pts.length && dist(q, px(pts[pts.length - 1])) <= R) return { p: pts[pts.length - 1], kind: "last" };
    const rings = snapTo() ?? [];
    let best = null, bd = R;
    for (const r of rings) for (const c of r) {
      const d = dist(q, px(c));
      if (d <= bd) { bd = d; best = { p: [c[0], c[1]], kind: "corner" }; }
    }
    if (best) return best;
    bd = R;
    for (const r of rings) {
      const n = r.length;
      for (let k = 0; k < n; k++) {
        const a = px(r[k]), b = px(r[(k + 1) % n]), s = nearestOnSegment(q, a, b), d = dist(q, s);
        if (d <= bd) { bd = d; best = { x: s.x, y: s.y }; }
      }
    }
    if (best) return { p: ll(best), kind: "edge" };
    return { p, kind: "free" };
  }

  const redraw = (hover = null) => {
    const path = hover ? [...pts, hover.p] : pts;
    if (!line) line = L.polyline(path, style).addTo(map); else line.setLatLngs(path);
    marks.forEach((m) => m.remove());
    marks = pts.map((c, k) => L.circleMarker(c, k === 0 && pts.length >= 3 ? { ...dot, radius: 6 } : dot).addTo(map));
    aim?.remove(); aim = null;
    if (hover && hover.kind !== "free" && hover.kind !== "last") aim = L.circleMarker(hover.p, hit).addTo(map);
  };
  const onClick = (e) => {
    const s = snap([e.latlng.lat, e.latlng.lng]);
    if (s.kind === "first") { finish(); return; }
    if (s.kind !== "last") pts.push(s.p);
    redraw();
  };
  const onMove = (e) => { if (pts.length) redraw(snap([e.latlng.lat, e.latlng.lng])); };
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
    marks.forEach((m) => m.remove()); marks = [];
    aim?.remove(); aim = null;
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
