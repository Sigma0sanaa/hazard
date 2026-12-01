/* What the crop helper says (js/crop/helper.js): a tip for the screen the farmer is on, advice for a window that opens and
 * answers to typed questions. Rule-based and offline: it reads only the numbers the crop panel already shows
 * (js/crop/panel.js context()) and calls no AI service, so it never makes up a value.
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

/** A message: a short headline, the lines under it, a tone (info, ok, warn) and the quick questions to offer next. */
const msg = (title, lines, tone = "info") => ({ title, lines: lines.filter(Boolean), tone });
/** April to October: the growing season, when crop advice (spraying, irrigation) means something. */
export const inSeason = (day) => month(day) >= 4 && month(day) <= 10;

/* ---------------------------------------------------------------- what an index is */
export function aboutIndex(id, lang) {
  const s = say(lang), ix = indexById(id);
  if (!ix) return "";
  switch (id) {
    case "ndvi": return s(
      "NDVI — ургамлын ногоон байдал. USGS-ийн ерөнхий хүрээ: 0.1 ба түүнээс бага — нүцгэн хөрс, чулуу, цас; ойролцоогоор 0.2–0.5 — сийрэг ургамал эсвэл боловсорч/шарлаж буй таримал; 0.6–0.9 — өтгөн, оргил үеийн таримал. Өтгөн үед ханадаг тул оргил үед NDRE илүү ялгаатай харуулна.",
      "NDVI — greenness. USGS general bands: 0.1 or less — bare soil, rock, snow; about 0.2–0.5 — sparse vegetation or a ripening crop; 0.6–0.9 — dense crop at peak growth. It saturates in a dense canopy, so at the peak NDRE shows differences better.");
    case "ndre": return s(
      "NDRE — улаан ирмэгийн (red-edge) хлорофиллын индекс. Тариа битүүрч NDVI ханасан үед ч навчны хлорофилл, азотын ялгааг харуулна. Утга нь ижил талбайн NDVI-ээс ихэвчлэн бага байдаг тул NDVI-ийн хүрээгээр дүгнэж болохгүй: талбайг өөрийнх нь өмнөх зураг, өмнөх жилүүдтэй харьцуулна.",
      "NDRE — red-edge chlorophyll index. It still separates leaf chlorophyll and nitrogen when the canopy is closed and NDVI saturates. Its values are usually lower than NDVI of the same field, so do not judge it by NDVI bands: compare the field with its own earlier images and earlier years.");
    case "msavi2": return s(
      "MSAVI2 — хөрсний нөлөөг багасгасан ургамлын индекс (Qi et al. 1994). Тариа дөнгөж соёолж, мөр хооронд хөрс ил харагдах эрт үед NDVI-ээс найдвартай.",
      "MSAVI2 — a vegetation index that damps the soil (Qi et al. 1994). More reliable than NDVI early in the season, while soil shows between the rows.");
    case "ndmi": return s(
      "NDMI — ургамлын навчны усны индекс (Gao 1996). Буурч байвал ургамал усны дутагдалд орж эхэлж болзошгүй; ургамал бага үед хөрсний чийгийг ч тусгадаг.",
      "NDMI — leaf water index (Gao 1996). A falling value can be the start of water stress; while plants are small it also reflects the soil's moisture.");
    case "mndwi": return s(
      "MNDWI — ил усны индекс (Xu 2006): 0-ээс их утга ихэвчлэн ил ус. Талбайд ус тогтсон, намагшсан хэсгийг олоход хэрэглэнэ.",
      "MNDWI — open water index (Xu 2006): values above 0 are usually open water. Use it to find ponding and waterlogged patches.");
    default: return s(
      `${code(id)} — мэргэжлийн индекс (${ix.source}). Үнэмлэхүй утгаас илүү талбай доторх ялгаа, цаг хугацааны өөрчлөлтийг нь хар.`,
      `${code(id)} — an expert index (${ix.source}). Its differences within the field and over time matter more than the number itself.`);
  }
}

const LAYER_ABOUT = {
  sat: ["Хиймэл дагуулын байгалийн өнгөт зураг: үүл, сүүдэр, хураасан мөр, ус тогтсон хэсгийг нүдээр шалгахад тохиромжтой.", "Natural-colour satellite image: good to check clouds, shadows, harvest lines and ponding by eye."],
  prod: ["Бүтээмжийн зураг: 2017 оноос хойшх улирал бүрийн оргил үеийн NDVI-г харьцуулж, талбайг бага/дунд/өндөр бүтээмжтэй гурван бүсэд хуваана. Бордоо, үрийн норм ялгаатай хийх (VRA) болон хөрсний дээжийн цэг сонгоход хэрэглэнэ.", "Productivity map: the peak NDVI of each season since 2017, compared year by year, splits the field into low, medium and high zones. Use it for variable rates of seed or fertiliser and to pick soil sampling points."],
  soilb: ["Хөрсний гэрэлтэлт: талбай нүцгэн үеийн зураг. Бараан хэсэг ихэвчлэн ялзмаг ихтэй; энэ нь зөвхөн тухайн талбай доторх харьцангуй ялгаа.", "Soil brightness: images of the bare field. Darker soil usually holds more humus; differences within this field only."],
  elev: ["Өндөршил: нам хэсэгт ус, хүйтэн агаар хуримтлагдаж, эрт хяруу, ус тогтолт тэнд түрүүлж илэрдэг.", "Elevation: water and cold air gather in the low parts, where early frost and ponding show first."],
};

