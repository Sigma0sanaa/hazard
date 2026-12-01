/* The opening of the site: the S·A mark with its satellite comes from right before the eyes, draws itself while it moves away and
 * settles, small, at the middle of Mongolia where the map will show it, while the country's border draws itself in its place on
 * the map; then the dark veil lifts onto the map.
 *
 * It runs on its own, at the first paint: index.html loads this module (async, before Leaflet) with only three small modules
 * beside it, so it does not wait for the app's ~40 scripts, which take seconds on a phone. It works out the map's first view
 * itself (firstView: the same fit as the app's fitMongolia with Leaflet). The veil stays, with the finished mark, until the app
 * says the map is there (introMapReady) or MAX_WAIT_MS has passed, and at least SHOW_MS. A click or a key skips it.
 * css/app.css lifts the veil alone after 8 s if this module never runs. */
import { drawingMark } from "./logo.js";
import { INTRO_CENTER, MAP_MAX_BOUNDS, MONGOLIA_BBOX } from "./config.js";
import { INTRO_RING } from "./intro_outline.js";

const SHOW_MS = 2000; // the mark has settled and the border is drawn
const CALM_MS = 700; // the same with reduced motion: the mark and the border stand still
const MAX_WAIT_MS = 4500; // after this the veil lifts even if the map is not there yet (slow phone, failed script)
const LIFT_MS = 600; // the veil fading out (css/app.css)
const VEIL = "#0b0f13"; // the veil's colour (css/app.css .intro-veil)

const toMerc = (lon, lat) => { const r = (lat * Math.PI) / 180; return [(lon + 180) / 360, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2]; };

/** Area centroid of a ring ([lon, lat] points) in Web Mercator, as [lat, lon]: where the country's middle falls on the map at any zoom. */
export function mercatorCentroid(ring) {
  const p = ring.map(([lon, lat]) => toMerc(lon, lat));
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const c = p[j][0] * p[i][1] - p[i][0] * p[j][1];
    a += c; x += (p[j][0] + p[i][0]) * c; y += (p[j][1] + p[i][1]) * c;
  }
  x /= 3 * a; y /= 3 * a;
  return [(Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI, x * 360 - 180];
}

/** Room kept around the country at the first view: the menu on the left of a wide screen, the day picker below. Used by the app too. */
export function firstViewPadding(width) {
  const wide = width > 1000;
  return { tl: [wide ? 270 : 10, 70], br: [wide ? 70 : 10, 110] };
}

/**
 * The map's first view on a `width` × `height` screen, as Leaflet's fitBounds makes it (zoomSnap 0.25 rounded down, minZoom 4,
 * the country's box centred in the room the paddings leave). `at(lat, lon)` gives the point on the screen.
 */
export function firstView(width, height) {
  const [s, w, n, e] = MONGOLIA_BBOX;
  const { tl, br } = firstViewPadding(width);
  const [x0, y0] = toMerc(w, n), [x1, y1] = toMerc(e, s);
  const fit = Math.min((width - tl[0] - br[0]) / ((x1 - x0) * 256), (height - tl[1] - br[1]) / ((y1 - y0) * 256));
  const zoom = Math.max(4, Math.floor(Math.round(Math.log2(fit) / 0.0025) * 0.0025 / 0.25) * 0.25);
  const k = 256 * 2 ** zoom;
  // the map's centre in world pixels: the box's centre moved by half the difference of the paddings
  let mx = ((x0 + x1) / 2) * k + (br[0] - tl[0]) / 2, my = ((y0 + y1) / 2) * k + (br[1] - tl[1]) / 2;
  // then kept inside the map's maxBounds, as Leaflet's _limitCenter does (on a phone, at minZoom, it moves the view)
  const [[bs, bw], [bn, be]] = MAP_MAX_BOUNDS;
  const lo = toMerc(bw, bn).map((v) => v * k), hi = toMerc(be, bs).map((v) => v * k);
  const half = [width / 2, height / 2];
  const rebound = (l, r) => (l + r > 0 ? Math.round(l - r) / 2 : Math.max(0, Math.ceil(l)) - Math.max(0, Math.floor(r)));
  const dx = rebound(lo[0] - (mx - half[0]), -(hi[0] - (mx + half[0])));
  const dy = rebound(lo[1] - (my - half[1]), -(hi[1] - (my + half[1])));
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) { mx += dx; my += dy; }
  return { zoom, at: (lat, lon) => { const [x, y] = toMerc(lon, lat); return [x * k - mx + half[0], y * k - my + half[1]]; } };
}

let mapReady = () => {};
const mapThere = new Promise((res) => { mapReady = res; });
/** Called by the app once the map is on the page: the veil may lift. */
export function introMapReady() { mapReady(); }

let drawn = () => {};
/**
 * Resolves once the mark has finished drawing itself (at once when there is no opening). The app starts after it: its start-up
 * is one long piece of work (hundreds of ms on a phone) that froze the drawing, which runs on the same thread, half way.
 * The veil hides the page until then anyway.
 */
export const introDrawn = new Promise((res) => { drawn = res; });
const DRAW_MS = 1700; // the mark's flight and drawing (css/app.css intro-fly)

function start(root) {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const veil = document.createElement("div");
  veil.className = "intro-veil";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "intro-border");
  svg.setAttribute("aria-hidden", "true");
  // the border and, under it, a wider faint gold line as its glow (a blur filter cost too much on phones)
  const glow = document.createElementNS("http://www.w3.org/2000/svg", "path");
  glow.setAttribute("class", "glow");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  for (const q of [glow, path]) q.setAttribute("pathLength", "1");
  svg.append(glow, path);
  const mark = document.createElement("div");
  mark.className = "intro-mark";
  mark.append(drawingMark({ halo: VEIL })); // no mask: drawn again at every frame, a mask made phones stutter

  // the mark and the border follow the window (a phone turned, the address bar folding away)
  const place = () => {
    const v = firstView(document.documentElement.clientWidth || innerWidth, document.documentElement.clientHeight || innerHeight);
    const [x, y] = v.at(...INTRO_CENTER);
    Object.assign(mark.style, { left: `${x}px`, top: `${y}px` });
    const d = "M" + INTRO_RING.map(([lon, lat]) => v.at(lat, lon).map((c) => c.toFixed(1)).join(" ")).join("L") + "Z";
    path.setAttribute("d", d);
    glow.setAttribute("d", d);
  };
  place();
  root.replaceChildren(veil, svg, mark);
  root.classList.add("play");
  addEventListener("resize", place);

  let gone = false;
  const lift = (fast) => {
    if (gone) return;
    gone = true;
    root.classList.add(fast ? "skip" : "lift");
    removeEventListener("keydown", skip, true);
    setTimeout(() => { removeEventListener("resize", place); root.remove(); }, fast ? 260 : LIFT_MS + 50);
  };
  function skip() { drawn(); lift(true); }
  root.addEventListener("pointerdown", skip);
  addEventListener("keydown", skip, true);

  setTimeout(drawn, calm ? 0 : DRAW_MS);
  const shown = new Promise((res) => setTimeout(res, calm ? CALM_MS : SHOW_MS));
  const waited = new Promise((res) => setTimeout(res, MAX_WAIT_MS));
  Promise.race([Promise.all([shown, mapThere]), waited]).then(() => lift(false));
}

if (typeof document !== "undefined") {
  const root = document.getElementById("intro");
  if (root) { try { start(root); } catch (e) { console.error(e); root.remove(); drawn(); } }
  else drawn();
} else drawn();
