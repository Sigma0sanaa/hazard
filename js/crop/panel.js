/* The crop section: the farmer's list of fields in the left panel, adding a field (where I am, draw, file), and the
 * view of one field: the latest clear Sentinel-2 index on the map, the season curve, the change since the previous
 * clear image, radar wetness, weather and soil. Everything runs in the browser; the field's shape never leaves it
 * (only its box and centre go to the Planetary Computer and Open-Meteo). */
import { el, svg } from "../dom.js";
import { makeGrid } from "../aoi/raster.js";
import { CT, fill } from "./text.js";
import { CROPS, checkRing, fieldBox, fieldHa, fromGeoJSON, fromKml, newField, toGeoJSON } from "./field.js";
import { INDICES, SIMPLE, defaultIndex, indexById } from "./indices.js";
import { createStore } from "./store.js";
import { CLEAR_MIN, fieldStats, indexRaster, latestClear, seasonPasses, seasonSeries } from "./scenes.js";
import { wetnessFor } from "./radar.js";
import { fieldWeather, makeFrozenOn } from "./weather.js";
import { loadSoil, soilOfField, textureOf, topWaterMm } from "./soil.js";
import { PALETTES, paint, scaleFor, toCanvas } from "./colors.js";
import { initPolyDraw, locate } from "./draw.js";
import { createGuard } from "./guard.js";

const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const FIRST_YEAR = 2017; // Sentinel-2 L2A over Mongolia, both satellites
const fmt = (v, d = 2) => (v === null || v === undefined || Number.isNaN(v) ? "—" : v.toFixed(d));
const paletteOf = (id) => (id === "mndwi" || id === "ndwi" || id === "ndmi" ? PALETTES.water : PALETTES.veg);

/** The season a day belongs to: April to October of its year; January to March still show last year's season. */
export const seasonYear = (day) => (Number(day.slice(5, 7)) >= 4 ? Number(day.slice(0, 4)) : Number(day.slice(0, 4)) - 1);

