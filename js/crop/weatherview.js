/* The weather window of a field, laid out as farm apps do: six cards for now with a bar per hour of the next 24 hours,
 * then the 7-day forecast table. Data: js/crop/weather.js fieldForecast. */
import { el, svg } from "../dom.js";
import { wmo } from "./weather.js";

const ARROWS = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"]; // the wind blows *to* the arrow; direction is where it comes from
const arrow = (from) => ARROWS[Math.round((((from % 360) + 360) % 360) / 45) % 8];
const r0 = (v) => (Number.isFinite(v) ? Math.round(v) : "—");

/** Bars of one variable over the hours, scaled to its own range (rain from 0). */
function bars(values, { zero = false } = {}) {
  const W = 220, H = 34, v = values.map((x) => (Number.isFinite(x) ? x : null)), ok = v.filter((x) => x !== null);
  const lo = zero ? 0 : Math.min(...ok), hi = Math.max(...ok, lo + 1e-9);
  const bw = W / Math.max(1, v.length);
  return svg("svg", { class: "cw-bars", viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" },
    ...v.map((x, k) => (x === null ? null : svg("rect", { x: (k * bw + 1).toFixed(1), width: Math.max(1, bw - 2).toFixed(1), y: (H - 3 - ((x - lo) / (hi - lo)) * (H - 6)).toFixed(1), height: (3 + ((x - lo) / (hi - lo)) * (H - 6)).toFixed(1) }))));
}

export function openWeather({ t, field, data }) {
  const { now, hours, days } = data;
  const card = (title, big, body, foot = true) => el("div", { class: "cw-card" },
    el("div", { class: "cw-head" }, el("span", { text: title }), el("b", { text: big })), body,
    foot ? el("div", { class: "cw-foot" }, el("span", { text: t.w_now }), el("span", { text: hours[Math.floor(hours.length / 2)]?.time.slice(11) ?? "" }), el("span", { text: hours[hours.length - 1]?.time.slice(11) ?? "" })) : null);
  const rainBody = now.rain24 > 0 ? bars(hours.map((h) => h.rain), { zero: true }) : el("p", { class: "cw-say", text: t.w_norain });
  const cards = el("div", { class: "cw-grid" },
    card(t.w_temp, `${r0(now.temp)}°`, bars(hours.map((h) => h.temp))),
    card(t.w_rain, `${now.rain24 === null ? "—" : now.rain24.toFixed(1)} мм`, rainBody, now.rain24 > 0),
    card(t.w_wind, `${arrow(now.wind.from)} ${r0(now.wind.speed)} м/с`, bars(hours.map((h) => h.wind.speed), { zero: true })),
    card(t.w_cloud, `${r0(now.cloud)}%`, bars(hours.map((h) => h.cloud), { zero: true })),
    card(t.w_hum, `${r0(now.humidity)}%`, bars(hours.map((h) => h.humidity), { zero: true })),
    card(t.w_dew, `${r0(now.dew)}°`, bars(hours.map((h) => h.dew))));
  const head = el("tr", {}, el("th", {}), ...days.map((d, k) => {
    const wd = t.wd[new Date(d.date + "T12:00:00Z").getUTCDay()];
    return el("th", {}, el("b", { text: k === 0 ? t.w_today : wd }), el("small", { text: d.date.slice(5) }), el("span", { class: "cw-sign", text: wmo(d.code).sign }));
  }));
  const line = (label, f) => el("tr", {}, el("td", { text: label }), ...days.map((d) => el("td", { text: f(d) })));
  const table = el("table", { class: "cw-table" }, el("thead", {}, head), el("tbody", {},
    line(t.w_temp, (d) => `${r0(d.tmin)}° … ${r0(d.tmax)}°`),
    line(t.w_rain, (d) => `${Number.isFinite(d.rain) ? d.rain.toFixed(d.rain < 1 && d.rain > 0 ? 1 : 0) : "—"} мм`),
    line(t.w_wind, (d) => `${r0(d.wind)} м/с ${arrow(d.from)}`),
    line(t.w_cloud, (d) => `${r0(d.cloud)}%`),
    line(t.w_hum, (d) => `${r0(d.humidity)}%`),
    line(t.w_dew, (d) => `${r0(d.dew)}°`)));
  const dlg = el("dialog", { class: "dlg crop-weather" },
    el("button", { class: "dlg-x", type: "button", "aria-label": t.close, text: "✕", onclick: () => dlg.close() }),
    el("h2", { text: t.weather_open }), el("p", { class: "note small", text: field.name }),
    cards, el("h3", { text: t.w_forecast }), el("div", { class: "cw-scroll" }, table),
    el("p", { class: "note small", text: t.w_src }));
  dlg.addEventListener("close", () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

