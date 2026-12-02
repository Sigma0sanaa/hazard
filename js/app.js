/* Mongolia hazard watch: the map screen. No framework, no build step.
 * Risk zones come from data/gee (written by the Earth Engine pipeline). When a date or the whole dataset is missing,
 * the screen says so and shows no colour: this page never fills a gap with a made-up value. */
import { CLASSES, DETAIL_BASE, DUST_APP_URL, FIRE_APP_URL, FLOOD_APP_URL, GIBS, MAP_MAX_BOUNDS, MAP_MAX_ZOOM, MONGOLIA_BBOX, PALETTES, classesFor } from "./config.js";
import { SOURCES } from "./sources.js";
import { T } from "./i18n.js";
import { U } from "./ui_text.js";
import { firstDate, hasDay, initialBase, lastDay, makeLayer, newestImageDate, periodStart, thumbUrl, tilesFailing, utcDate, versionAt } from "./gibs.js";
import { initTools } from "./tools.js";
import { decode, loadCube, loadDaily, loadManifest } from "./dataset.js";
import { dzudParts, inSeason, loadDzudDay } from "./dzud.js";
import { campsInside, loadCamps } from "./camps.js";
import { initDownloads } from "./downloads.js";
import { createRiskLayer } from "./riskmap.js";
import { initRectDraw } from "./rectdraw.js";
import { createCropPanel, drawCompact } from "./crop/panel.js";
import { openField3d } from "./crop/field3d.js";
import { createHelper } from "./crop/helper.js";
import { addDays, initDateBar } from "./datebar.js";
import { enhanceDateFields } from "./calendar.js";
import { boxCells, cellsLevel } from "./stats.js";
import { chanceScale, dayReport, highDaySeries, longReport, monthSeries } from "./area.js";
import { createStatsPanel } from "./statspanel.js";
import { openMethods } from "./methods.js";
import { createSoumLayer, loadSoums } from "./soums.js";
import { el } from "./dom.js";
import { initFloodBox } from "./aoi/floodbox.js";
import { initDustBox } from "./aoi/dustbox.js";
import { initFireBox } from "./aoi/firebox.js";
import { createVegBox } from "./minedust_vegbox.js";
import { createViewer } from "./aoi/viewer.js";
import { createSim3d, LIMITS as LIMITS_3D } from "./sim3d/panel.js";
import { drawingMark } from "./logo.js";
import { requireAuth } from "./gate.js";
import { firstViewPadding, introDrawn, introMapReady } from "./intro.js";
import { initInstall, renderInstall, inAppWindow, onAppWindowChange } from "./install.js";

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode: ignore */ } },
};

const HAZARDS = ["all", "flood", "fire", "dust", "dzud"];
const FIRST_IMAGERY = "2000-02-24"; // first MODIS Terra day

// hazard null is the opening screen: the satellite image alone, with nothing computed or loaded until a hazard is chosen.
const state = {
  lang: store.get("hw.lang") || "mn", hazard: null, mode: "zones",
  manifest: null, date: utcDate(-1), day: null, dayMissing: false,
  sel: null, selToken: 0, dayToken: 0, soums: null, soumQuery: "", sat: {}, showRisk: true,
  borders: { country: true, aimag: false, soum: false, water: false }, borderLayers: {}, borderData: {},
  dateFolded: store.get("hw.datefold") === "1",
  imgNote: null, baseFail: null, bootFallback: null, satToken: 0, // what the imagery itself needs to say about its date
};

const t = (k) => U[state.lang][k] ?? U.mn[k] ?? k;
const layerName = (k) => (T[state.lang] && T[state.lang][k]) ?? T.mn[k] ?? k;
const classesNow = () => classesFor(state.hazard);
const classOf = (v) => classesNow().find((c) => v < c.max) ?? null;
const classLabel = (key) => t("class_" + key);
const dms = (v, pos, neg) => { const a = Math.abs(v), d = Math.floor(a), m = Math.floor((a - d) * 60); return `${d}° ${String(m).padStart(2, "0")}′ ${v >= 0 ? pos : neg}`; };

function notice(text, action) {
  const n = $("notice"); n.hidden = !text; n.textContent = text ?? "";
  if (text && action) n.append(" ", el("button", { type: "button", class: "linkish", text: action.label, onclick: action.run }));
}

/* ---------------------------------------------------------------- menus */
function renderStatic() {
  document.documentElement.lang = state.lang;
  $("t-title").textContent = t("title");
  $("t-subtitle").textContent = t("subtitle");
  $("t-hazards").textContent = t(state.hazard ? "hazards" : "pick_hazard");
  $("t-view").textContent = t("view");
  $("t-borders").textContent = t("borders");
  $("back").innerHTML = ICON.back;
  $("back").append(t("back"));
  $("side-close").innerHTML = ICON.fold;
  $("side-close").title = t("side_close");
  $("side-close").setAttribute("aria-label", t("side_close"));
  $("busy-text").textContent = t("busy");
  $("t-sat").textContent = t("satellites");
  $("t-sat-base").textContent = t("base");
  $("t-sat-overlay").textContent = t("overlays");
  $("t-mine").textContent = t("mine");
  $("t-veg").textContent = t("veg"); // the vegetation box under the wind and dust model
  state.vegBox?.render();
  renderInstall($("install"), { t, dlg: $("dlg") });
  $("t-footer").textContent = t("footer");
  $("t-copy").textContent = t("copyright");
  state.map?.attributionControl.setPrefix(t("copyright"));
  $("t-flood-app").textContent = t("flood_app"); // flood is computed on this page (js/aoi), not in a GEE window
  state.floodBox?.render();
  $("t-fire-app").textContent = t("fire_app"); // burned area is computed on this page (js/aoi), the GEE App stays linked
  state.fireBox?.render();
  $("t-dust-app").textContent = t("dust_app"); // dust is checked on this page (js/aoi), the GEE App stays linked
  state.dustBox?.render();
  renderS3();
  renderSources();
  $("soum-q").placeholder = t("soum_search");
  $("hint").textContent = t("hint");
  if (state.manifest?.synthetic) { $("test-flag").hidden = false; $("test-flag").textContent = t("synthetic"); }
}

/** The hazards run across the top of the screen. The last two are not computed yet: they say so and do nothing else. */
function renderMenus() {
  const mark = (h) => { const s = el("span", { class: "ico", "aria-hidden": "true" }); s.innerHTML = HAZARD_ICON[h]; return s; };
  $("hazards").replaceChildren(
    ...HAZARDS.map((h) => el("div", { class: "hz" + (state.hazard === h ? " on" : "") },
      el("button", { class: "pick", type: "button", "aria-pressed": String(state.hazard === h), onclick: () => setHazard(h) }, mark(h), el("span", { text: t(h) })))),
    el("span", { class: "hz-sep", "aria-hidden": "true" }),
    el("div", { class: "hz" + (state.crop ? " on" : "") },
      el("button", { class: "pick", type: "button", "aria-pressed": String(Boolean(state.crop)), onclick: () => (state.crop ? toggleCrop() : gate("crop", toggleCrop)) }, mark("crop"), el("span", { text: t("hz_crop") }))),
    ...SOON.map((h) => el("div", { class: "hz soon" },
      el("button", { class: "pick", type: "button", title: t("soon"), onclick: () => gate(h, () => showSoon(h)) }, mark(h), el("span", { text: t("hz_" + h) })))));
  placeNotch();
  $("modes").replaceChildren(...["zones", "soums"].map((m) => el("div", { class: "item" + (state.mode === m ? " on" : "") },
    el("button", { class: "pick", type: "button", "aria-pressed": String(state.mode === m), text: t("mode_" + m), onclick: () => setMode(m) }))),
    el("label", { class: "check risk-switch" }, el("input", { type: "checkbox", checked: state.showRisk, onchange: (e) => setShowRisk(e.target.checked) }), el("span", { text: t("risk_show") })));
}

/** Floating notch (css/app.css): the dot moves under the chosen item and takes its icon. The first choice appears in place,
 * a new one slides there with a hop; with nothing chosen the notch closes and the dot shrinks away. */