/* ---------------------------------------------------------------- the season and the image */
function seasonLines(ctx, lang) {
  const s = say(lang), out = [], m = month(ctx.day);
  if (m < 4 || m > 10) out.push(s(
    `Сонгосон өдөр (${ctx.day}) тариалангийн улирлаас (4–10 сар) гадуур байна: цас, хөлдүү хөрс эсвэл хураалтын дараах ул сүрэл тул индекс бага байх нь хэвийн. Ургамлын байдлыг харах бол доорх огноо сонгогчоор 6–8 сарын өдөр сонгоорой.`,
    `The picked day (${ctx.day}) is outside the growing season (April–October): snow, frozen ground or stubble make the index low as a matter of course. To see the crop, pick a day in June–August with the date picker below.`));
  const lt = ctx.latest;
  if (lt?.date && month(lt.date) >= 9 && (ctx.field?.crop === "wheat" || ctx.field?.crop === "rapeseed" || ctx.field?.crop === "fodder")) out.push(s(
    `Зураг ${lt.date}-ны: Монголд улаан буудайг ихэвчлэн 9-р сард хураадаг тул энэ үеийн бага утга нь ургац муу гэсэн үг биш, хураалт эсвэл боловсролтыг харуулж байж болно.`,
    `The image is of ${lt.date}: wheat in Mongolia is mostly harvested in September, so a low value now may be harvest or ripening, not a poor crop.`));
  if (lt?.date && ctx.today && ageDays(lt.date, ctx.day < ctx.today ? ctx.day : ctx.today) > 20) out.push(s(
    `Сүүлийн цэвэр зураг ${ageDays(lt.date, ctx.day < ctx.today ? ctx.day : ctx.today)} хоногийн өмнөх: түүнээс хойш үүлтэй байсан тул одоогийн байдлаас зөрж болно.`,
    `The latest clear image is ${ageDays(lt.date, ctx.day < ctx.today ? ctx.day : ctx.today)} days old: it was cloudy since, so today may differ.`));
  if (lt && Number.isFinite(lt.cloud) && lt.cloud >= 15) out.push(s(
    `Тэр өдөр талбайн ${lt.cloud}% нь үүлтэй байсан: үлдсэн хэсгээр тооцсон тул дундаж бүх талбайг төлөөлөхгүй байж болно.`,
    `${lt.cloud}% of the field was under cloud that day: the numbers come from the rest, so they may not stand for the whole field.`));
  return out;
}

/** What the index numbers of the open field say. */
function indexLines(ctx, lang) {
  const s = say(lang), st = ctx.stats, id = ctx.ix?.id, out = [];
  if (!st || !id) return out;
  const name = code(id);
  out.push(s(`${name}-ийн талбайн дундаж ${f2(st.mean)} (медиан ${f2(st.median)}).`, `Field mean of ${name}: ${f2(st.mean)} (median ${f2(st.median)}).`));
  if (id === "ndvi" && Number.isFinite(st.mean)) out.push(
    st.mean <= 0.1 ? s("USGS-ийн хүрээгээр энэ нь нүцгэн хөрс, цас, чулуутай адил: ургамал бараг алга.", "By the USGS bands this is like bare soil, snow or rock: hardly any plants.")
    : st.mean < 0.2 ? s("Маш сийрэг ургамал: соёололт эхэлж байгаа эсвэл хураалтын дараах ул.", "Very sparse plants: emergence just starting, or stubble after harvest.")
    : st.mean < 0.5 ? s("USGS-ийн хүрээгээр сийрэг ургамал (0.2–0.5): эрт үе, боловсролт эсвэл ургалт сул байж болно.", "By the USGS bands, sparse vegetation (0.2–0.5): early stage, ripening, or a weak stand.")
    : st.mean < 0.6 ? s("Дунд зэргийн өтгөн ургамал.", "Moderately dense vegetation.")
    : s("USGS-ийн хүрээгээр өтгөн, оргил үеийн таримал (0.6–0.9).", "By the USGS bands, a dense crop near its peak (0.6–0.9)."));
  if (id === "mndwi" && Number.isFinite(st.p90) && st.p90 > 0) out.push(s(
    "Талбайн 10%-аас доошгүй хэсэгт MNDWI 0-ээс их: ус тогтсон эсвэл маш нойтон хэсэг байж болзошгүй, газрын зураг дээр цэнхэр хэсгийг шалгаарай.",
    "At least a tenth of the field has MNDWI above 0: possible ponding or very wet ground; check the blue patches on the map."));
  const width = ctx.ix.range ? ctx.ix.range[1] - ctx.ix.range[0] : 1;
  if (Number.isFinite(st.p10) && Number.isFinite(st.p90) && (st.p90 - st.p10) / width > 0.2) out.push(s(
    `Талбай дотроо жигд биш (10–90%: ${f2(st.p10)} … ${f2(st.p90)}). Газрын зураг дээрх бага утгатай (улаавтар) хэсэг рүү очиж шалгаарай; олон жил давтагддаг эсэхийг «Бүтээмжийн зураг» харуулна.`,
    `The field is uneven (10–90%: ${f2(st.p10)} … ${f2(st.p90)}). Walk to the low (reddish) patches on the map; the productivity map shows whether they repeat every year.`));
  const tr = trendOf(ctx.delta);
  if (tr === "down") out.push(s(
    `Өмнөх цэвэр зурагтай (${ctx.prevDate}) харьцуулахад ${f2(Math.abs(ctx.delta))}-аар буурсан. Улирлын дунд үед ийм бууралт ган, хортон шавьж, өвчин, мөндөр, шим тэжээлийн дутагдлын шинж байж болно; улирлын төгсгөлд боловсролттой холбоотой хэвийн үзэгдэл.`,
    `Down by ${f2(Math.abs(ctx.delta))} since the previous clear image (${ctx.prevDate}). In mid-season this can mean drought, pests, disease, hail or a nutrient shortage; late in the season it is normal ripening.`));
  else if (tr === "up") out.push(s(`Өмнөх цэвэр зурагтай (${ctx.prevDate}) харьцуулахад ${f2(ctx.delta)}-аар өссөн: ургамал ургаж байна.`, `Up by ${f2(ctx.delta)} since the previous clear image (${ctx.prevDate}): the crop is growing.`));
  else if (tr === "flat") out.push(s(`Өмнөх цэвэр зурагтай (${ctx.prevDate}) бараг ижил (±${TREND} дотор): тогтвортой.`, `About the same as the previous clear image (${ctx.prevDate}, within ±${TREND}): steady.`));
  if (ctx.field?.fallow) out.push(s("Энэ жил уринш гэж тэмдэглэсэн: бага утга хэвийн.", "Marked as fallow this year: low values are normal."));
  return out;
}

