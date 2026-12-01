/* Which satellite serves a layer on a day. check() is plain JavaScript so it also runs in a browser where Node is not installed. */
import { GIBS } from "../js/config.js";
import { firstDate, hasDay, initialBase, makeLayer, nativeZoom, overlayMaxZoom, thumbUrl, tilesFailing, tileTemplate, versionAt } from "../js/gibs.js";

const layer = (key) => GIBS.layers.find((l) => l.key === key);

export function check() {
  const out = [];
  const same = (name, got, want) => out.push({ name, got, want, ok: got === want });
  const id = (key, date) => versionAt(layer(key), date)?.id ?? null;

  same("viirs today is NOAA-21", id("truecolor_viirs", "2026-11-07"), "VIIRS_NOAA21_CorrectedReflectance_TrueColor");
  same("viirs on the first NOAA-21 day", id("truecolor_viirs", "2024-02-29"), "VIIRS_NOAA21_CorrectedReflectance_TrueColor");
  same("viirs the day before is NOAA-20", id("truecolor_viirs", "2024-02-28"), "VIIRS_NOAA20_CorrectedReflectance_TrueColor");
  same("viirs on the first NOAA-20 day", id("truecolor_viirs", "2022-01-14"), "VIIRS_NOAA20_CorrectedReflectance_TrueColor");
  same("viirs the day before is Suomi NPP", id("truecolor_viirs", "2022-01-13"), "VIIRS_SNPP_CorrectedReflectance_TrueColor");
  same("viirs before its record", id("truecolor_viirs", "2015-11-23"), null);
  same("fire today is NOAA-21", id("fire_viirs", "2026-11-07"), "VIIRS_NOAA21_Thermal_Anomalies_375m_All");
  same("fire in 2021 is NOAA-20", id("fire_viirs", "2021-06-01"), "VIIRS_NOAA20_Thermal_Anomalies_375m_All");
  same("fire in 2015 is Suomi NPP", id("fire_viirs", "2015-06-01"), "VIIRS_SNPP_Thermal_Anomalies_375m_All");
  same("aqua before launch", id("truecolor_aqua", "2002-07-02"), null);
  same("aqua on its first day", id("truecolor_aqua", "2002-07-03"), "MODIS_Aqua_CorrectedReflectance_TrueColor");
  same("terra needs no dates", id("truecolor_terra", "2000-02-24"), "MODIS_Terra_CorrectedReflectance_TrueColor");

  same("the sensor follows the day", versionAt(layer("truecolor_viirs"), "2018-01-01").sensor, "VIIRS Suomi NPP");
  same("the resolution stays with the layer", versionAt(layer("truecolor_viirs"), "2026-11-07").res, "250 m");
  same("first day of a chain", firstDate(layer("truecolor_viirs")), "2015-11-24");
  same("first day of a single layer", firstDate(layer("truecolor_aqua")), "2002-07-03");
  same("tile address uses the satellite of the day", tileTemplate(layer("truecolor_viirs"), "2026-11-07"), `${GIBS.base}/VIIRS_NOAA21_CorrectedReflectance_TrueColor/default/2026-11-07/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`);
  same("a resolved layer gives the same address", tileTemplate(versionAt(layer("truecolor_viirs"), "2019-05-05"), "2019-05-05"), tileTemplate(layer("truecolor_viirs"), "2019-05-05"));
  for (const l of GIBS.layers.filter((x) => x.versions)) {
    same(`${l.key} lists newest first`, l.versions.every((v, i) => !i || v.from < l.versions[i - 1].from), true);
    same(`${l.key} names every satellite`, l.versions.every((v) => v.id && v.sensor), true);
  }

  const topo = layer("topo"), osm = layer("osm"), s2 = layer("s2cloudless");
  same("static maps are bases", [topo, osm, s2].every((l) => l.kind === "base" && l.static), true);
  same("topo address", tileTemplate(topo, "2026-12-01"), "https://tile.opentopomap.org/{z}/{x}/{y}.png");
  same("static address ignores the day", tileTemplate(s2, "2001-01-01"), tileTemplate(s2, "2026-12-01"));
  same("eox puts row before column", s2.url.includes("/default/g/{z}/{y}/{x}.jpg"), true);
  same("static map has no first day", versionAt(osm, "2000-01-01")?.key, "osm");
  same("native zoom of topo", nativeZoom(topo), 17);
  same("native zoom of a gibs layer", nativeZoom(layer("truecolor_terra")), 9);
  same("thumbnail of topo", thumbUrl(topo, "2026-12-01"), "https://tile.opentopomap.org/5/25/11.png");
  same("thumbnail of terra", thumbUrl(layer("truecolor_terra"), "2026-12-01"), `${GIBS.base}/MODIS_Terra_CorrectedReflectance_TrueColor/default/2026-12-01/GoogleMapsCompatible_Level9/5/11/25.jpg`);
  same("stored choice kept", initialBase("topo"), "topo");
  same("unknown choice falls back", initialBase("google"), "truecolor_terra");
  same("overlay is not a base", initialBase("fire_viirs"), "truecolor_terra");
  same("nothing stored", initialBase(null), "truecolor_terra");
  same("a few failures are not a failure", tilesFailing({ loaded: 0, failed: 7 }), false);
  same("most tiles failing", tilesFailing({ loaded: 3, failed: 8 }), true);
  same("most tiles loading", tilesFailing({ loaded: 20, failed: 9 }), false);
  const fake = { tileLayer: Object.assign((url, o) => ({ url, o }), { wms: (url, o) => ({ url, o }) }) };
  same("overlay on a gibs base stops at 12", overlayMaxZoom(layer("truecolor_terra")), 12);
  same("overlay on topo follows topo", overlayMaxZoom(topo), 17);
  same("overlay on osm follows osm", overlayMaxZoom(osm), 18);
  same("wms overlay gets the base limit", makeLayer(fake, layer("fire_viirs"), "2026-12-01", { maxZoom: 17 }).o.maxZoom, 17);
  same("overlay defaults to 12", makeLayer(fake, layer("fire_viirs"), "2026-12-01").o.maxZoom, 12);
  same("static display tiles ask no CORS", makeLayer(fake, topo, "2026-12-01").o.crossOrigin, undefined);
  same("gibs tiles still ask CORS", makeLayer(fake, layer("truecolor_terra"), "2026-12-01").o.crossOrigin, "anonymous");
  for (const l of [topo, osm, s2]) same(`${l.key} credits its source`, Boolean(l.attribution && l.source && l.sensor), true);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("layers by date", () => assert.deepEqual(check().filter((r) => !r.ok), []));
  test("static layers count as published", async () => assert.equal(await hasDay(GIBS.layers.find((l) => l.key === "topo"), "2026-12-01"), true));
}