let notchKey = null;
function placeNotch() {
  const bar = $("hazbar"), row = $("hz-scroll"), dot = $("hz-dot").firstElementChild;
  if (!row.dataset.wired) {
    row.dataset.wired = "1";
    row.addEventListener("scroll", () => bar.style.setProperty("--sx", row.scrollLeft + "px"), { passive: true });
    window.addEventListener("resize", () => { bar.classList.add("jump"); placeNotch(); void getComputedStyle(bar).getPropertyValue("--nx"); bar.classList.remove("jump"); });
  }
  const key = state.hazard ?? (state.crop ? "crop" : null);
  const pick = key ? $("hazards").querySelector(".hz.on > .pick") : null;
  bar.classList.toggle("picked", Boolean(pick));
  if (!pick) { bar.style.setProperty("--nr", "0px"); notchKey = null; return; }
  const r = pick.getBoundingClientRect(), o = row.getBoundingClientRect();
  const x = r.left - o.left + row.scrollLeft + r.width / 2;
  if (notchKey === null) { // appear in place: no slide from the edge
    bar.classList.add("jump");
    bar.style.setProperty("--nx", x + "px");
    void getComputedStyle(bar).getPropertyValue("--nx");
    bar.classList.remove("jump");
  } else bar.style.setProperty("--nx", x + "px");
  bar.style.setProperty("--nr", "calc(var(--dot) / 2 + 4px)");
  bar.style.setProperty("--sx", row.scrollLeft + "px");
  if (key !== notchKey) {
    dot.innerHTML = HAZARD_ICON[key];
    if (notchKey !== null) { dot.classList.remove("hop"); void dot.offsetWidth; dot.classList.add("hop"); }
  }
  notchKey = key;
  const seen = x - row.scrollLeft;
  if (seen < 24 || seen > row.clientWidth - 24) row.scrollTo({ left: x - row.clientWidth / 2, behavior: "smooth" });
}

/** The panels, buttons and bars that come with a choice take a dim tint of its colour (the strong step of its map palette)
 * and stay as see-through as before: only the colour of the glass changes, not its opacity. */
const TINT = { ...Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [k, p[3]])), crop: "#b8892a" };
function applyTint() {
  const key = state.hazard ?? (state.crop ? "crop" : null), s = document.body.style;
  if (!key || !TINT[key]) { ["--hz", "--glass", "--glass-strong"].forEach((v) => s.removeProperty(v)); return; }
  const hex = TINT[key], mix = (i, base) => Math.round(base + (parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) - base) * 0.3);
  const rgb = `${mix(0, 20)}, ${mix(1, 24)}, ${mix(2, 28)}`; // 30% of the colour over the glass's own rgb(20, 24, 28)
  s.setProperty("--hz", hex);
  s.setProperty("--glass", `rgba(${rgb}, .56)`);
  s.setProperty("--glass-strong", `rgba(${rgb}, .78)`);
}

function renderLegend() {
  $("legend").replaceChildren(...classesNow().map((c) => el("span", { style: `background:${c.color};color:${c.ink}`, text: classLabel(c.key) })));
}

/* ---------------------------------------------------------------- borders */
/* All borders are red, as the user asked, and keep the order of topographic map symbols: the higher the level, the heavier the
 * line. The national border is a solid line, the aimag border a thinner solid line, the soum border the thinnest and dashed, so
 * the two lower levels stay apart where they meet. A pale edge keeps the two upper levels readable on the red of the fire map. */
const BORDERS = {
  water: { file: "data/water.geojson", weight: 0.5, opacity: 0.9, color: "#9ad4ff", fill: "#2f8fe0", fillOpacity: 0.8 },
  soum: { file: "data/soum_lines.geojson", weight: 1, opacity: 0.95, color: "#ff2b2b", dash: [6, 3] },
  aimag: { file: "data/aimag_lines.geojson", weight: 1.35, opacity: 1, color: "#ff1f1f", edge: 2.6, edgeColor: "rgba(255,255,255,.35)" },
  country: { file: "data/mongolia.geojson", weight: 1.8, opacity: 1, color: "#ff1f1f", edge: 3.4, edgeColor: "rgba(255,255,255,.5)" },
};

async function applyBorders() {
  for (const [key, def] of Object.entries(BORDERS)) {
    if (!state.borders[key]) { state.borderLayers[key]?.remove(); continue; }
    if (!state.borderLayers[key]) {
      state.borderData[key] ??= await fetch(def.file).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (!state.borderData[key]) continue;
      const line = (style) => window.L.geoJSON(state.borderData[key], { pane: "borderPane", interactive: false, style: { fill: false, lineCap: "butt", lineJoin: "round", ...style } });
      state.borderLayers[key] ??= !def.fill
        ? window.L.layerGroup([def.edge && line({ color: def.edgeColor ?? "#10151a", weight: def.edge, opacity: def.edgeColor ? 1 : 0.55 }), line({ color: def.color ?? "#fff", weight: def.weight, opacity: def.opacity, dashArray: def.dash?.join(" ") })].filter(Boolean))
        : window.L.geoJSON(state.borderData[key], { pane: "borderPane", interactive: false, style: { color: def.color, weight: def.weight, opacity: def.opacity, fill: true, fillColor: def.fill, fillOpacity: def.fillOpacity } });
    }
    if (state.borders[key]) state.borderLayers[key].addTo(state.map);
  }
}

function renderBorders() {
  $("borders").replaceChildren(...["country", "aimag", "soum"].map((k) => el("label", { class: "check" },
    el("input", { type: "checkbox", checked: state.borders[k], onchange: (e) => { state.borders[k] = e.target.checked; applyBorders(); } }), el("span", { text: t("b_" + k) }))));
}

/** What the image needs to draw the same lines as the screen, thinnest first. */
const activeBorders = () => Object.entries(BORDERS).filter(([k]) => state.borders[k] && state.borderData[k]).map(([k, d]) => ({ data: state.borderData[k], weight: d.weight, opacity: d.opacity, color: d.color, fill: d.fill, dash: d.dash, edge: d.edge, edgeColor: d.edgeColor }));

/* ---------------------------------------------------------- computing screen */
let working = 0;
/** The screen softens with a small note while something takes time. Short tasks end before it shows. */
function busy(on) {
  working = Math.max(0, working + (on ? 1 : -1));
  $("busy").classList.toggle("on", working > 0);
}
const whileBusy = async (job) => { busy(true); try { return await job(); } finally { busy(false); } };
$("busy-text").before(drawingMark()); // the mark above the note draws itself while the screen is on

/* --------------------------------------------------------------- day picker */
function renderDateFold() {
  const folded = state.dateFolded, label = t(folded ? "date_open" : "date_close"), b = $("date-fold");
  $("bottom").classList.toggle("folded", folded);
  b.setAttribute("aria-expanded", String(!folded));
  b.setAttribute("aria-label", label);
  b.title = label;
  b.firstElementChild.textContent = folded ? state.date : "";
}

