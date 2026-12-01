/* What the crop helper says (js/crop/helper.js): a tip for the screen the farmer is on, advice for a window that opens and
 * answers to typed questions. Rule-based and offline: it reads only the numbers the crop panel already shows
 * (js/crop/panel.js context()) and calls no AI service, so it never makes up a value.
 *
 * Written for a farmer, not a remote-sensing expert: a verdict first, then at most three short lines,
 * 👀 what the screen shows, 💡 what it means, 👉 what to do. No "median", no "p10".
 *
 * Rules of thumb and where they come from:
 *  - NDVI bands: USGS, "NDVI, the Foundation for Remote Sensing Phenology": ≤ 0.1 barren rock, sand or snow; about
 *    0.2–0.5 sparse vegetation or senescing crops; about 0.6–0.9 dense vegetation or crops at peak growth.
 *  - MNDWI > 0 marks open water: Xu 2006, International Journal of Remote Sensing 27:3025–3033.
 *  - MSAVI2 for open canopy: Qi et al. 1994. NDRE once the canopy closes: Barnes et al. 2000 (js/crop/indices.js).
 *  - Spraying: wind of 3–7 mph (1.3–3.1 m/s) preferred, never above 10 mph (4.5 m/s), care in calm air below 3 mph
 *    (inversions): University of Minnesota Extension "Avoiding herbicide drift", Nebraska CropWatch "5 things to know
 *    to avoid herbicide drift". The product label always rules.
 *  - A change of a field mean smaller than ±0.02 is steady (js/crop/monitor.js TREND).
 *  - Wheat in Mongolia is mostly harvested in September (the Ministry of Food and Agriculture's harvest plan, 2025). */
import { indexById } from "./indices.js";
import { TREND, trendOf } from "./monitor.js";

export const SPRAY = { calm: 1.3, best: 3.1, max: 4.5 }; // m/s
const DAY = 86400000;
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : "—");
const month = (d) => Number(String(d).slice(5, 7));
const ageDays = (date, today) => Math.round((Date.parse(today) - Date.parse(date)) / DAY);
const say = (lang) => (mn, en) => (lang === "en" ? en : mn);
const code = (id) => String(id).toUpperCase();

/** A message: a short headline, the lines under it, a tone (info, ok, warn, loading). */
const msg = (title, lines, tone = "info") => ({ title, lines: lines.filter(Boolean), tone });
/** April to October: the growing season, when crop advice (spraying, irrigation) means something. */
export const inSeason = (day) => month(day) >= 4 && month(day) <= 10;
const GROUND = (s) => s("Шийдэхээсээ өмнө талбай дээрээ очиж нүдээр хараарай.", "Go and look at the field before you decide.");

/* ---------------------------------------------------------------- what an index is, in plain words */
const WORD = {
  ndvi: ["ногоон байдал", "greenness"],
  ndre: ["навчны хлорофилл", "leaf chlorophyll"],
  msavi2: ["ургамлын бүрхэц (эрт үе)", "plant cover (early season)"],
  ndmi: ["навчны ус", "water in the leaves"],
  mndwi: ["тогтсон ус", "standing water"],
};
const wordOf = (id, lang) => WORD[id]?.[lang === "en" ? 1 : 0] ?? code(id);

export function aboutIndex(id, lang) {
  const s = say(lang), ix = indexById(id);
  if (!ix) return "";
  switch (id) {
    case "ndvi": return s(
      "NDVI = ургамал хэр ногоон, хэр өтгөн вэ. 0.1-ээс бага: нүцгэн хөрс, цас. 0.2–0.5: сийрэг эсвэл шарлаж буй ургамал. 0.6–0.9: өтгөн, сайн ургамал (USGS).",
      "NDVI = how green and dense the plants are. Below 0.1: bare soil or snow. 0.2–0.5: sparse or yellowing plants. 0.6–0.9: dense, healthy crop (USGS).");
    case "ndre": return s(
      "NDRE = навчинд хэр их хлорофилл (ногоон бодис) байна вэ. Их байх тусам ургамал эрүүл, азот хангалттай. Тоо нь NDVI-ээс бага гардаг тул NDVI-тэй бүү харьцуул: энэ талбайн өмнөх зурагтай харьцуул.",
      "NDRE = how much chlorophyll (green matter) is in the leaves. Higher means healthier, with enough nitrogen. Its numbers are lower than NDVI, so compare it with this field's earlier images, not with NDVI.");
    case "msavi2": return s(
      "MSAVI2 = тариа дөнгөж соёолсон, хөрс ил харагдаж байх үеийн ургамлын хэмжээ. Эрт үед NDVI-ээс илүү зөв (Qi et al. 1994).",
      "MSAVI2 = how much plant there is while the crop is young and soil still shows. Better than NDVI early on (Qi et al. 1994).");
    case "ndmi": return s(
      "NDMI = навчинд хэр ус байна вэ. Буурвал ургамал ундаасаж эхэлж магадгүй (Gao 1996).",
      "NDMI = how much water is in the leaves. If it falls, the plants may be getting thirsty (Gao 1996).");
    case "mndwi": return s(
      "MNDWI = ус тогтсон газар. 0-ээс их бол ихэвчлэн ус (Xu 2006).",
      "MNDWI = standing water. Above 0 is usually water (Xu 2006).");
    default: return s(
      `${code(id)} = мэргэжлийн индекс. Тооноос илүү өнгөний ялгаа, өөрчлөлтийг хар.`,
      `${code(id)} = an expert index. Look at the colour differences and the change, more than at the number.`);
  }
}