/* ---------------------------------------------------------------- weather */
/** Advice of the 7-day forecast window: hours fit to spray, frost, rain. `fc` is js/crop/weather.js nowAndWeek. */
export function weatherLines(fc, lang) {
  const s = say(lang), out = [];
  if (!fc) return out;
  const days = fc.days ?? [];
  if (days[0]?.date && !inSeason(days[0].date)) { // winter: no crop work to time, only what matters for the bare ground
    const lo = Math.min(...days.map((d) => d.tmin).filter(Number.isFinite));
    out.push(s("Одоо тариалангийн улирлын гадуур тул шүрших, усалгааны зөвлөгөө хамаарахгүй.", "It is outside the growing season, so spraying and irrigation advice does not apply."));
    if (Number.isFinite(lo)) out.push(s(`7 хоногийн хамгийн хүйтэн шөнө ${Math.round(lo)}°.`, `The coldest night of the 7 days: ${Math.round(lo)}°.`));
    const windy = days.filter((d) => Number.isFinite(d.wind) && d.wind >= 10);
    if (windy.length) out.push(s(`Хүчтэй салхи (≥ 10 м/с): ${windy.map((d) => d.date.slice(5)).join(", ")}. Цасгүй нүцгэн талбайд хөрс салхинд хийсч болзошгүй.`, `Strong wind (≥ 10 m/s): ${windy.map((d) => d.date.slice(5)).join(", ")}. Bare fields without snow can lose soil to the wind.`));
    return out;
  }
  const hours = fc.hours ?? [];
  const good = hours.filter((h) => Number.isFinite(h.wind?.speed) && h.wind.speed >= SPRAY.calm && h.wind.speed <= SPRAY.max && !(h.rain > 0));
  const best = good.filter((h) => h.wind.speed <= SPRAY.best);
  if (hours.length) {
    const first = (best[0] ?? good[0])?.time?.slice(11, 16);
    out.push(good.length ? s(
      `Шүрших: ирэх 24 цагт салхи ${SPRAY.calm}–${SPRAY.max} м/с, хур тунадасгүй ${good.length} цаг байна${first ? ` (хамгийн ойр нь ${first})` : ""}. АНУ-ын их сургуулиудын өргөтгөлийн зөвлөмжөөр 1.3–3.1 м/с хамгийн тохиромжтой, 4.5 м/с-ээс дээш үед шүршихгүй; бодисын шошгон дээрх заавар давуу.`,
      `Spraying: ${good.length} hours in the next 24 with wind of ${SPRAY.calm}–${SPRAY.max} m/s and no rain${first ? ` (the first at ${first})` : ""}. US extension advice: 1.3–3.1 m/s is best, never above 4.5 m/s; the product label rules.`)
      : s(`Шүрших: ирэх 24 цагт тохиромжтой цаг алга (салхи ${SPRAY.max} м/с-ээс их, хэт нам гүм, эсвэл хур тунадастай).`, `Spraying: no fit hour in the next 24 (wind above ${SPRAY.max} m/s, dead calm, or rain).`));
    if (hours.some((h) => Number.isFinite(h.wind?.speed) && h.wind.speed < SPRAY.calm)) out.push(s(
      "Салхигүй нам гүм цагт (ялангуяа шөнө, үүрээр) агаарын урвуу давхарга үүсэж, шүршсэн бодис хол зөөгдөж болзошгүй.",
      "In dead calm hours (above all at night and dawn) an inversion can carry the spray far."));
  }
  const frost = days.filter((d) => Number.isFinite(d.tmin) && d.tmin <= 0);
  if (frost.length) out.push(s(`Хяруу: ${frost.map((d) => `${d.date.slice(5)} (${Math.round(d.tmin)}°)`).join(", ")}-нд шөнийн хамгийн бага температур 0°-оос доош. Нам дор хэсэг түрүүлж хөлддөг.`,
    `Frost: night minimum at or below 0° on ${frost.map((d) => `${d.date.slice(5)} (${Math.round(d.tmin)}°)`).join(", ")}. Low parts freeze first.`));
  const rain = days.reduce((a, d) => a + (Number.isFinite(d.rain) ? d.rain : 0), 0);
  if (days.length) out.push(rain >= 1
    ? s(`7 хоногт нийт ${rain.toFixed(0)} мм хур тунадас орох төлөвтэй.`, `About ${rain.toFixed(0)} mm of precipitation expected over 7 days.`)
    : s("7 хоногт бараг хур тунадасгүй.", "Hardly any precipitation in the next 7 days."));
  const windy = days.filter((d) => Number.isFinite(d.wind) && d.wind >= 10);
  if (windy.length) out.push(s(`Хүчтэй салхи (≥ 10 м/с): ${windy.map((d) => d.date.slice(5)).join(", ")}. Нүцгэн, хуурай талбайд хөрсний салхины элэгдэл үүсч болно.`,
    `Strong wind (≥ 10 m/s): ${windy.map((d) => d.date.slice(5)).join(", ")}. Bare, dry fields can lose soil to the wind.`));
  out.push(s("Урьдчилсан мэдээ нь талбайн төв цэгийн загвар (Open-Meteo); орон нутгийн мэдээтэй тулгаж шалгаарай.", "The forecast is a model at the field centre (Open-Meteo); check it against the local forecast."));
  return out;
}

