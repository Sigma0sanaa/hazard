/* Spectral indices of the crop section, on Sentinel-2 L2A reflectance.
 *
 * Every index is written once as a function of band values, f(b), and used twice: compute() runs it on numbers (tests,
 * table values) and expr() runs it on strings to build the expression the Planetary Computer's data API evaluates on
 * its own servers. Both therefore always agree.
 *
 * Reflectance = (DN − offset) / 10000. Since processing baseline 04.00 (25 January 2022) every L2A band carries an
 * offset of 1000 (BOA_ADD_OFFSET); the scene's s2:processing_baseline decides, not its date, because reprocessed
 * archive scenes carry it too. Leaving it in turns a true NDVI of 0.714 into 0.455.
 *
 * The five simple layers are those of docs/superpowers/specs/2026-12-01-crop-fields-design.md. The others come from
 * the lecture list "LANDSAT 8 Индекс" (Болорчулуун, NUM, Remote sensing 2, lecture 8), kept only where the formula
 * could be checked against the original paper and needs no constant of the site; corrected where the slides are wrong
 * (ARVI2 1.17 not 0.17, RBNDVI denominator NIR + (Red + Blue)). */


/** Reflectance of `band` in an expression, with or without the baseline 04.00 offset. */
export const ref = (band, off) => (off ? `((${band}*1.0-1000)/10000)` : `(${band}*1.0/10000)`);

// number and string versions of the few operations the formulas need
const num = { nd: (a, b) => (a - b) / (a + b), sqrt: Math.sqrt };
const str = { nd: (a, b) => `((${a}-${b})/(${a}+${b}))`, sqrt: (x) => `sqrt(${x})` };
const ratioNaN = (v) => (Number.isFinite(v) ? v : NaN);

const def = (id, mn, en, bands, scale, range, simple, source, f) => ({
  id, name: { mn, en }, bands, scale, range, simple, source,
  compute: (b) => ratioNaN(f(b, num)),
  expr: (off) => String(f(Object.fromEntries(bands.map((k) => [k, ref(k, off)])), str)),
});

// in the string version arithmetic must be spelled out: a + b on strings would concatenate
const S = (op) => (a, b) => (typeof a === "number" && typeof b === "number" ? op.n(a, b) : `(${a}${op.s}${b})`);
const add = S({ n: (a, b) => a + b, s: "+" }), sub = S({ n: (a, b) => a - b, s: "-" }), mul = S({ n: (a, b) => a * b, s: "*" }), div = S({ n: (a, b) => a / b, s: "/" });