const LAYER_ABOUT = {
  sat: ["Энгийн өнгөт зураг. Үүл, сүүдэр, ус тогтсон газрыг нүдээр харна.", "A plain colour photo. See clouds, shadows and ponding by eye."],
  prod: ["Талбайг сайн, дунд, муу гарцтай гурван хэсэгт хуваана (2017 оноос хойшх жилүүдээр). Бордоо, үрийн хэмжээг хэсэг бүрт өөр өгөх, хөрсний дээж авах газар сонгоход хэрэгтэй.", "Splits the field into good, medium and poor parts (from the years since 2017). Use it to give each part its own seed or fertiliser rate and to pick soil sample spots."],
  soilb: ["Хөрсний өнгө. Бараан хэсэгт ихэвчлэн шим (ялзмаг) их.", "Soil colour. Darker parts usually hold more humus."],
  elev: ["Газрын өндөр нам. Нам газарт ус тогтож, хяруу түрүүлж унадаг.", "High and low ground. Water and frost gather in the low parts first."],
};

/* ---------------------------------------------------------------- one field's result */
/** The verdict and three short lines for the index of the open field. */
function fieldResult(ctx, lang) {
  const s = say(lang), st = ctx.stats, id = ctx.ix.id, f = ctx.field, lt = ctx.latest;
  const ref = ctx.today && ctx.day > ctx.today ? ctx.today : ctx.day;
  const age = lt?.date ? ageDays(lt.date, ref) : null;
  const tr = trendOf(ctx.delta);
  const winter = !inSeason(ctx.day);
  const afterHarvest = lt?.date && month(lt.date) >= 9 && ["wheat", "rapeseed", "fodder"].includes(f?.crop);
  const uneven = Number.isFinite(st.p10) && Number.isFinite(st.p90) && ctx.ix.range && (st.p90 - st.p10) / (ctx.ix.range[1] - ctx.ix.range[0]) > 0.2;
  const water = id === "mndwi" && Number.isFinite(st.p90) && st.p90 > 0;

  // 👀 what the screen shows
  const seen = [s(`👀 ${code(id)} (${wordOf(id, lang)}) = ${f2(st.mean)}`, `👀 ${code(id)} (${wordOf(id, lang)}) = ${f2(st.mean)}`)];
  const pk = ctx.peak;
  if (pk && Number.isFinite(pk.mean) && pk.mean > 0 && pk.date !== lt?.date && st.mean < pk.mean)
    seen.push(s(`, энэ жилийн хамгийн их нь ${f2(pk.mean)} (${pk.date.slice(5)}) байсан: одоо түүний ${Math.round((100 * st.mean) / pk.mean)}%.`,
      `; this year's highest was ${f2(pk.mean)} (${pk.date.slice(5)}): now ${Math.round((100 * st.mean) / pk.mean)}% of it.`));
  else seen.push(".");
  if (tr === "down") seen.push(s(` Өмнөх зурагнаас ${f2(Math.abs(ctx.delta))} буурсан.`, ` Down ${f2(Math.abs(ctx.delta))} from the image before.`));
  if (tr === "up") seen.push(s(` Өмнөх зурагнаас ${f2(ctx.delta)} өссөн.`, ` Up ${f2(ctx.delta)} from the image before.`));

  // 💡 what it means, and 👉 what to do
  let title, tone = "info", mean, todo;
  if (winter || afterHarvest) {
    title = winter ? s("❄️ Одоо улирал биш — бага тоо хэвийн", "❄️ Off season — low numbers are normal") : s("🌾 Ургац хураах үе — бага тоо хэвийн", "🌾 Harvest time — low numbers are normal");
    mean = s("💡 Ургац хураасны дараа, өвөл ногоон ургамал байхгүй тул тоо бага. Энэ муу гэсэн үг биш.", "💡 After harvest and in winter there are no green plants, so the number is low. This is not bad news.");
    todo = s("👉 Ургамлыг харах бол доор огноо сонгогчоор 6–8 сарын өдөр сонго.", "👉 To see the crop, pick a day in June–August with the date picker below.");
  } else if (water) {
    title = s("💧 Ус тогтсон хэсэг байж магадгүй", "💧 Possible standing water"); tone = "warn";
    mean = s("💡 Цэнхэр хэсэгт ус тогтсон эсвэл хэт нойтон.", "💡 Blue parts hold water or are very wet.");
    todo = s("👉 Тэр хэсэгт очиж хар. Ус зайлуулах шаардлагатай эсэхийг шалга.", "👉 Go there and check whether it needs draining.");
  } else if (tr === "down") {
    title = s("🔴 Ургамал муудсан байж магадгүй", "🔴 The crop may be suffering"); tone = "warn";
    mean = s("💡 Шалтгаан нь ган, хортон шавьж, өвчин, мөндөр, бордоо дутсан байж болно. Улирлын төгсгөлд боловсорч шарлах нь хэвийн.", "💡 It can be drought, pests, disease, hail or too little fertiliser. Late in the season, ripening is normal.");
    todo = s("👉 «Өөрчлөлт» таб дээр улаан хэсгийг олоод, тэнд очиж хар.", "👉 Find the red parts on the “Change” tab and go look there.");
  } else if (tr === "up") {
    title = s("🟢 Ургамал ургаж байна", "🟢 The crop is growing"); tone = "ok";
    mean = s("💡 Өмнөх зурагнаас илүү ногоон болсон. Сайн байна.", "💡 Greener than the image before. Good.");
    todo = uneven ? s("👉 Гэхдээ талбайн зарим хэсэг сул: улаавтар хэсэгт очиж хар.", "👉 But some parts are weak: go look at the reddish parts.") : s("👉 5–10 хоногийн дараа шинэ зургийг дахин шалга.", "👉 Check the next image in 5–10 days.");
  } else {
    title = tr === "flat" ? s("🟡 Тогтвортой, өөрчлөлтгүй", "🟡 Steady, no change") : s(`📊 «${f.name}» талбай`, `📊 Field “${f.name}”`);
    mean = id === "ndvi" ? (st.mean <= 0.1 ? s("💡 Ургамал бараг алга (нүцгэн хөрс, цас шиг).", "💡 Hardly any plants (like bare soil or snow).")
      : st.mean < 0.5 ? s("💡 Ургамал сийрэг: эрт үе, шарлаж байгаа эсвэл сул ургалт.", "💡 Sparse plants: early stage, yellowing, or a weak stand.")
      : st.mean < 0.6 ? s("💡 Ургамал дунд зэрэг өтгөн.", "💡 Fairly dense plants.") : s("💡 Ургамал өтгөн, сайн.", "💡 Dense, healthy plants."))
      : s("💡 Тоог энэ талбайн өмнөх зураг, өмнөх жилүүдтэй харьцуулж дүгнэнэ.", "💡 Judge the number against this field's earlier images and years.");
    todo = uneven ? s("👉 Талбайн зарим хэсэг сул байна: улаавтар хэсэгт очиж хар.", "👉 Some parts of the field are weak: go look at the reddish parts.")
      : s("👉 «Өмнөх жилүүдийг харуулах» дарж өмнөх жилүүдтэй харьцуул.", "👉 Press “Show earlier years” to compare with past years.");
  }
  const lines = [seen.join(""), mean, todo];
  if (age !== null && age > 20 && !winter) lines.push(s(`⚠️ Зураг ${age} хоногийн өмнөх (дараа нь үүлтэй байсан).`, `⚠️ The image is ${age} days old (cloudy since).`));
  else if (lt && lt.cloud >= 15) lines.push(s(`⚠️ Талбайн ${lt.cloud}% нь үүлтэй байсан.`, `⚠️ ${lt.cloud}% of the field was under cloud.`));
  if (f?.fallow) lines.push(s("ℹ️ Энэ жил уринш: бага тоо хэвийн.", "ℹ️ Fallow this year: low numbers are normal."));
  return msg(title, lines, tone);
}

