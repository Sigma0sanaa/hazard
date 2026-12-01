/* The opening of the site: the S·A mark with its satellite comes from right before the eyes, draws itself while it moves away and
 * settles, small, at the centre of Mongolia on the map, while the country's border draws itself where the map shows it; then the
 * dark veil lifts onto the map. About 2.6 s, once per visit (per tab), and a click or a key skips it.
 *
 * The veil itself is in index.html, so nothing flashes before it; css/app.css lifts it on its own after a few seconds if this
 * script never runs (a failed load), and hides it at once on a second visit or a reload in the same tab. */
import { drawingMark } from "./logo.js";
import { INTRO_CENTER } from "./config.js";

export const INTRO_KEY = "hw.intro";
const RUN_MS = 2650; // the whole opening, as css/app.css times it
const CALM_MS = 1400; // the same with reduced motion: the mark and the border stand still, then fade
const BORDER_LATE_MS = 900; // a border that arrives later than this is not drawn: it could not finish before the veil lifts

const toMerc = ([lon, lat]) => { const r = (lat * Math.PI) / 180; return [(lon + 180) / 360, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2]; };

/** Area centroid of a ring ([lon, lat] points) in Web Mercator, as [lat, lon]: where the country's middle falls on the map at any zoom. */
export function mercatorCentroid(ring) {
  const p = ring.map(toMerc);
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const c = p[j][0] * p[i][1] - p[i][0] * p[j][1];
    a += c; x += (p[j][0] + p[i][0]) * c; y += (p[j][1] + p[i][1]) * c;
  }
  x /= 3 * a; y /= 3 * a;
  return [(Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI, x * 360 - 180];
}

/** The outer rings of a GeoJSON (FeatureCollection, Feature or geometry) of polygons. */
export function outerRings(gj) {
  const geoms = (gj?.features ?? [gj]).map((f) => f?.geometry ?? f).filter(Boolean);
  return geoms.flatMap((g) => (g.type === "Polygon" ? [g.coordinates[0]] : g.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]) : []));
}

/** Whether the opening plays: not seen in this tab yet, a visible page, a map with a real size. */
export function shouldPlay({ seen, hidden, size }) {
  return !seen && !hidden && size.x >= 160 && size.y >= 200;
}

function seenBefore() {
  try { return sessionStorage.getItem(INTRO_KEY) === "1"; } catch { return false; }
}
function markSeen() {
  try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* private mode: the opening may come again, nothing else changes */ }
}

/**
 * Plays the opening over `map` (Leaflet, already fitted to Mongolia) and removes the veil when it ends.
 * `outline` is a promise of the country's GeoJSON; the border is drawn when it arrives (if it arrives in time).
 */
export function startIntro({ map, outline, root = document.getElementById("intro") }) {
  if (!root) return;
  const done = () => root.remove();
  if (!shouldPlay({ seen: seenBefore(), hidden: document.hidden, size: map.getSize() })) { done(); return; }
  markSeen();

  const t0 = performance.now();
  const box = map.getContainer().getBoundingClientRect();
  const at = (lat, lon) => { const p = map.latLngToContainerPoint([lat, lon]); return [p.x + box.left, p.y + box.top]; };
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const veil = document.createElement("div");
  veil.className = "intro-veil";
  const mark = document.createElement("div");
  mark.className = "intro-mark";
  const [cx, cy] = at(...INTRO_CENTER);
  Object.assign(mark.style, { left: `${cx}px`, top: `${cy}px` });
  mark.append(drawingMark());
  root.replaceChildren(veil, mark);
  root.classList.add("play");

  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    removeEventListener("keydown", skip, true);
    removeEventListener("resize", skip);
    done();
  };
  // skipping fades the whole veil out quickly; the map is already there underneath
  function skip() {
    if (ended || root.classList.contains("skip")) return;
    root.classList.add("skip");
    clearTimeout(timer);
    timer = setTimeout(end, 260);
  }
  let timer = setTimeout(end, calm ? CALM_MS : RUN_MS);
  root.addEventListener("pointerdown", skip);
  addEventListener("keydown", skip, true);
  addEventListener("resize", skip); // the border and the mark are placed for this window size

  Promise.resolve(outline).then((gj) => {
    const late = performance.now() - t0;
    const rings = outerRings(gj);
    if (ended || !rings.length || late > BORDER_LATE_MS) return;
    const d = rings.map((r) => "M" + r.map(([lon, lat]) => at(lat, lon).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z").join("");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "intro-border");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("pathLength", "1");
    // the border finishes when the mark does, however late it began
    path.style.animationDuration = `${Math.max(0.6, 1.6 - late / 1000).toFixed(2)}s`;
    svg.append(path);
    veil.after(svg);
  }).catch(() => { /* no border: the mark plays alone */ });
}
