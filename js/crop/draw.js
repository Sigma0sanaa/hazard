/* Drawing a field corner by corner on the map, and finding where the phone is.
 *
 * Drawing: a tap or click adds a corner. Once there are three corners, the moving line snaps to the first corner when
 * the pointer comes within a few pixels of it (`SNAP_PX`, wider on a touch screen); a tap there closes the field. A
 * double click, Enter or the finish button closes it too. Backspace (or Ctrl+Z) takes the last corner back; Esc cancels.
 * Leaflet sends the two clicks of a double click before it, so a corner repeated in place is dropped.
 *
 * Mending: a closed field larger than `maxHa` is not thrown away. The tool turns to mending by itself: every corner
 * becomes a handle that can be dragged, the area is measured as it moves, and the field is handed over only once it
 * is small enough; `shrink` scales it down to the limit at once. `onChange` reports each step ({ mode, corners, ha, big, snapped }) so the panel can show it. */

export const SNAP_PX = { fine: 14, coarse: 26 };

export function initPolyDraw(map, { onDone, onCancel = () => {}, onChange = () => {}, areaHa = () => 0, maxHa = Infinity, env = window }) {
  const L = env.L;
  const lineStyle = { color: "#ffeb3b", weight: 2, dashArray: "4 4", interactive: false };
  const fillStyle = { stroke: false, fillColor: "#ffeb3b", fillOpacity: 0.12, interactive: false };
  let mode = "off", pts = [], hover = null, snapped = false;
  let line = null, shade = null, dots = null, poly = null, handles = [];
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
  const snapPx = () => (env.matchMedia?.("(pointer: coarse)")?.matches ? SNAP_PX.coarse : SNAP_PX.fine);

  /** Whether a pointer event lies within snapping distance of the first corner (only once the field can close). */
  function nearFirst(e) {
    if (pts.length < 3 || !e.containerPoint) return false;
    const a = map.latLngToContainerPoint(L.latLng(pts[0][0], pts[0][1])), b = e.containerPoint;
    return Math.hypot(a.x - b.x, a.y - b.y) <= snapPx();
  }

  /** The ring as it would close now: the corners, and the pointer's place while drawing. */
  const ringNow = () => (mode === "draw" && hover && !snapped ? [...pts, hover] : pts);
  function emit() {
    const r = ringNow(), ha = r.length >= 3 ? areaHa(r) : 0;
    onChange({ mode, corners: pts.length, ha, big: ha > maxHa, snapped });
  }

  function paintDraw() {
    const ll = hover ? [...pts, hover] : pts;
    if (!line) line = L.polyline(ll, lineStyle).addTo(map); else line.setLatLngs(ll);
    const r = ringNow();
    if (!shade) shade = L.polygon(r.length >= 3 ? r : [], fillStyle).addTo(map); else shade.setLatLngs(r.length >= 3 ? r : []);
    const big = r.length >= 3 && areaHa(r) > maxHa;
    line.setStyle?.({ color: big ? "#ff6b6f" : "#ffeb3b" });
    shade.setStyle?.({ fillColor: big ? "#ff6b6f" : "#ffeb3b" });
    dots?.remove();
    dots = L.layerGroup(pts.map((p, k) => L.circleMarker(p, k === 0 && pts.length >= 3
      ? { radius: snapped ? 9 : 6, color: "#101214", weight: 2, fillColor: snapped ? "#46a758" : "#ffeb3b", fillOpacity: 1, interactive: false }
      : { radius: 4, color: "#101214", weight: 1, fillColor: "#ffeb3b", fillOpacity: 1, interactive: false }))).addTo(map);
  }

  const onClick = (e) => {
    if (nearFirst(e)) { close(); return; }
    const p = [e.latlng.lat, e.latlng.lng];
    if (!same(p, pts[pts.length - 1])) pts.push(p);
    snapped = false; paintDraw(); emit();
  };
  const onMove = (e) => {
    if (!pts.length) return;
    snapped = nearFirst(e);
    hover = snapped ? pts[0] : [e.latlng.lat, e.latlng.lng];
    paintDraw(); emit();
  };
  const onDbl = (e) => { e.originalEvent?.preventDefault?.(); close(); };
  const onKey = (e) => {
    if (e.key === "Escape") { stop(); onCancel(); }
    else if (e.key === "Enter") finish();
    else if (mode === "draw" && (e.key === "Backspace" || ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")))) {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return; // typing, not drawing
      e.preventDefault?.(); undo();
    }
  };

  function clearLayers() {
    line?.remove(); shade?.remove(); dots?.remove(); poly?.remove();
    handles.forEach((h) => h.remove());
    line = shade = dots = poly = null; handles = [];
  }

  function start() {
    if (mode !== "off") return;
    mode = "draw"; pts = []; hover = null; snapped = false;
    map.doubleClickZoom.disable();
    map.on("click", onClick); map.on("dblclick", onDbl); map.on("mousemove", onMove);
    env.addEventListener("keydown", onKey);
    map.getContainer().classList.toggle("is-poly", true);
    emit();
  }

  /** Mending a closed ring: each corner a handle to drag; the map's taps no longer add corners. */
  function mend(ring) {
    clearLayers();
    map.off("click", onClick); map.off("dblclick", onDbl); map.off("mousemove", onMove);
    map.getContainer().classList.toggle("is-poly", false);
    mode = "edit"; pts = ring.map((p) => [p[0], p[1]]); hover = null; snapped = false;
    const style = () => { const big = areaHa(pts) > maxHa; return { color: big ? "#ff6b6f" : "#ffeb3b", weight: 2, fillColor: big ? "#ff6b6f" : "#ffeb3b", fillOpacity: 0.15, interactive: false }; };
    poly = L.polygon(pts, style()).addTo(map);
    const coarse = Boolean(env.matchMedia?.("(pointer: coarse)")?.matches), size = coarse ? 26 : 16; // a finger needs a bigger dot
    const icon = L.divIcon({ className: "poly-handle", iconSize: [size, size] });
    handles = pts.map((p, k) => L.marker(p, { draggable: true, icon, keyboard: false, autoPan: true })
      .on("drag", (e) => { const ll = e.target.getLatLng(); pts[k] = [ll.lat, ll.lng]; poly.setLatLngs(pts); poly.setStyle?.(style()); emit(); })
      .addTo(map));
    emit();
  }

  /** Mending: shrinks the field about the mean of its corners until it is just inside the limit, keeping its shape.
   * Area grows with the square of the scale; the measure is not exactly planar, so it is checked and repeated. */
  function shrink() {
    if (mode !== "edit") return null;
    for (let k = 0; k < 6 && areaHa(pts) > maxHa; k++) {
      const f = Math.sqrt((maxHa * 0.995) / areaHa(pts));
      const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
      pts = pts.map((p) => [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]);
    }
    handles.forEach((h, k) => h.setLatLng?.(pts[k]));
    poly.setLatLngs(pts); poly.setStyle?.({ color: "#ffeb3b", fillColor: "#ffeb3b" });
    emit();
    return pts.slice();
  }

  function undo() {
    if (mode !== "draw" || !pts.length) return;
    pts.pop(); snapped = false;
    if (!pts.length) hover = null;
    paintDraw(); emit();
  }

  /** Closes the drawn ring: handed over if it is small enough, mended first if not. */
  function close() {
    if (mode !== "draw" || pts.length < 3) return;
    const ring = pts.slice();
    if (areaHa(ring) > maxHa) mend(ring);
    else done(ring);
  }

  function done(ring) { stop(); onDone(ring); }

  function finish() {
    if (mode === "draw") close();
    else if (mode === "edit" && pts.length >= 3 && areaHa(pts) <= maxHa) done(pts.slice());
  }

  /** Throws the corners away and starts the drawing again. */
  function redraw() { if (mode === "off") return; stop(); start(); }

  function stop() {
    if (mode === "off") return;
    mode = "off";
    map.off("click", onClick); map.off("dblclick", onDbl); map.off("mousemove", onMove);
    env.removeEventListener("keydown", onKey);
    map.doubleClickZoom.enable();
    map.getContainer().classList.toggle("is-poly", false);
    clearLayers();
    pts = []; hover = null; snapped = false;
  }

  return { start, stop, finish, undo, redraw, mend, shrink, active: () => mode !== "off", mode: () => mode, corners: () => pts.length };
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
