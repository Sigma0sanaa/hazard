/* The site's own calendar: a dark glass card in place of the browser's white one, so picking a day looks like the rest of
 * the page. The day picker in the middle of the screen opens it directly; every other date field (<input type="date">)
 * opens it too where the browser lets the field's own button be hidden (Chromium with a mouse). Elsewhere the browser's
 * picker stays, drawn dark by `color-scheme: dark` in css/app.css.
 *
 * The card is a popover, so it sits in the top layer above the map and above an open dialog; inside a dialog it is placed in
 * the dialog itself, else the dialog would make it inert. Outside click and Escape close it (popover="auto").
 * Weeks start on Monday, as in Mongolia. Dates are "YYYY-MM-DD" strings, counted in UTC so no time zone moves a day. */

const TXT = {
  mn: {
    week: ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"],
    month: (m) => `${m}-р сар`, title: (y, m) => `${y} оны ${m}-р сар`,
    prev: "Өмнөх сар", next: "Дараагийн сар", prevY: "Өмнөх жил", nextY: "Дараагийн жил",
    pickMonth: "Сар, он сонгох", today: "Өнөөдөр", latest: "Сүүлийн өдөр", clear: "Арилгах", label: "Огноо сонгох",
  },
  en: {
    week: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    month: (m) => new Date(Date.UTC(2000, m - 1, 1)).toLocaleString("en", { month: "short", timeZone: "UTC" }),
    title: (y, m) => `${new Date(Date.UTC(2000, m - 1, 1)).toLocaleString("en", { month: "long", timeZone: "UTC" })} ${y}`,
    prev: "Previous month", next: "Next month", prevY: "Previous year", nextY: "Next year",
    pickMonth: "Pick month and year", today: "Today", latest: "Latest day", clear: "Clear", label: "Pick a date",
  },
};
const txt = () => TXT[document.documentElement.lang] ?? TXT.mn;

const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const todayIso = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const split = (s) => s.split("-").map(Number);
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** Monday = 0 … Sunday = 6 */
const weekday = (y, m, d) => (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
const shift = (s, days) => new Date(Date.UTC(...((a) => [a[0], a[1] - 1, a[2] + days])(split(s)))).toISOString().slice(0, 10);
const shiftMonth = (s, n) => {
  const [y, m, d] = split(s), t = new Date(Date.UTC(y, m - 1 + n, 1));
  return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, Math.min(d, daysIn(t.getUTCFullYear(), t.getUTCMonth() + 1)));
};
const valid = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

const CHEV = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const LEFT = CHEV("M10 3 5 8l5 5"), RIGHT = CHEV("M6 3l5 5-5 5"), DOWN = CHEV("M4 6l4 4 4-4");

function node(tag, cls, attrs = {}) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) n.setAttribute(k, v === true ? "" : v);
  return n;
}
function iconBtn(cls, html, label, on) {
  const b = node("button", cls, { type: "button", title: label, "aria-label": label });
  b.innerHTML = html; b.addEventListener("click", on);
  return b;
}

let open = null; // the one calendar on screen: { card, anchor, closedAt }
let lastClose = { anchor: null, at: 0 };

/** Closes the calendar on screen, if any. */
export function closeCalendar() { if (open) hide(open.card); }
/** A close by the page itself (a day picked, another calendar opened) does not count as the outside click below. */
function hide(card) { card.dataset.byPage = "1"; try { card.hidePopover(); } catch { card.remove(); } }

/**
 * Opens the calendar next to `anchor`.
 * opts: value, min, max ("YYYY-MM-DD"), onPick(iso), quick ("today" | "latest" | null), clearable, label
 */