/* ---------------------------------------------------------------- weather */
/** Advice of the 7-day forecast window. `fc` is js/crop/weather.js nowAndWeek. */
export function weatherLines(fc, lang) {
  const s = say(lang), out = [];
  if (!fc) return out;
  const days = fc.days ?? [];
  const windy = days.filter((d) => Number.isFinite(d.wind) && d.wind >= 10);
  const windyLine = windy.length ? s(`💨 Хүчтэй салхи (10 м/с-ээс их): ${windy.map((d) => d.date.slice(5)).join(", ")}.`, `💨 Strong wind (over 10 m/s): ${windy.map((d) => d.date.slice(5)).join(", ")}.`) : null;
  if (days[0]?.date && !inSeason(days[0].date)) { // winter: no crop work to time
    const lo = Math.min(...days.map((d) => d.tmin).filter(Number.isFinite));
    out.push(s("❄️ Одоо тариалангийн улирал биш: шүрших, услах ажил байхгүй.", "❄️ Not the growing season: no spraying or watering to plan."));
    if (Number.isFinite(lo)) out.push(s(`🌡 7 хоногийн хамгийн хүйтэн шөнө ${Math.round(lo)}°.`, `🌡 Coldest night of the week: ${Math.round(lo)}°.`));
    if (windyLine) out.push(windyLine + s(" Цасгүй талбайн хөрс хийсч болно.", " Bare fields without snow can lose soil."));
    return out;
  }
  const hours = fc.hours ?? [];
  const good = hours.filter((h) => Number.isFinite(h.wind?.speed) && h.wind.speed >= SPRAY.calm && h.wind.speed <= SPRAY.max && !(h.rain > 0));
  if (hours.length) {
    const first = good[0]?.time?.slice(11, 16);
    out.push(good.length
      ? s(`✅ Шүрших боломжтой: ирэх 24 цагт ${good.length} цаг${first ? `, хамгийн ойр нь ${first}` : ""} (салхи сул, бороогүй).`, `✅ OK to spray: ${good.length} hours in the next 24${first ? `, the first at ${first}` : ""} (light wind, no rain).`)
      : s("⛔ Ирэх 24 цагт шүршихэд тохиромжгүй (салхи хүчтэй, хэт нам гүм эсвэл бороотой).", "⛔ No good hour to spray in the next 24 (too windy, dead calm, or rain)."));
    out.push(s(`ℹ️ Салхи ${SPRAY.calm}–${SPRAY.max} м/с үед шүршинэ. Хэт нам гүм үед бодис хол зөөгдөнө. Бодисын шошгыг дагаарай.`, `ℹ️ Spray in wind of ${SPRAY.calm}–${SPRAY.max} m/s. In dead calm the spray drifts far. Follow the product label.`));
  }
  const frost = days.filter((d) => Number.isFinite(d.tmin) && d.tmin <= 0);
  if (frost.length) out.push(s(`❄️ Хяруу: ${frost.map((d) => `${d.date.slice(5)} (${Math.round(d.tmin)}°)`).join(", ")}. Нам газар түрүүлж хөлдөнө.`, `❄️ Frost: ${frost.map((d) => `${d.date.slice(5)} (${Math.round(d.tmin)}°)`).join(", ")}. Low ground freezes first.`));
  const rain = days.reduce((a, d) => a + (Number.isFinite(d.rain) ? d.rain : 0), 0);
  if (days.length) out.push(rain >= 1 ? s(`🌧 7 хоногт ${rain.toFixed(0)} мм бороо.`, `🌧 ${rain.toFixed(0)} mm of rain this week.`) : s("☀️ 7 хоногт бараг бороо орохгүй.", "☀️ Hardly any rain this week."));
  if (windyLine) out.push(windyLine);
  return out;
}