export const INDICES = [
  def("msavi2", "Ургамал (эрт үе)", "Vegetation (early season)", ["B08", "B04"], 10, [0, 1], true,
    "Qi et al. 1994, Remote Sensing of Environment 48:119–126 (MSAVI2)",
    (b, m) => mul(0.5, sub(add(mul(2, b.B08), 1), m.sqrt(sub(mul(add(mul(2, b.B08), 1), add(mul(2, b.B08), 1)), mul(8, sub(b.B08, b.B04))))))),
  def("ndvi", "Ургамлын ногоон", "Greenness (NDVI)", ["B08", "B04"], 10, [-0.2, 1], true,
    "Rouse et al. 1974, NASA SP-351 (NDVI)", (b, m) => m.nd(b.B08, b.B04)),
  def("ndre", "Ургамлын хлорофилл", "Chlorophyll (NDRE)", ["B8A", "B05"], 20, [-0.1, 0.7], true,
    "Barnes et al. 2000, Proc. 5th Int. Conf. Precision Agriculture (NDRE); Gitelson & Merzlyak 1994", (b, m) => m.nd(b.B8A, b.B05)),
  def("ndmi", "Ургамлын ус", "Plant water (NDMI)", ["B8A", "B11"], 20, [-0.5, 0.7], true,
    "Gao 1996, Remote Sensing of Environment 58:257–266; Wilson & Sader 2002 (NDMI)", (b, m) => m.nd(b.B8A, b.B11)),
  def("mndwi", "Тогтсон ус", "Standing water (MNDWI)", ["B03", "B11"], 20, [-1, 1], true,
    "Xu 2006, International Journal of Remote Sensing 27:3025–3033 (MNDWI)", (b, m) => m.nd(b.B03, b.B11)),

  def("evi", "EVI", "EVI", ["B08", "B04", "B02"], 10, [-0.2, 1], false,
    "Huete et al. 2002, Remote Sensing of Environment 83:195–213 (EVI)",
    (b) => div(mul(2.5, sub(b.B08, b.B04)), add(sub(add(b.B08, mul(6, b.B04)), mul(7.5, b.B02)), 1))),
  def("savi", "SAVI (L = 0.5)", "SAVI (L = 0.5)", ["B08", "B04"], 10, [-0.2, 1], false,
    "Huete 1988, Remote Sensing of Environment 25:295–309 (SAVI)", (b) => div(mul(1.5, sub(b.B08, b.B04)), add(add(b.B08, b.B04), 0.5))),
  def("gndvi", "GNDVI", "GNDVI", ["B08", "B03"], 10, [-0.2, 1], false,
    "Gitelson et al. 1996, Remote Sensing of Environment 58:289–298 (GNDVI)", (b, m) => m.nd(b.B08, b.B03)),
  def("cigreen", "CIgreen", "CIgreen", ["B08", "B03"], 10, [0, 10], false,
    "Gitelson et al. 2003, Geophysical Research Letters 30:1248 (CIgreen)", (b) => sub(div(b.B08, b.B03), 1)),
  def("cire", "CIred-edge", "CIred-edge", ["B07", "B05"], 20, [0, 6], false,
    "Gitelson et al. 2003, Geophysical Research Letters 30:1248; Clevers & Gitelson 2013 (CIred-edge, B7/B5)", (b) => sub(div(b.B07, b.B05), 1)),
  def("reci", "RECI (улаан ирмэгийн хлорофилл)", "RECI (red-edge chlorophyll)", ["B08", "B05"], 10, [0, 8], false,
    "Gitelson et al. 2005, Geophysical Research Letters 32:L08403 (CI red edge = NIR/RE − 1); OneSoil's RECI layer", (b) => sub(div(b.B08, b.B05), 1)),
  def("mcari", "MCARI", "MCARI", ["B05", "B04", "B03"], 20, [0, 1.5], false,
    "Daughtry et al. 2000, Remote Sensing of Environment 74:229–239; Sentinel-2 form of ESA SNAP and the Index DataBase",
    (b) => mul(sub(sub(b.B05, b.B04), mul(0.2, sub(b.B05, b.B03))), div(b.B05, b.B04))),
  def("mtci", "MTCI", "MTCI", ["B06", "B05", "B04"], 20, [0, 6], false,
    "Dash & Curran 2004, International Journal of Remote Sensing 25:5403–5413 (MTCI)", (b) => div(sub(b.B06, b.B05), sub(b.B05, b.B04))),
  def("arvi2", "ARVI2 (NDVI-ийн шугаман хувиргалт)", "ARVI2 (a linear rescale of NDVI)", ["B08", "B04"], 10, [-0.4, 1], false,
    "Index DataBase (indexdatabase.de) ARVI2 = −0.18 + 1.17·NDVI; lecture slide 9 prints 0.17, slide 4 prints 1.17", (b, m) => add(-0.18, mul(1.17, m.nd(b.B08, b.B04)))),
  def("rbndvi", "RBNDVI", "RBNDVI", ["B08", "B04", "B02"], 10, [-0.5, 1], false,
    "Wang et al. 2007, Rice Science 14:195–203 (RBNDVI); denominator NIR + (Red + Blue), the lecture prints NIR − (Red + Blue)",
    (b) => div(sub(b.B08, add(b.B04, b.B02)), add(b.B08, add(b.B04, b.B02)))),
  def("nbr", "NBR", "NBR", ["B08", "B12"], 20, [-1, 1], false,
    "Key & Benson 2006, USDA Forest Service RMRS-GTR-164-CD (NBR)", (b, m) => m.nd(b.B08, b.B12)),
  def("ndwi", "NDWI (McFeeters)", "NDWI (McFeeters)", ["B03", "B08"], 10, [-1, 1], false,
    "McFeeters 1996, International Journal of Remote Sensing 17:1425–1432 (NDWI)", (b, m) => m.nd(b.B03, b.B08)),
];

/** The layer menu, grouped as farm apps do (OneSoil: Vegetation, Moisture). PRI is not offered: it needs 531 nm and
 * Sentinel-2's nearest band, B3, is centred at 560 nm, so any Sentinel-2 "PRI" would be a different index. */
export const GROUPS = {
  veg: ["ndvi", "ndre", "msavi2", "reci", "mcari", "evi", "savi", "gndvi", "cigreen", "cire", "mtci", "arvi2", "rbndvi", "nbr"],
  moist: ["ndmi", "ndwi", "mndwi"],
};

/** The five layers a farmer sees first. */
export const SIMPLE = ["msavi2", "ndvi", "ndre", "ndmi", "mndwi"];

const BY_ID = new Map(INDICES.map((ix) => [ix.id, ix]));
export const indexById = (id) => BY_ID.get(id);

/** Query of the data API for index `id` on an L2A item: the expression in reflectance, offset by the item's baseline. */
export function indexQuery(id, item) {
  const off = Number(item.properties["s2:processing_baseline"]) >= 4;
  return { expression: indexById(id).expr(off), asset_as_band: "True" };
}

const DAY = 86400000;
const EARLY_DAYS = 45; // about tillering to stem elongation in wheat: canopy still open, soil shows (Huete 1988)

/** The first layer shown: MSAVI2 while soil still shows, NDRE once the canopy closes. Without a sowing date, 20 June. */
export function defaultIndex({ sown, day }) {
  if (sown) return (Date.parse(day) - Date.parse(sown)) / DAY < EARLY_DAYS ? "msavi2" : "ndre";
  return day.slice(5) < "06-20" ? "msavi2" : "ndre";
}