/* ---------------------------------------------------------------- the screen */
/** A tip for the screen the farmer is on. */
export function tipFor(ctx, lang) {
  const s = say(lang);
  if (!ctx) return msg(s("Сайн байна уу!", "Hello!"), [s("Би тариалангийн туслах. Асуух зүйлээ бичээрэй.", "I am the crop helper. Ask me anything about this section.")]);
  if (ctx.view === "draw") {
    const d = ctx.draw;
    if (d?.mode === "edit") return msg(s("Талбай хэт том байна", "The field is too large"), [
      s("Шар булангуудыг чирж багасгана уу, эсвэл «10 000 га болгож багасгах» товчийг дарна уу.", "Drag the yellow corners, or press “Shrink to 10 000 ha”.")], "warn");
    if (d?.snapped) return msg(s("Бараг боллоо!", "Nearly there!"), [s("Сүүлийн цэг эхний цэгт наалдлаа: одоо товшвол талбай хаагдана.", "The last point snapped to the first: tap now to close the field.")], "ok");
    return msg(s("Талбайгаа зурцгаая", "Let's draw your field"), [
      s("Газрын зургийг талбайн хил тод харагдах хүртэл томруулаад, булан бүр дээр нэг нэг товшино.", "Zoom in until the field's edges are sharp, then tap each corner once."),
      d?.corners ? s(`Одоо ${d.corners} булан. Эхний цэгт ойртуулахад соронз шиг наалдана.`, `${d.corners} corners so far. Near the first point it snaps like a magnet.`) : null,
      s("Зураг үүлтэй, бүдэг байвал доорх огноо сонгогчоор цэлмэг зуны өдөр сонгоорой.", "If the image is cloudy or dull, pick a clear summer day with the date picker below.")]);
  }
  if (ctx.view === "form" || ctx.view === "edit") return msg(s("Талбайн мэдээлэл", "About the field"), [
    s("Тариалсан огноог оруулбал зөв индекс өөрөө сонгогдоно: эхний 45 хоногт MSAVI2 (хөрс ил үед), дараа нь NDRE.", "With a sowing date the right index is picked for you: MSAVI2 for the first 45 days (soil showing), NDRE after."),
    s("Энэ жил уринш бол чагтлаарай: бага утгыг ган гэж буруу ойлгохгүй.", "Tick fallow if the field rests this year, so low values are not read as drought.")]);
  if (ctx.view === "field" && ctx.field) {
    const f = ctx.field;
    if (ctx.tab === "change") return msg(s("Өөрчлөлтийн зураг", "Change map"), [
      ctx.change?.none ? s("Харьцуулах хоёр цэвэр зураг алга: өөр өдөр сонгож үзээрэй.", "There are not two clear images to compare: try another day.")
      : Number.isFinite(ctx.change?.mean) ? s(`Сүүлийн хоёр цэвэр зургийн дундаж зөрүү ${ctx.change.mean >= 0 ? "+" : ""}${f2(ctx.change.mean)} (${ctx.change.prev}-тай).`, `Mean difference of the last two clear images ${ctx.change.mean >= 0 ? "+" : ""}${f2(ctx.change.mean)} (against ${ctx.change.prev}).`) : null,
      s("Улаан — буурсан, цэнхэр — өссөн хэсэг. Улаан толбо нэг газар бөөгнөрвөл тэр хэсэгт очиж шалгаарай.", "Red fell, blue rose. Where red gathers in one patch, go and look there.")]);
    if (ctx.tab === "wet") {
      const w = ctx.wet;
      return msg(s("Хөрсний нойтрол (радар)", "Soil wetness (radar)"), [
        !w ? s("Радарын зургийг татаж байна…", "Loading the radar images…")
        : w.reason === "frozen" ? s("Хөрс хөлдүү эсвэл цастай үед радар чийг хэмжихгүй.", "Radar does not measure wetness on frozen or snowy ground.")
        : w.reason ? s("Радарын өгөгдөл хүрэлцэхгүй байна.", "Not enough radar data.")
        : Number.isFinite(w.mean) ? s(`Талбай өөрийн сүүлийн 12 сарын хамгийн хуурай (0%) ба нойтон (100%) үеийн хооронд ${Math.round(w.mean)}%-д байна${w.mean < 25 ? ": хуурай үетэйгээ ойролцоо" : w.mean > 75 ? ": нойтон үетэйгээ ойролцоо" : ""}.`, `The field is at ${Math.round(w.mean)}% between its own driest (0%) and wettest (100%) look of the past 12 months${w.mean < 25 ? ": close to its dry end" : w.mean > 75 ? ": close to its wet end" : ""}.`) : null,
        s("Энэ нь хөрсний дээд ~5 см-ийн харьцангуй үзүүлэлт, бодит чийгийн хэмжилт биш.", "This is the top ~5 cm, relative; not a measured soil moisture.")]);
    }
    if (ctx.tab === "3d") return msg(s("3D харагдац", "3D view"), [s("Хулганаар эргүүлж, гүйлгэж томруулна. Нам хэсэгт ус, хүйтэн агаар хуримтлагддагийг индекстэй нь хамт хар.", "Drag to turn, scroll to zoom. Watch how the index follows the low ground where water and cold air gather.")]);
    if (ctx.layer && ctx.layer !== "index" && LAYER_ABOUT[ctx.layer]) return msg(s("Энэ давхарга юу вэ?", "What is this layer?"), [LAYER_ABOUT[ctx.layer][lang === "en" ? 1 : 0]]);
    if (!ctx.stats) return msg(f.name, [
      ctx.noClear ? s("Энэ хүртэл цэвэр (үүлгүй) зураг алга. Огноо сонгогчоор өөр өдөр сонгоод үзээрэй.", "No clear (cloud-free) image up to this day. Try another day with the date picker.") : s("Зургийг татаж байна…", "Loading the image…"),
      ...seasonLines(ctx, lang)], ctx.noClear ? "info" : "loading");
    return msg(s(`«${f.name}» — үр дүн`, `“${f.name}” — results`), [...indexLines(ctx, lang), ...seasonLines(ctx, lang)],
      trendOf(ctx.delta) === "down" ? "warn" : "info");
  }
  // the list
  const fields = ctx.fields ?? [];
  if (!fields.length) return msg(s("Тавтай морил! 🌱", "Welcome! 🌱"), [
    s("Энд тариалангийн талбайгаа хиймэл дагуулаар хянана. «Талбай нэмэх» хэсгээс аргаа сонгоод эхний талбайгаа нэмээрэй: газрын зураг дээр зурах, байршлаараа олох эсвэл файлаас оруулах.", "Here you watch your fields from satellites. Pick a way under “Add a field”: draw it on the map, find it by your location, or load a file."),
    s("Асуух зүйл байвал над руу бичээрэй.", "Ask me anything.")]);
  const down = fields.filter((x) => x.trend === "down");
  return msg(s("Миний талбайнууд", "My fields"), [
    down.length ? s(`${down.map((x) => `«${x.name}»`).join(", ")}: индекс буурсан (улаан). Дээр нь дарж дэлгэрэнгүйг хараарай.`, `${down.map((x) => `“${x.name}”`).join(", ")}: index fell (red). Open it for details.`) : null,
    s("Талбайн нэр дээр дарахад газрын зураг тийш нь ойртож, сүүлийн зураг, улирлын муруй, цаг агаар нээгдэнэ.", "Tap a field's name to fly to it and open its latest image, season curve and weather."),
    s("Шинэ талбай нэмэх бол «+ Талбай нэмэх».", "To add another field, use “+ Add a field”."),
    ...seasonLines({ ...ctx, latest: null }, lang)]);
}

