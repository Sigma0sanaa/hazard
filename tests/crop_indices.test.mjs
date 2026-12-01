/* Index formulas of the crop section (js/crop/indices.js), each against a value worked out by hand.
 * check() is plain JavaScript so it also runs in a browser where Node is not installed. */
import { GROUPS, INDICES, SIMPLE, defaultIndex, indexById, indexQuery, ref } from "../js/crop/indices.js";

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });
  const s2 = (b) => ({ properties: { "s2:processing_baseline": b } });

  near("NDVI of NIR 0.5, red 0.0833 is 0.714", indexById("ndvi").compute({ B08: 0.5, B04: 0.0833 }), 0.714, 0.001);
  // raw DN of baseline 04.00+ carry +1000: without removing it this pixel reads 0.532 instead of 0.714
  const dn = { B08: 6000, B04: 1833.3 };
  near("DN with the offset left in read 0.532", (dn.B08 - dn.B04) / (dn.B08 + dn.B04), 0.532, 0.001);
  near("DN with the offset removed read 0.714", indexById("ndvi").compute({ B08: (dn.B08 - 1000) / 10000, B04: (dn.B04 - 1000) / 10000 }), 0.714, 0.001);
  yes("baseline 05.10 expression removes 1000", indexQuery("ndvi", s2("05.10")).expression.includes("-1000"));
  yes("baseline 02.14 expression keeps raw values", !indexQuery("ndvi", s2("02.14")).expression.includes("-1000"));
  yes("ref with the offset", ref("B08", true) === "((B08*1.0-1000)/10000)" && ref("B08", false) === "(B08*1.0/10000)");
  yes("query reads assets as bands", indexQuery("ndre", s2("05.10")).asset_as_band === "True");

  near("MSAVI2 of NIR 0.3, red 0.1 is (1.6 - sqrt(0.96)) / 2", indexById("msavi2").compute({ B08: 0.3, B04: 0.1 }), (1.6 - Math.sqrt(0.96)) / 2, 1e-9);
  near("ARVI2 is -0.18 + 1.17 NDVI", indexById("arvi2").compute({ B08: 0.5, B04: 0.1 }), -0.18 + 1.17 * (0.4 / 0.6), 1e-9);
  near("RBNDVI divides by NIR + (red + blue)", indexById("rbndvi").compute({ B08: 0.5, B04: 0.1, B02: 0.05 }), 0.35 / 0.65, 1e-9);
  near("EVI of Huete 2002", indexById("evi").compute({ B08: 0.5, B04: 0.1, B02: 0.05 }), 2.5 * 0.4 / (0.5 + 0.6 - 0.375 + 1), 1e-9);
  near("NDRE uses B8A and B05", indexById("ndre").compute({ B8A: 0.45, B05: 0.15 }), 0.5, 1e-9);
  near("NDMI uses B8A and B11", indexById("ndmi").compute({ B8A: 0.4, B11: 0.2 }), 1 / 3, 1e-9);
  near("MNDWI uses B03 and B11", indexById("mndwi").compute({ B03: 0.1, B11: 0.3 }), -0.5, 1e-9);
  // MCARI on Sentinel-2 (SNAP, Index DataBase): [(B5 − B4) − 0.2 (B5 − B3)] · (B5 / B4)
  near("MCARI", indexById("mcari").compute({ B05: 0.2, B04: 0.1, B03: 0.08 }), ((0.2 - 0.1) - 0.2 * (0.2 - 0.08)) * (0.2 / 0.1), 1e-9);
  near("RECI is NIR over red edge, minus 1", indexById("reci").compute({ B08: 0.4, B05: 0.1 }), 3, 1e-9);
  yes("vegetation and moisture groups as the farm apps show them", GROUPS.veg.includes("ndvi") && GROUPS.veg.includes("mcari") && GROUPS.veg.includes("reci") &&
    GROUPS.moist.join() === "ndmi,ndwi,mndwi" && INDICES.every((ix) => GROUPS.veg.includes(ix.id) || GROUPS.moist.includes(ix.id)));
  yes("no PRI: Sentinel-2 has no 531 nm band", indexById("pri") === undefined);
  yes("zero denominator gives NaN", Number.isNaN(indexById("ndvi").compute({ B08: 0, B04: 0 })));

  // the expression sent to the data API computes the same number as compute()
  for (const ix of INDICES) {
    const b = { B01: 0.04, B02: 0.05, B03: 0.08, B04: 0.07, B05: 0.12, B06: 0.25, B07: 0.3, B08: 0.33, B8A: 0.35, B09: 0.3, B11: 0.2, B12: 0.12 };
    const raw = Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v * 10000 + 1000]));
    const js = ix.expr(true).replace(/B(0[1-9]|1[0-2]|8A)/g, (m) => String(raw[m]));
    near(`${ix.id}: expression equals compute`, Function("sqrt", `return ${js}`)(Math.sqrt), ix.compute(b), 1e-9);
  }

  yes("five simple layers", SIMPLE.join() === "msavi2,ndvi,ndre,ndmi,mndwi" && SIMPLE.every((id) => indexById(id).simple));
  yes("every index has a source", INDICES.every((ix) => typeof ix.source === "string" && ix.source.length > 10));
  const S2 = new Set(["B01", "B02", "B03", "B04", "B05", "B06", "B07", "B08", "B8A", "B09", "B11", "B12"]);
  yes("every band is a Sentinel-2 L2A band", INDICES.every((ix) => ix.bands.every((b) => S2.has(b))));
  yes("names in both languages", INDICES.every((ix) => ix.name.mn && ix.name.en));

  yes("30 days after sowing: MSAVI2", defaultIndex({ sown: "2026-05-10", day: "2026-06-10" }) === "msavi2");
  yes("61 days after sowing: NDRE", defaultIndex({ sown: "2026-05-10", day: "2026-07-10" }) === "ndre");
  yes("no sowing date, 19 June: MSAVI2", defaultIndex({ sown: null, day: "2026-06-19" }) === "msavi2");
  yes("no sowing date, 21 June: NDRE", defaultIndex({ sown: null, day: "2026-06-21" }) === "ndre");
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: index formulas", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
