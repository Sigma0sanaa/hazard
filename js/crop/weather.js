/* Weather at the field from Open-Meteo (free, no key): rain of the last 7 and 30 days, the next 3 days, the topsoil
 * moisture of the weather model (about 10 km, regional, not the field) and whether the ground is frozen or snow-covered,
 * which decides whether radar wetness can be shown (js/crop/radar.js). Only the field's centre point is sent. */
import { API, TZ } from "../config.js";
import { fieldBox } from "./field.js";

const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const HOURLY = "soil_temperature_0_to_7cm,snow_depth,soil_moisture_0_to_7cm";
const COLD_MONTHS = new Set([11, 12, 1, 2, 3]);
const RECENT_DAYS = 90; // the forecast API keeps up to 92 past days; older days come from the ERA5 archive

/** The day of `ms` in Ulaanbaatar ("YYYY-MM-DD"): Open-Meteo answers in that time zone. */
export const localDay = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));

const centre = (field) => { const b = fieldBox(field); return { lat: (b.s + b.n) / 2, lon: (b.w + b.e) / 2 }; };
const pt = (p) => ({ latitude: p.lat.toFixed(4), longitude: p.lon.toFixed(4) });

/** Forecast request for the field panel: 30 past days, 3 coming days. */
export function weatherUrl(p) {
  const q = new URLSearchParams({ ...pt(p), past_days: "30", forecast_days: "3", daily: "precipitation_sum,temperature_2m_max", hourly: HOURLY, timezone: TZ });
  return `${API.forecast}?${q}`;
}

const sum = (v) => (v.length && v.every((x) => typeof x === "number" && Number.isFinite(x)) ? v.reduce((a, b) => a + b, 0) : null);

/** Rain of the 7 and 30 days before `today`, rain and highest temperature of the 3 days after it, topsoil moisture of
 * `today` (mean of its hours). A sum with a missing day is null, not a smaller number. */
export function summarize(j, today) {
  const d = j.daily, k = d.time.indexOf(today);
  if (k < 0) return { rain7: null, rain30: null, next3: { rain: null, tmax: null }, soil0to7: null };
  const rain = d.precipitation_sum, tmax = d.temperature_2m_max;
  const next = rain.slice(k + 1, k + 4), nextT = tmax.slice(k + 1, k + 4);
  const sm = j.hourly.time.map((t, i) => (t.startsWith(today) ? j.hourly.soil_moisture_0_to_7cm[i] : null)).filter((x) => typeof x === "number");
  return {
    rain7: k >= 7 ? sum(rain.slice(k - 7, k)) : null,
    rain30: k >= 30 ? sum(rain.slice(k - 30, k)) : null,
    next3: { rain: next.length === 3 ? sum(next) : null, tmax: nextT.length === 3 && nextT.every(Number.isFinite) ? Math.max(...nextT) : null },
    soil0to7: sm.length ? sm.reduce((a, b) => a + b, 0) / sm.length : null,
  };
}

/** Frozen (mean topsoil temperature of the day ≤ 0 °C) or snow on the ground that day; null when the day is not in `j`. */
export function frozenFrom(j, date) {
  const h = j.hourly, t = [], s = [];
  h.time.forEach((x, i) => { if (x.startsWith(date)) { t.push(h.soil_temperature_0_to_7cm[i]); s.push(h.snow_depth[i]); } });
  const tv = t.filter(Number.isFinite), sv = s.filter(Number.isFinite);
  if (!tv.length && !sv.length) return null;
  return (tv.length > 0 && tv.reduce((a, b) => a + b, 0) / tv.length <= 0) || sv.some((v) => v > 0);
}

/** The panel's weather for a field. */
export async function fieldWeather(field, now = Date.now(), fetchFn = fetch) {
  const r = await fetchFn(weatherUrl(centre(field)));
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}${j.reason ? ": " + j.reason : ""}`);
  return { summary: summarize(j, localDay(now)), raw: j };
}

/** `async (date) => boolean` for the radar: each of the two requests (recent days, archive year) is made once, when
 * first needed. If the weather service fails, November to March count as frozen, so winter looks never set the dry
 * end of the radar range. */
export function makeFrozenOn(field, now = Date.now(), fetchFn = fetch) {
  const p = centre(field), cache = {};
  const get = (kind) => (cache[kind] ??= (async () => {
    const q = kind === "recent"
      ? new URLSearchParams({ ...pt(p), past_days: "92", forecast_days: "1", hourly: HOURLY, timezone: TZ })
      : new URLSearchParams({ ...pt(p), start_date: iso(now - 375 * DAY), end_date: iso(now - 6 * DAY), hourly: HOURLY, timezone: TZ });
    try {
      const r = await fetchFn(`${kind === "recent" ? API.forecast : API.archive}?${q}`);
      return r.ok ? await r.json() : null;
    } catch { return null; }
  })());
  return async (date) => {
    const j = await get((now - Date.parse(date + "T00:00:00Z")) / DAY <= RECENT_DAYS ? "recent" : "archive");
    const f = j ? frozenFrom(j, date) : null;
    return f ?? COLD_MONTHS.has(Number(date.slice(5, 7)));
  };
}