export function openCalendar(anchor, { value, min, max, onPick, quick = "today", clearable = false, label } = {}) {
  // a second click on the same opener closes the card instead of opening it again (the click came right after the
  // popover's own outside-click close)
  if (lastClose.anchor === anchor && performance.now() - lastClose.at < 300) return;
  if (open) hide(open.card);
  const T = txt();
  const lo = valid(min) ? min : "1900-01-01", hi = valid(max) ? max : "2100-12-31";
  const clamp = (s) => (s < lo ? lo : s > hi ? hi : s);
  const now = todayIso();
  let focus = clamp(valid(value) ? value : now);
  let view = "days", year = split(focus)[0];

  const card = node("div", "calx", { role: "dialog", "aria-label": label || T.label, popover: "auto" });
  const head = node("div", "calx-head");
  const body = node("div", "calx-body");
  const foot = node("div", "calx-foot");
  card.append(head, body, foot);

  const pick = (s) => { hide(card); onPick?.(s); };

  function render(keepFocus) {
    const [fy, fm] = split(focus);
    if (view === "days") {
      const title = node("button", "calx-title", { type: "button", title: T.pickMonth, "aria-label": T.pickMonth, "aria-live": "polite" });
      title.innerHTML = `<span>${T.title(fy, fm)}</span>${DOWN}`;
      title.addEventListener("click", () => { view = "months"; year = fy; render(); card.querySelector(".calx-mo.on, .calx-mo:not(:disabled)")?.focus(); });
      const prev = iconBtn("calx-nav", LEFT, T.prev, () => move(shiftMonth(focus, -1)));
      const next = iconBtn("calx-nav", RIGHT, T.next, () => move(shiftMonth(focus, 1)));
      prev.disabled = iso(fy, fm, 1) <= lo; next.disabled = iso(fy, fm, daysIn(fy, fm)) >= hi;
      head.replaceChildren(title, prev, next);

      const grid = node("div", "calx-grid", { role: "grid" });
      for (const w of T.week) grid.append(Object.assign(node("span", "calx-wd", { "aria-hidden": "true" }), { textContent: w }));
      for (let i = weekday(fy, fm, 1); i > 0; i--) grid.append(node("span", "calx-pad"));
      for (let d = 1, n = daysIn(fy, fm); d <= n; d++) {
        const s = iso(fy, fm, d), out = s < lo || s > hi;
        const b = node("button", "calx-day", { type: "button", "data-d": s, tabindex: s === focus ? "0" : "-1", "aria-label": s,
          "aria-selected": s === value ? "true" : "false", disabled: out });
        b.textContent = d;
        if (s === value) b.classList.add("on");
        if (s === now) b.classList.add("now");
        if (weekday(fy, fm, d) > 4) b.classList.add("we");
        b.addEventListener("click", () => pick(s));
        grid.append(b);
      }
      body.replaceChildren(grid);
      if (keepFocus) grid.querySelector(`[data-d="${focus}"]`)?.focus();
    } else {
      const title = node("span", "calx-title calx-year");
      title.textContent = year;
      const prev = iconBtn("calx-nav", LEFT, T.prevY, () => { year--; render(); });
      const next = iconBtn("calx-nav", RIGHT, T.nextY, () => { year++; render(); });
      prev.disabled = `${year - 1}-12-31` < lo; next.disabled = `${year + 1}-01-01` > hi;
      head.replaceChildren(title, prev, next);
      const grid = node("div", "calx-months");
      for (let m = 1; m <= 12; m++) {
        const out = iso(year, m, daysIn(year, m)) < lo || iso(year, m, 1) > hi;
        const b = node("button", "calx-mo", { type: "button", disabled: out });
        b.textContent = T.month(m);
        if (year === fy && m === fm) b.classList.add("on");
        b.addEventListener("click", () => { focus = clamp(iso(year, m, Math.min(split(focus)[2], daysIn(year, m)))); view = "days"; render(true); });
        grid.append(b);
      }
      body.replaceChildren(grid);
    }
    if (card.isConnected) place(card, anchor); // the month grid is shorter than the day grid: keep the card against its opener
  }
  function move(s, keepFocus) { focus = clamp(s); render(keepFocus); }

  const quickDay = quick === "latest" ? hi : quick === "today" ? clamp(now) : null;
  if (quickDay) {
    const b = node("button", "calx-quick", { type: "button" });
    b.textContent = quick === "latest" ? T.latest : T.today;
    b.disabled = quickDay === value;
    b.addEventListener("click", () => pick(quickDay));
    foot.append(b);
  }
  if (clearable) {
    const b = node("button", "calx-quick calx-clear", { type: "button" });
    b.textContent = T.clear;
    b.addEventListener("click", () => pick(""));
    foot.append(b);
  }
  if (!foot.childElementCount) foot.remove();

  card.addEventListener("keydown", (e) => {
    if (view !== "days" || !e.target.classList?.contains("calx-day")) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step) { e.preventDefault(); move(shift(focus, step), true); }
    else if (e.key === "PageUp" || e.key === "PageDown") { e.preventDefault(); move(shiftMonth(focus, e.key === "PageUp" ? (e.shiftKey ? -12 : -1) : (e.shiftKey ? 12 : 1)), true); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); const [y, m, d] = split(focus), wd = weekday(y, m, d); move(shift(focus, e.key === "Home" ? -wd : 6 - wd), true); }
  });
  // keys that move the day under the map (the date bar listens on window) stay in the card
  card.addEventListener("keydown", (e) => e.stopPropagation());

  render();
  (anchor.closest("dialog") ?? document.body).append(card);
  // beforetoggle comes at once, before the click that closed the card reaches its opener; toggle comes a task later
  card.addEventListener("beforetoggle", (e) => { if (e.newState === "closed" && !card.dataset.byPage) lastClose = { anchor, at: performance.now() }; });
  card.addEventListener("toggle", (e) => {
    if (e.newState !== "closed") return;
    card.remove();
    if (open?.card === card) open = null;
    if (card.contains(document.activeElement) || document.activeElement === document.body) anchor.focus?.({ preventScroll: true });
  });
  open = { card, anchor };
  try { card.showPopover(); } catch {
    // a browser without popovers (before 2024): the card stays a plain fixed box, closed by an outside press or Escape
    const off = (e) => {
      if (card.contains(e.target) && e.key !== "Escape") return;
      if (e.type === "keydown" && e.key !== "Escape") return;
      card.remove(); open = null; document.removeEventListener("pointerdown", off, true); document.removeEventListener("keydown", off, true);
    };
    document.addEventListener("pointerdown", off, true); document.addEventListener("keydown", off, true);
  }
  place(card, anchor);
  card.querySelector(`[data-d="${focus}"]`)?.focus({ preventScroll: true });
  return card;
}