const ICON = {
  draw: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="6.5" width="15" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.4"/></svg>',
  move: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="7" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="17" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m0 0 6-6m-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  layers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 21 9l-9 5.5L3 9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 14l9 5.5 9-5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  reload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.2h-4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fold: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const outline = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const solid = (paths) => `<svg viewBox="0 0 24 24" fill="currentColor">${paths}</svg>`;
const HAZARD_ICON = {
  all: outline('<circle cx="12" cy="9" r="5"/><circle cx="8.6" cy="15" r="5"/><circle cx="15.4" cy="15" r="5"/>'),
  flood: outline('<path d="M12 3.2s6.4 6.6 6.4 11.2a6.4 6.4 0 0 1-12.8 0C5.6 9.8 12 3.2 12 3.2z"/><path d="M8.9 15a3.2 3.2 0 0 0 2.7 2.9"/>'),
  fire: outline('<path d="M12.4 2.8c.5 3.4 5.4 6 5.4 11.4a5.8 5.8 0 0 1-11.6 0c0-2.3 1-3.9 2.3-5.1.1 1.6.8 2.7 1.9 3 .1-3.5.5-6.5 2-9.3z"/><path d="M12 20c-1.6 0-2.8-1.2-2.8-2.8 0-1.5 1.5-2.4 2.5-3.9.9 1.5 3.1 2.4 3.1 3.9 0 1.6-1.2 2.8-2.8 2.8z"/>'),
  dust: outline('<path d="M12.3 12.2c-.9-.9.5-2.1 1.8-1.4 1.8 1 1.4 3.6-.5 4.2-2.7.9-5-1.7-4.2-4.3 1-3.1 5-4 7.6-2.2 3.3 2.3 3 7.4-.3 9.5-3.9 2.4-9.3.7-11-3.4"/><path d="M3.2 8.6c.8-1.7 2-3 3.6-3.9"/>'),
  crop: outline('<path d="M12 21V8"/><path d="M12 8c0-2.4 1.4-4 3-4.6 0 2.4-1.4 4-3 4.6zM12 8c0-2.4-1.4-4-3-4.6 0 2.4 1.4 4 3 4.6z"/><path d="M12 13c0-2.2 1.4-3.6 3-4.2 0 2.2-1.4 3.6-3 4.2zM12 13c0-2.2-1.4-3.6-3-4.2 0 2.2 1.4 3.6 3 4.2z"/><path d="M12 18c0-2.2 1.4-3.6 3-4.2 0 2.2-1.4 3.6-3 4.2zM12 18c0-2.2-1.4-3.6-3-4.2 0 2.2 1.4 3.6 3 4.2z"/>'),
  // a whole cow, filled in the colour of the text (white on the bar): traced from the picture the user chose (2026-11-10)
  pasture: solid('<path fill-rule="evenodd" d="M15.3 2.82L15.09 2.82L14.54 3.17L14.34 3.37L14.34 3.51L14.13 3.65L13.99 4.2L13.93 4.2L13.93 4.82L13.99 4.82L14.06 5.16L14.54 5.64L14.89 5.78L14.89 5.92L14.75 5.98L14.75 6.12L14.61 6.26L14.41 6.05L14.27 6.05L14.2 5.92L13.65 5.71L13.65 5.64L13.03 5.57L13.03 5.5L11.86 5.64L10.9 6.19L10.76 6.4L10.76 6.67L10.97 6.88L10.97 7.02L11.38 7.43L11.52 7.43L11.59 7.57L12 7.7L12 7.77L13.31 7.84L13.31 7.77L13.79 7.7L13.93 7.57L14.06 7.57L14.13 7.43L14.27 7.43L14.34 9.7L14.41 9.7L14.47 10.11L14.54 10.11L14.61 10.38L14.75 10.45L14.75 10.59L14.82 10.59L14.89 10.18L14.96 10.18L15.03 9.9L15.16 9.83L15.16 9.7L15.3 9.56L15.44 9.56L15.51 9.42L15.99 9.28L15.99 9.22L18.32 9.22L18.32 9.28L18.6 9.28L18.81 9.49L18.94 9.49L19.15 9.77L19.29 9.83L19.29 9.97L19.49 10.18L19.56 10.66L19.7 10.59L19.77 10.25L19.91 10.11L19.98 9.42L20.04 9.42L20.04 7.5L20.32 7.57L20.46 7.7L20.8 7.7L20.8 7.77L21.69 7.7L21.69 7.63L22.04 7.57L22.11 7.43L22.24 7.43L22.38 7.22L22.52 7.22L23 6.53L23 6.19L22.86 5.98L22.73 5.98L22.66 5.85L22.24 5.71L22.24 5.64L21.83 5.57L21.83 5.5L21.42 5.5L21.42 5.43L20.59 5.5L20.59 5.57L20.04 5.71L19.7 6.05L19.56 6.05L19.49 6.12L19.36 5.98L19.36 5.78L19.49 5.78L19.98 5.37L19.98 5.23L20.18 5.02L20.18 4.75L20.25 4.75L20.18 3.99L20.11 3.99L19.98 3.58L19.7 3.37L19.7 3.23L19.56 3.23L19.43 3.03L19.15 2.96L19.15 2.89L18.94 2.89L19.08 3.51L19.15 3.51L19.15 3.99L19.08 3.99L19.08 4.27L19.01 4.27L18.94 4.54L18.6 4.88L18.05 4.88L18.05 4.82L15.71 4.88L15.64 4.75L15.51 4.75L15.3 4.54L15.16 4.06L15.09 4.06L15.09 3.3L15.16 3.3ZM15.51 7.22L15.85 7.22L16.06 7.43L16.06 7.84L15.85 8.05L15.37 7.98L15.3 7.7L15.23 7.7L15.3 7.36ZM18.46 7.22L18.88 7.22L19.08 7.43L19.08 7.84L18.88 8.05L18.46 8.05L18.26 7.77L18.26 7.43ZM13.65 8.6L13.24 8.67L13.24 8.73L12.76 8.73L12.76 8.8L6.36 8.8L6.36 8.87L5.33 8.94L5.33 9.01L4.85 9.08L4.85 9.15L4.64 9.15L4.23 9.42L3.96 9.49L3.82 9.7L3.68 9.7L3.06 10.32L3.06 10.45L2.79 10.73L2.58 11.28L2.51 11.28L2.51 11.48L2.38 11.62L2.38 11.9L2.31 11.9L2.31 12.17L2.24 12.17L2.24 12.58L2.17 12.58L2.17 14.58L1.41 15.33L1.41 15.47L1.27 15.54L1.21 15.82L1.14 15.82L1.07 16.3L1 16.3L1.07 17.4L1.21 17.53L1.21 17.74L1.34 17.95L1.62 17.88L1.69 17.74L1.96 17.67L2.17 17.47L2.31 17.47L2.72 17.05L2.72 16.92L2.86 16.85L3.06 16.3L3.13 16.3L3.2 15.75L3.13 15.75L3.13 15.27L2.99 15.06L2.99 12.79L3.06 12.79L3.06 12.38L3.13 12.38L3.2 11.97L3.68 11.14L4.16 10.66L4.3 10.66L4.58 10.38L4.85 10.32L4.37 11.14L4.23 11.76L4.16 11.76L4.03 12.65L3.96 12.65L3.96 13.34L3.89 13.34L3.89 14.58L3.96 14.58L3.96 15.61L4.03 15.61L3.96 20.35L4.03 20.35L4.09 20.83L4.44 21.11L5.88 21.11L5.88 21.04L6.02 21.04L6.22 20.7L6.22 19.05L6.29 19.05L6.36 18.43L6.43 18.43L6.57 18.02L6.78 17.88L6.78 17.74L6.98 17.53L7.12 17.53L7.26 17.33L7.39 17.33L7.46 17.19L7.74 17.12L7.88 16.98L8.49 16.85L8.49 16.78L8.77 16.78L8.77 16.71L9.25 16.71L9.25 16.64L10.56 16.64L10.56 16.71L11.38 16.78L11.38 16.85L11.66 16.85L12 17.05L12.34 17.12L12.41 17.26L12.69 17.33L12.82 17.53L12.96 17.53L13.03 17.74L13.24 17.88L13.31 18.22L13.38 18.22L13.38 18.57L13.44 18.57L13.44 20.56L13.51 20.56L13.51 20.77L13.93 21.11L15.57 21.11L15.57 21.04L15.71 21.04L15.71 20.9L15.85 20.83L15.85 20.63L15.92 20.63L15.99 17.95L16.06 17.95L16.13 17.47L16.19 17.47L16.47 16.78L16.74 16.5L16.74 16.37L17.57 15.54L17.57 15.4L17.77 15.27L17.77 15.13L17.91 15.06L17.91 14.92L18.05 14.85L18.12 14.58L18.26 14.51L18.32 14.23L18.39 14.23L18.39 14.03L18.6 13.75L18.74 13.13L18.81 13.13L19.01 11.97L19.08 11.97L19.08 11.62L18.46 12.03L17.57 12.1L17.57 12.17L16.06 12.1L16.06 12.03L15.78 12.03L15.78 11.97L15.57 11.97L15.44 11.83L15.03 11.69L14.34 11.07L14.34 10.93L14.13 10.8L14.13 10.66L13.99 10.52L13.99 10.32L13.86 10.18L13.79 9.7L13.72 9.7ZM7.88 10.25L8.49 10.32L8.49 10.38L9.04 10.52L10.21 11.69L10.35 11.69L10.42 11.83L10.83 11.97L10.83 12.03L11.31 12.1L11.31 12.17L12.82 12.31L13.38 12.79L13.51 13.27L13.58 13.27L13.58 13.96L13.51 13.96L13.38 14.44L12.89 14.92L12.28 15.06L12.28 15.13L11.45 14.99L11.24 14.78L11.11 14.78L11.04 14.65L10.9 14.65L10.83 14.51L10.42 14.37L10.42 14.3L10.21 14.3L10.21 14.23L9.25 14.23L9.25 14.3L8.97 14.3L8.97 14.37L8.43 14.58L8.08 14.92L7.94 14.92L7.88 15.06L7.6 15.13L7.6 15.2L6.64 15.27L6.64 15.2L6.29 15.13L6.16 14.92L6.02 14.92L5.88 14.78L5.88 14.65L5.74 14.58L5.47 14.1L5.47 13.89L5.33 13.68L5.33 13.2L5.26 13.2L5.33 12.45L5.47 12.24L5.47 12.03L5.61 11.9L5.67 11.62L5.81 11.55L5.81 11.42L6.5 10.73L6.78 10.66L6.84 10.52L7.05 10.52L7.19 10.38L7.88 10.32ZM16.4 10.18L15.92 10.18L15.71 10.45L15.71 10.66L16.06 11L16.4 10.93L16.54 10.8L16.54 10.66L16.61 10.66L16.61 10.45ZM18.46 10.18L17.91 10.18L17.77 10.38L17.77 10.73L17.91 10.93L18.12 10.93L18.12 11L18.46 10.93L18.53 10.73L18.6 10.73L18.6 10.38ZM10.49 17.26L9.32 17.26L9.32 17.33L8.56 17.4L8.56 17.47L8.36 17.47L8.36 17.53L8.15 17.53L8.01 17.67L7.74 17.74L7.67 17.88L7.53 17.88L7.39 18.02L7.39 18.15L7.6 18.36L7.6 18.5L8.01 18.77L8.08 19.53L8.29 19.67L8.56 19.67L8.56 19.6L8.77 19.46L8.77 19.05L9.46 19.05L9.46 19.39L9.59 19.6L9.73 19.6L9.73 19.67L10.14 19.6L10.21 19.32L10.28 19.32L10.28 18.77L10.35 18.7L10.83 18.29L10.97 17.81L11.04 17.81L10.97 17.33L10.49 17.33Z"/>'),
  dzud: outline('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.6 4.6 12 6.4l2.4-1.8M9.6 19.4 12 17.6l2.4 1.8M3.9 10.2l2.8.9-.6 2.9M20.1 10.2l-2.8.9.6 2.9"/>'),
};
const SOON = ["pasture"];

/** "Coming soon": the screen softens as while computing, with the name and two words, and clears by itself. */
let soonTimer = 0;
function showSoon(h) {
  $("soon-title").textContent = t("hz_" + h);
  $("soon-text").textContent = t("soon");
  $("soon").classList.add("on");
  clearTimeout(soonTimer);
  soonTimer = setTimeout(hideSoon, 2600);
}
function hideSoon() { clearTimeout(soonTimer); $("soon").classList.remove("on"); }

/** The left panel holds the settings of the computation of the chosen hazard: it shows only once a hazard is chosen, folds
 * away whole and comes back from the settings button on the right or by picking the hazard again. */
function setSide(open) {
  state.sideOpen = open;
  store.set("hw.side", open ? "1" : "0");
  showSide();
  renderRail();
}
function showSide() {
  const shown = state.sideOpen && Boolean(state.hazard || state.crop);
  $("side").classList.toggle("collapsed", !shown);
  document.body.classList.toggle("side-collapsed", !shown);
}

/** The menu of the button at the top right (borders, satellite image, sources) opens on the right, beside the button. */
function setMenu(open) {
  state.menuOpen = open;
  $("menu").hidden = !open;
  if (open) { $("dl-menu").hidden = true; closeBaseMenu(false); }
  renderRail();
}

/** The "Sign-in required" notice of the parts listed in AUTH_GATE (config.js); the action goes on after "Understood". */
const gate = (key, next) => requireAuth($("gate"), key, next, { t });

/** The download menu: the notice comes only when it opens, closing it asks nothing. */
function toggleDownloads() {
  if (state.menuOpen) setMenu(false);
  closeBaseMenu();
  if ($("dl-menu").hidden) gate("download", () => state.downloads.toggle());
  else state.downloads.toggle();
}

/** The map type picker: four cards, opened from the rail; it closes the right menu and the download menu, and they close it.
 * Thumbnails are built only while it is open (one z5 tile each). */
function closeBaseMenu(rail = true) {
  const m = $("bm-menu");
  if (m.hidden) return;
  m.hidden = true;
  m.replaceChildren();
  if (rail) renderRail();
}
function toggleBaseMenu() {
  const m = $("bm-menu");
  if (!m.hidden) return closeBaseMenu();
  if (state.menuOpen) setMenu(false);
  $("dl-menu").hidden = true;
  m.hidden = false;
  renderBaseMenu();
  renderRail();
}
function renderBaseMenu() {
  const m = $("bm-menu");
  if (m.hidden) return;
  const on = GIBS.layers.find((l) => l.kind === "base" && !l.static && state.sat[l.key]?.on)?.key ?? "truecolor_terra";
  const card = (key) => {
    const def = GIBS.layers.find((l) => l.key === key);
    const src = thumbUrl(def.static ? def : (versionAt(def, state.date) ?? def), state.date);
    const b = el("button", { class: "bm-card", type: "button", "data-key": key, "aria-pressed": String(Boolean(state.sat[key]?.on)),
      onclick: async () => { await pickBase(key); renderSat(); renderBaseMenu(); } },
      el("img", { loading: "lazy", alt: "", width: 64, height: 64, src }), el("span", { text: layerName("layer_" + key) }));
    return b;
  };
  const had = m.contains(document.activeElement) ? document.activeElement.dataset?.key : null; // the re-render must not drop the focus
  m.replaceChildren(el("p", { class: "cap sub", text: t("rail_basemap") }), el("div", { class: "bm-grid" }, ...[on, "topo", "osm", "s2cloudless"].map(card)), el("p", { class: "bm-credit", text: t("bm_credit") }));
  if (had) (m.querySelector(`[data-key="${had}"]`) ?? m.querySelector(".bm-card"))?.focus();
}
/** Escape: close the picker, and hand the focus back to its rail button when it was inside. */
function escapeBaseMenu() {
  const m = $("bm-menu");
  if (m.hidden) return;
  const inside = m.contains(document.activeElement);
  closeBaseMenu();
  if (inside) [...$("rail").children].find((b) => b.getAttribute("aria-label") === t("rail_basemap"))?.focus();
}

/** On a narrow screen the settings cover the map, so they fold away while an area is drawn. */
function toggleDraw() {
  if (state.rect.toggle() === "draw" && window.innerWidth <= 1000 && state.sideOpen) setSide(false);
  else renderRail();
}

function renderRail() {
  const button = (html, label, on, extra = "") => {
    const b = el("button", { class: "rbtn " + extra, type: "button", title: label, "aria-label": label, onclick: on });
    b.innerHTML = html;
    return b;
  };
  const draw = state.rect.mode === "draw", results = Boolean(state.hazard);
  $("back").hidden = !results;
  $("rail").replaceChildren(...[
    button(ICON.menu, t(state.menuOpen ? "menu_close" : "rail_menu"), () => setMenu(!state.menuOpen), state.menuOpen ? "on" : ""),
    results && !state.sideOpen && button(ICON.settings, t("rail_settings"), () => setSide(true)),
    results && button(draw ? ICON.draw : ICON.move, t(draw ? "rail_draw" : "rail_move"), toggleDraw, draw ? "on" : ""),
    results && button("i", t("rail_method"), () => showMethods(state.hazard)),
    button(ICON.layers, t("rail_basemap"), toggleBaseMenu, $("bm-menu").hidden ? "" : "on"),
    button(ICON.download, t("rail_download"), toggleDownloads),
    button(ICON.home, t("rail_home"), fitMongolia),
    // the installed app's window has no reload button of the browser: the page fetches every file fresh (sw.js, network first)
    inAppWindow() && button(ICON.reload, t("rail_reload"), () => location.reload()),
    button(t("lang"), t("lang"), () => { state.lang = state.lang === "mn" ? "en" : "mn"; store.set("hw.lang", state.lang); renderAllText(); state.sim3d?.refreshText(); state.cropPanel?.render(); }),
  ].filter(Boolean));
  // a finger has no hover to explain the rail button, and the hint of the mouse is hidden on a phone: a button that says it
  const b = $("touch-draw");
  b.hidden = !results || !state.rect.touch;
  b.textContent = t(draw ? "touch_drawing" : "touch_draw");
  b.classList.toggle("on", draw);
  b.setAttribute("aria-pressed", String(draw));
}

/** The screen follows the choice: nothing but the image until a hazard is chosen. */
function renderScreen() {
  const results = Boolean(state.hazard);
  document.body.classList.toggle("bare", !results);
  state.rect.setActive(results);
  const dust = state.hazard === "dust"; // the mine tool belongs to dust
  $("mine-box").hidden = !dust;
  if (!dust) $("mine-box").open = false;
  $("veg-box").hidden = !dust; // the vegetation box belongs to dust too
  if (!dust) $("veg-box").open = false;
  state.vegBox?.show(dust && $("veg-box").open);
  const flood = state.hazard === "flood"; // the detailed flood app belongs to flood
  $("flood-box").hidden = !flood;
  if (!flood) $("flood-box").open = false;
  state.floodBox?.show(flood);
  const fire = state.hazard === "fire"; // and the burned area app to wildfire
  $("fire-box").hidden = !fire;
  if (!fire) $("fire-box").open = false;
  state.fireBox?.show(fire);
  $("dust-box").hidden = !dust; // the dust check sits beside the mine tool
  if (!dust) $("dust-box").open = false;
  state.dustBox?.show(dust);
  renderS3();
  showSide();
  applyBorders();
  renderBorders();
  $("t-hazards").textContent = t(results ? "hazards" : "pick_hazard");
  applyTint();
  renderMenus();
  renderLegend();
  renderRail();
}

/** The 3D model has its own folded section under the detailed checks of flood, fire and dust. */
function renderS3() {
  const hz = state.hazard, on = ["flood", "fire", "dust"].includes(hz);
  $("s3-box").hidden = !on;
  if (!on) $("s3-box").open = false;
  $("t-s3").textContent = t("s3_sec");
  $("s3-app").replaceChildren(...(on ? [
    el("p", { class: "note", text: t("s3_btn_note") }),
    el("p", { class: "note", text: t("s3_sec_limit").replace("{m}", LIMITS_3D.hardKm2) }),
    el("button", { class: "btn aoi-run", type: "button", text: t("s3_btn"), onclick: () => state.sim3d?.open(hz) }),
  ] : []));
}

/* -------------------------------------------------- sources */
/* The detailed checks of flood, fire and dust run on this page (js/aoi); each links its Google Earth Engine App, which
 * no longer opens in a window here. */

function renderSources() {
  $("t-sources").textContent = t("sources");
  $("sources").replaceChildren(...SOURCES.map((s) => el("li", {}, el("a", { href: s.url, target: "_blank", rel: "noopener", text: s[state.lang] ?? s.text ?? s.mn }))));
}

function renderAllText() {
  renderStatic(); renderMenus(); renderLegend(); renderRail(); renderSat(); renderBaseMenu(); renderSoumList(); renderBorders(); renderDateFold();
  state.dateBar?.relabel();
  state.tools?.relabel();
  renderSelection();
  updateNotice();
}

const showMethods = (h) => openMethods($("dlg"), h, { lang: state.lang, t, manifest: state.manifest });

/* ------------------------------------------------------------ satellite */
function initSatState() {
  const first = initialBase(store.get("hw.base"));
  for (const l of GIBS.layers) state.sat[l.key] = { on: l.kind === "base" ? l.key === first : false, layer: null, date: null };
}

const currentBase = () => GIBS.layers.find((l) => l.kind === "base" && state.sat[l.key]?.on);
/** Deepest zoom of the map: the crop section goes to 18; elsewhere a dateless map to its own limit (topo 17, OSM 18,
 * Sentinel-2 17) and the daily images to 12, where finer zoom shows nothing new. */
const zoomLimit = () => { const b = currentBase(); return state.crop ? MAP_MAX_ZOOM.crop : b?.static ? b.maxZoom : MAP_MAX_ZOOM.hazard; };

function applySat(key) {
  const def = versionAt(GIBS.layers.find((l) => l.key === key), state.date), st = state.sat[key];
  if (!st.on || !def) { st.layer?.remove(); return; }
  if (!st.layer || (!def.static && st.date !== state.date)) {
    st.layer?.remove();
    st.layer = makeLayer(window.L, def, state.date);
    st.date = state.date;
    if (def.static) watchTiles(key, st.layer);
  }
  if (!state.map.hasLayer(st.layer)) st.layer.addTo(state.map);
}

/** A map server that is down answers every tile with an error: after enough of them, say so and offer MODIS. */
function watchTiles(key, layer) {
  const n = { loaded: 0, failed: 0 };
  layer.on("add", () => { n.loaded = 0; n.failed = 0; }); // coming back to this map: judge the server as it is now
  const check = () => { if (tilesFailing(n) && state.sat[key].on && state.baseFail !== key) { state.baseFail = key; updateNotice(); } };
  layer.on("tileload", () => { n.loaded++; });
  layer.on("tileerror", () => { n.failed++; check(); });
}

function setBase(key) {
  if (state.baseFail !== key) state.baseFail = null;
  for (const l of GIBS.layers.filter((x) => x.kind === "base")) {
    const st = state.sat[l.key], want = l.key === key;
    if (want !== st.on) { st.on = want; if (!want) st.layer?.remove(); }
  }
  applySat(key);
  state.map.setMaxZoom(zoomLimit()); // zooms back out when the new base stops sooner
  updateNotice();
}

/** A satellite that has not passed yet today answers with black, so the choice opens on its newest full day; a product
 * published days later (MAIAC, 8-day) opens on its latest day. One date for the whole screen, so the picker moves too. */
async function pickBase(key) {
  setBase(key);
  store.set("hw.base", key);
  state.downloads?.refresh();
  checkSat(); // the image notes belong to the daily layers: they go off over a static map and come back with MODIS
  const def = GIBS.layers.find((l) => l.key === key);
  if (def.static) return;
  if (state.hazard) return;
  let d = state.date;
  if (def.steady) { if ((await hasDay(def, d)) === false) d = (await lastDay(def, d)) ?? d; }
  else if (d === utcDate(0)) d = await newestImageDate(def);
  if (d !== state.date && state.sat[key].on) { state.dateBar.setValue(d); await setDate(state.dateBar.value); }
}

function renderSat() {
  const mk = (l) => {
    const st = state.sat[l.key], base = l.kind === "base", now = versionAt(l, state.date);
    const small = l.static ? (l.res === "—" ? l.sensor : `${l.sensor} · ${l.res}`) : null;
    const input = el("input", { type: base ? "radio" : "checkbox", name: base ? "base" : null, checked: st.on, disabled: !now, onchange: (e) => { if (base) pickBase(l.key); else { st.on = e.target.checked; applySat(l.key); } } });
    return el("label", { class: "check" + (now ? "" : " off") }, input, el("span", {}, layerName("layer_" + l.key), el("small", { text: small ?? (now ? `${now.sensor} · ${now.res}` : t("sat_from").replace("{d}", firstDate(l))) }), l.static ? "" : el("span", { class: "sat-st", id: "sat-st-" + l.key })));
  };
  const bases = GIBS.layers.filter((l) => l.kind === "base");
  $("sat-base").replaceChildren(el("p", { class: "cap sub", text: t("sat_group_maps") }), ...bases.filter((l) => l.static).map(mk),
    el("p", { class: "cap sub", text: t("sat_group_daily") }), ...bases.filter((l) => !l.static).map(mk), el("p", { class: "sat-hint", text: t("sat_seams") }));
  $("sat-overlay").replaceChildren(...GIBS.layers.filter((l) => l.kind === "overlay").map(mk));
  checkSat();
}

/** Each layer reaches NASA GIBS on its own schedule (true colour within hours, MAIAC and IMERG about two days later), while
 * the screen shows one date. So every layer says when that date is not published for it yet, with its latest day. */
let satTimer = 0;
function checkSat() {
  clearTimeout(satTimer);
  satTimer = setTimeout(runSatCheck, 250);
}
async function runSatCheck() {
  const date = state.date, token = ++state.satToken, notes = [];
  const jump = (d) => (e) => { e.preventDefault(); state.dateBar.setValue(d); setDate(state.dateBar.value); };
  await Promise.all(GIBS.layers.map(async (l) => {
    const box = $("sat-st-" + l.key);
    if (!box || !versionAt(l, date)) return;
    const ok = await hasDay(l, date);
    if (token !== state.satToken) return;
    if (ok === false) {
      const last = await lastDay(l, date);
      if (token !== state.satToken) return;
      box.replaceChildren(t("sat_missing"), last ? " · " : "", last ? el("button", { type: "button", class: "linkish", text: t("sat_jump").replace("{d}", last), onclick: jump(last) }) : "");
      if (l.kind === "base" && state.sat[l.key].on) notes.push(t("img_base_missing").replace("{s}", layerName("layer_" + l.key)).replace("{d}", date).replace("{l}", last ?? "—"));
    } else if (ok && l.period) {
      const a = periodStart(l, date);
      box.textContent = t("sat_period").replace("{a}", a).replace("{b}", addDays(a, l.period - 1));
    } else box.textContent = "";
  }));
  if (token !== state.satToken) return;
  const base = GIBS.layers.find((l) => l.kind === "base" && state.sat[l.key].on);
  let note = base?.static ? null : notes[0] ?? (state.bootFallback === date ? t("img_fallback").replace("{d}", date) : null);
  if (!note && base && !base.static && !base.steady && date === utcDate(0) && (await newestImageDate(base)) !== date) note = t("img_partial");
  if (token !== state.satToken) return;
  state.imgNote = note;
  updateNotice();
}

/** Used by the mine tool: set the imagery date and/or switch one overlay. */
function requestSat({ key, on, date }) {
  // One date for the whole screen: the picker, the zones and the imagery must never show different days.
  if (date && date !== state.date) { state.dateBar.setValue(date); setDate(state.dateBar.value); }
  if (key && state.sat[key] && typeof on === "boolean" && state.sat[key].on !== on) { state.sat[key].on = on; applySat(key); renderSat(); }
}
function syncSat() {
  const base = GIBS.layers.find((l) => l.kind === "base" && state.sat[l.key].on);
  if (!versionAt(base, state.date)) setBase("truecolor_terra"); // that satellite was not flying yet on this day
  for (const l of GIBS.layers) if (state.sat[l.key].on) applySat(l.key);
  renderSat();
}

/* ------------------------------------------------------------ risk layer */
const frameNow = () => state.day?.[state.hazard] ?? null;
const uFrameNow = () => state.day?.["u_" + state.hazard] ?? null;
/** Dzud has files and a season of its own (js/dzud.js); its days and those of the other hazards are loaded apart. */
const isDzud = (h) => h === "dzud";
const seasonNow = () => (isDzud(state.hazard) ? state.manifest?.dzud?.season ?? null : null);
const offSeason = () => { const s = seasonNow(); return Boolean(s) && !inSeason(state.date, s); };
const noDayText = () => (offSeason() ? t("dz_off_season") : t("no_day").replace("{d}", state.date));

function paint() {
  if (state.risk) {
    state.risk.setFrame(state.mode === "zones" && state.showRisk ? frameNow() : null, uFrameNow(), classesNow().map((c) => c.color));
  }
  paintSoums();
}

function updateNotice() {
  const hn = hazardNote();
  if (hn || !state.baseFail) { notice(hn ?? state.imgNote); return; }
  notice(t("bm_fail").replace("{s}", layerName("layer_" + state.baseFail)), { label: t("bm_back"), run: () => { pickBase("truecolor_terra"); renderSat(); renderBaseMenu(); } });
}
function hazardNote() {
  if (!state.hazard) return null;
  if (!state.manifest) return t("no_manifest");
  if (state.dayMissing) return noDayText();
  if (state.loadError) return t("load_error") + state.loadError;
  return state.movedDay ? t("moved_day").replace("{d}", state.date) : null;
}

async function setDate(d) {
  state.date = d;
  if (d !== state.bootFallback) state.bootFallback = null; // the "today is not in yet" note belongs to the opening day only
  state.movedDay = false;
  state.dustBox?.refresh(); // its day is the day picker's
  syncSat();
  renderDateFold();
  renderBaseMenu();
  state.downloads?.refresh();
  if (state.crop) await state.cropPanel.setDay(d); // the field's image follows the picker too
  if (!state.manifest || !state.hazard) return;
  const my = ++state.dayToken;
  let day = null;
  state.loadError = null;
  const load = isDzud(state.hazard) ? loadDzudDay : loadDaily;
  try { day = await whileBusy(() => load(state.manifest, d)); }
  catch (e) { console.error(e); state.loadError = e.message; }
  if (my !== state.dayToken) return;
  state.day = day;
  state.dayMissing = !day && !state.loadError;
  updateNotice();
  paint();
  renderSelection();
  state.downloads?.refresh();
}

/** Results run only as far as the computed data, the image up to today, so the picker follows what is on screen. */
async function enterResults() {
  const m = state.manifest;
  if (!m) return;
  state.risk ??= createRiskLayer(state.map, m.grid, state.outline);
  state.dateBar.setRange(m.first_date, m.last_date);
  const moved = state.dateBar.value !== state.date;
  await setDate(state.dateBar.value);
  state.movedDay = moved;
  updateNotice();
  showSoums();
}

function leaveResults() {
  closeSelection();
  $("mine-box").open = false; // the plume leaves with the rest: this view promises the image alone
  $("veg-box").open = false;
  state.vegBox?.show(false);
  state.dayToken++; // a day still loading must not paint over the plain image
  state.day = null;
  state.dayMissing = false;
  state.movedDay = false;
  paint();
  state.soumLayer?.show(false);
  $("soum-box").hidden = true;
  state.dateBar.setRange(FIRST_IMAGERY, utcDate(0));
  updateNotice();
}

/** The crop section is a workspace of its own, not a hazard: the nationwide layers and the drawn box step aside while it
 * is open (js/crop/panel.js). The day picker stays: it sets the day of the background image and of the field's image. */
async function toggleCrop() {
  if (state.crop) { leaveCrop(); return; }
  if (state.hazard) await setHazard(null);
  state.crop = true;
  document.body.classList.add("crop");
  // fields are drawn on a sharp 10 m background and may be zoomed in to a few metres
  state.detailBase ??= window.L.tileLayer(DETAIL_BASE.url, { minZoom: DETAIL_BASE.minZoom, maxNativeZoom: DETAIL_BASE.maxNativeZoom, maxZoom: MAP_MAX_ZOOM.crop, zIndex: 2, attribution: DETAIL_BASE.attribution });
  state.detailBase.addTo(state.map);
  state.map.setMaxZoom(MAP_MAX_ZOOM.crop);
  $("crop-app").hidden = false;
  setSide(true);
  renderScreen();
  await state.cropPanel.setDay(state.date);
  await state.cropPanel.open();
  if (state.crop) state.cropHelper.show();
}
/** Drawing a field on a phone needs the whole map. While it lasts, the hazard bar, the buttons on the right, the notice
 * and the helper's bubbles step aside (css/crop.css) and the day picker folds; all come back as they were when the field
 * is closed or the drawing cancelled. The day picker can still be unfolded meanwhile with its own button. */
let foldBeforeDraw = null; // the day picker's fold before the drawing folded it
function syncCropDrawing() {
  const on = Boolean(state.crop && state.cropPanel?.drawing() && drawCompact());
  if (on === document.body.classList.contains("crop-drawing")) return;
  document.body.classList.toggle("crop-drawing", on);
  state.cropHelper?.quiet(on);
  if (on) { foldBeforeDraw = state.dateFolded; state.dateFolded = true; }
  else if (foldBeforeDraw !== null) { state.dateFolded = foldBeforeDraw; foldBeforeDraw = null; store.set("hw.datefold", state.dateFolded ? "1" : "0"); }
  renderDateFold();
}
function leaveCrop() {
  if (!state.crop) return;
  state.crop = false;
  document.body.classList.remove("crop");
  state.detailBase?.remove();
  state.map.setMaxZoom(zoomLimit()); // zooms back out if the field was closer than that
  $("crop-app").hidden = true;
  state.cropHelper.hide();
  state.cropPanel.close();
  syncCropDrawing();
  renderScreen();
}

async function setHazard(h) {
  if (h) leaveCrop();
  const entering = !state.hazard && h, other = !entering && h && isDzud(h) !== isDzud(state.hazard);
  if (other) state.day = null; // the loaded day belongs to the other set of files
  state.hazard = h;
  renderScreen();
  // a picked hazard opens the left menu on its detailed check, the settings of the computation
  if (h) {
    if (!(state.sel && window.innerWidth <= 720)) setSide(true); // on a phone the open result leaves no room for the settings
    else setSide(false);
    $("side").scrollTop = 0; // the detailed checks stay folded: the user opens the one they want
  }
  state.downloads.refresh();
  if (!h) { leaveResults(); return; }
  await state.ready;
  if (state.hazard !== h) return;
  if (entering) await enterResults();
  else if (other) { await setDate(state.date); if (state.sel) loadSelection(); }
  else { paint(); if (state.sel) loadSelection(); }
  if (!isDzud(h)) state.tools?.setHazard(h); // the polygon tool has its own point model, without dzud
  state.downloads.refresh();
}

/** Soum boundaries load once, when they are first needed. */
function soumsReady() {
  const m = state.manifest;
  if (!m) return Promise.resolve(null);
  state.soumsLoad ??= loadSoums(m.grid).then((gj) => {
    state.soums = gj;
    if (gj) state.soumLayer = createSoumLayer(state.map, gj, {
      color: (s) => (s === null || s === undefined ? "#555" : classOf(s).color),
      tip: (f, s) => `${soumLabel(f)}: ${s === null || s === undefined ? t("no_data") : `${Math.round(s)} · ${classLabel(classOf(s).key)}`}`,
      onPick: (f) => pickSoum(f, false),
    });
    return gj;
  }).catch((e) => { console.error(e); return null; });
  return state.soumsLoad;
}

async function showSoums() {
  const on = state.mode === "soums" && Boolean(state.hazard);
  $("soum-box").hidden = !on;
  if (on) await whileBusy(soumsReady);
  state.soumLayer?.show(state.mode === "soums" && Boolean(state.hazard) && state.showRisk);
  paintSoums();
}

/** The nationwide risk (zones or soums) can be hidden, so that a detailed result or the image underneath reads clearly. */
function setShowRisk(on) {
  state.showRisk = on;
  document.body.classList.toggle("risk-off", !on);
  renderMenus();
  paint();
  showSoums();
}

function setMode(m) {
  state.mode = m;
  renderMenus();
  paint();
  showSoums();
}

/* ----------------------------------------------------------------- soums */
/** Soum with its aimag: 44 soum names occur in more than one aimag. */
function soumLabel(f) {
  const n = f.names[state.lang], a = f.aimags[state.lang];
  return a ? `${n} (${a})` : n;
}

function soumScore(f) {
  const fr = frameNow();
  return fr ? cellsLevel(fr, f.cells, decode, chanceScale(state.hazard))?.mean ?? null : null; // as the area window (js/area.js)
}

function paintSoums() {
  if (state.mode === "soums") state.soumLayer?.setScores(soumScore);
  renderSoumList();
}

function renderSoumList() {
  const box = $("soum-list");
  if (state.mode !== "soums") return;
  if (!state.soums) { box.replaceChildren(el("li", { class: "empty", text: t("soum_none") })); return; }
  const q = state.soumQuery.trim().toLowerCase();
  const rows = state.soums.features.filter((f) => !q || `${f.names.mn} ${f.aimags.mn} ${f.names.en} ${f.aimags.en}`.toLowerCase().includes(q))
    .map((f) => ({ f, s: state.soumLayer.score(f) ?? null })).sort((a, b) => (b.s ?? -1) - (a.s ?? -1)).slice(0, 120);
  if (!rows.length) { box.replaceChildren(el("li", { class: "empty", text: t("no_match") })); return; }
  box.replaceChildren(...rows.map(({ f, s }) => el("li", {},
    el("button", { type: "button", class: state.sel?.soum === f.id ? "on" : "", onclick: () => pickSoum(f, true) },
      el("i", { style: `background:${s === null ? "#555" : classOf(s).color}` }), el("span", { text: soumLabel(f) }), el("b", { text: s === null ? "—" : String(Math.round(s)) })))));
}

function pickSoum(f, fly) {
  state.rect.clear();
  const b = state.soumLayer.bounds(f);
  state.sel = { kind: t("mode_soums"), label: soumLabel(f), cells: f.cells, soum: f.id, geom: f.geometry, box: { s: b.getSouth(), n: b.getNorth(), w: b.getWest(), e: b.getEast() } };
  setAoi(state.sel.box);
  state.soumLayer.pick(f.id);
  if (fly) state.map.fitBounds(state.soumLayer.bounds(f), { maxZoom: 9, paddingBottomRight: [420, 100] });
  renderSoumList();
  loadSelection();
}

/* ------------------------------------------------------------- selection */
async function loadSelection() {
  const my = ++state.selToken, s = state.sel, m = state.manifest;
  s.long = null; s.months = null; s.high = null; s.longError = false;
  renderSelection();
  if (!m || !s.cells.length) return;
  try {
    const name = state.hazard;
    const [mc, hc] = await whileBusy(() => Promise.all([loadCube(m, "monthly_" + name), loadCube(m, "highdays_" + name)]));
    if (my !== state.selToken) return;
    s.months = monthSeries(mc, m.first_month, s.cells);
    s.season = seasonNow();
    s.high = highDaySeries(hc, m.first_month, s.cells, s.season);
    s.long = longReport({ months: s.months, high: s.high, season: s.season });
  } catch (e) {
    console.error(e);
    if (my !== state.selToken) return;
    s.longError = true;
  }
  renderSelection();
}

function renderSelection() {
  const s = state.sel;
  if (!s) return;
  const m = state.manifest, fr = frameNow();
  const day = fr ? dayReport({ frame: fr, uframe: uFrameNow(), cells: s.cells, grid: m.grid, classes: CLASSES, uModel: m.uncertainty?.[state.hazard]?.u_model, scale: chanceScale(state.hazard) }) : null;
  state.panel.render({
    kind: s.kind, label: s.label, hazard: state.hazard, hazardLabel: t(state.hazard), date: state.date,
    day, dayMissing: !fr, dayMissingText: noDayText(), season: seasonNow(), parts: fr && isDzud(state.hazard) ? dzudParts(s.cells, state.day) : null, long: s.long, months: s.months, longError: s.longError || !m, verification: m?.verification?.[state.hazard],
  });
  state.downloads?.refresh();
}

/** The area of the detailed checks: the last box drawn or soum picked. */
function setAoi(box) { state.aoi = box; state.floodBox?.refresh(); state.fireBox?.refresh(); state.dustBox?.refresh(); }

function onBox(box) {
  state.soumLayer?.pick(null);
  setAoi(box);
  if (!state.manifest) return;
  state.sel = { kind: t("box_label"), label: `${box.s.toFixed(2)}–${box.n.toFixed(2)}°N · ${box.w.toFixed(2)}–${box.e.toFixed(2)}°E`, cells: boxCells(state.manifest.grid, box), box };
  loadSelection();
  showBoxOnPhone(box);
}

/** On a phone the result covers the lower part of the map and the day picker stands above it: the area just drawn is brought
 * into the part that is left. */
function showBoxOnPhone(box) {
  if (window.innerWidth > 720) return;
  const top = $("hazbar").getBoundingClientRect().bottom, below = window.innerHeight - $("bottom").getBoundingClientRect().top;
  state.map.fitBounds([[box.s, box.w], [box.n, box.e]], { paddingTopLeft: [16, top + 10], paddingBottomRight: [72, below + 10], maxZoom: 10 });
}

function closeSelection() {
  state.sel = null;
  state.selToken++;
  state.rect.clear();
  setAoi(null);
  state.soumLayer?.pick(null);
  state.panel.close();
  renderSoumList();
  state.downloads?.refresh();
}

/** Wind arrows and the dust plume for the selected area, released from its centre on the selected day. */
function showPlume() {
  const s = state.sel, g = state.manifest?.grid;
  if (!s?.cells.length) return;
  const rows = s.cells.map((c) => c.r), cols = s.cells.map((c) => c.c);
  const r0 = Math.min(...rows), r1 = Math.max(...rows), c0 = Math.min(...cols), c1 = Math.max(...cols);
  const lat = g.north - ((r0 + r1 + 1) / 2) * g.dy, lon = g.west + ((c0 + c1 + 1) / 2) * g.dx;
  const halfKm = Math.max((r1 - r0 + 1) * g.dy * 111.32, (c1 - c0 + 1) * g.dx * 111.32 * Math.cos(lat * Math.PI / 180)) / 2;
  setSide(true);
  $("mine-box").open = true;
  return state.tools.plumeAt({
    lat, lon, date: state.date, radius: [50, 100, 200].find((r) => r >= halfKm) ?? 200, material: "quartz",
    fit: { paddingTopLeft: [window.innerWidth > 1000 ? 360 : 10, 70], paddingBottomRight: [window.innerWidth > 720 ? 420 : 10, 110] },
  }).then(() => state.downloads.refresh());
}

/* ------------------------------------------------------------------ boot */
function fitMongolia() {
  const [s, w, n, e] = MONGOLIA_BBOX;
  // A page loading in a hidden tab has a map of size zero, where fitBounds fails and would stop the whole start-up.
  const size = state.map.getSize();
  if (size.x < 160 || size.y < 200) { state.map.setView([(s + n) / 2, (w + e) / 2], 5); return; }
  // Keep the country clear of the menu on the left and the day picker below; the opening (js/intro.js) draws the same view.
  const { tl, br } = firstViewPadding(window.innerWidth);
  state.map.fitBounds([[s, w], [n, e]], { paddingTopLeft: tl, paddingBottomRight: br });
}

function initMap() {
  state.map = window.L.map("map", { minZoom: 4, maxZoom: zoomLimit(), maxBounds: MAP_MAX_BOUNDS, zoomSnap: 0.25, zoomControl: false });
  fitMongolia();
  state.map.attributionControl.setPrefix(t("copyright")); // the author, always visible at the bottom right of the map
  // The credits of the base map must stay readable: on a phone the day picker is lifted by their height (--attr-h, app.css).
  new ResizeObserver(([e]) => document.documentElement.style.setProperty("--attr-h", Math.ceil(e.target.getBoundingClientRect().height) + "px")).observe(state.map.attributionControl.getContainer());
  state.map.on("mousemove", (e) => {
    const p = state.risk?.sample(e.latlng.lat, e.latlng.lng);
    const pos = `${dms(e.latlng.lat, "N", "S")}  ${dms(e.latlng.lng, "E", "W")}`;
    $("coords").textContent = p ? `${pos} · ${t("score_at")} ${Math.round(p.score)}${p.u === null ? "" : ` ±${Math.round(2 * p.u)}`}` : pos;
  });
  state.map.createPane("borderPane").style.zIndex = 420;
  state.map.getPane("borderPane").style.pointerEvents = "none";
  let hintDone = false;
  state.map.on("mousedown zoomstart", () => { if (!hintDone && state.hazard) { hintDone = true; $("hint").classList.add("gone"); } });
}

async function loadOutline() {
  try {
    const res = await fetch("data/mongolia.geojson");
    if (!res.ok) return null;
    const gj = await res.json();
    state.borderData.country = gj;
    return gj;
  } catch { return null; }
}

function wire() {
  $("soum-q").addEventListener("input", (e) => { state.soumQuery = e.target.value; renderSoumList(); });
  $("touch-draw").addEventListener("click", toggleDraw);
  $("back").addEventListener("click", () => setHazard(null));
  $("date-fold").addEventListener("click", () => { state.dateFolded = !state.dateFolded; store.set("hw.datefold", state.dateFolded ? "1" : "0"); renderDateFold(); });
  $("mine-box").addEventListener("toggle", (e) => state.tools?.setView(e.target.open ? "mine" : "aimag"));
  $("veg-box").addEventListener("toggle", (e) => state.vegBox?.show(e.target.open));
  $("side-close").addEventListener("click", () => setSide(false));
  $("soon").addEventListener("click", hideSoon);
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") { hideSoon(); escapeBaseMenu(); } });
}

/** What the results need. The opening image does not wait for any of it. */
async function loadBasics() {
  state.outline = await loadOutline();
  try { state.manifest = await loadManifest(); }
  catch (e) { console.error(e); state.loadError = e.message; }
  renderStatic();
  if (state.hazard) renderScreen();
}

async function boot() {
  initSatState();
  initInstall(() => renderInstall($("install"), { t, dlg: $("dlg") })); // installing as an app on a phone or a laptop
  onAppWindowChange(renderRail); // the reload button shows only in the app's own window
  // the menu opens on wide screens unless the user folded it away last time; on narrow screens it waits for the button
  state.sideOpen = window.innerWidth > 1000 && store.get("hw.side") !== "0";
  state.menuOpen = false;
  showSide();
  renderStatic();
  initMap();
  introMapReady(); // the opening (js/intro.js) may lift its veil onto the map
  state.rect = initRectDraw(state.map, { onDone: onBox, onMode: renderRail, isBlocked: () => $("dlg").open || $("gate").open });
  state.viewer = createViewer({ t });
  state.cropPanel = createCropPanel({ map: state.map, root: $("crop-app"), getLang: () => state.lang, busy,
    open3d: (f, pass, id) => openField3d(f, pass, id, { lang: state.lang }), onState: () => { syncCropDrawing(); state.cropHelper?.update(state.cropPanel.context()); } });
  // the little helper of the crop section: explains the screen, answers questions, keeps clear of the results
  state.cropHelper = createHelper({ getLang: () => state.lang, getContext: () => state.cropPanel.context(), focusRect: () => state.cropPanel.focusRect(), map: state.map });
  // a finished check is shown alone: the nationwide layer would cover it, and the switch brings it back
  const resultReady = () => {
    state.downloads?.refresh();
    const box = { flood: state.floodBox, fire: state.fireBox, dust: state.dustBox }[state.hazard];
    if (box?.hasResult() && state.showRisk) setShowRisk(false);
  };
  // the 3D model window: the drawn area and the day of the date bar
  state.sim3d = createSim3d({ t, getBox: () => state.aoi ?? null, getDay: () => state.date });
  state.floodBox = initFloodBox({ box: $("flood-app"), map: state.map, t, getBox: () => state.aoi ?? null, geeUrl: FLOOD_APP_URL, viewer: state.viewer, onResult: resultReady });
  state.floodBox.render();
  state.fireBox = initFireBox({ box: $("fire-app"), map: state.map, t, getBox: () => state.aoi ?? null, geeUrl: FIRE_APP_URL, viewer: state.viewer, onResult: resultReady });
  state.fireBox.render();
  state.dustBox = initDustBox({ box: $("dust-app"), map: state.map, t, getBox: () => state.aoi ?? null, getDay: () => state.date, geeUrl: DUST_APP_URL, viewer: state.viewer, onResult: resultReady,
    setDay: async (d) => { state.dateBar.setValue(d); await setDate(state.dateBar.value); } });
  state.dustBox.render();
  state.panel = createStatsPanel($("stats"), { t, classes: classesNow, classLabel, onClose: closeSelection, onMethods: showMethods, onCsv: () => state.downloads.seriesCsv(), onPlume: showPlume });
  state.tools = initTools({ map: state.map, getLang: () => state.lang, requestSat, containers: { poly: el("div"), mine: $("view-mine") }, onMethods: showMethods, busy,
    onWater: (on) => { if (state.borders.water !== on) { state.borders.water = on; applyBorders(); renderBorders(); } },
    campsFor: async (box) => { const a = await loadCamps(); return a ? campsInside(a, box) : null; } });
  state.vegBox = createVegBox({ map: state.map, getLang: () => state.lang, requestSat, onMethods: showMethods, busy, viewer: state.viewer, onPanel: (node) => state.panel?.setExtra("veg", node),
    onResult: () => { state.downloads?.refresh(); if (state.showRisk) setShowRisk(false); }, // the nationwide layer would cover the result
    campsFor: async (box) => { const a = await loadCamps(); return a ? campsInside(a, box) : null; } });
  $("view-veg").replaceChildren(state.vegBox.el);
  enhanceDateFields();
  state.dateBar = initDateBar($("datebar"), { onChange: setDate, text: t, monthName: (m) => t("months")[m - 1] });
  state.downloads = initDownloads({ box: $("dl-menu"), state, t, frameNow, uFrameNow, classOf, classLabel, classes: classesNow, soumsReady, borders: activeBorders, busy,
    detailLayers: () => [({ flood: state.floodBox, fire: state.fireBox, dust: state.dustBox })[state.hazard]?.layer(), state.hazard === "dust" ? state.vegBox?.layer() : null].filter(Boolean) });
  renderSat();
  renderScreen();
  renderDateFold();
  wire();
  state.ready = loadBasics();
  state.dateBar.setRange(FIRST_IMAGERY, utcDate(0));
  const newest = await newestImageDate(GIBS.layers.find((l) => l.key === "truecolor_terra"));
  if (!state.hazard) { state.bootFallback = newest !== utcDate(0) ? newest : null; state.dateBar.setValue(newest); await setDate(state.dateBar.value); }
  await state.ready;
}

introDrawn.then(boot); // after the opening has drawn its mark: the start-up would freeze the drawing on a phone (js/intro.js)
try { sessionStorage.removeItem("hw.reloaded"); } catch { /* ignore */ }
