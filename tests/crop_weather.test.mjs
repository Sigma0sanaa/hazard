/* Field weather of the crop section (js/crop/weather.js): rain sums, the next three days, frozen ground. */
import { fieldWeather, frozenFrom, localDay, makeFrozenOn, summarize, weatherUrl } from "../js/crop/weather.js";

/** Open-Meteo-shaped answer: `days` daily values from `from`, and 24 hourly values a day. */
function fake(from, rain, tmax, soilT, snow) {
  const days = rain.length, t0 = Date.parse(from + "T00:00:00Z");
  const day = (k) => new Date(t0 + k * 86400000).toISOString().slice(0, 10);
  const time = [], st = [], sd = [], sm = [];
  for (let k = 0; k < days; k++) for (let h = 0; h < 24; h++) { time.push(`${day(k)}T${String(h).padStart(2, "0")}:00`); st.push(soilT[k]); sd.push(snow[k]); sm.push(0.2); }
  return { daily: { time: rain.map((_, k) => day(k)), precipitation_sum: rain, temperature_2m_max: tmax }, hourly: { time, soil_temperature_0_to_7cm: st, snow_depth: sd, soil_moisture_0_to_7cm: sm } };
}

export async function check() {
  const out = [];
  const yes = (name, cond) => out.push({ name, got: cond, want: true, ok: cond === true });
  const near = (name, got, want, tol) => out.push({ name, got, want, ok: Math.abs(got - want) <= tol });

  const u = new URL(weatherUrl({ lat: 50.1, lon: 106.2 }));
  yes("forecast API with 30 past and 3 coming days", u.host === "api.open-meteo.com" && u.searchParams.get("past_days") === "30" && u.searchParams.get("forecast_days") === "3");
  yes("asks rain, heat, soil temperature, snow and soil moisture", u.searchParams.get("daily") === "precipitation_sum,temperature_2m_max" &&
    u.searchParams.get("hourly") === "soil_temperature_0_to_7cm,snow_depth,soil_moisture_0_to_7cm" && u.searchParams.get("timezone") === "Asia/Ulaanbaatar");

  // 30 past days of 1 mm (the last 7 of 2 mm), today, then 3 days of 4, 0, 1 mm
  const rain = [...Array(23).fill(1), ...Array(7).fill(2), 0.5, 4, 0, 1];
  const tmax = [...Array(31).fill(20), 31, 28, 25];
  const j = fake("2026-07-01", rain, tmax, Array(34).fill(15), Array(34).fill(0));
  const s = summarize(j, "2026-07-31");
  near("rain of the 7 days before today", s.rain7, 14, 1e-9);
  near("rain of the 30 days before today", s.rain30, 37, 1e-9);
  near("next 3 days rain", s.next3.rain, 5, 1e-9);
  yes("next 3 days highest temperature", s.next3.tmax === 31);
  near("topsoil moisture of today", s.soil0to7, 0.2, 1e-9);
  const holes = fake("2026-07-01", rain.map((v, k) => (k === 27 ? null : v)), tmax, Array(34).fill(15), Array(34).fill(0));
  yes("a missing day leaves that sum empty", summarize(holes, "2026-07-31").rain7 === null && summarize(holes, "2026-07-31").rain30 === null);

  // the data are in Ulaanbaatar time: at 04:00 there (20:00 UTC the day before) "today" is already the new day
  yes("local day in Ulaanbaatar", localDay(Date.parse("2026-07-30T20:00:00Z")) === "2026-07-31" && localDay(Date.parse("2026-07-31T15:59:00Z")) === "2026-07-31");
  const early = await fieldWeather({ ring: [[50.1, 106.2], [50.11, 106.2], [50.11, 106.21]] }, Date.parse("2026-07-30T20:00:00Z"), async () => ({ ok: true, json: async () => j }));
  near("early morning still has the 30-day sum", early.summary.rain30, 37, 1e-9);

  const winter = fake("2026-01-01", [0, 0, 0], [-10, 2, 3], [-1, 0.5, 4], [0, 0.02, 0]);
  yes("soil below 0 °C is frozen", frozenFrom(winter, "2026-01-01") === true);
  yes("snow on the ground counts as frozen", frozenFrom(winter, "2026-01-02") === true);
  yes("thawed bare soil is not", frozenFrom(winter, "2026-01-03") === false);
  yes("a day outside the answer is unknown", frozenFrom(winter, "2026-02-01") === null);

  // the frozen test fetches once; when the weather service fails it falls back to the cold months
  let calls = 0;
  const ok = makeFrozenOn({ ring: [[50.1, 106.2], [50.11, 106.2], [50.11, 106.21]] }, Date.parse("2026-01-10T12:00:00Z"), async () => { calls++; return { ok: true, json: async () => winter }; });
  yes("frozen day from the answer", (await ok("2026-01-01")) === true && (await ok("2026-01-03")) === false && calls <= 2);
  const down = makeFrozenOn({ ring: [[50.1, 106.2], [50.11, 106.2], [50.11, 106.21]] }, Date.parse("2026-07-10T12:00:00Z"), async () => ({ ok: false, json: async () => ({}) }));
  yes("without weather, November to March count as frozen", (await down("2026-02-10")) === true && (await down("2026-06-10")) === false);
  return out;
}

if (typeof process !== "undefined" && process.versions?.node) {
  const { default: test } = await import("node:test");
  const { default: assert } = await import("node:assert/strict");
  test("crop section: field weather", async () => assert.deepEqual((await check()).filter((r) => !r.ok), []));
}
