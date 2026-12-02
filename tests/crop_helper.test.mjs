/* The crop helper: where it sits (js/crop/helper_place.js) and what it says (js/crop/helper_brain.js).
 * check() is plain JavaScript so it also runs in a browser where Node is not installed. */
import { covered, fitFirst, freeSpot, overlap } from "../js/crop/helper_place.js";
import { SPRAY, aboutIndex, adviceFor, answer, chipsFor, tipFor, topicOf, weatherLines, windowTip } from "../js/crop/helper_brain.js";
import { screenKey } from "../js/crop/helper.js";

export function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const text = (m) => [m.title, ...m.lines].join(" ");

  /* ---------------------------------------------------------------- placement */
  const view = { w: 1600, h: 900 }, size = { w: 300, h: 200 };
  yes("overlap of two boxes", overlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }) === 25 && overlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 5, h: 5 }) === 0);
  const first = freeSpot({ view, size, obstacles: [] });
  yes("an empty screen: the lower right corner", first.clear && first.x === view.w - size.w - 12 && first.y === view.h - size.h - 12);
  const side = { x: 14, y: 14, w: 320, h: 872, weight: 3 };
  const here = { x: 1200, y: 600 };
  const stay = freeSpot({ view, size, obstacles: [side], from: here });
  yes("nothing covers it: it stays where it is", stay.clear && stay.x === here.x && stay.y === here.y);
  const win = { x: 1100, y: 450, w: 480, h: 440, weight: 3 }; // a window opens over it
  const moved = freeSpot({ view, size, obstacles: [side, win], from: here });
  yes("a window opens over it: it moves to a free spot", moved.clear && covered({ x: moved.x, y: moved.y, ...size }, [side, win]) === 0);
  yes("and only as far as needed", Math.hypot(moved.x - here.x, moved.y - here.y) < 500);
  const field = { x: 600, y: 200, w: 500, h: 400, weight: 3 };
  const clearOfField = freeSpot({ view, size, obstacles: [side, field], from: { x: 700, y: 300 } });
  yes("the field's results are never covered when there is room", clearOfField.clear && overlap({ x: clearOfField.x, y: clearOfField.y, ...size }, field) === 0);
  const full = { x: 0, y: 0, w: 1600, h: 900, weight: 3 }, bar = { x: 0, y: 860, w: 1600, h: 40, weight: 1 };
  const none = freeSpot({ view, size, obstacles: [full, bar] });
  yes("no free spot: the least covered one, said so", !none.clear && overlap({ x: none.x, y: none.y, ...size }, bar) === 0);
  const fit = fitFirst({ view: { w: 700, h: 500 }, sizes: [{ w: 300, h: 200 }, { w: 64, h: 64 }], obstacles: [{ x: 0, y: 0, w: 600, h: 500, weight: 3 }] });
  yes("no room for the bubble: the sprout alone", fit.index === 1 && fit.spot.clear);
  const tiny = freeSpot({ view: { w: 200, h: 150 }, size, obstacles: [] });
  yes("a screen smaller than the box: still a corner on screen", tiny.x >= 0 && tiny.y >= 0);

  /* ---------------------------------------------------------------- words */
  for (const lang of ["mn", "en"]) {
    yes(`${lang}: the welcome with no field points to "add a field"`, /Талбай нэмэх|Add a field/.test(text(tipFor({ view: "list", fields: [], day: "2026-07-01" }, lang))));
    const ctx = { view: "field", day: "2026-07-20", today: "2026-07-22", field: { name: "A", crop: "wheat", fallow: false }, tab: "index", layer: "index",
      ix: { id: "ndvi", range: [-0.2, 1] }, stats: { mean: 0.72, median: 0.74, p10: 0.3, p90: 0.85, n: 900 }, delta: -0.08, prevDate: "2026-07-10",
      latest: { date: "2026-07-20", cloud: 0 }, weather: { rain7: 1, rain30: 20 } };
    const tip = tipFor(ctx, lang);
    yes(`${lang}: a fall is a red warning that names the size`, tip.tone === "warn" && /муудсан|suffering/.test(tip.title) && text(tip).includes("0.08"));
    yes(`${lang}: a verdict, then what it shows, means and what to do`, tip.lines.length >= 3 && tip.lines[0].includes("0.72") && /Өөрчлөлт|Change/.test(tip.lines[2]));
    const flat = tipFor({ ...ctx, delta: 0.005 }, lang);
    yes(`${lang}: NDVI in plain words by the USGS bands`, /Тогтвортой|Steady/.test(flat.title) && /өтгөн, сайн|Dense, healthy/.test(text(flat)));
    yes(`${lang}: an uneven field is pointed out`, /сул байна|weak/.test(text(flat)));
    const peak = tipFor({ ...ctx, delta: null, stats: { ...ctx.stats, mean: 0.4 }, peak: { mean: 0.8, date: "2026-07-01" } }, lang);
    yes(`${lang}: the number against this year's peak`, text(peak).includes("50%") && text(peak).includes("0.80"));
    const off = tipFor({ ...ctx, day: "2026-12-01", today: "2026-12-01", latest: { date: "2026-10-04", cloud: 0 }, ix: { id: "ndre", range: [-0.1, 0.7] }, stats: { mean: 0.16, median: 0.16, p10: 0.1, p90: 0.2 }, delta: null }, lang);
    yes(`${lang}: off season, low is normal, pick a summer day`, /улирал биш|Off season/.test(off.title) && /6–8|June–August/.test(text(off)));
    const old = tipFor({ ...ctx, day: "2026-08-30", today: "2026-08-30" }, lang);
    yes(`${lang}: an old image is flagged`, /41 хоног|41 days/.test(text(old)));
    const adv = adviceFor(ctx, lang);
    yes(`${lang}: advice asks to check on the ground`, /талбай дээрээ очиж|look at the field/.test(text(adv)));
    yes(`${lang}: advice notes the little rain`, text(adv).includes(lang === "en" ? "Only 1 mm" : "1 мм"));
    const winter = adviceFor({ ...ctx, day: "2026-12-01", today: "2026-12-01" }, lang);
    yes(`${lang}: no irrigation or spraying advice in winter`, !/усалгааны төлөвлөгөө|irrigate, check|Шүрших:|Spraying:/.test(text(winter)) && /Бүтээмжийн|productivity/.test(text(winter)));
    yes(`${lang}: a loading field gives no tip of its own`, tipFor({ ...ctx, stats: null, noClear: false }, lang).tone === "loading");
    yes(`${lang}: every simple index has its own words`, ["ndvi", "ndre", "msavi2", "ndmi", "mndwi", "evi"].every((id) => aboutIndex(id, lang).length > 40));
    yes(`${lang}: chips for a field`, chipsFor(ctx, lang).length === 4 && chipsFor(ctx, lang).every((q) => topicOf(q)));
    yes(`${lang}: chips for the list all have an answer`, chipsFor({ view: "list" }, lang).every((q) => topicOf(q)));
    yes(`${lang}: draw tip`, /булан|corner/.test(text(tipFor({ view: "draw", draw: { mode: "draw", corners: 2 } }, lang))));
    yes(`${lang}: an unknown question says so`, answer("qwerty zzz", ctx, lang).lines.length > 0 && topicOf("qwerty zzz") === null);
    yes(`${lang}: the weather window gets advice`, windowTip("weather", { forecast: null }, lang) !== null);
  }
  // no emoji anywhere: a screenful of them tires the eye (the farmer's ask, 2026-12-02)
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2139}]/u;
  const fv = { view: "field", day: "2026-07-20", today: "2026-07-22", field: { name: "A", crop: "wheat" }, tab: "index", layer: "index", ix: { id: "ndvi", range: [-0.2, 1] }, stats: { mean: 0.5, p10: 0.2, p90: 0.8 }, delta: -0.1, latest: { date: "2026-07-20", cloud: 20 } };
  const all = ["mn", "en"].flatMap((l) => [
    tipFor({ view: "list", fields: [] }, l), tipFor({ view: "list", fields: [{ name: "A", trend: "down" }], day: "2026-07-01" }, l), tipFor({ view: "draw", draw: { corners: 1 } }, l), tipFor({ view: "form" }, l),
    tipFor(fv, l), tipFor({ ...fv, tab: "change", change: { mean: -0.1, prev: "2026-07-01" } }, l), tipFor({ ...fv, tab: "wet", wet: { mean: 20 } }, l), tipFor({ ...fv, day: "2026-12-01" }, l),
    adviceFor(fv, l), adviceFor({ view: "list", fields: [] }, l), windowTip("weather", { forecast: { hours: [{ time: "2026-07-21T05:00", wind: { speed: 2 }, rain: 0 }], days: [{ date: "2026-07-21", tmin: -1, rain: 3, wind: 12 }] } }, l), windowTip("layers", null, l),
    ...["a", "ndvi", "change", "wet", "cloud", "season", "prod", "sample", "weather", "soil", "add", "file", "watch", "move", "3d", "date", "privacy", "hello", "thanks", "zzz"].map((q) => answer(q, null, l))]);
  yes("no emoji in anything the helper says", all.every((m) => !emoji.test(text(m))));
  yes("topics: Mongolian questions", topicOf("NDRE гэж юу вэ?") === "ndre" && topicOf("Юу хийвэл зүгээр вэ?") === "advice" && topicOf("Энэ утга юу гэсэн үг вэ?") === "result"
    && topicOf("Талбай яаж нэмэх вэ?") === "add" && topicOf("салхи хэд вэ") === "weather" && topicOf("Талбайн өнгө юуг заадаг вэ?") === "watch");
  yes("topics: English questions", topicOf("What is MSAVI2?") === "msavi2" && topicOf("when can I spray") === "weather" && topicOf("Where are fields stored?") === "privacy");
  yes("topics: moving the helper", topicOf("Яаж зөөх вэ?") === "move" && topicOf("can I drag you") === "move");
  yes("topics: a word inside another word does not count", topicOf("ганцхан талбай") !== "ndmi");

  /* weather: hours fit to spray, frost */
  const hours = [0.5, 2, 2.5, 6, 3.5].map((speed, k) => ({ time: `2026-07-21T0${k}:00`, wind: { speed }, rain: k === 2 ? 0.4 : 0 }));
  const days = [{ date: "2026-07-21", tmin: 4, rain: 2, wind: 6 }, { date: "2026-07-22", tmin: -1, rain: 0, wind: 11 }];
  const wl = weatherLines({ hours, days }, "en").join(" ");
  yes("spraying: hours between calm and the limit, without rain", wl.includes("2 hours") && wl.includes("01:00") && SPRAY.max === 4.5);
  yes("dead calm is named as a risk", wl.includes("dead calm"));
  yes("frost and strong wind days are named", wl.includes("07-22 (-1°)") && wl.includes("Strong wind"));

  const cold = weatherLines({ hours, days: [{ date: "2026-12-02", tmin: -23, rain: 0, wind: 11 }] }, "en").join(" ");
  yes("weather in winter: no spraying hours, the cold and the wind", !cold.includes("Spraying") && cold.includes("-23°") && cold.includes("Strong wind"));

  /* screen key: loading steps of one field give one key change, not three */
  const base = { view: "field", field: { name: "A" }, tab: "index", layer: "index", ix: { id: "ndvi" }, day: "2026-07-20", fields: [] };
  yes("a new image of the same field is a new screen", screenKey(base) !== screenKey({ ...base, stats: {} }));
  yes("the same screen drawn again is not", screenKey({ ...base, stats: { mean: 1 } }) === screenKey({ ...base, stats: { mean: 2 } }));
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: the helper", () => assert.deepEqual(check().filter((r) => !r.ok), []));
}