/* ---------------------------------------------------------------- the screen */
/** A tip for the screen the farmer is on. */
export function tipFor(ctx, lang) {
  const s = say(lang);
  if (!ctx) return msg(s("Сайн байна уу! 🌱", "Hello! 🌱"), [s("Асуух зүйлээ бичээрэй.", "Ask me anything.")]);
  if (ctx.view === "draw") {
    const d = ctx.draw;
    if (d?.mode === "edit") return msg(s("⚠️ Талбай хэт том", "⚠️ Field too large"), [s("👉 Шар цэгүүдийг чирж жижигрүүл, эсвэл «10 000 га болгож багасгах» дар.", "👉 Drag the yellow dots in, or press “Shrink to 10 000 ha”.")], "warn");
    if (d?.snapped) return msg(s("✅ Бараг боллоо!", "✅ Nearly done!"), [s("👉 Одоо товшвол талбай хаагдана.", "👉 Tap now to close the field.")], "ok");
    return msg(s("✏️ Талбайгаа зурцгаая", "✏️ Let's draw your field"), [
      s("1. Газрын зургийг томруул: хил тод харагдтал.", "1. Zoom in until the edges are sharp."),
      s("2. Булан бүр дээр нэг товш.", "2. Tap each corner once."),
      s("3. Эхний цэг дээр дахин товшвол дуусна.", "3. Tap the first point again to finish."),
      d?.corners ? s(`Одоо ${d.corners} булан.`, `${d.corners} corners so far.`) : null]);
  }
  if (ctx.view === "form" || ctx.view === "edit") return msg(s("📝 Талбайн мэдээлэл", "📝 About the field"), [
    s("👉 Тариалсан өдрөө оруул: тэгвэл тохирох зураг өөрөө сонгогдоно.", "👉 Enter the sowing date: the right layer is then picked for you."),
    s("👉 Энэ жил уринш бол чагтал.", "👉 Tick fallow if the field rests this year.")]);
  if (ctx.view === "field" && ctx.field) {
    const f = ctx.field;
    if (ctx.tab === "change") {
      const c = ctx.change;
      return msg(s("🔁 Өөрчлөлт", "🔁 Change"), [
        c?.none ? s("👀 Харьцуулах хоёр цэвэр зураг алга.", "👀 Not two clear images to compare.")
        : Number.isFinite(c?.mean) ? s(`👀 Сүүлийн 2 зургийн зөрүү ${c.mean >= 0 ? "+" : ""}${f2(c.mean)} (${c.prev}-тай).`, `👀 Difference of the last 2 images ${c.mean >= 0 ? "+" : ""}${f2(c.mean)} (against ${c.prev}).`) : null,
        s("💡 Улаан = муудсан, цэнхэр = сайжирсан.", "💡 Red = got worse, blue = got better."),
        s("👉 Улаан хэсэг нэг газар бөөгнөрвөл тэнд очиж хар.", "👉 Where red gathers, go and look.")]);
    }
    if (ctx.tab === "wet") {
      const w = ctx.wet;
      const p = w && Number.isFinite(w.mean) ? Math.round(w.mean) : null;
      return msg(s("💧 Хөрсний чийгшил", "💧 Soil wetness"), [
        !w ? s("Татаж байна…", "Loading…")
        : w.reason === "frozen" ? s("❄️ Хөрс хөлдүү эсвэл цастай: хэмжих боломжгүй.", "❄️ Ground frozen or snowy: cannot measure.")
        : w.reason ? s("Радарын мэдээ хүрэлцэхгүй.", "Not enough radar data.")
        : s(`👀 ${p}% (0% = жилийн хамгийн хуурай, 100% = хамгийн нойтон).`, `👀 ${p}% (0% = driest of the year, 100% = wettest).`),
        p === null ? null : p < 25 ? s("💡 Хуурай байна.", "💡 Dry.") : p > 75 ? s("💡 Нойтон байна.", "💡 Wet.") : s("💡 Дунд зэрэг.", "💡 Medium."),
        s("ℹ️ Зөвхөн хөрсний дээд 5 см.", "ℹ️ Only the top 5 cm of soil.")]);
    }
    if (ctx.tab === "3d") return msg("🧊 3D", [s("👉 Чирж эргүүл, гүйлгэж томруул.", "👉 Drag to turn, scroll to zoom."), s("💡 Нам газарт ус, хүйтэн агаар хуримтлагдана.", "💡 Water and cold air gather in low ground.")]);
    if (ctx.layer && ctx.layer !== "index" && LAYER_ABOUT[ctx.layer]) return msg(s("🗺 Энэ давхарга", "🗺 This layer"), [`💡 ${LAYER_ABOUT[ctx.layer][lang === "en" ? 1 : 0]}`]);
    if (!ctx.stats) return ctx.noClear
      ? msg(s("☁️ Цэвэр зураг алга", "☁️ No clear image"), [s("💡 Тэр үед талбай үүлтэй байсан.", "💡 The field was under cloud."), s("👉 Доор огноо сонгогчоор өөр өдөр сонго.", "👉 Pick another day with the date picker below.")])
      : msg(f.name, [s("Зургийг татаж байна…", "Loading the image…")], "loading");
    return fieldResult(ctx, lang);
  }
  // the list
  const fields = ctx.fields ?? [];
  if (!fields.length) return msg(s("Тавтай морил! 🌱", "Welcome! 🌱"), [
    s("Би тариалангийн туслах. Талбайгаа хиймэл дагуулаар хянахад тусална.", "I am the crop helper. I help you watch your fields from space."),
    s("👉 «Талбай нэмэх» хэсгээс эхний талбайгаа нэм.", "👉 Add your first field under “Add a field”."),
    s("ℹ️ Намайг чирж хүссэн газраа тавьж болно.", "ℹ️ You can drag me anywhere.")]);
  const down = fields.filter((x) => x.trend === "down");
  return msg(down.length ? s("🔴 Анхаарах талбай байна", "🔴 A field needs a look") : s("📋 Миний талбайнууд", "📋 My fields"), [
    down.length ? s(`👀 Буурсан: ${down.map((x) => `«${x.name}»`).join(", ")}.`, `👀 Fell: ${down.map((x) => `“${x.name}”`).join(", ")}.`) : null,
    s("💡 Өнгө: улаан = буурсан, ногоон = өссөн, шар = өөрчлөлтгүй.", "💡 Colours: red = fell, green = rose, amber = no change."),
    s("👉 Талбайн нэр дээр дарж дэлгэрэнгүйг хар.", "👉 Tap a field's name for details.")]);
}