/** Advice when a window opens over the screen. */
export function windowTip(kind, ctx, lang) {
  const s = say(lang);
  if (kind === "weather") {
    const lines = weatherLines(ctx?.forecast, lang);
    return msg(s("Цаг агаарын зөвлөгөө", "Weather advice"), lines.length ? lines : [s("Карт бүр ирэх 24 цагийг, хүснэгт 7 хоногийг харуулна. Салхи бага, бороогүй цагт шүрших нь зүйтэй.", "The cards show the next 24 hours, the table 7 days. Spray when the wind is light and no rain is due.")]);
  }
  if (kind === "3d") return msg(s("3D цонх", "3D window"), [s("Газрын гадарга дээр сонгосон индекс. Хулганаар эргүүлж, гүйлгэж томруулна. Энэ нь харагдац, загварчлал биш.", "The chosen index on the ground. Drag to turn, scroll to zoom. A view, not a model run.")]);
  if (kind === "layers") return msg(s("Давхарга сонгох", "Picking a layer"), [
    s("Эхлэхэд: эрт үед MSAVI2, битүүрсэн үед NDRE, ногоон байдлыг NDVI, ургамлын усыг NDMI, тогтсон усыг MNDWI.", "To start: MSAVI2 early on, NDRE once the canopy closes, NDVI for greenness, NDMI for plant water, MNDWI for standing water."),
    s("«Бусад давхарга»-д хиймэл дагуулын зураг, бүтээмж, хөрсний гэрэлтэлт, өндөршил бий.", "“Other layers” holds the satellite image, productivity, soil brightness and elevation.")]);
  if (kind === "download" || kind === "menu") return null;
  return msg(s("Шинэ цонх", "A new window"), [s("Би цонхыг халхлахгүйн тулд хажуу тийш зайлсан. Асуух зүйл байвал бичээрэй.", "I stepped aside so as not to cover the window. Ask me anything.")]);
}

