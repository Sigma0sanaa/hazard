/* Field geometry of the crop section (js/crop/field.js): area, limits, pixel mask, files in and out. */
import { CROPS, FIELD, checkRing, fieldBox, fieldHa, fieldMask, fromGeoJSON, fromKml, newField, toGeoJSON } from "../js/crop/field.js";
import { KM_PER_DEG_LAT, kmPerDegLon } from "../js/geo.js";
import { makeGrid } from "../js/aoi/raster.js";

/** A square of `km` km a side with its south-west corner at (lat, lon), as a ring of [lat, lon]. */
const square = (lat, lon, km) => {
  const dy = km / KM_PER_DEG_LAT, dx = km / kmPerDegLon(lat + dy / 2);
  return [[lat, lon], [lat + dy, lon], [lat + dy, lon + dx], [lat, lon + dx]];
};

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });

  const f = newField({ name: "Шаамар 3", crop: "wheat", sown: "2026-05-08", ring: square(50.1, 106.2, 1) });
  near("1 km square is 100 ha", fieldHa(f), 100, 1);
  yes("a new field has an id, no fallow years, and times", typeof f.id === "string" && f.id.length > 8 && f.fallowYears.length === 0 && f.created > 0 && f.updated === f.created);
  yes("crops", CROPS.join() === "wheat,rapeseed,potato,fodder,other" && FIELD.maxKm2 === 100);
  const b = fieldBox(f);
  yes("box holds the ring", b.s === 50.1 && b.w === 106.2 && b.n > 50.1 && b.e > 106.2);

  yes("two corners are too few", checkRing(square(50.1, 106.2, 1).slice(0, 2)) === "few");
  yes("11 km square is too big", checkRing(square(50.1, 106.2, 11)) === "big");
  yes("a field in China is outside", checkRing(square(40.0, 116.0, 1)) === "outside");
  yes("a good field passes", checkRing(square(50.1, 106.2, 1)) === null);

  const g = makeGrid(b, 10), m = fieldMask(f, g);
  const inside = m.reduce((a, v) => a + v, 0);
  near("1 km2 holds about 10 000 pixels of 10 m", inside, 10000, 200);
  yes("mask has one value per pixel", m.length === g.w * g.h);

  // GeoJSON is [lon, lat], closed rings; our rings are [lat, lon], open
  const back = fromGeoJSON(JSON.parse(JSON.stringify(toGeoJSON([f]))));
  yes("round trip keeps name, crop, sowing date and corners", back.errors.length === 0 && back.fields.length === 1 &&
    back.fields[0].name === f.name && back.fields[0].crop === "wheat" && back.fields[0].sown === "2026-05-08" &&
    back.fields[0].ring.length === 4 && Math.abs(back.fields[0].ring[2][0] - f.ring[2][0]) < 1e-9);
  const exported = toGeoJSON([f]);
  yes("exported ring is closed and in [lon, lat]", exported.features[0].geometry.coordinates[0].length === 5 && exported.features[0].geometry.coordinates[0][0][0] === 106.2);

  const utm = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[500000, 5550000], [501000, 5550000], [501000, 5551000], [500000, 5550000]]] } };
  const r1 = fromGeoJSON(utm);
  yes("UTM coordinates are refused", r1.fields.length === 0 && r1.errors.includes("not_wgs84"));
  const ll = (ring) => [...ring, ring[0]].map(([la, lo]) => [lo, la]);
  const multi = { type: "FeatureCollection", features: [{ type: "Feature", properties: { name: "Хоёр" }, geometry: { type: "MultiPolygon", coordinates: [[ll(square(50.1, 106.2, 1))], [ll(square(50.2, 106.3, 1))]] } }] };
  const r2 = fromGeoJSON(multi);
  yes("a MultiPolygon becomes two fields", r2.fields.length === 2 && r2.errors.length === 0);
  const holed = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ll(square(50.1, 106.2, 1)), ll(square(50.102, 106.202, 0.1))] } };
  const rh = fromGeoJSON(holed);
  yes("a hole is dropped, the outer ring kept, and the user told", rh.fields.length === 1 && rh.errors.includes("holes_dropped"));
  yes("a point is refused", fromGeoJSON({ type: "Feature", geometry: { type: "Point", coordinates: [106, 50] } }).errors.includes("no_polygon"));

  const kml = `<?xml version="1.0"?><kml><Document><Placemark><name>КМЛ талбай</name><Polygon><outerBoundaryIs><LinearRing><coordinates>
    106.2,50.1,0 106.2,50.11,0 106.21,50.11,0 106.21,50.1,0 106.2,50.1,0</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`;
  const r3 = fromKml(kml);
  yes("KML placemark becomes a field with its name", r3.fields.length === 1 && r3.fields[0].name === "КМЛ талбай" && r3.fields[0].ring.length === 4);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: field geometry", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