/** Advice when a window opens over the screen. */
export function windowTip(kind, ctx, lang) {
  const s = say(lang);
  if (kind === "weather") {
    const lines = weatherLines(ctx?.forecast, lang);
    return msg(s("🌦 Цаг агаарын зөвлөгөө", "🌦 Weather advice"), lines.length ? lines : [s("👀 Дээр: ирэх 24 цаг. Доор: 7 хоног.", "👀 Top: next 24 hours. Below: 7 days.")]);
  }
  if (kind === "3d") return msg("🧊 3D", [s("👉 Чирж эргүүл, гүйлгэж томруул.", "👉 Drag to turn, scroll to zoom.")]);
  if (kind === "layers") return msg(s("🗺 Аль давхаргыг сонгох вэ?", "🗺 Which layer?"), [
    s("🌱 Тариа жижиг: MSAVI2", "🌱 Young crop: MSAVI2"),
    s("🌿 Тариа том: NDRE", "🌿 Grown crop: NDRE"),
    s("💧 Ус дутаж байна уу: NDMI. Ус тогтсон уу: MNDWI", "💧 Thirsty? NDMI. Ponding? MNDWI")]);
  if (kind === "download" || kind === "menu") return null;
  return msg(s("Шинэ цонх", "A new window"), [s("Цонхыг халхлахгүйн тулд хажуу тийш зайлсан.", "I moved aside so as not to cover the window.")]);
}