/** What to do now, from everything the screen shows. */
export function adviceFor(ctx, lang) {
  const s = say(lang), out = [];
  if (!ctx || ctx.view !== "field" || !ctx.field) {
    const fields = ctx?.fields ?? [];
    if (!fields.length) out.push(s("Эхний талбайгаа нэмээрэй: «+ Талбай нэмэх».", "Add your first field: “+ Add a field”."));
    else {
      const down = fields.filter((x) => x.trend === "down"), off = fields.filter((x) => !x.watched);
      if (down.length) out.push(s(`Буурсан талбайнуудыг түрүүлж үзээрэй: ${down.map((x) => x.name).join(", ")}.`, `Look first at the fields that fell: ${down.map((x) => x.name).join(", ")}.`));
      if (off.length) out.push(s(`${off.length} талбай хянагдахгүй байна: чагтыг нь тавибал өдөр бүрийн өөрчлөлт харагдана.`, `${off.length} field(s) not watched: tick them to see their change.`));
      out.push(s("Талбайгаа өөр төхөөрөмжид ашиглах бол «Файл болгон татах»-аар хадгалаарай.", "Use “Download as a file” to keep your fields on another device."));
    }
    out.push(...seasonLines({ ...ctx, latest: null }, lang));
    return msg(s("Юу хийвэл зүгээр вэ?", "What to do now?"), out);
  }
  if (!inSeason(ctx.day)) return msg(s("Юу хийвэл зүгээр вэ?", "What to do now?"), [
    ...seasonLines(ctx, lang),
    s("Улирлын хооронд: «Өмнөх жилүүдийг харуулах»-аар энэ жилийн муруйг өмнөх жилүүдтэй харьцуулж, «Бүтээмжийн зураг»-аар сул бүсүүдийг олж, ирэх хаврын хөрсний дээжийн цэгээ төлөвлөөрэй.", "Between seasons: compare this year's curve with earlier years (“Show earlier years”), find the weak zones with the productivity map and plan next spring's soil sampling points."),
    s("Энэ бол хиймэл дагуулын зурагт тулгуурласан чиглүүлэг: шийдвэр гаргахаасаа өмнө талбай дээрээ очиж нүдээр шалгаарай.", "This is guidance from satellite images: check on the ground before you decide.")]);
  const tr = trendOf(ctx.delta), st = ctx.stats;
  if (tr === "down") out.push(s("Индекс буурсан: газрын зураг дээрх улаавтар хэсэгт очиж хортон, өвчин, ган, мөндрийн шинж байгаа эсэхийг шалгаарай. «Өөрчлөлт» таб буурсан хэсгийг яг заана.", "The index fell: go to the reddish parts and look for pests, disease, drought or hail. The “Change” tab shows exactly where."));
  if (st && ctx.ix?.range && Number.isFinite(st.p10) && (st.p90 - st.p10) / (ctx.ix.range[1] - ctx.ix.range[0]) > 0.2) out.push(s("Талбай жигд биш: «Бүтээмжийн зураг»-ийг тооцож, давтагддаг сул хэсэгт хөрсний дээж аваарай.", "The field is uneven: compute the productivity map and take soil samples in the weak parts that repeat."));
  const w = ctx.weather;
  if (w && Number.isFinite(w.rain7) && w.rain7 < 5 && (ctx.wet && Number.isFinite(ctx.wet.mean) ? ctx.wet.mean < 30 : true)) out.push(s(`Сүүлийн 7 хоногт ${w.rain7.toFixed(0)} мм л бороо орсон${ctx.wet && Number.isFinite(ctx.wet.mean) ? `, радар хөрсийг хуурайвтар (${Math.round(ctx.wet.mean)}%) харуулж байна` : ""}: усалгаатай бол усалгааны төлөвлөгөөгөө шалгаарай.`, `Only ${w.rain7.toFixed(0)} mm of rain in the last 7 days${ctx.wet && Number.isFinite(ctx.wet.mean) ? ` and radar shows the soil on the dry side (${Math.round(ctx.wet.mean)}%)` : ""}: if you irrigate, check your plan.`));
  if (ctx.forecast) out.push(...weatherLines(ctx.forecast, lang).slice(0, 2));
  else out.push(s("«Цаг агаар» товчийг дарвал шүрших тохиромжтой цаг, хяруу, бороог хэлж өгье.", "Press “Weather” and I will tell you the hours fit to spray, frost and rain."));
  if (!st && ctx.noClear) out.push(s("Цэвэр зураг алга: огноо сонгогчоор өмнөх өдрүүдийг үзээрэй.", "No clear image: step back through the days with the date picker."));
  out.push(...seasonLines(ctx, lang));
  if (!out.length) out.push(s("Одоогоор анхаарах зүйл харагдахгүй байна: 5–10 хоног тутамд шинэ зургийг шалгаж байгаарай.", "Nothing needs attention now: check the new image every 5–10 days."));
  out.push(s("Энэ бол хиймэл дагуулын зурагт тулгуурласан чиглүүлэг: шийдвэр гаргахаасаа өмнө талбай дээрээ очиж нүдээр шалгаарай.", "This is guidance from satellite images: check on the ground before you decide."));
  return msg(s("Юу хийвэл зүгээр вэ?", "What to do now?"), out);
}

