/* A farmer's field: its record, area, limits, pixel mask and the files it moves in (GeoJSON, KML).
 * Rings are open arrays of [lat, lon], as js/geo.js; files hold closed rings of [lon, lat], as GeoJSON says.
 * Plain functions, no DOM: KML is read with regular expressions so the tests run in Node. */
import { bboxOf, pointInPolygon, polygonAreaKm2 } from "../geo.js";

export const FIELD = { maxKm2: 100 }; // 10 000 ha: the largest box the browser reads at 10 m in a few seconds
export const CROPS = ["wheat", "rapeseed", "potato", "fodder", "other"];
const MONGOLIA = { s: 41, n: 53, w: 87, e: 120 };

const newId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);

/** A new field record. `sown` is "YYYY-MM-DD" or null. */
export function newField({ name, crop = "other", sown = null, ring }) {
  const now = Date.now();
  return { id: newId(), name: String(name ?? "").trim() || "—", crop: CROPS.includes(crop) ? crop : "other", sown: sown || null, fallowYears: [], ring: open(ring), created: now, updated: now };
}

/** Drops the closing corner a file may repeat. */
const open = (ring) => (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring.slice());

export const fieldBox = (f) => bboxOf(f.ring);
export const ringHa = (ring) => polygonAreaKm2(open(ring)) * 100;
export const fieldHa = (f) => ringHa(f.ring);

/** Why a drawn or read ring cannot be a field, or null when it can. */
export function checkRing(ring) {
  const r = open(ring);
  if (r.length < 3) return "few";
  if (r.some(([la, lo]) => la < MONGOLIA.s || la > MONGOLIA.n || lo < MONGOLIA.w || lo > MONGOLIA.e)) return "outside";
  if (polygonAreaKm2(r) > FIELD.maxKm2) return "big";
  return null;
}

/** 1 where the centre of a pixel of grid `g` (js/aoi/raster.js makeGrid) lies in the field. */
export function fieldMask(f, g) {
  const m = new Uint8Array(g.w * g.h), b = fieldBox(f);
  for (let r = 0; r < g.h; r++) {
    const lat = g.north - (r + 0.5) * g.dy;
    if (lat < b.s || lat > b.n) continue;
    for (let c = 0; c < g.w; c++) {
      const lon = g.west + (c + 0.5) * g.dx;
      if (lon >= b.w && lon <= b.e && pointInPolygon(lat, lon, f.ring)) m[r * g.w + c] = 1;
    }
  }
  return m;
}

const KEEP = ["name", "crop", "sown", "fallowYears"];

/** Fields as a GeoJSON FeatureCollection (WGS84). */
export function toGeoJSON(fields) {
  return {
    type: "FeatureCollection",
    features: fields.map((f) => ({
      type: "Feature",
      properties: Object.fromEntries(KEEP.map((k) => [k, f[k]])),
      geometry: { type: "Polygon", coordinates: [[...f.ring, f.ring[0]].map(([la, lo]) => [lo, la])] },
    })),
  };
}

const isLonLat = (ring) => ring.every((p) => Array.isArray(p) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90);

/** Fields from parsed GeoJSON: a Feature, FeatureCollection or bare geometry. Holes are dropped; each part of a
 * MultiPolygon becomes its own field. Errors: "not_wgs84" (projected numbers), "no_polygon", a checkRing reason, or the
 * warning "holes_dropped" (the field is still read). */
export function fromGeoJSON(obj) {
  const fields = [], errors = [];
  const feats = obj?.type === "FeatureCollection" ? obj.features ?? [] : obj?.type === "Feature" ? [obj] : [{ type: "Feature", properties: {}, geometry: obj }];
  for (const ft of feats) {
    const g = ft?.geometry, p = ft?.properties ?? {};
    const polys = g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : null;
    if (!polys) { errors.push("no_polygon"); continue; }
    polys.forEach((poly, k) => {
      const outer = poly?.[0];
      if (!Array.isArray(outer) || !isLonLat(outer)) { errors.push("not_wgs84"); return; }
      if (poly.length > 1) errors.push("holes_dropped"); // a pond or yard cut out of the field counts as field again
      const ring = open(outer.map(([lo, la]) => [la, lo]));
      const why = checkRing(ring);
      if (why) { errors.push(why); return; }
      const f = newField({ name: polys.length > 1 ? `${p.name ?? ""} ${k + 1}`.trim() : p.name, crop: p.crop, sown: p.sown, ring });
      if (Array.isArray(p.fallowYears)) f.fallowYears = p.fallowYears.filter(Number.isInteger);
      fields.push(f);
    });
  }
  return { fields, errors };
}

/** Fields from KML text: the outer boundary of every Polygon, named by its Placemark. */
export function fromKml(text) {
  const fields = [], errors = [];
  for (const pm of text.match(/<Placemark[\s\S]*?<\/Placemark>/g) ?? []) {
    const name = /<name>([\s\S]*?)<\/name>/.exec(pm)?.[1]?.trim();
    for (const poly of pm.match(/<outerBoundaryIs>[\s\S]*?<\/outerBoundaryIs>/g) ?? []) {
      const coords = /<coordinates>([\s\S]*?)<\/coordinates>/.exec(poly)?.[1] ?? "";
      const pts = coords.trim().split(/\s+/).map((t) => t.split(",").map(Number)).filter((p) => p.length >= 2 && p.every(Number.isFinite));
      if (!isLonLat(pts)) { errors.push("not_wgs84"); continue; }
      const ring = open(pts.map(([lo, la]) => [la, lo]));
      const why = checkRing(ring);
      if (why) { errors.push(why); continue; }
      fields.push(newField({ name, ring }));
    }
  }
  if (!fields.length && !errors.length) errors.push("no_polygon");
  return { fields, errors };
}
