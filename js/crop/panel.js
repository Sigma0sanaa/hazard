/* The crop section: the farmer's list of fields in the left panel, with the fields he ticked watched together (js/crop/
 * monitor.js), adding a field (where I am, draw, file), and the view of one field: the latest clear Sentinel-2 index on the map, the season curve, the change since the previous
 * clear image, radar wetness, weather and soil. Everything runs in the browser; the field's shape never leaves it
 * (only its box and centre go to the Planetary Computer and Open-Meteo). */
import { el, svg } from "../dom.js";
import { makeGrid } from "../aoi/raster.js";
import { CT, fill } from "./text.js";
import { CROPS, FIELD, checkRing, fieldBox, fieldHa, fromGeoJSON, fromKml, newField, ringHa, toGeoJSON } from "./field.js";
import { GROUPS, defaultIndex, indexById } from "./indices.js";
import { createStore } from "./store.js";
import { CLEAR_MIN, fieldStats, indexRaster, latestClear, mapLimit, seasonPasses, seasonSeries } from "./scenes.js";
import { fieldSummary, trendOf } from "./monitor.js";
import { addIcon } from "./addicons.js";
import { wetnessFor } from "./radar.js";
import { fieldForecast, fieldWeather, makeFrozenOn } from "./weather.js";
import { openWeather } from "./weatherview.js";
import { ZONES, samplingPoints } from "./layers.js";
import { elevation, productivity, satelliteImage, soilBrightness } from "./fieldlayers.js";
import { loadSoil, soilOfField, textureOf, topWaterMm } from "./soil.js";
import { PALETTES, paint, scaleFor, toCanvas } from "./colors.js";
import { initPolyDraw, locate } from "./draw.js";
import { createGuard } from "./guard.js";

const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const FIRST_YEAR = 2017; // Sentinel-2 L2A over Mongolia, both satellites
const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? "—" : v.toFixed(d));
const FRESH_MS = 6 * 3600000; // a watched field's summary of today is read again after this
const TREND_COL = { down: "#e5484d", up: "#46a758", flat: "#f5c04a", none: "#ffffff" };
const paletteOf = (id) => (id === "mndwi" || id === "ndwi" || id === "ndmi" ? PALETTES.water : PALETTES.veg);

/** The season a day belongs to: April to October of its year; January to March still show last year's season. */
export const seasonYear = (day) => (Number(day.slice(5, 7)) >= 4 ? Number(day.slice(0, 4)) : Number(day.slice(0, 4)) - 1);

/** A screen too small to draw beside the whole panel: a phone held either way. While drawing there the panel shrinks to
 * a short line and its buttons, and the rest of the page steps aside (css/crop.css, js/app.js syncCropDrawing). */
export const DRAW_COMPACT = "(max-width: 720px), (max-height: 520px)";
export const drawCompact = (env = globalThis) => Boolean(env.matchMedia?.(DRAW_COMPACT)?.matches);
/** Below this zoom a tap is far wider than a field: the drawing asks to zoom in first. */
export const DRAW_MIN_ZOOM = 12;

