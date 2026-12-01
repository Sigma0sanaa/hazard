/* Soil of a field (js/crop/soil.js): texture classes, water the topsoil holds, erosion, soils inside a field. */
import { MECH, PAW_PCT, erosionLabel, soilOfField, textureOf, topWaterMm } from "../js/crop/soil.js";
import { makeGrid } from "../js/aoi/raster.js";

const rect = (s, w, n, e) => [[[w, s], [e, s], [e, n], [w, n], [w, s]]];

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });

  yes("texture codes read from the old indices", MECH[63] === "heavy_loam" && MECH[64] === "light_loam" && MECH[65] === "medium_loam" && MECH[66] === "sandy_loam" && MECH[67] === "sand");
  yes("an unknown code is unknown", textureOf(61) === "unknown" && textureOf(64) === "light_loam");
  yes("plant-available water by class (Saxton & Rawls 2006)", PAW_PCT.sand === 5 && PAW_PCT.sandy_loam === 10 && PAW_PCT.light_loam === 14);
  near("60 % wet sandy loam holds 12 mm in the top 20 cm", topWaterMm(60, 66), 12, 1e-9);
  near("60 % wet light loam holds 16.8 mm", topWaterMm(60, 64), 16.8, 1e-9);
  yes("unknown texture holds no number", topWaterMm(60, 61) === null);

  yes("1000 and 1100 mean not recorded, not 'no erosion'", erosionLabel(1000, 1100) === "none_recorded");
  const e = erosionLabel(1003, 1100);
  yes("wind degree 3, water not recorded", e.wind === 3 && e.water === null);

  const fc = { type: "FeatureCollection", features: [
    { type: "Feature", properties: { sub: 2203, name: "Жинхэнэ хүрэн хөрс", mech: 64, wind: 1000, wat: 1100 }, geometry: { type: "Polygon", coordinates: rect(50.0, 106.0, 50.01, 106.01) } },
    { type: "Feature", properties: { sub: 2202, name: "Хар хүрэн хөрс", mech: 65, wind: 1002, wat: 1100 }, geometry: { type: "MultiPolygon", coordinates: [rect(50.0, 106.01, 50.01, 106.02)] } },
  ] };
  const field = { ring: [[50.0, 106.0], [50.01, 106.0], [50.01, 106.02], [50.0, 106.02]] };
  const g = makeGrid({ s: 50.0, n: 50.01, w: 106.0, e: 106.02 }, 20);
  const s = soilOfField(fc, field, g);
  yes("two soils, half each", s.parts.length === 2 && Math.abs(s.parts[0].share - 0.5) < 0.03 && Math.abs(s.parts[1].share - 0.5) < 0.03);
  yes("names and textures carried", s.parts.some((p) => p.name === "Хар хүрэн хөрс" && p.texture === "medium_loam"));
  yes("erosion of the field's soils, strongest first", s.erosion.wind === 2);
  yes("a field off the map has no soil", soilOfField(fc, { ring: [[49, 100], [49.01, 100], [49.01, 100.01]] }, makeGrid({ s: 49, n: 49.01, w: 100, e: 100.01 }, 20)) === null);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: soil of a field", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