/** Below the opener if it fits, else above; kept inside the window. */
function place(card, anchor) {
  const a = anchor.getBoundingClientRect(), r = card.getBoundingClientRect(), gap = 8, edge = 8;
  const vw = window.innerWidth, vh = window.innerHeight;
  let top = a.bottom + gap;
  if (top + r.height > vh - edge && a.top - gap - r.height >= edge) top = a.top - gap - r.height;
  top = Math.max(edge, Math.min(top, vh - edge - r.height));
  const left = Math.max(edge, Math.min(a.left + a.width / 2 - r.width / 2, vw - edge - r.width));
  card.style.left = left + "px"; card.style.top = top + "px";
}

/* ---------------------------------------------------- every date field */
/* A date field keeps its own typing (day, month, year with the keys); only the browser's calendar button gives way to this
 * card. Chromium alone draws that button as ::-webkit-calendar-picker-indicator and opens nothing on a plain click of the
 * field, so only there is the swap clean; with a finger the phone's own wheel picker is better and stays. */
export function enhanceDateFields(root = document) {
  const chromium = !!navigator.userAgentData || /Chrom(e|ium)\//.test(navigator.userAgent);
  const fine = matchMedia("(pointer: fine)");
  if (!chromium) return;
  const html = root.documentElement ?? document.documentElement;
  const sync = () => html.classList.toggle("calx-fields", fine.matches);
  sync(); fine.addEventListener?.("change", sync);

  const isField = (t) => t instanceof HTMLInputElement && t.type === "date" && !t.disabled && !t.readOnly && !t.classList.contains("cal");
  const openFor = (input) => openCalendar(input, {
    value: input.value, min: input.min, max: input.max, clearable: !input.required, quick: "today",
    label: input.labels?.[0]?.textContent?.trim() || undefined,
    onPick: (s) => {
      if (s === input.value) return;
      input.value = s;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    },
  });
  root.addEventListener("click", (e) => {
    if (!fine.matches || !isField(e.target)) return;
    // the calendar opens from the right end of the field, where the browser's button was; a click on the day,
    // month or year part keeps that part for typing
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.right - 30) return;
    e.preventDefault();
    openFor(e.target);
  });
  root.addEventListener("keydown", (e) => {
    if (!fine.matches || !isField(e.target)) return;
    if ((e.altKey && e.key === "ArrowDown") || e.key === "F4") { e.preventDefault(); openFor(e.target); }
  });
}