/** What to do now, from everything the screen shows: at most three numbered steps. */
export function adviceFor(ctx, lang) {
  const s = say(lang), out = [];
  const title = s("👉 Юу хийх вэ?", "👉 What to do?");
  if (!ctx || ctx.view !== "field" || !ctx.field) {
    const fields = ctx?.fields ?? [];
    if (!fields.length) out.push(s("«Талбай нэмэх» хэсгээс эхний талбайгаа нэм.", "Add your first field under “Add a field”."));
    else {
      const down = fields.filter((x) => x.trend === "down"), off = fields.filter((x) => !x.watched);
      if (down.length) out.push(s(`Буурсан талбайг эхэлж үз: ${down.map((x) => x.name).join(", ")}.`, `Look first at the fields that fell: ${down.map((x) => x.name).join(", ")}.`));
      if (off.length) out.push(s(`${off.length} талбайг чагтал: тэгвэл өөрчлөлтийг нь харна.`, `Tick ${off.length} more field(s) to see their change.`));
      out.push(s("«Файл болгон татах»-аар талбайгаа хадгал.", "Save your fields with “Download as a file”."));
    }
    if (ctx && !inSeason(ctx.day)) out.push(s("Одоо улирал биш: ургамлыг харах бол 6–8 сарын өдөр сонго.", "Off season: to see crops, pick a day in June–August."));
    return msg(title, out.slice(0, 3).map((l, i) => `${i + 1}. ${l}`));
  }
  if (!inSeason(ctx.day)) {
    out.push(s("Өмнөх улирлыг үз: огноо сонгогчоор 6–8 сар.", "Look back at the season: pick June–August."));
    out.push(s("«Өмнөх жилүүдийг харуулах» дарж энэ жилийг өмнөх жилүүдтэй харьцуул.", "Press “Show earlier years” to compare this year with past years."));
    out.push(s("«Бүтээмжийн зураг»-аар сул хэсгийг олж, хаврын хөрсний дээжээ төлөвлө.", "Find the weak parts with the productivity map and plan spring soil samples."));
  } else {
    const tr = trendOf(ctx.delta), st = ctx.stats, w = ctx.weather;
    if (tr === "down") out.push(s("Улаан (буурсан) хэсэгт очиж хортон, өвчин, ган байгаа эсэхийг хар.", "Go to the red (fallen) parts and look for pests, disease or drought."));
    if (st && ctx.ix?.range && Number.isFinite(st.p10) && (st.p90 - st.p10) / (ctx.ix.range[1] - ctx.ix.range[0]) > 0.2) out.push(s("Сул хэсгүүд давтагддаг эсэхийг «Бүтээмжийн зураг»-аар шалга.", "Check with the productivity map whether the weak parts repeat each year."));
    if (w && Number.isFinite(w.rain7) && w.rain7 < 5) out.push(s(`7 хоногт ${w.rain7.toFixed(0)} мм л бороо орсон: услах боломжтой бол услалтаа шалга.`, `Only ${w.rain7.toFixed(0)} mm of rain in 7 days: if you can water, check your plan.`));
    if (!ctx.forecast) out.push(s("«Цаг агаар» дар: шүрших цаг, хяруу, бороог хэлж өгье.", "Press “Weather”: I will tell you spraying hours, frost and rain."));
    else { const sp = weatherLines(ctx.forecast, lang)[0]; if (sp) out.push(sp); }
    if (!out.length) out.push(s("Одоогоор санаа зовох зүйлгүй. 5–10 хоногийн дараа шинэ зургийг шалга.", "Nothing to worry about now. Check the new image in 5–10 days."));
  }
  return msg(title, [...out.slice(0, 3).map((l, i) => `${i + 1}. ${l}`), `ℹ️ ${GROUND(s)}`]);
}

/* ---------------------------------------------------------------- questions */
const TOPICS = [
  ["advice", ["юу хий", "яах вэ", "яавал", "зөвлө", "advice", "what should", "what to do", "recommend"]],
  ["result", ["үр дүн", "утга", "юу гэсэн", "дундаж", "тайлбарла", "ойлгохгүй", "ойлгосонгүй", "result", "value", "mean", "explain", "what does"]],
  ["ndvi", ["ndvi", "ногоон байдал", "greenness"]],
  ["ndre", ["ndre", "хлорофилл", "азот", "chlorophyll", "nitrogen", "red-edge", "red edge"]],
  ["msavi2", ["msavi", "соёол", "эрт үе", "early"]],
  ["ndmi", ["ndmi", "навчны ус", "plant water", /\sган(?!ц)/, "drought"]],
  ["mndwi", ["mndwi", "тогтсон ус", "ус тогт", "намаг", "ponding", "standing water", "waterlog"]],
  ["index", ["индекс", "давхарга", "index", "layer"]],
  ["change", ["өөрчлөлт", "буур", "өсс", "change", "drop", "fell", "decrease"]],
  ["wet", ["нойтрол", "чийг", "радар", "smi", "wet", "moist", "radar"]],
  ["cloud", ["үүл", "зураг алга", "цэвэр зураг", "cloud", "no image", "clear image"]],
  ["season", ["муруй", "улирал", "өмнөх жил", "curve", "season", "earlier year"]],
  ["prod", ["бүтээмж", "бүс", "productiv", "zone", "vra"]],
  ["sample", ["дээж", "sampl"]],
  ["weather", ["цаг агаар", "бороо", "хур тунадас", "салхи", "хяруу", "шүрш", "weather", "rain", "wind", "frost", "spray"]],
  ["soil", ["хөрс", "элэгдэл", "soil", "erosion"]],
  ["add", ["нэмэх", "нэмье", "зурах", "зурна", "шинэ талбай", "add", "draw", "new field"]],
  ["file", ["файл", "kml", "geojson", "оруулах", "татах", "file", "import", "export", "download"]],
  ["watch", ["хянах", "чагт", "өнгө", "улаан", "шар", "watch", "colour", "color", " red ", "amber"]],
  ["move", ["зөө", "чир", "хөдөл", "байрлал", "move", "drag"]],
  ["3d", ["3d", "гурван хэмжээс"]],
  ["date", ["огноо", "өдөр", "календар", "date", "day", "calendar"]],
  ["privacy", ["нууц", "хаана хадгал", "хадгалагд", "privacy", "stored", "where are"]],
  ["hello", ["сайн уу", "сайн байна", "hello", "hi ", "hey"]],
  ["thanks", ["баярлалаа", "гайхалтай", "thank"]],
];