export function createCropPanel({ map, root, getLang, store = createStore(), busy = () => {}, onClose = () => {}, open3d = null }) {
  const L = window.L;
  const T = () => CT[getLang()] ?? CT.mn;
  const st = { fields: [], view: "list", id: null, tab: "index", indexId: null, scale: "absolute", msg: "", soil: undefined, token: 0, shown: false };
  const outlines = L.layerGroup(), overlay = L.layerGroup();
  const draw = initPolyDraw(map, { onDone: (ring) => { st.ring = ring; st.view = "form"; render(); }, onCancel: () => { st.view = "list"; render(); } });
  const current = () => st.fields.find((f) => f.id === st.id) ?? null;
  const guard = createGuard(() => [st.id, st.tab, st.indexId]);
  const summaries = new Map(); // field id -> { ix, mean, date, delta } of the last view, for the list
  const say = (m) => { st.msg = m; render(); };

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
    const v = { ix: st.indexId, mean: s.mean, date: st.latest.date, delta: prev ? s.mean - prev.mean : null };
    summaries.set(f.id, v);
    await store.cachePut(`${f.id}:summary`, v);
  }

  function drawOutlines() {
    outlines.clearLayers();
    for (const f of st.fields) {
      const on = f.id === st.id;
      L.polygon(f.ring, { color: on ? "#ffeb3b" : "#ffffff", weight: on ? 2.5 : 1.5, fill: !on, fillOpacity: 0.05 })
        .on("click", () => { if (!draw.active()) openField(f.id); }).bindTooltip(f.name).addTo(outlines); // while drawing, the tap is a corner
    }
  }

  /* ---------------------------------------------------------------- list */
  function listView() {
    const t = T();
    const items = st.fields.map((f) => {
      const v = summaries.get(f.id), ix = v && indexById(v.ix);
      const age = v ? Math.round((Date.now() - Date.parse(v.date)) / DAY) : null;
      return el("li", {},
        el("button", { type: "button", class: "crop-item", onclick: () => openField(f.id) },
          el("b", { text: f.name }), el("span", { text: `${t.crops[f.crop] ?? f.crop} · ${Math.round(fieldHa(f))} ${t.ha}` }),
          v ? el("span", { text: `${ix.name[getLang()] ?? ix.name.mn} ${fmt(v.mean)}${v.delta === null ? "" : ` ${v.delta < 0 ? "▼" : "▲"}${fmt(Math.abs(v.delta))}`} · ${v.date} (${age < 1 ? t.today : fill(t.ago, { d: age })})` }) : null));
    });
    return [
      el("h3", { text: t.title }),
      st.fields.length ? el("ol", { class: "crop-list" }, ...items) : el("p", { class: "note", text: t.empty }),
      el("div", { class: "crop-row" },
        el("button", { type: "button", class: "btn", text: t.add_here, onclick: addHere }),
        el("button", { type: "button", class: "btn", text: t.add_draw, onclick: () => { st.view = "draw"; st.msg = ""; render(); draw.start(); } })),
      el("div", { class: "crop-row" },
        el("label", { class: "btn file" }, t.import, el("input", { type: "file", accept: ".geojson,.json,.kml", hidden: true, onchange: (e) => importFile(e.target.files[0]) })),
        el("button", { type: "button", class: "btn", text: t.export, disabled: !st.fields.length, onclick: exportFile })),
      el("p", { class: "note small", text: t.only_here }),
    ];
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

  function drawView() {
    const t = T();
    return [
      el("p", { class: "note", text: t.draw_help }),
      el("div", { class: "crop-row" },
        el("button", { type: "button", class: "btn", text: t.finish, onclick: () => draw.finish() }),
        el("button", { type: "button", class: "btn", text: t.cancel, onclick: () => { draw.stop(); overlay.clearLayers(); st.view = "list"; render(); } })),
    ];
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
    st.id = id; st.view = "field"; st.tab = "index"; st.msg = "";
    const f = current();
    const day = iso(Date.now());
    st.indexId = defaultIndex({ sown: f.sown, day });
    st.passes = null; st.latest = null; st.raster = null; st.series = null; st.past = null; st.weather = null; st.soilInfo = undefined; st.wet = null; st.change = null;
    drawOutlines();
    const b = fieldBox(f);
    map.fitBounds([[b.s, b.w], [b.n, b.e]], { padding: [40, 40] });
    render();
    const token = ++st.token, year = seasonYear(day);
    const same = (fn) => async (...a) => { if (token === st.token) return fn(...a); };
    // weather and soil need no image; the season curve loads behind the first picture, without covering the screen
    fieldWeather(f).then(same((w) => { st.weather = w.summary; render(); })).catch(() => {});
    soilFor(f).then(same((s) => { st.soilInfo = s; render(); })).catch(() => {});
    busy(true);
    try {
      st.passes = await seasonPasses(f, year, Date.now(), store);
      if (token !== st.token) return;
      st.latest = latestClear(st.passes);
      render();
      if (st.tab === "change") showChange(); // the tab was tapped before the passes were known
      await showIndex();
    } catch (e) { if (token === st.token) say(T().failed + e.message); }
    finally { busy(false); }
    seasonSeries(f, st.indexId, year, store).then(same((s) => { st.series = s; render(); saveSummary(); })).catch((e) => { if (token === st.token) say(T().failed + e.message); });
  }

  async function soilFor(f) {
    if (st.soil === undefined) st.soil = await loadSoil();
    return st.soil ? soilOfField(st.soil, f, makeGrid(fieldBox(f), 20)) : null;
  }

  async function showIndex() {
    const f = current(), ok = guard.ticket("raster", ["id", "ix"]);
    if (!st.latest) { render(); return; }
    const r = await indexRaster(f, st.latest, st.indexId);
    if (!ok()) return;
    st.raster = r;
    if (st.tab === "index") repaintIndex();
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
    st.indexId = id; st.series = null; st.past = null; st.raster = null; st.change = null; render();
    const f = current(), ok = guard.ticket("series", ["id", "ix"]);
    if (st.tab === "change") showChange();
    busy(true);
    try { await showIndex(); } catch (e) { say(T().failed + e.message); } finally { busy(false); }
    seasonSeries(f, id, seasonYear(iso(Date.now())), store).then((s) => { if (ok()) { st.series = s; render(); saveSummary(); } }).catch((e) => { if (ok()) say(T().failed + e.message); });
  }

  async function setTab(tab) {
    st.tab = tab; render();
    const f = current();
    if (tab === "index") { repaintIndex(); return; }
    if (tab === "change") return showChange();
    if (tab === "wet") {
      const ok = guard.ticket("wet", ["id", "tab"]);
      st.wet = null; overlay.clearLayers(); render();
      busy(true);
      try {
        const w = await wetnessFor(f, Date.now(), makeFrozenOn(f));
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
      if (!ok()) return;
      const d = a.values.map((v, i) => v - b.values[i]);
      const s = fieldStats(d, a.mask), half = s ? Math.max(Math.abs(s.p10), Math.abs(s.p90), 0.02) : 0.1;
      st.change = { prev: clear[1].date, stats: s };
      paintRaster(d, a.grid, a.mask, PALETTES.change, { lo: -half, hi: half });
      render();
    } catch (e) { say(T().failed + e.message); } finally { busy(false); }
  }

  async function loadPast() {
    const f = current(), year = seasonYear(iso(Date.now())), ok = guard.ticket("past", ["id", "ix"]), past = [];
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
        ...(st.series ?? []).map((r) => svg("circle", { cx: x(r.date), cy: y(r.mean), r: 2 }))),
      st.past ? el("p", { class: "note small", text: t.past_note }) : el("button", { type: "button", class: "linkish", text: t.past, onclick: loadPast }),
    ];
  }

  function statsBlock() {
    const t = T(), r = st.raster;
    if (!r) return el("p", { class: "note", text: st.latest ? t.loading : t.no_clear });
    const s = fieldStats(r.values, r.mask);
    const clear = (st.passes ?? []).filter((p) => p.share !== null && p.share >= CLEAR_MIN && p.date < st.latest.date).pop();
    const prevMean = clear && st.series ? st.series.find((q) => q.date === clear.date)?.mean : null;
    const delta = s && prevMean !== null && prevMean !== undefined ? s.mean - prevMean : null;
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

  function fieldView() {
    const t = T(), f = current();
    if (!f) { st.view = "list"; return listView(); }
    const yr = seasonYear(iso(Date.now())), fallow = f.fallowYears.includes(yr);
    const sel = el("select", { class: "field", onchange: (e) => setIndex(e.target.value) },
      ...SIMPLE.map((id) => el("option", { value: id, text: indexById(id).name[getLang()] ?? indexById(id).name.mn, selected: id === st.indexId })),
      el("optgroup", { label: t.expert }, ...INDICES.filter((ix) => !ix.simple).map((ix) => el("option", { value: ix.id, text: ix.name[getLang()] ?? ix.name.mn, selected: ix.id === st.indexId }))));
    const tabs = el("div", { class: "crop-tabs" }, ...[["index", t.tab_index], ["change", t.tab_change], ["wet", t.tab_wet], ["3d", t.tab_3d]].map(([k, label]) =>
      el("button", { type: "button", class: "pick" + (st.tab === k ? " on" : ""), "aria-pressed": String(st.tab === k), text: label, disabled: k === "3d" && !open3d, onclick: () => setTab(k) })));
    const latest = st.latest
      ? `${t.latest}: ${st.latest.date} · ${(() => { const d = Math.round((Date.now() - Date.parse(st.latest.date)) / DAY); return d < 1 ? t.today : fill(t.ago, { d }); })()} · ${fill(t.cloud, { p: Math.round((1 - st.latest.share) * 100) })}`
      : st.passes ? t.no_clear : t.loading;
    let body;
    if (st.tab === "index") {
      body = [sel, el("div", { class: "crop-row" }, ...["absolute", "relative"].map((m) => el("label", { class: "check" },
        el("input", { type: "radio", name: "crop-scale", checked: st.scale === m, onchange: () => { st.scale = m; setTab("index"); } }), el("span", { text: m === "absolute" ? t.scale_abs : t.scale_rel })))),
        statsBlock(), fallow ? el("p", { class: "note", text: t.fallow_note }) : null, chart(), el("p", { class: "note small", text: `${indexById(st.indexId).source}. ${t.src}` })];
    } else if (st.tab === "change") {
      const c = st.change;
      body = [sel, !c ? el("p", { class: "note", text: t.loading }) : c.none ? el("p", { class: "note", text: t.change_none })
        : el("dl", { class: "crop-dl" }, el("dt", { text: `${st.latest.date} − ${c.prev}` }), el("dd", {}, el("b", { text: c.stats ? `${c.stats.mean >= 0 ? "+" : ""}${fmt(c.stats.mean)}` : "—" }))),
      el("p", { class: "note small", text: t.change_note })];
    } else if (st.tab === "wet") body = [wetBlock()];
    else body = [el("p", { class: "note small", text: t.note3d })];
    return [
      el("button", { type: "button", class: "linkish", text: t.back, onclick: () => { st.id = null; st.view = "list"; st.token++; overlay.clearLayers(); drawOutlines(); render(); } }),
      el("h3", { text: f.name }),
      el("p", { class: "note small", text: `${t.crops[f.crop] ?? f.crop} · ${Math.round(fieldHa(f))} ${t.ha}${f.sown ? ` · ${t.sown}: ${f.sown}` : ""}` }),
      el("div", { class: "crop-row" },
        el("button", { type: "button", class: "btn", text: t.edit, onclick: () => { st.view = "edit"; render(); } }),
        el("button", { type: "button", class: "btn", text: t.del, onclick: async () => { if (!window.confirm(fill(t.del_q, { n: f.name }))) return; await store.remove(f.id); st.id = null; st.view = "list"; overlay.clearLayers(); await reload(); render(); } })),
      el("p", { class: "note", text: latest }),
      tabs, ...body.flat(), weatherBlock(), soilBlock(),
    ];
  }

  function render() {
    if (!st.shown) return;
    const v = st.view === "draw" ? drawView() : st.view === "form" || st.view === "edit" ? formView() : st.view === "field" ? fieldView() : listView();
    root.replaceChildren(...[st.msg ? el("p", { class: "note crop-msg", text: st.msg }) : null, ...v.flat()].filter(Boolean));
  }

  return {
    async open() {
      st.shown = true;
      outlines.addTo(map); overlay.addTo(map);
      await reload();
      render();
      if (st.fields.length && !st.id) {
        const b = st.fields.map(fieldBox).reduce((a, c) => ({ s: Math.min(a.s, c.s), n: Math.max(a.n, c.n), w: Math.min(a.w, c.w), e: Math.max(a.e, c.e) }));
        map.fitBounds([[b.s, b.w], [b.n, b.e]], { padding: [60, 60], maxZoom: 14 });
      }
    },
    close() { st.shown = false; st.token++; draw.stop(); outlines.remove(); overlay.remove(); onClose(); },
    render,
  };
}