/* ---------------------------------------------------------------- questions */
const TOPICS = [
  ["advice", ["юу хий", "яах вэ", "яавал", "зөвлө", "зөвлөгөө", "advice", "what should", "what to do", "recommend"]],
  ["result", ["үр дүн", "утга", "юу гэсэн", "дундаж", "медиан", "тайлбарла", "ойлгохгүй", "result", "value", "mean", "explain", "what does"]],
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
    case "result": return ctx?.view === "field" ? tipFor(ctx, lang) : msg(s("Үр дүн", "Results"), [s("Эхлээд жагсаалтаас талбай нээгээрэй, тэгвэл түүний утгыг тайлбарлаж өгье.", "Open a field from the list first, then I will explain its numbers."), s("Жагсаалтын өнгө: улаан — буурсан, ногоон — өссөн, шар — тогтвортой (±0.02).", "List colours: red fell, green rose, amber steady (±0.02).")]);
    case "ndvi": case "ndre": case "msavi2": case "ndmi": case "mndwi": return msg(code(topic), [aboutIndex(topic, lang)]);
    case "index": return msg(s("Индексүүд", "Indices"), [cur ? aboutIndex(cur, lang) : null, s("Эрт үед MSAVI2, битүүрсэн үед NDRE, ногоон байдал NDVI, ургамлын ус NDMI, тогтсон ус MNDWI.", "MSAVI2 early, NDRE once closed, NDVI greenness, NDMI plant water, MNDWI standing water.")]);
    case "change": return msg(s("Өөрчлөлт", "Change"), [s("Жагсаалт ба «Өөрчлөлт» таб нь сүүлийн хоёр цэвэр зургийг харьцуулна. ±0.02-оос бага зөрүү нь агаар мандал, харах өнцгийн нөлөөтэй адил тул тогтвортой гэж үзнэ.", "The list and the “Change” tab compare the last two clear images. Less than ±0.02 is within the noise of the atmosphere and view angle, so it counts as steady."), ctx?.view === "field" && Number.isFinite(ctx.delta) ? indexLines(ctx, lang).find((l) => l.includes(ctx.prevDate)) : null]);
    case "wet": return msg(s("Хөрсний нойтрол", "Soil wetness"), [s("Sentinel-1 радар үүлийг нэвтэлдэг тул үүлтэй үед ч ажиллана. Пиксел бүрийг өөрийн 12 сарын хамгийн хуурай (0%), нойтон (100%) үетэй харьцуулна; хөлдүү, цастай хөрсөнд хэмжихгүй.", "Sentinel-1 radar sees through cloud. Each pixel is set against its own driest (0%) and wettest (100%) look of 12 months; frozen or snowy ground is not measured."), ctx?.wet && Number.isFinite(ctx.wet.mean) ? s(`Одоо: ${Math.round(ctx.wet.mean)}%.`, `Now: ${Math.round(ctx.wet.mean)}%.`) : null]);
    case "cloud": return msg(s("Үүл ба цэвэр зураг", "Clouds and clear images"), [s("Sentinel-2 2–5 хоног тутам зураг авдаг ч үүлтэй өдрүүдийг хасдаг. Талбайн дийлэнх нь үүлгүй өдрийг л «цэвэр зураг» гэж тооцно. Зураг хуучирсан бол огноо сонгогчоор өмнөх өдрүүдийг үзээрэй.", "Sentinel-2 passes every 2–5 days, but cloudy days are left out. Only a day with most of the field clear counts as a clear image. If the image is old, step back with the date picker.")]);
    case "season": return msg(s("Улирлын муруй", "Season curve"), [s("Ногоон шугам — энэ жилийн цэвэр зураг бүрийн дундаж, шар цэг — газрын зураг дээр харагдаж буй зураг. «Өмнөх жилүүдийг харуулах» дарвал 2017 оноос хойшх ижил үеийг саарлаар харуулна: энэ жил дээгүүр бол сайн, доогуур бол анхаарна.", "Green line: the mean of each clear image this year; yellow dot: the image on the map. “Show earlier years” adds the same weeks since 2017 in grey: above them is good, below them needs a look.")]);
    case "prod": return msg(s("Бүтээмжийн зураг", "Productivity map"), [LAYER_ABOUT.prod[lang === "en" ? 1 : 0]]);
    case "sample": return msg(s("Хөрсний дээж", "Soil samples"), [s("Бүтээмжийн зургийг тооцсоны дараа цэгийн тоогоо оруулж «Цэг гаргах» дарна. Цэгүүд бүс бүрт талбайн хэмжээгээр хуваагдаж, GeoJSON-оор татаж утсандаа аваад очиж болно.", "After the productivity map, enter a number and press “Place points”. Points are shared by zone area; download them as GeoJSON and take them to the field.")]);
    case "weather": return ctx?.forecast ? msg(s("Цаг агаар", "Weather"), weatherLines(ctx.forecast, lang)) : msg(s("Цаг агаар", "Weather"), [s("Талбай нээгээд «Цаг агаар» товчийг дарвал 7 хоногийн мэдээ гарч, би шүрших тохиромжтой цаг, хяруу, борооны талаар зөвлөнө.", "Open a field and press “Weather”: the 7-day forecast opens and I point out spraying hours, frost and rain.")]);
    case "soil": return msg(s("Хөрс", "Soil"), [s("Талбайн доор «Хөрс» хэсэгт 2014–2015 оны тариалангийн газрын хөрсний зургаас хөрсний төрөл, механик бүрэлдэхүүн, элэгдлийг харуулна. «Хөрсний гэрэлтэлт» давхарга талбай доторх ялгааг харуулна.", "Under a field, “Soil” shows the type, texture and erosion from the 2014–2015 cropland soil map. The “Soil brightness” layer shows differences inside the field.")]);
    case "add": if (ctx?.view === "draw") return tipFor(ctx, lang);
      return msg(s("Талбай нэмэх", "Adding a field"), [s("«+ Талбай нэмэх» дарахад гурван арга гарна: (1) «Миний байршил» — талбай дээрээ байвал утасны байршлаар тийш нь аваачна; (2) «Газрын зураг дээр зурах» — булан бүр дээр товшиж хилийг зурна; (3) «Файлаас оруулах» — GeoJSON эсвэл KML. Дараа нь нэр, таримал, тариалсан огноог оруулж хадгална.", "“+ Add a field” offers three ways: (1) “Where I am” takes you there by your phone's location; (2) “Draw on the map” — tap each corner; (3) “Load from a file” — GeoJSON or KML. Then give it a name, crop and sowing date, and save.")]);
    case "file": return msg(s("Файл", "Files"), [s("«Файлаас оруулах» GeoJSON, KML (Google Earth, QGIS, ArcGIS) уншина. «Файл болгон татах» бүх талбайг GeoJSON болгож хадгална — өөр төхөөрөмжид шилжүүлэхэд хэрэгтэй.", "“Load from a file” reads GeoJSON and KML (Google Earth, QGIS, ArcGIS). “Download as a file” saves all fields as GeoJSON — use it to move to another device.")]);
    case "watch": return msg(s("Хянах ба өнгө", "Watching and colours"), [s("Чагт тавьсан талбай бүрийн сүүлийн цэвэр зургийн индекс, өмнөхөөсөө хэр өөрчлөгдсөнийг шинэчилнэ. Газрын зураг дээр: улаан — буурсан, ногоон — өссөн, шар — тогтвортой (±0.02), саарал тасархай — хянахгүй.", "Each ticked field gets the index of its latest clear image and its change. On the map: red fell, green rose, amber steady (±0.02), grey dashed not watched.")]);
    case "3d": return msg("3D", [s("Талбайг нээж «3D» таб дарвал 30 м-ийн газрын гадарга дээр индексийг харуулна.", "Open a field and press the “3D” tab to see the index on 30 m terrain.")]);
    case "date": return msg(s("Огноо", "Date"), [s("Доорх огноо сонгогч дэвсгэр зураг ба талбайн зургийн өдрийг солино: тэр өдөр хүртэлх хамгийн сүүлийн цэвэр зургийг харуулна. ▶ товч өдрүүдийг дараалан тоглуулна.", "The date picker below sets the day of the background and of the field's image: the newest clear image up to that day is shown. ▶ plays the days in turn.")]);
    case "privacy": return msg(s("Нууцлал", "Privacy"), [s("Талбайнууд зөвхөн энэ төхөөрөмжийн хөтчид хадгалагдана. Тооцоонд талбайн хүрээ ба төв цэг л Planetary Computer, Open-Meteo руу явна; хэлбэр нь хөтчөөс гарахгүй.", "Fields are kept only in this browser. Only a field's box and centre go to the Planetary Computer and Open-Meteo; its shape never leaves the browser.")]);
    case "hello": return msg(s("Сайн байна уу! 🌱", "Hello! 🌱"), [s("Юу сонирхож байна? Доорх товчнуудаас сонгох эсвэл асуултаа бичээрэй.", "What would you like to know? Pick below or type a question.")]);
    case "thanks": return msg(s("Баярлалаа! 🌾", "You're welcome! 🌾"), [s("Сайн ургац хүсье.", "Wishing you a good harvest.")]);
    default: return msg(s("Уучлаарай, ойлгосонгүй", "Sorry, I did not get that"), [s("Би энэ хэсгийн индекс, үр дүн, цаг агаар, талбай нэмэх, файлын талаар хариулна. Доорх товчнуудаас сонгоод үзээрэй.", "I answer about this section's indices, results, weather, adding fields and files. Try one of the buttons below.")]);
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