/** The topic of a question: the one with the most keyword hits (earlier topics win a tie), or null. */
export function topicOf(q) {
  const s = ` ${String(q).toLowerCase()} `;
  let best = null, hits = 0;
  for (const [key, words] of TOPICS) {
    const n = words.reduce((a, w) => a + ((typeof w === "string" ? s.includes(w) : w.test(s)) ? 1 : 0), 0); // a pattern where a stem hides in other words
    if (n > hits) { best = key; hits = n; }
  }
  return best;
}

/** The answer to a typed (or tapped) question. */
export function answer(q, ctx, lang) {
  const s = say(lang), topic = topicOf(q), cur = ctx?.ix?.id;
  switch (topic) {
    case "advice": return adviceFor(ctx, lang);
    case "result": return ctx?.view === "field" ? tipFor(ctx, lang) : msg(s("📋 Үр дүн", "📋 Results"), [s("👉 Эхлээд жагсаалтаас талбай нээ, тэгээд тайлбарлая.", "👉 Open a field from the list first, then I will explain."), s("💡 Өнгө: улаан = буурсан, ногоон = өссөн, шар = өөрчлөлтгүй.", "💡 Colours: red = fell, green = rose, amber = no change.")]);
    case "ndvi": case "ndre": case "msavi2": case "ndmi": case "mndwi": return msg(code(topic), [aboutIndex(topic, lang)]);
    case "index": return msg(s("🗺 Давхарга", "🗺 Layers"), [cur ? aboutIndex(cur, lang) : null, ...windowTip("layers", ctx, lang).lines]);
    case "change": return msg(s("🔁 Өөрчлөлт", "🔁 Change"), [s("💡 Сүүлийн 2 цэвэр зургийг харьцуулна. ±0.02-оос бага зөрүү = өөрчлөлтгүй.", "💡 Compares the last 2 clear images. Less than ±0.02 = no change."), s("👉 «Өөрчлөлт» таб: улаан = муудсан газар.", "👉 “Change” tab: red = where it got worse.")]);
    case "wet": return msg(s("💧 Чийгшил", "💧 Wetness"), [s("💡 Радар үүлийг нэвтэлдэг тул үүлтэй өдөр ч хэмжинэ.", "💡 Radar sees through cloud, so it works on cloudy days too."), s("👀 0% = жилийн хамгийн хуурай, 100% = хамгийн нойтон. Хөлдүү хөрсөнд ажиллахгүй.", "👀 0% = driest of the year, 100% = wettest. Not on frozen ground."), ctx?.wet && Number.isFinite(ctx.wet.mean) ? s(`Одоо: ${Math.round(ctx.wet.mean)}%.`, `Now: ${Math.round(ctx.wet.mean)}%.`) : null]);
    case "cloud": return msg(s("☁️ Үүл", "☁️ Clouds"), [s("💡 Хиймэл дагуул 2–5 хоног тутам зураг авна. Үүлтэй өдрийг хасна.", "💡 The satellite passes every 2–5 days. Cloudy days are left out."), s("👉 Зураг хуучин бол огноо сонгогчоор өмнөх өдрийг үз.", "👉 If the image is old, step back with the date picker.")]);
    case "season": return msg(s("📈 Улирлын муруй", "📈 Season curve"), [s("👀 Ногоон шугам = энэ жил. Шар цэг = газрын зураг дээрх зураг.", "👀 Green line = this year. Yellow dot = the image on the map."), s("👉 «Өмнөх жилүүдийг харуулах» дар: саарал = өмнөх жилүүд. Ногоон нь дээр байвал сайн.", "👉 Press “Show earlier years”: grey = past years. Green above grey is good.")]);
    case "prod": return msg(s("🗺 Бүтээмжийн зураг", "🗺 Productivity map"), [`💡 ${LAYER_ABOUT.prod[lang === "en" ? 1 : 0]}`]);
    case "sample": return msg(s("🧪 Хөрсний дээж", "🧪 Soil samples"), [s("1. «Бүтээмжийн зураг»-ийг тооцоол.", "1. Compute the productivity map."), s("2. Цэгийн тоо оруулаад «Цэг гаргах» дар.", "2. Enter a number and press “Place points”."), s("3. Цэгүүдийг татаж утсандаа аваад оч.", "3. Download the points and take them to the field.")]);
    case "weather": return msg(s("🌦 Цаг агаар", "🌦 Weather"), ctx?.forecast ? weatherLines(ctx.forecast, lang) : [s("👉 Талбай нээгээд «Цаг агаар» дар. Тэгвэл шүрших цаг, хяруу, бороог хэлье.", "👉 Open a field and press “Weather”. Then I will tell you spraying hours, frost and rain.")]);
    case "soil": return msg(s("🟫 Хөрс", "🟫 Soil"), [s("👀 Талбайн доор «Хөрс» хэсэг: хөрсний төрөл, элэгдэл.", "👀 Under a field, “Soil”: soil type and erosion."), s("👉 «Хөрсний гэрэлтэлт» давхарга: бараан = шим их.", "👉 “Soil brightness” layer: darker = more humus.")]);
    case "add": if (ctx?.view === "draw") return tipFor(ctx, lang);
      return msg(s("➕ Талбай нэмэх", "➕ Adding a field"), [s("1. «Газрын зураг дээр зурах»: булан бүр дээр товш.", "1. “Draw on the map”: tap each corner."), s("2. «Миний байршил»: талбай дээрээ байвал.", "2. “Where I am”: if you stand in the field."), s("3. «Файлаас оруулах»: GeoJSON эсвэл KML.", "3. “Load from a file”: GeoJSON or KML."), s("Дараа нь нэр, таримал, тариалсан өдрөө оруулж хадгал.", "Then enter a name, crop and sowing date, and save.")]);
    case "file": return msg(s("📁 Файл", "📁 Files"), [s("📥 «Файлаас оруулах»: GeoJSON, KML (Google Earth, QGIS).", "📥 “Load from a file”: GeoJSON, KML (Google Earth, QGIS)."), s("📤 «Файл болгон татах»: бүх талбайгаа хадгална. Өөр төхөөрөмжид шилжүүлэхэд хэрэгтэй.", "📤 “Download as a file”: saves all fields. Use it to move to another device.")]);
    case "watch": return msg(s("🎨 Өнгө", "🎨 Colours"), [s("🔴 Улаан = буурсан", "🔴 Red = fell"), s("🟢 Ногоон = өссөн", "🟢 Green = rose"), s("🟡 Шар = өөрчлөлтгүй. Саарал тасархай = хянахгүй.", "🟡 Amber = no change. Grey dashed = not watched.")]);
    case "move": return msg(s("✋ Намайг зөөх", "✋ Moving me"), [s("👉 Нахиа эсвэл чатын дээд хэсгээс чирж хүссэн газраа тавь.", "👉 Drag the sprout or the top of the chat to where you want me."), s("ℹ️ Шинэ цонх нээгдвэл түүнийг халхлахгүйн тулд би өөрөө зайлна.", "ℹ️ When a new window opens I still step aside so as not to cover it.")]);
    case "3d": return msg("🧊 3D", [s("👉 Талбай нээгээд «3D» таб дар.", "👉 Open a field and press the “3D” tab.")]);
    case "date": return msg(s("📅 Огноо", "📅 Date"), [s("👉 Доорх огноо сонгогчоор өдөр сонго. Тэр өдөр хүртэлх хамгийн сүүлийн цэвэр зураг гарна.", "👉 Pick a day with the date picker below. The newest clear image up to that day is shown."), s("▶ товч өдрүүдийг дараалан тоглуулна.", "▶ plays the days in turn.")]);
    case "privacy": return msg(s("🔒 Нууцлал", "🔒 Privacy"), [s("💡 Талбай зөвхөн энэ хөтөчид хадгалагдана. Хэлбэр нь хаашаа ч явахгүй.", "💡 Fields stay only in this browser. Their shape goes nowhere.")]);
    case "hello": return msg(s("Сайн байна уу! 🌱", "Hello! 🌱"), [s("Доорх товчноос сонго эсвэл асуултаа бич.", "Pick below or type a question.")]);
    case "thanks": return msg(s("Баярлалаа! 🌾", "You're welcome! 🌾"), [s("Сайн ургац хүсье.", "Wishing you a good harvest.")]);
    default: return msg(s("🤔 Ойлгосонгүй", "🤔 I did not get that"), [s("Би индекс, үр дүн, цаг агаар, талбай нэмэх, файлын талаар хариулна. Доорх товчноос сонгоод үз.", "I answer about indices, results, weather, adding fields and files. Try a button below.")]);
  }
}

/** Quick questions offered under the chat for the screen the farmer is on. */
export function chipsFor(ctx, lang) {
  const s = say(lang);
  if (ctx?.view === "field") return [
    s("Энэ утга юу гэсэн үг вэ?", "What do these numbers mean?"),
    s("Юу хийвэл зүгээр вэ?", "What should I do?"),
    ctx.ix?.id ? s(`${code(ctx.ix.id)} гэж юу вэ?`, `What is ${code(ctx.ix.id)}?`) : null,
    s("Цаг агаар, шүрших цаг", "Weather and spraying"),
  ].filter(Boolean);
  if (ctx?.view === "draw") return [s("Яаж зурах вэ?", "How do I draw?"), s("Огноо яаж сонгох вэ?", "How do I pick a date?")];
  return [s("Талбай яаж нэмэх вэ?", "How do I add a field?"), s("Талбайн өнгө юуг заадаг вэ?", "What do the field colours show?"), s("Юу хийвэл зүгээр вэ?", "What should I do?"), s("Талбай хаана хадгалагдах вэ?", "Where are fields stored?")];
}