export function createCropPanel({ map, root, getLang, store = createStore(), busy = () => {}, onClose = () => {}, open3d = null, onState = () => {} }) {
  const L = window.L;
  const T = () => CT[getLang()] ?? CT.mn;
  const st = { fields: [], view: "list", id: null, tab: "index", indexId: null, layer: "index", extra: null, points: null, nPoints: 12, scale: "absolute", msg: "", soil: undefined, token: 0, dayToken: 0, shown: false,
    day: iso(Date.now()), season: null, dayDirty: false };
  // The day of the date bar: the field shows its season's newest clear image up to that day, and the radar looks back from it.
  const today = () => iso(Date.now());
  const dayEnd = () => Math.min(Date.now(), Date.parse(st.day + "T23:59:59Z"));
  const yearNow = () => seasonYear(st.day);
  const outlines = L.layerGroup(), overlay = L.layerGroup();
  const draw = initPolyDraw(map, {
    onDone: (ring) => { st.draw = null; st.ring = ring; st.view = "form"; render(); },
    onCancel: () => { st.draw = null; overlay.clearLayers(); st.view = "list"; render(); },
    // a change of mode (drawing -> mending) rebuilds the panel; a moved corner only rewrites the line under the help
    onChange: (info) => { const turned = info.mode !== st.draw?.mode; st.draw = info; if (turned) render(); else drawStatus(); },
    areaHa: ringHa, maxHa: FIELD.maxKm2 * 100,
  });
  let drawEls = null; // the status line and finish button of the drawing view, rewritten as the pointer moves
  map.on("zoomend", () => drawStatus()); // the line asks to zoom in until the map is close enough
  // a phone turned on its side may change between the short and the full drawing view
  window.matchMedia?.(DRAW_COMPACT)?.addEventListener?.("change", () => { if (st.view === "draw") render(); });
  const current = () => st.fields.find((f) => f.id === st.id) ?? null;
  const guard = createGuard(() => [st.id, st.tab, st.layer === "index" ? st.indexId : "x:" + st.layer, st.day, yearNow()]);
  const summaries = new Map(); // field id -> { ix, day, mean, date, delta, at } for the list, of the day it was made for
  const say = (m) => { st.msg = m; render(); };
  const watched = (f) => f.watch !== false; // a field is watched unless the farmer took its tick off

  /** The season's passes of a field, searched once and shared by the list and the field's view. A season with a pass
   * left unjudged (a failed request) is searched again next time. */
  const seasons = new Map();
  function passesOf(f, year) {
    const key = `${f.id}:${year}`, had = seasons.get(key);
    if (had && !had.retry) return had.p;
    const p = seasonPasses(f, year, Date.now(), store);
    const entry = { p, retry: false };
    seasons.set(key, entry);
    p.then((all) => { entry.retry = all.some((x) => x.share === null); }, () => seasons.delete(key));
    return p;
  }

  async function reload() {
    st.fields = await store.list();
    for (const f of st.fields) if (!summaries.has(f.id)) { const v = await store.cacheGet(`${f.id}:summary`); if (v) summaries.set(f.id, v); }
    drawOutlines();
  }

  /** What the list says about a field: the index mean of its latest clear image, the change, the date. */
  async function saveSummary() {
    const f = current(), r = st.raster;
    if (!f || !r || !st.latest) return;
    const s = fieldStats(r.values, r.mask);
    if (!s) return;
    const prev = (st.series ?? []).filter((q) => q.date < st.latest.date).pop();
    const v = { ix: st.indexId, day: st.day, mean: s.mean, date: st.latest.date, share: st.latest.share, prev: prev?.date ?? null,
      delta: prev && Number.isFinite(prev.mean) ? s.mean - prev.mean : null, at: Date.now() };
    summaries.set(f.id, v);
    drawOutlines();
    if (st.day === today()) await store.cachePut(`${f.id}:summary`, v); // a day picked in the past is shown, not kept
  }

  /** Watched fields: coloured by the change of their index (red down, green up, amber steady); others thin and dashed. */
  function drawOutlines() {
    outlines.clearLayers();
    for (const f of st.fields) {
      const on = f.id === st.id, w = watched(f), v = summaries.get(f.id);
      const col = on ? "#ffeb3b" : !w ? "#9aa0a6" : TREND_COL[v && v.day === st.day ? trendOf(v.delta) : "none"];
      L.polygon(f.ring, { color: col, weight: on ? 2.5 : w ? 2 : 1, dashArray: w || on ? null : "4 4", fill: !on, fillColor: col, fillOpacity: w ? 0.12 : 0.04 })
        .on("click", () => { if (!draw.active()) openField(f.id); }).bindTooltip(f.name).addTo(outlines); // while drawing, the tap is a corner
    }
  }

  /* ---------------------------------------------------------------- watching many fields */
  const stale = (v) => !v || v.day !== st.day || v.error || (st.day === today() && Date.now() - (v.at ?? 0) > FRESH_MS);
  let monToken = 0;

  /** Brings the summary of every watched field to the day of the date bar: two fields at a time, without covering the
   * screen, each shown as soon as it is known. `all` reads fresh ones again too. */
  async function refreshWatched(all = false) {
    const tk = ++monToken, day = st.day;
    const todo = st.fields.filter((f) => watched(f) && (all || stale(summaries.get(f.id))));
    if (!todo.length) { st.mon = null; if (st.view === "list") render(); return; }
    st.mon = { done: 0, n: todo.length, ids: new Set(todo.map((f) => f.id)) };
    if (st.view === "list") render();
    await mapLimit(todo, 2, async (f) => {
      if (tk !== monToken) return;
      let v;
      try { v = { ...(await fieldSummary(f, day, await passesOf(f, seasonYear(day)))), at: Date.now() }; }
      catch (e) { v = { day, error: e.message, at: Date.now() }; }
      if (tk !== monToken) return;
      summaries.set(f.id, v);
      if (day === today() && !v.error) await store.cachePut(`${f.id}:summary`, v);
      st.mon.done++; st.mon.ids.delete(f.id);
      drawOutlines();
      if (st.view === "list") render();
    });
    if (tk !== monToken) return;
    st.mon = null;
    if (st.view === "list") render();
  }

  async function setWatch(ids, on) {
    for (const f of st.fields.filter((x) => ids.includes(x.id) && watched(x) !== on)) await store.put({ ...f, watch: on });
    await reload();
    render();
    if (on) refreshWatched();
  }

  /** The line under a field's name in the list. */
  function statusOf(f) {
    const t = T(), v = summaries.get(f.id);
    if (!watched(f)) return el("span", { class: "mon-off", text: t.mon_off });
    if (st.mon?.ids.has(f.id) && (!v || v.day !== st.day)) return el("span", { text: t.mon_wait });
    if (!v || v.day !== st.day) return el("span", { text: "—" });
    if (v.error) return el("span", { class: "warn", text: t.failed + v.error });
    if (v.none || !Number.isFinite(v.mean)) return el("span", { text: fill(t.mon_noimg, { d: v.day }) });
    const ix = indexById(v.ix), tr = trendOf(v.delta), age = Math.round((Date.now() - Date.parse(v.date)) / DAY);
    const arrow = tr === "down" ? "▼" : tr === "up" ? "▲" : tr === "flat" ? "≈" : "";
    return el("span", {},
      `${ix?.name[getLang()] ?? ix?.name.mn ?? v.ix} ${fmt(v.mean)} `,
      Number.isFinite(v.delta) ? el("b", { class: "tr-" + tr, text: `${arrow}${fmt(Math.abs(v.delta))}` }) : null,
      ` · ${v.date} (${age < 1 ? t.today : fill(t.ago, { d: age })})`);
  }

  /* ---------------------------------------------------------------- list */
  function listView() {
    const t = T(), n = st.fields.filter(watched).length, allOn = n === st.fields.length;
    const items = st.fields.map((f) => el("li", { class: "crop-li" + (watched(f) ? " on" : "") },
      el("input", { type: "checkbox", class: "crop-watch", checked: watched(f), title: t.watch, "aria-label": `${t.watch}: ${f.name}`, onchange: (e) => setWatch([f.id], e.target.checked) }),
      el("button", { type: "button", class: "crop-item", onclick: () => openField(f.id) },
        el("b", { text: f.name }), el("span", { text: `${t.crops[f.crop] ?? f.crop} · ${Math.round(fieldHa(f))} ${t.ha}` }), statusOf(f))));
    const head = st.fields.length ? el("div", { class: "crop-mon" },
      el("span", { text: st.mon ? fill(t.mon_busy, { k: st.mon.done, n: st.mon.n }) : fill(t.mon_head, { n, m: st.fields.length, d: st.day }) }),
      el("button", { type: "button", class: "btn", text: allOn ? t.mon_none : t.mon_all, onclick: () => setWatch(st.fields.map((f) => f.id), !allOn) }),
      el("button", { type: "button", class: "btn", text: t.mon_refresh, disabled: !n || Boolean(st.mon), onclick: () => refreshWatched(true) }),
      el("button", { type: "button", class: "btn", text: t.show_all, onclick: fitAll })) : null;
    return [
      el("h3", { text: t.title }),
      addSection(),
      head,
      st.fields.length ? el("ol", { class: "crop-list" }, ...items) : el("p", { class: "note", text: t.empty }),
      st.fields.length ? el("p", { class: "note small", text: t.mon_note }) : null,
      st.fields.length ? el("div", { class: "crop-row" }, el("button", { type: "button", class: "btn", text: t.export, onclick: exportFile })) : null,
      el("p", { class: "note small", text: t.day_hint }),
      el("p", { class: "note small", text: t.only_here }),
    ];
  }

  /** "Add a field": one button that opens the three ways (where I am, draw, a file), each with a line on when to use
   * it. Open by itself while there is no field yet. */
  function addSection() {
    const t = T(), open = st.adding || !st.fields.length;
    const way = (icon, title, note, attrs, ...kids) => el(attrs.tag ?? "button", { class: "crop-way", ...(attrs.tag ? {} : { type: "button", onclick: attrs.onclick }) },
      addIcon(icon), el("span", {}, el("b", { text: title }), el("small", { text: note })), ...kids);
    return el("section", { class: "crop-add" + (open ? " open" : "") },
      el("button", { type: "button", class: "crop-add-btn", "aria-expanded": String(open), onclick: () => { st.adding = !open; render(); } },
        el("span", { class: "crop-add-plus", "aria-hidden": "true", text: open ? "−" : "+" }), el("b", { text: t.add_title })),
      open ? el("div", { class: "crop-ways" },
        way("draw", t.add_draw_map, t.add_draw_d, { onclick: startDraw }),
        way("here", t.add_here, t.add_here_d, { onclick: () => { st.adding = false; addHere(); } }),
        way("file", t.import, t.add_file_d, { tag: "label" }, el("input", { type: "file", accept: ".geojson,.json,.kml", hidden: true, onchange: (e) => { st.adding = false; importFile(e.target.files[0]); } }))) : null);
  }

  function startDraw() { st.adding = false; st.view = "draw"; st.msg = ""; st.draw = null; render(); draw.start(); }

  /** All the fields on the map, when the farmer asks: entering the section no longer flies to them by itself. */
  function fitAll() {
    if (!st.fields.length) return;
    const b = st.fields.map(fieldBox).reduce((a, c) => ({ s: Math.min(a.s, c.s), n: Math.max(a.n, c.n), w: Math.min(a.w, c.w), e: Math.max(a.e, c.e) }));
    const side = root.closest(".side") ?? root, right = Math.max(0, side.getBoundingClientRect().right);
    map.fitBounds([[b.s, b.w], [b.n, b.e]], { paddingTopLeft: [right + 40, 80], paddingBottomRight: [80, 150], maxZoom: 14 });
  }

  async function addHere() {
    const t = T();
    say(t.locating);
    const p = await locate();
    if (p.reason === "denied") return say(t.loc_denied);
    if (p.reason === "unavailable" || p.reason === "timeout") return say(t.loc_unavail);
    const pos = p.reason ? p.best : p;
    map.setView([pos.lat, pos.lon], pos.acc <= 30 ? 16 : 14);
    L.circle([pos.lat, pos.lon], { radius: pos.acc, color: "#3987e5", weight: 1, fillOpacity: 0.1, interactive: false }).addTo(overlay);
    st.msg = fill(p.reason ? t.loc_coarse : t.loc_ok, { m: Math.round(pos.acc) });
    st.view = "draw";
    render();
    draw.start();
  }

  const haText = (ha) => Math.round(ha).toLocaleString("en-US").replace(/,/g, " ");
  /** The line under the drawing help: corners and area as they stand, and what a tap would do now. */
  function drawStatus() {
    if (!drawEls || st.view !== "draw") return;
    const t = T(), d = st.draw ?? { mode: "draw", corners: 0, ha: 0, big: false, snapped: false };
    const text = d.mode === "edit" ? fill(d.big ? t.edit_big : t.edit_ok, { ha: haText(d.ha) })
      : d.snapped ? t.draw_snap
      : d.big ? fill(t.draw_big, { ha: haText(d.ha) })
      : d.corners ? fill(t.draw_stat, { n: d.corners, ha: haText(d.ha) })
      : map.getZoom() < DRAW_MIN_ZOOM ? t.draw_zoom : "";
    drawEls.status.textContent = text;
    const far = d.mode === "draw" && !d.corners && map.getZoom() < DRAW_MIN_ZOOM;
    drawEls.status.className = "note crop-draw-stat" + (d.big || far ? " warn" : d.snapped ? " ok" : "");
    drawEls.finish.disabled = d.mode === "edit" ? d.big : d.corners < 3;
    if (drawEls.undo) drawEls.undo.disabled = !d.corners;
  }

  /** Shrinks a field being mended to the limit and shows all of it, clear of this panel and of the date bar. */
  function shrinkField() {
    const r = draw.shrink();
    if (!r) return;
    const side = (root.closest(".side") ?? root).getBoundingClientRect();
    // on a phone the panel is a strip across the top: the field goes below it, not beside it
    map.fitBounds(L.latLngBounds(r), drawCompact() ? { paddingTopLeft: [30, Math.max(0, side.bottom) + 30], paddingBottomRight: [30, 90] }
      : { paddingTopLeft: [Math.max(0, side.right) + 30, 80], paddingBottomRight: [80, 150] });
  }

  function drawView() {
    const t = T(), editing = st.draw?.mode === "edit";
    const cancel = () => { draw.stop(); st.draw = null; overlay.clearLayers(); st.view = "list"; render(); };
    drawEls = {
      status: el("p", { class: "note crop-draw-stat" }),
      finish: el("button", { type: "button", class: "btn", text: t.finish, onclick: () => draw.finish() }),
      undo: editing ? null : el("button", { type: "button", class: "btn", text: t.undo, title: "Backspace", onclick: () => draw.undo() }),
    };
    const help = el("p", { class: "note", text: editing ? t.edit_help : t.draw_help }), day = el("p", { class: "note small", text: t.day_hint });
    const row = el("div", { class: "crop-row" },
      drawEls.finish,
      editing ? el("button", { type: "button", class: "btn", text: t.redraw, onclick: () => draw.redraw() }) : drawEls.undo,
      editing ? el("button", { type: "button", class: "btn", text: t.shrink, onclick: shrinkField }) : null,
      el("button", { type: "button", class: "btn", text: t.cancel, onclick: cancel }));
    // on a phone: one short line, the status and the buttons; the full help folds away under them
    const out = drawCompact()
      ? [el("p", { class: "note crop-draw-short", text: editing ? t.edit_short : t.draw_short }), drawEls.status, row,
        el("details", { class: "fold crop-draw-more" }, el("summary", { text: t.draw_more }), help, day)]
      : [help, drawEls.status, day, row];
    queueMicrotask(drawStatus);
    return out;
  }

  /* ---------------------------------------------------------------- form */
  function formView() {
    const t = T(), f = st.id && st.view === "edit" ? current() : null;
    const name = el("input", { class: "field", value: f?.name ?? "", placeholder: t.name });
    const crop = el("select", { class: "field" }, ...CROPS.map((c) => el("option", { value: c, text: t.crops[c], selected: (f?.crop ?? "wheat") === c })));
    const sown = el("input", { class: "field", type: "date", value: f?.sown ?? "" });
    const yr = seasonYear(iso(Date.now()));
    const fallow = el("input", { type: "checkbox", checked: Boolean(f?.fallowYears?.includes(yr)) });
    const why = f ? null : checkRing(st.ring ?? []);
    const save = async () => {
      if (f) {
        const fy = new Set(f.fallowYears); fallow.checked ? fy.add(yr) : fy.delete(yr);
        await store.put({ ...f, name: name.value.trim() || f.name, crop: crop.value, sown: sown.value || null, fallowYears: [...fy].sort() });
        await reload(); st.view = "field"; render(); return;
      }
      const nf = newField({ name: name.value, crop: crop.value, sown: sown.value || null, ring: st.ring });
      if (fallow.checked) nf.fallowYears = [yr];
      await store.put(nf); overlay.clearLayers(); await reload(); openField(nf.id);
    };
    return [
      why ? el("p", { class: "note warn", text: t.err[why] }) : null,
      el("label", { class: "crop-lab" }, t.name, name),
      el("label", { class: "crop-lab" }, t.crop, crop),
      el("label", { class: "crop-lab" }, t.sown, sown),
      el("label", { class: "check" }, fallow, el("span", { text: t.fallow })),
      el("div", { class: "crop-row" },
        el("button", { type: "button", class: "btn", text: t.save, disabled: Boolean(why), onclick: save }),
        el("button", { type: "button", class: "btn", text: t.cancel, onclick: () => { overlay.clearLayers(); st.view = f ? "field" : "list"; render(); } })),
    ];
  }

  async function importFile(file) {
    const t = T();
    if (!file) return;
    try {
      const text = await file.text();
      const r = /\.kml$/i.test(file.name) ? fromKml(text) : fromGeoJSON(JSON.parse(text));
      for (const f of r.fields) await store.put(f);
      await reload();
      refreshWatched();
      say([fill(t.imported, { n: r.fields.length }), ...[...new Set(r.errors)].map((e) => t.err[e] ?? e)].join(" "));
    } catch (e) { say(fill(t.import_err, { e: e.message })); }
  }

  function exportFile() {
    const blob = new Blob([JSON.stringify(toGeoJSON(st.fields), null, 1)], { type: "application/geo+json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `talbai_${iso(Date.now())}.geojson` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  /* ---------------------------------------------------------------- one field */
  async function openField(id) {
    draw.stop();
    st.id = id; st.view = "field"; st.tab = "index"; st.msg = ""; st.pick = false; st.layer = "index"; st.extra = null; st.points = null;
    const f = current();
    st.indexId = defaultIndex({ sown: f.sown, day: st.day });
    st.season = null; st.passes = null; st.latest = null; st.raster = null; st.series = null; st.past = null; st.weather = null; st.soilInfo = undefined; st.wet = null; st.change = null; st.dayDirty = false; st.forecast = null;
    drawOutlines();
    const b = fieldBox(f), side = root.closest(".side") ?? root, right = Math.max(0, side.getBoundingClientRect().right);
    map.fitBounds([[b.s, b.w], [b.n, b.e]], { paddingTopLeft: [right + 40, 70], paddingBottomRight: [60, 140] }); // clear of this panel and of the date bar
    render();
    const token = ++st.token;
    const same = (fn) => async (...a) => { if (token === st.token) return fn(...a); };
    // weather and soil need no image; the season curve loads behind the first picture, without covering the screen
    fieldWeather(f).then(same((w) => { st.weather = w.summary; render(); })).catch(() => {});
    soilFor(f).then(same((s) => { st.soilInfo = s; render(); })).catch(() => {});
    await loadDay();
  }

  /** The passes of the picked day's season up to that day and the newest clear one among them; whatever is on screen is
   * then asked again for it. The season is searched once per field and season: stepping through the days only filters. */
  async function loadDay() {
    const f = current();
    if (!f) return;
    const token = st.token, dk = ++st.dayToken, day = st.day, year = seasonYear(day), key = `${f.id}:${year}`;
    const live = () => token === st.token && dk === st.dayToken;
    const newSeason = st.season?.key !== key;
    let covered = false; // the screen is covered only while something is fetched, not on every step of play
    const cover = () => { if (!covered) { covered = true; busy(true); } };
    try {
      if (newSeason) {
        st.passes = null; st.latest = null; st.raster = null; st.series = null; st.past = null; st.change = null;
        render();
        cover();
        const all = await passesOf(f, year);
        if (!live()) return;
        st.season = { key, all };
      }
      const before = st.latest?.date ?? null;
      st.passes = st.season.all.filter((p) => p.date <= day);
      st.latest = latestClear(st.passes);
      const newPass = newSeason || (st.latest?.date ?? null) !== before;
      if (newPass) { st.raster = null; st.change = null; }
      render();
      if (st.tab === "wet") setTab("wet"); // the radar looks back from the day itself
      if (st.tab === "change" && newPass) showChange();
      if (st.tab === "index" && st.layer !== "index" && ((st.layer === "sat" && newPass) || (newSeason && (st.layer === "soilb" || st.layer === "prod")))) setLayer(st.layer);
      if (newPass && st.latest) { cover(); await showIndex(); }
      else if (newPass && st.tab === "index" && st.layer === "index") overlay.clearLayers(); // no clear image up to that day: the older picture must not stay on the field
    } catch (e) { if (live()) say(T().failed + e.message); }
    finally { if (covered) busy(false); }
    if (newSeason && live()) {
      const ok = guard.ticket("series", ["id", "ix", "yr"]);
      seasonSeries(f, st.indexId, year, store).then((s) => { if (ok()) { st.series = s; render(); saveSummary(); } }).catch((e) => { if (ok()) say(T().failed + e.message); });
    }
  }

  async function soilFor(f) {
    if (st.soil === undefined) st.soil = await loadSoil();
    return st.soil ? soilOfField(st.soil, f, makeGrid(fieldBox(f), 20)) : null;
  }

  async function showIndex() {
    const f = current(), ok = guard.ticket("raster", ["id", "ix"]), pass = st.latest;
    if (!pass) { render(); return; }
    const r = await indexRaster(f, pass, st.indexId);
    if (!ok() || st.latest !== pass) return; // another day was picked meanwhile
    st.raster = r;
    if (st.tab === "index" && st.layer === "index") repaintIndex();
    render();
    saveSummary();
  }
  function repaintIndex() {
    const r = st.raster;
    if (r) paintRaster(r.values, r.grid, r.mask, paletteOf(st.indexId), scaleFor(st.scale, r.values, r.mask, indexById(st.indexId).range));
    else overlay.clearLayers();
  }

  function paintRaster(values, g, mask, palette, { lo, hi }) {
    overlay.clearLayers();
    const cv = toCanvas(paint(values, mask, { palette, lo, hi }), g, window);
    const s = g.north - g.h * g.dy, e = g.west + g.w * g.dx;
    L.imageOverlay(cv.toDataURL(), [[s, g.west], [g.north, e]], { opacity: 0.9, className: "crop-raster", interactive: false }).addTo(overlay);
  }

  async function setIndex(id) {
    st.indexId = id; st.layer = "index"; st.extra = null; st.points = null; st.series = null; st.past = null; st.raster = null; st.change = null; render();
    const f = current(), ok = guard.ticket("series", ["id", "ix", "yr"]);
    if (st.tab === "change") showChange();
    busy(true);
    try { await showIndex(); } catch (e) { say(T().failed + e.message); } finally { busy(false); }
    seasonSeries(f, id, yearNow(), store).then((s) => { if (ok()) { st.series = s; render(); saveSummary(); } }).catch((e) => { if (ok()) say(T().failed + e.message); });
  }

  async function setTab(tab) {
    st.tab = tab; render();
    const f = current();
    if (tab === "index") { if (st.layer === "index") repaintIndex(); else paintExtra(); return; }
    if (tab === "change") return showChange();
    if (tab === "wet") {
      const ok = guard.ticket("wet", ["id", "tab", "day"]);
      st.wet = null; overlay.clearLayers(); render();
      busy(true);
      try {
        const w = await wetnessFor(f, dayEnd(), makeFrozenOn(f, dayEnd(), fetch, Date.now()));
        if (!ok()) return;
        st.wet = w;
        if (w.values) paintRaster(w.values, w.grid, w.mask, PALETTES.water, { lo: 0, hi: 100 });
        render();
      } catch (e) { if (ok()) say(T().failed + e.message); } finally { busy(false); }
    }
    if (tab === "3d" && open3d && st.latest) open3d(f, st.latest, st.indexId);
  }

  async function showChange() {
    const f = current(), ok = guard.ticket("change");
    overlay.clearLayers();
    if (!st.passes) { st.change = null; render(); return; } // asked again once the season's passes are known
    const clear = (st.passes ?? []).filter((p) => p.share !== null && p.share >= CLEAR_MIN).sort((a, b) => (a.date < b.date ? 1 : -1));
    if (clear.length < 2) { st.change = { none: true }; overlay.clearLayers(); render(); return; }
    busy(true);
    try {
      const [a, b] = await Promise.all([indexRaster(f, clear[0], st.indexId), indexRaster(f, clear[1], st.indexId)]);
      if (!ok() || st.latest?.date !== clear[0].date) return; // another day was picked meanwhile
      const d = a.values.map((v, i) => v - b.values[i]);
      const s = fieldStats(d, a.mask), half = s ? Math.max(Math.abs(s.p10), Math.abs(s.p90), 0.02) : 0.1;
      st.change = { prev: clear[1].date, stats: s };
      paintRaster(d, a.grid, a.mask, PALETTES.change, { lo: -half, hi: half });
      render();
    } catch (e) { say(T().failed + e.message); } finally { busy(false); }
  }

  async function loadPast() {
    const f = current(), year = yearNow(), ok = guard.ticket("past", ["id", "ix", "yr"]), past = [];
    st.past = past;
    try {
      for (let y = year - 1; y >= FIRST_YEAR; y--) {
        const s = await seasonSeries(f, st.indexId, y, store);
        if (!ok()) return;
        past.push({ year: y, series: s });
        render();
      }
    } catch (e) { if (ok()) say(T().failed + e.message); }
  }

  function chart() {
    const t = T(), ix = indexById(st.indexId), [lo, hi] = ix.range, W = 280, H = 110, P = 4;
    const doy = (d) => (Date.parse(d) - Date.parse(d.slice(0, 4) + "-04-01")) / DAY;
    const x = (d) => P + (doy(d) / 213) * (W - 2 * P), y = (v) => H - P - ((v - lo) / (hi - lo)) * (H - 2 * P);
    const line = (s, cls) => (s.length ? svg("polyline", { class: cls, points: s.map((r) => `${x(r.date).toFixed(1)},${y(r.mean).toFixed(1)}`).join(" ") }) : null);
    const months = ["04-01", "05-01", "06-01", "07-01", "08-01", "09-01", "10-01"].map((m) => svg("line", { class: "grid", x1: x(`2001-${m}`), x2: x(`2001-${m}`), y1: P, y2: H - P }));
    return [
      el("h3", { text: t.season }),
      st.series ? null : el("p", { class: "note small", text: t.loading }),
      svg("svg", { class: "chart crop-chart", viewBox: `0 0 ${W} ${H}` }, ...months,
        ...(st.past ?? []).map((p) => line(p.series, "past")), line(st.series ?? [], "now"),
        ...(st.series ?? []).map((r) => svg("circle", { class: r.date === st.latest?.date ? "sel" : null, cx: x(r.date), cy: y(r.mean), r: r.date === st.latest?.date ? 3.5 : 2 }))),
      st.past ? el("p", { class: "note small", text: t.past_note }) : el("button", { type: "button", class: "btn past", text: t.past, onclick: loadPast }),
    ];
  }

  function statsBlock() {
    const t = T(), r = st.raster;
    if (!r) return el("p", { class: "note", text: st.latest ? t.loading : st.passes && st.day !== today() ? fill(t.no_clear_upto, { d: st.day }) : t.no_clear });
    const s = fieldStats(r.values, r.mask);
    const clear = (st.passes ?? []).filter((p) => p.share !== null && p.share >= CLEAR_MIN && p.date < st.latest.date).pop();
    const prevMean = clear && st.series ? st.series.find((q) => q.date === clear.date)?.mean : null;
    const delta = s && Number.isFinite(prevMean) ? s.mean - prevMean : null;
    return el("dl", { class: "crop-dl" },
      el("dt", { text: t.mean }), el("dd", {}, el("b", { text: fmt(s?.mean) }), delta === null ? "" : ` ${delta < 0 ? "▼" : "▲"}${fmt(Math.abs(delta))} ${fill(t.vs_prev, { d: clear.date })}`),
      el("dt", { text: t.median }), el("dd", { text: fmt(s?.median) }),
      el("dt", { text: t.p10_90 }), el("dd", { text: `${fmt(s?.p10)} … ${fmt(s?.p90)} · ${s?.n ?? 0} ${t.px}` }));
  }

  function weatherBlock() {
    const t = T(), w = st.weather;
    if (!w) return null;
    const mm = (v) => (v === null ? "—" : `${v.toFixed(0)} мм`);
    return el("details", { class: "fold" }, el("summary", { text: t.weather }),
      el("dl", { class: "crop-dl" },
        el("dt", { text: t.rain7 }), el("dd", { text: mm(w.rain7) }),
        el("dt", { text: t.rain30 }), el("dd", { text: mm(w.rain30) }),
        el("dt", { text: t.next3 }), el("dd", { text: `${mm(w.next3.rain)}, ≤ ${w.next3.tmax === null ? "—" : Math.round(w.next3.tmax)} °C` }),
        el("dt", { text: t.soil07 }), el("dd", { text: w.soil0to7 === null ? "—" : `${w.soil0to7.toFixed(2)} м³/м³` })));
  }

  function soilBlock() {
    const t = T(), s = st.soilInfo;
    if (s === undefined) return null;
    if (!s) return el("p", { class: "note small", text: t.soil_none });
    const e = s.erosion === "none_recorded" ? t.ero_none : [s.erosion.wind ? fill(t.ero_wind, { d: s.erosion.wind }) : null, s.erosion.water ? fill(t.ero_water, { d: s.erosion.water }) : null].filter(Boolean).join(", ");
    return el("details", { class: "fold" }, el("summary", { text: t.soil }),
      el("ul", { class: "crop-soil" }, ...s.parts.slice(0, 4).map((p) => el("li", { text: `${Math.round(p.share * 100)}% · ${p.name} · ${t.tex[p.texture]}` }))),
      el("p", { class: "note small", text: `${t.erosion}: ${e}` }),
      el("p", { class: "note small", text: t.tex_note }));
  }

  function wetBlock() {
    const t = T(), w = st.wet;
    if (!w) return el("p", { class: "note", text: t.loading });
    if (w.reason) return el("p", { class: "note", text: w.reason === "frozen" ? fill(t.wet_frozen, { d: w.date }) : w.reason === "few_scenes" ? t.wet_few : t.wet_none });
    const s = fieldStats(w.values, w.mask), main = st.soilInfo?.parts?.[0];
    const water = s && main ? topWaterMm(s.mean, main.mech) : null;
    return el("div", {},
      el("dl", { class: "crop-dl" }, el("dt", { text: `${w.date}` }), el("dd", {}, el("b", { text: s ? `${Math.round(s.mean)} %` : "—" }))),
      water === null ? null : el("p", { class: "note small", text: fill(t.wet_water, { mm: water.toFixed(0), tex: t.tex[textureOf(main.mech)] }) }),
      el("p", { class: "note small", text: t.wet_note }));
  }

  /* ---------------------------------------------------------------- other layers */
  const ZONE_COL = { [ZONES.low]: [215, 48, 39], [ZONES.mid]: [254, 224, 139], [ZONES.high]: [26, 152, 80] };
  const EARTH = [[40, 30, 20], [110, 85, 60], [170, 140, 105], [220, 200, 170], [245, 235, 215]];   // dark → light soil
  const TERRAIN = [[30, 110, 60], [140, 180, 90], [235, 220, 140], [190, 140, 90], [150, 110, 90]]; // low → high

  function paintExtra() {
    const x = st.extra;
    overlay.clearLayers();
    if (!x || x.loading || x.none) return;
    if (st.layer === "sat") { putCanvas(toCanvas(x.rgba, x.grid, window), x.grid); return; }
    if (st.layer === "prod") {
      const rgba = new Uint8ClampedArray(x.zone.length * 4);
      for (let i = 0; i < x.zone.length; i++) if (x.mask[i] && x.zone[i]) rgba.set([...ZONE_COL[x.zone[i]], 235], i * 4);
      putCanvas(toCanvas(rgba, x.grid, window), x.grid);
      for (const p of st.points ?? []) L.circleMarker([p.lat, p.lon], { radius: 7, color: "#111", weight: 1, fillColor: "#fff", fillOpacity: 1 }).bindTooltip(String(p.n), { permanent: true, direction: "center", className: "crop-pt" }).addTo(overlay);
      return;
    }
    const pal = st.layer === "elev" ? TERRAIN : EARTH;
    paintRaster(x.values, x.grid, x.mask, pal, scaleFor("relative", x.values, x.mask, [0, 1])); // height and soil brightness only mean something within the field
  }
  function putCanvas(cv, g) {
    const s2 = g.north - g.h * g.dy, e = g.west + g.w * g.dx;
    L.imageOverlay(cv.toDataURL(), [[s2, g.west], [g.north, e]], { opacity: 0.95, className: "crop-raster", interactive: false }).addTo(overlay);
  }

  async function setLayer(name) {
    st.layer = name; st.extra = name === "prod" ? null : { loading: true }; st.points = null;
    overlay.clearLayers(); render();
    if (name === "prod") return; // computed on request: it reads every season since 2017
    const f = current(), ok = guard.ticket("extra", name === "elev" ? ["id", "tab", "ix"] : ["id", "tab", "ix", "yr"]), pass = st.latest;
    busy(true);
    try {
      const x = name === "sat" ? (pass ? await satelliteImage(f, pass) : { none: true })
        : name === "elev" ? await elevation(f)
        : (await soilBrightness(f, store, yearNow())) ?? { none: true };
      if (!ok() || (name === "sat" && st.latest !== pass)) return;
      st.extra = x; paintExtra(); render();
    } catch (e) { if (ok()) say(T().failed + e.message); } finally { busy(false); }
  }

  async function runProductivity() {
    const f = current(), ok = guard.ticket("extra", ["id", "tab", "ix", "yr"]), t = T();
    st.extra = { loading: true, step: "" }; render();
    try {
      const x = await productivity(f, store, yearNow(), (y) => { if (ok()) { st.extra = { loading: true, step: fill(t.prod_step, { y }) }; render(); } });
      if (!ok()) return;
      st.extra = x ?? { none: true }; paintExtra(); render();
    } catch (e) { if (ok()) { st.extra = null; say(T().failed + e.message); } }
  }

  function placePoints(n) {
    const x = st.extra;
    st.nPoints = n;
    st.points = samplingPoints(x.zone, x.grid, x.mask, n);
    paintExtra(); render();
  }

  function downloadPoints() {
    const f = current(), t = T();
    const fc = { type: "FeatureCollection", features: st.points.map((p) => ({ type: "Feature", properties: { n: p.n, zone: t.zone[p.zone], field: f.name }, geometry: { type: "Point", coordinates: [Number(p.lon.toFixed(6)), Number(p.lat.toFixed(6))] } })) };
    const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(fc, null, 1)], { type: "application/geo+json" })), download: `deej_${f.name}_${iso(Date.now())}.geojson` });
    document.body.append(a); a.click(); a.remove();
  }

  function extraBlock() {
    const t = T(), x = st.extra;
    if (st.layer === "prod" && !x) return [el("button", { type: "button", class: "btn", text: t.prod_run, onclick: runProductivity }), el("p", { class: "note small", text: t.prod_note })];
    if (x?.loading) return [el("p", { class: "note", text: x.step || t.loading })];
    if (st.layer === "sat") return [el("p", { class: "note small", text: x?.none ? t.no_clear : `${t.sat_note} ${st.latest?.date ?? ""}` })];
    if (st.layer === "elev") return [x?.stats ? el("p", { class: "note", text: fill(t.elev_line, { min: Math.round(x.stats.min), max: Math.round(x.stats.max), r: x.stats.range.toFixed(0) }) }) : null, el("p", { class: "note small", text: t.elev_note })];
    if (st.layer === "soilb") return [el("p", { class: "note small", text: x?.none ? t.soilb_none : fill(t.soilb_note, { n: x.dates.length, d: x.dates.join(", ") }) })];
    if (st.layer === "prod") {
      if (x.none) return [el("p", { class: "note", text: t.prod_none })];
      const share = { 1: 0, 2: 0, 3: 0 }, stab = [];
      let all = 0;
      for (let i = 0; i < x.zone.length; i++) if (x.mask[i] && x.zone[i]) { share[x.zone[i]]++; all++; if (Number.isFinite(x.stable[i])) stab.push(x.stable[i]); }
      const n = el("input", { class: "field", type: "number", min: "1", max: "60", value: String(st.nPoints) });
      return [
        el("dl", { class: "crop-dl" }, ...[3, 2, 1].flatMap((k) => [el("dt", {}, el("i", { class: "crop-sw", style: `background:rgb(${ZONE_COL[k].join(",")})` }), " ", t.zone[k]), el("dd", { text: `${Math.round((100 * share[k]) / all)} %` })]),
          el("dt", { text: t.stability }), el("dd", { text: `${Math.round((100 * stab.reduce((a, b) => a + b, 0)) / Math.max(1, stab.length))} %` })),
        el("p", { class: "note small", text: fill(t.years_used, { n: x.years, d: x.dates.join(", ") }) }),
        el("h3", { text: t.sample }),
        el("div", { class: "crop-row" }, el("label", { class: "crop-lab" }, t.sample_n, n),
          el("button", { type: "button", class: "btn", text: t.sample_run, onclick: () => placePoints(Math.max(1, Math.min(60, Number(n.value) || 12))) })),
        st.points ? el("button", { type: "button", class: "btn", text: t.sample_dl, onclick: downloadPoints }) : null,
        st.points ? el("ol", { class: "crop-soil" }, ...st.points.map((p) => el("li", { text: `${t.zone[p.zone]}: ${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}` }))) : null,
        el("p", { class: "note small", text: t.sample_note }), el("p", { class: "note small", text: t.prod_note })];
    }
    return [];
  }

  async function showWeather() {
    const f = current();
    busy(true);
    try { const data = await fieldForecast(f); if (current() !== f) return; st.forecast = data; openWeather({ t: T(), field: f, data }); }
    catch (e) { say(T().failed + e.message); } finally { busy(false); }
  }

  /* ---------------------------------------------------------------- layer picker */
  /** The name under an index's code, without repeating the code: "RECI (red-edge chlorophyll)" → "red-edge chlorophyll". */
  function ixName(id) {
    const ix = indexById(id), n = ix.name[getLang()] ?? ix.name.mn, code = id.toUpperCase();
    if (n.toUpperCase() === code) return "";
    const m = n.match(/^(.*?)\s*\(([^)]*)\)$/);
    if (m && m[1].toUpperCase() === code) return m[2];
    if (m && m[2].toUpperCase() === code) return m[1];
    return n;
  }
  function pickLayer(v) {
    st.pick = false;
    if (v === "x:smi") setTab("wet"); else if (v.startsWith("x:")) setLayer(v.slice(2)); else setIndex(v);
  }
  /** The layer menu: a button with the layer shown, opening the groups as two columns of tiles in the panel itself
   * (the browser's own list was long, grey and hard to read). */
  function layerPicker(cur) {
    const t = T();
    const label = cur.startsWith("x:") ? [t[cur.slice(2)], ""] : [cur.toUpperCase(), ixName(cur)];
    const tile = (v, code, name) => el("button", { type: "button", class: "ix-tile" + (v === cur ? " on" : ""), "aria-pressed": String(v === cur), title: name || code, onclick: () => pickLayer(v) },
      el("b", { text: code }), name ? el("small", { text: name }) : null);
    const group = (title, tiles) => [el("div", { class: "ix-grp", text: title }), el("div", { class: "ix-grid" }, ...tiles)];
    const btn = el("button", { type: "button", class: "ix-btn", "aria-expanded": String(Boolean(st.pick)), "aria-label": t.layer, onclick: () => { st.pick = !st.pick; render(); } },
      el("span", { class: "ix-cap", text: t.layer }), el("b", { text: label[0] }), label[1] ? el("span", { class: "ix-sub", text: label[1] }) : null, el("i", { class: "ix-car", text: st.pick ? "▴" : "▾" }));
    return el("div", { class: "ix-pick" }, btn, st.pick ? el("div", { class: "ix-menu", role: "group", "aria-label": t.layer },
      ...group(t.grp_veg, GROUPS.veg.map((id) => tile(id, id.toUpperCase(), ixName(id)))),
      ...group(t.grp_moist, [...GROUPS.moist.map((id) => tile(id, id.toUpperCase(), ixName(id))), tile("x:smi", "SMI", t.smi.replace(/^SMI\s*·\s*/, ""))]),
      ...group(t.grp_other, ["sat", "prod", "soilb", "elev"].map((k) => tile("x:" + k, t[k], "")))) : null);
  }
  // the menu closes on Escape or a tap anywhere else; on "click", after the tapped control has done its own work, so
  // a tap on a tab or button of the panel is not lost to a redraw under the finger
  const closePick = (e) => { if (st.pick && (e.type === "keydown" ? e.key === "Escape" : !e.target.closest?.(".ix-pick"))) { st.pick = false; render(); } };
  document.addEventListener("click", closePick);
  document.addEventListener("keydown", closePick);

  function fieldView() {
    const t = T(), f = current();
    if (!f) { st.view = "list"; return listView(); }
    const yr = yearNow(), fallow = f.fallowYears.includes(yr), past = st.day !== today();
    const cur = st.layer === "index" ? st.indexId : "x:" + st.layer;
    const sel = layerPicker(cur);
    const coloring = el("label", { class: "crop-lab" }, t.coloring, el("select", { class: "field", onchange: (e) => { st.scale = e.target.value; setTab("index"); } },
      el("option", { value: "absolute", text: t.col_std, selected: st.scale === "absolute" }), el("option", { value: "relative", text: t.col_con, selected: st.scale === "relative" })));
    const tabs = el("div", { class: "crop-tabs" }, ...[["index", t.tab_index], ["change", t.tab_change], ["wet", t.tab_wet], ["3d", t.tab_3d]].map(([k, label]) =>
      el("button", { type: "button", class: "pick" + (st.tab === k ? " on" : ""), "aria-pressed": String(st.tab === k), text: label, disabled: k === "3d" && !open3d, onclick: () => setTab(k) })));
    const latest = st.latest
      ? `${past ? fill(t.latest_upto, { d: st.day }) : t.latest}: ${st.latest.date} · ${(() => { const d = Math.round((Date.now() - Date.parse(st.latest.date)) / DAY); return d < 1 ? t.today : fill(t.ago, { d }); })()} · ${fill(t.cloud, { p: Math.round((1 - st.latest.share) * 100) })}`
      : st.passes ? (past ? fill(t.no_clear_upto, { d: st.day }) : t.no_clear) : t.loading;
    let body;
    if (st.tab === "index" && st.layer !== "index") body = [sel, ...extraBlock()];
    else if (st.tab === "index") {
      body = [sel, coloring,
        statsBlock(), fallow ? el("p", { class: "note", text: t.fallow_note }) : null, chart(), el("p", { class: "note small", text: `${indexById(st.indexId).source}. ${t.src}` })];
    } else if (st.tab === "change") {
      const c = st.change;
      body = [sel, !c ? el("p", { class: "note", text: t.loading }) : c.none ? el("p", { class: "note", text: t.change_none })
        : el("dl", { class: "crop-dl" }, el("dt", { text: `${st.latest.date} − ${c.prev}` }), el("dd", {}, el("b", { text: c.stats ? `${c.stats.mean >= 0 ? "+" : ""}${fmt(c.stats.mean)}` : "—" }))),
      el("p", { class: "note small", text: t.change_note })];
    } else if (st.tab === "wet") body = [wetBlock()];
    else body = [];
    return [
      el("button", { type: "button", class: "btn back", text: t.back, onclick: () => { st.id = null; st.view = "list"; st.token++; overlay.clearLayers(); drawOutlines(); render(); refreshWatched(); } }),
      el("h3", { text: f.name }),
      el("p", { class: "note small", text: `${t.crops[f.crop] ?? f.crop} · ${Math.round(fieldHa(f))} ${t.ha}${f.sown ? ` · ${t.sown}: ${f.sown}` : ""}` }),
      el("div", { class: "crop-row" },
        el("button", { type: "button", class: "btn", text: t.weather_open, onclick: showWeather }),
        el("button", { type: "button", class: "btn", text: t.edit, onclick: () => { st.view = "edit"; render(); } }),
        el("button", { type: "button", class: "btn", text: t.del, onclick: async () => { if (!window.confirm(fill(t.del_q, { n: f.name }))) return; await store.remove(f.id); st.id = null; st.view = "list"; overlay.clearLayers(); await reload(); render(); } })),
      el("p", { class: "note", text: latest }),
      tabs, ...body.flat(), weatherBlock(), soilBlock(),
    ];
  }

  function render() {
    if (!st.shown) return;
    if (st.view === "field" && st.dayDirty) { st.dayDirty = false; loadDay(); return; } // a day picked while the form was open
    const v = st.view === "draw" ? drawView() : st.view === "form" || st.view === "edit" ? formView() : st.view === "field" ? fieldView() : listView();
    root.replaceChildren(...[st.msg ? el("p", { class: "note crop-msg", text: st.msg }) : null, ...v.flat()].filter(Boolean));
    onState();
  }

  /* ---------------------------------------------------------------- what the helper reads (js/crop/helper.js) */
  const statsMemo = new WeakMap(); // the same raster is summed once, however often the panel is drawn
  const statsOf = (values, mask) => {
    if (!values) return null;
    if (!statsMemo.has(values)) statsMemo.set(values, fieldStats(values, mask));
    return statsMemo.get(values);
  };
  /** Everything the screen shows, as plain numbers. */
  function context() {
    const f = current(), onField = st.view === "field" && f;
    const s = onField && st.raster ? statsOf(st.raster.values, st.raster.mask) : null;
    let delta = null, prevDate = null;
    if (s && st.latest) {
      const clear = (st.passes ?? []).filter((p) => p.share !== null && p.share >= CLEAR_MIN && p.date < st.latest.date).pop();
      const pm = clear && st.series ? st.series.find((q) => q.date === clear.date)?.mean : null;
      if (Number.isFinite(pm)) { delta = s.mean - pm; prevDate = clear.date; }
    }
    const ix = onField && st.indexId ? indexById(st.indexId) : null;
    const w = st.wet;
    return {
      view: st.view, day: st.day, today: today(),
      fields: st.fields.map((x) => { const v = summaries.get(x.id), ok = v && v.day === st.day && !v.error; return { name: x.name, watched: watched(x), trend: ok ? trendOf(v.delta) : "none", mean: ok ? v.mean : null }; }),
      draw: st.view === "draw" ? (st.draw ?? { mode: "draw", corners: 0 }) : null,
      field: onField ? { name: f.name, crop: f.crop, ha: fieldHa(f), sown: f.sown, fallow: f.fallowYears.includes(yearNow()) } : null,
      tab: st.tab, layer: st.layer, ix: ix ? { id: ix.id, range: ix.range } : null,
      stats: st.tab === "index" && st.layer === "index" ? s : null, delta, prevDate,
      latest: onField && st.latest ? { date: st.latest.date, cloud: Math.round((1 - st.latest.share) * 100) } : null,
      noClear: Boolean(onField && st.passes && !st.latest),
      change: onField && st.change ? (st.change.none ? { none: true } : { mean: st.change.stats?.mean ?? null, prev: st.change.prev }) : null,
      wet: onField && w ? (w.reason ? { reason: w.reason, date: w.date } : { mean: statsOf(w.values, w.mask)?.mean ?? null, date: w.date }) : null,
      weather: onField ? st.weather : null, forecast: onField ? st.forecast ?? null : null,
      // the season's highest mean so far, for "now is n% of this season's peak"
      peak: onField && st.series?.length ? st.series.filter((q) => Number.isFinite(q.mean) && (!st.latest || q.date <= st.latest.date)).reduce((a, q) => (!a || q.mean > a.mean ? q : a), null) : null,
    };
  }
  /** Where the open field's results lie on the screen, for the helper to keep clear of. */
  function focusRect() {
    const f = st.view === "field" ? current() : null;
    if (!f || !st.shown) return null;
    const b = fieldBox(f), box = map.getContainer().getBoundingClientRect();
    const a = map.latLngToContainerPoint([b.n, b.w]), c = map.latLngToContainerPoint([b.s, b.e]);
    return { x: box.left + Math.min(a.x, c.x), y: box.top + Math.min(a.y, c.y), w: Math.abs(c.x - a.x), h: Math.abs(c.y - a.y) };
  }

  return {
    async open() {
      st.shown = true;
      outlines.addTo(map); overlay.addTo(map);
      await reload();
      render(); // the map stays where it was: the farmer flies to a field by tapping it, or to all of them with "show all"
      if (!st.id) refreshWatched();
    },
    close() { st.shown = false; st.token++; monToken++; st.mon = null; draw.stop(); outlines.remove(); overlay.remove(); onClose(); },
    render,
    context,
    /** Whether a field is being drawn or mended on the map. */
    drawing: () => st.shown && st.view === "draw",
    focusRect,
    /** The day of the date bar; an open field moves to its newest clear image up to that day. */
    async setDay(d) {
      if (!d || d === st.day) return;
      st.day = d;
      if (!st.shown) return;
      drawOutlines(); // the colours belong to the day
      if (!current()) { if (st.view === "list") refreshWatched(); return; }
      if (st.view === "field") await loadDay();
      else st.dayDirty = true;
    },
  };
}
