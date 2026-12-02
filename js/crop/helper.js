/* The crop helper: a small sprout that lives on the map while the crop section is open. It explains what the screen shows
 * and what to do (js/crop/helper_brain.js), answers typed questions, and keeps out of the way: whenever a panel or a
 * window opens, or the field's results move under it, it slides to the nearest free spot of the screen
 * (js/crop/helper_place.js) and says what that window is for.
 *
 * Three states: "min" (the sprout alone, a dot when it has something new), "tip" (a short bubble beside it) and "open"
 * (the chat). A modal window (the weather) makes the rest of the page inert, so while one is open the helper moves into
 * it and comes back out when it closes. While a field is drawn on a phone it keeps quiet (`quiet`): tips only light the dot. */
import { el } from "../dom.js";
import { adviceFor, answer, chipsFor, tipFor, windowTip } from "./helper_brain.js";
import { fitFirst } from "./helper_place.js";

const WORDS = {
  mn: { name: "Туслах", sub: "Дэлгэц дээрх тоог тайлбарлаж, зөвлөнө", ask: "Асуултаа бичнэ үү…", send: "Илгээх", more: "Дэлгэрэнгүй", min: "Хураах", open: "Дарвал нээгдэнэ, чирвэл зөөгдөнө", close: "Хаах", auto: "Зөвлөгөөг өөрөө харуулах", advice: "Юу хийвэл зүгээр вэ?" },
  en: { name: "Helper", sub: "Explains the numbers on screen and advises", ask: "Ask a question…", send: "Send", more: "More", min: "Minimise", open: "Tap to open, drag to move", close: "Close", auto: "Show tips by itself", advice: "What should I do?" },
};

// what may not be covered, and how much it matters: the results and open windows most, the bars and buttons less
const OBSTACLES = [
  ["#side:not(.collapsed)", 3], ["#stats:not([hidden])", 3], [".crop3d", 3], ["dialog[open]", 3],
  ["#menu:not([hidden])", 2], ["#dl-menu:not([hidden])", 2], ["#busy.on .busy-card", 1],
  ["#hazbar .hz-bg", 1], ["#hz-dot", 1], ["#rail", 1], ["#datebar", 1], ["#date-fold", 1], ["#notice:not([hidden])", 1], ["#touch-draw:not([hidden])", 1],
  [".leaflet-control-attribution", 0.5], ["#coords", 0.3],
];
// windows that get a word of their own when they open
const WINDOWS = [["dialog[open].crop-weather", "weather"], [".crop3d", "3d"], [".crop-app .ix-menu", "layers"], ["dialog[open]", "dialog"]];

const MASCOT = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path class="hp-stem" d="M32 21V12"/>
  <path class="hp-leaf hp-leaf-l" d="M31 14C26 5 16 5 13 9c4 6 12 8 18 5z"/>
  <path class="hp-leaf hp-leaf-r" d="M33 13c5-9 16-10 19-5-4 7-13 9-19 5z"/>
  <circle class="hp-body" cx="32" cy="39" r="19"/>
  <ellipse class="hp-eye" cx="25.5" cy="37" rx="2.6" ry="3.4"/>
  <ellipse class="hp-eye" cx="38.5" cy="37" rx="2.6" ry="3.4"/>
  <circle class="hp-cheek" cx="21" cy="43.5" r="2.8"/><circle class="hp-cheek" cx="43" cy="43.5" r="2.8"/>
  <path class="hp-mouth" d="M28.5 44.5q3.5 3.6 7 0"/>
</svg>`;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};

/** Key of what the screen shows: a new key is a new tip. Loading steps are left out, so a field gives one tip, not three. */
export function screenKey(c) {
  if (!c) return "";
  return [c.view, c.field?.name, c.tab, c.layer, c.ix?.id, c.stats ? "s" : c.noClear ? "n" : "-", c.delta == null ? "" : Math.sign(Math.round(c.delta * 50)),
    c.wet ? (c.wet.reason ?? "w") : "", c.change ? "c" : "", c.draw?.mode, c.draw?.snapped ? 1 : 0, (c.fields ?? []).length, (c.fields ?? []).filter((f) => f.trend === "down").length, c.day].join("|");
}

export function createHelper({ getLang, getContext = () => null, focusRect = () => null, map = null }) {
  const W = () => WORDS[getLang()] ?? WORDS.mn;
  const st = { shown: false, mode: "min", pos: null, unread: false, log: [], key: "", tipTimer: 0, keyTimer: 0, windows: new Set(), auto: store.get("hw.helper.auto") !== "0", placed: false };

  const ava = el("button", { type: "button", class: "hp-ava" });
  ava.innerHTML = MASCOT;
  const dot = el("span", { class: "hp-dot", "aria-hidden": "true" });
  ava.append(dot);
  const tip = el("div", { class: "hp-tip", role: "status" });
  const log = el("div", { class: "hp-log", "aria-live": "polite" });
  const chips = el("div", { class: "hp-chips" });
  const input = el("input", { class: "field hp-in", type: "text", autocomplete: "off", maxlength: "200" });
  const sendBtn = el("button", { type: "submit", class: "hp-send" }, "➤");
  const form = el("form", { class: "hp-ask", onsubmit: (e) => { e.preventDefault(); ask(input.value); } }, input, sendBtn);
  const autoBox = el("input", { type: "checkbox", checked: st.auto, onchange: (e) => { st.auto = e.target.checked; store.set("hw.helper.auto", st.auto ? "1" : "0"); } });
  const head = el("header", { class: "hp-head" });
  const card = el("section", { class: "hp-card" }, head, log, chips, form, el("label", { class: "hp-auto" }, autoBox, el("span")));
  const root = el("div", { class: "hp", hidden: true }, card, tip, ava);
  document.body.append(root);

  ava.addEventListener("click", () => { if (st.justDragged) return; setMode(st.mode === "open" ? "min" : "open"); });

  /* ------------------------------------------------------------ dragging by hand */
  // The sprout and the top of the chat can be dragged. Where the farmer puts it, it stays ("pinned"): it moves by
  // itself again only when a new window opens over the screen.
  let drag = null;
  function dragStart(e) {
    if (e.button !== 0 || !st.pos) return;
    if (e.target.closest("button:not(.hp-ava), input, a, label")) return; // the buttons inside keep their own click
    drag = { sx: e.clientX, sy: e.clientY, x0: st.pos.x, y0: st.pos.y, moved: false, el: e.currentTarget, id: e.pointerId };
  }
  function dragMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 5) return; // a tap, not a drag
      drag.moved = true;
      try { drag.el.setPointerCapture(drag.id); } catch { /* the pointer is gone */ }
      root.classList.add("still", "dragging");
      clearTimeout(st.tipTimer);
    }
    const r = root.getBoundingClientRect();
    const x = Math.min(Math.max(4, drag.x0 + dx), window.innerWidth - r.width - 4);
    const y = Math.min(Math.max(4, drag.y0 + dy), window.innerHeight - r.height - 4);
    setAt(x, y, false);
    st.pos = { x, y }; st.br = { x: x + r.width, y: y + r.height }; st.size = { w: Math.ceil(r.width), h: Math.ceil(r.height) };
    e.preventDefault();
  }
  function dragEnd(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      st.pinned = true;
      st.justDragged = true; setTimeout(() => { st.justDragged = false; }, 0); // the click that ends a drag does not open or fold
      root.classList.remove("still", "dragging");
    }
    drag = null;
  }
  for (const n of [ava, head]) n.addEventListener("pointerdown", dragStart);
  window.addEventListener("pointermove", dragMove, { passive: false });
  window.addEventListener("pointerup", dragEnd);
  window.addEventListener("pointercancel", dragEnd);
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && st.mode !== "min") { e.stopPropagation(); setMode("min"); } });

  /* ------------------------------------------------------------ what it says */
  function bubble(m, who = "bot") {
    if (!m) return null;
    return el("div", { class: `hp-msg ${who} ${m.tone ?? ""}` },
      m.title ? el("b", { text: m.title }) : null, ...(m.lines ?? []).map((l) => el("p", { text: l })));
  }
  function renderLog() {
    log.replaceChildren(...st.log.map((x) => bubble(x.m, x.who)));
    log.scrollTop = log.scrollHeight;
  }
  function renderChips() {
    chips.replaceChildren(...chipsFor(getContext(), getLang()).map((q) => el("button", { type: "button", class: "hp-chip", text: q, onclick: () => ask(q) })));
  }
  function renderChrome() {
    const w = W();
    head.replaceChildren(el("div", {}, el("b", { text: w.name }), el("small", { text: w.sub })),
      el("button", { type: "button", class: "hp-x", title: w.min, "aria-label": w.min, text: "–", onclick: () => setMode("min") }));
    input.placeholder = w.ask;
    sendBtn.setAttribute("aria-label", w.send);
    card.querySelector(".hp-auto span").textContent = w.auto;
    ava.title = w.open; ava.setAttribute("aria-label", w.open);
    root.setAttribute("aria-label", w.name);
  }
  function push(m, who = "bot") {
    if (!m) return;
    const last = st.log[st.log.length - 1];
    if (who === "bot" && last?.who === "bot" && JSON.stringify(last.m) === JSON.stringify(m)) return false; // said just now
    st.log.push({ m, who });
    if (st.log.length > 40) st.log.splice(0, st.log.length - 40);
    if (st.mode === "open") renderLog();
    return true;
  }
  /** A tip of its own accord: in the chat when it is open, else a bubble that folds back after a while. */
  function offer(m, { force = false } = {}) {
    if (!m || !push(m)) return;
    if (st.mode === "open") return;
    if (st.quiet || (!st.auto && !force)) { st.unread = true; dot.hidden = false; return; }
    showTip(m);
  }
  function showTip(m) {
    const w = W();
    tip.replaceChildren(
      el("button", { type: "button", class: "hp-tip-x", "aria-label": w.close, text: "×", onclick: () => setMode("min") }),
      bubble({ ...m, lines: m.lines.slice(0, 2) }),
      el("button", { type: "button", class: "linkish", text: w.more, onclick: () => setMode("open") }));
    setMode("tip");
    clearTimeout(st.tipTimer);
    st.tipTimer = setTimeout(() => { if (st.mode === "tip" && !root.matches(":hover, :focus-within")) { setMode("min"); st.unread = true; dot.hidden = false; } }, 14000);
  }
  function ask(q) {
    q = String(q ?? "").trim();
    if (!q) return;
    input.value = "";
    push({ lines: [q] }, "me");
    push(answer(q, getContext(), getLang()));
    if (st.mode !== "open") setMode("open"); else renderLog();
    renderChips();
  }

  function setMode(mode) {
    if (mode !== st.mode) root.classList.remove("narrow");
    st.mode = mode;
    root.dataset.mode = mode;
    if (mode !== "tip") clearTimeout(st.tipTimer);
    if (mode === "open") { st.unread = false; renderLog(); renderChips(); }
    dot.hidden = !st.unread || mode === "open";
    ava.setAttribute("aria-expanded", String(mode === "open"));
    queueMicrotask(place);
  }

  /* ------------------------------------------------------------ where it sits */
  const pad = 6;
  function obstacles() {
    const out = [];
    for (const [sel, weight] of OBSTACLES) for (const n of document.querySelectorAll(sel)) {
      if (root.contains(n)) continue;
      const r = n.getBoundingClientRect();
      if (r.width * r.height < 1 || (n.checkVisibility && !n.checkVisibility())) continue;
      out.push({ x: r.left - pad, y: r.top - pad, w: r.width + 2 * pad, h: r.height + 2 * pad, weight });
    }
    const f = focusRect(); // the field's results on the map
    if (f) {
      const vw = window.innerWidth, vh = window.innerHeight;
      const x = Math.max(0, f.x), y = Math.max(0, f.y), w = Math.min(vw, f.x + f.w) - x, h = Math.min(vh, f.y + f.h) - y;
      if (w > 0 && h > 0) out.push({ x: x - pad, y: y - pad, w: w + 2 * pad, h: h + 2 * pad, weight: w * h > 0.55 * vw * vh ? 1 : 3 });
    }
    return out;
  }
  /** The modal window on top, if any: the rest of the page is inert while it is open. */
  function topModal() {
    const open = [...document.querySelectorAll("dialog[open]")];
    let modal = null;
    for (const d of open) { try { if (d.matches(":modal")) modal = d; } catch { modal = d; } }
    return modal;
  }
  function home() {
    const modal = topModal(), parent = modal ?? document.body;
    if (root.parentElement === parent) return false;
    parent.append(root);
    log.scrollTop = log.scrollHeight; // a move to another parent loses the scroll
    if (modal) modal.addEventListener("close", () => { if (!topModal()) { document.body.append(root); schedule(); } }, { once: true });
    return true;
  }
  /** The containing block of a fixed box inside a window with a filter or transform is the window, not the screen. */
  function origin() {
    const p = root.parentElement;
    if (!p || p === document.body) return { x: 0, y: 0 };
    const cs = getComputedStyle(p);
    const own = cs.transform !== "none" || cs.filter !== "none" || (cs.backdropFilter && cs.backdropFilter !== "none") || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== "none");
    if (!own) return { x: 0, y: 0 };
    const r = p.getBoundingClientRect();
    return { x: r.left + p.clientLeft, y: r.top + p.clientTop };
  }

  const setAt = (x, y, still) => {
    const o = origin();
    if (still) root.classList.add("still");
    root.style.transform = `translate(${Math.round(x - o.x)}px, ${Math.round(y - o.y)}px)`;
    if (still) { void root.offsetWidth; root.classList.remove("still"); } // applied without a slide; later moves glide
  };
  /** Finds the spot and slides there. The sprout is the anchor: when the bubble or the chat opens or folds, the box
   * grows from the sprout's own corner, so the sprout itself does not jump. */
  function place() {
    if (!st.shown) return;
    if (home() && st.pos) { setAt(st.pos.x, st.pos.y, false); void root.offsetWidth; } // in its new parent, first where it was
    const view = { w: window.innerWidth, h: window.innerHeight };
    const rect = root.getBoundingClientRect();
    const size = { w: Math.ceil(rect.width), h: Math.ceil(rect.height) };
    if (!size.w || !size.h) return;
    const anchored = st.br ? { x: st.br.x - size.w, y: st.br.y - size.h } : null;
    if (anchored && st.size && (st.size.w !== size.w || st.size.h !== size.h)) {
      const ax = Math.min(Math.max(12, anchored.x), view.w - size.w - 12), ay = Math.min(Math.max(12, anchored.y), view.h - size.h - 12);
      setAt(ax, ay, true); st.pos = { x: ax, y: ay };
    }
    st.size = size;
    if (st.pinned) { // where the farmer put it: only kept on screen
      const px = Math.min(Math.max(4, st.pos?.x ?? 12), view.w - size.w - 4), py = Math.min(Math.max(4, st.pos?.y ?? 12), view.h - size.h - 4);
      if (!st.pos || px !== st.pos.x || py !== st.pos.y) setAt(px, py, false);
      st.pos = { x: px, y: py }; st.br = { x: px + size.w, y: py + size.h }; st.placed = true;
      return;
    }
    const sizes = st.mode === "tip" ? [size, { w: 64, h: 64 }] : [size];
    const fit = fitFirst({ view, sizes, obstacles: obstacles(), from: st.placed ? st.pos : null });
    if (st.mode === "tip" && fit.index > 0) {
      if (!root.classList.contains("narrow")) { root.classList.add("narrow"); place(); return; } // a narrower bubble may fit beside a window
      st.unread = true; setMode("min"); return; // no room for the bubble without covering a result: fold to the sprout
    }
    const { x, y } = fit.spot;
    const moved = !st.pos || Math.abs(st.pos.x - x) > 2 || Math.abs(st.pos.y - y) > 2;
    st.pos = { x, y };
    st.br = { x: x + size.w, y: y + size.h };
    if (!st.placed) { setAt(x, y, true); st.placed = true; return; }
    if (!moved) return;
    setAt(x, y, false);
    root.classList.remove("hop"); void root.offsetWidth; root.classList.add("hop");
  }

  // anything that opens, closes or moves may cover it: look again, at most every 120 ms
  let pending = 0;
  function schedule() { if (st.shown && !pending) pending = setTimeout(() => { pending = 0; checkWindows(); place(); }, 120); }
  const mo = new MutationObserver(schedule);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
  window.addEventListener("resize", schedule);
  map?.on("moveend zoomend", schedule);

  /** A window that was not open before: say what it is for. */
  function checkWindows() {
    const now = new Set();
    for (const [sel, kind] of WINDOWS) if (document.querySelector(sel) && !(kind === "dialog" && now.size)) now.add(kind);
    for (const k of now) if (!st.windows.has(k)) {
      if (k !== "layers") st.pinned = false; // a new window: step aside from it even if the farmer put the helper there
      offer(windowTip(k, getContext(), getLang()), { force: k !== "dialog" });
    }
    st.windows = now;
    if (st.held && !covering()) { st.held = false; screenTip(); } // the window closed: now the tip about the screen under it
  }
  const covering = () => [...st.windows].some((k) => k !== "layers");
  /** The tip of the screen: the result, not "loading…"; held back while a window covers the screen. */
  function screenTip() {
    if (!st.shown) return;
    if (covering()) { st.held = true; return; }
    const m = tipFor(getContext(), getLang());
    if (m.tone !== "loading") offer(m);
  }

  return {
    show() {
      if (st.shown) return;
      st.shown = true;
      root.hidden = false;
      renderChrome();
      st.placed = false; st.br = null; st.size = null; st.pos = null;
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "open"] });
      ro?.observe(root);
      const side = document.getElementById("side");
      if (side) ro?.observe(side);
      st.windows = new Set();
      setMode("min");
      st.key = "";
      this.update(getContext());
    },
    hide() {
      if (!st.shown) return;
      st.shown = false;
      clearTimeout(st.tipTimer); clearTimeout(st.keyTimer); clearTimeout(pending); pending = 0;
      mo.disconnect(); ro?.disconnect();
      if (root.parentElement !== document.body) document.body.append(root);
      root.hidden = true;
    },
    /** The crop panel drew itself again: a new screen gets a new tip, once the loading has settled. */
    update(ctx) {
      if (!st.shown) return;
      renderChrome();
      if (st.mode === "open") renderChips();
      const key = screenKey(ctx);
      if (key === st.key) return;
      st.key = key;
      clearTimeout(st.keyTimer);
      st.keyTimer = setTimeout(screenTip, 900);
    },
    /** Quiet: no bubble of its own accord, only the dot (a field being drawn on a phone needs all the map). A bubble
     * already out folds back to the sprout; a tap on the sprout still opens the chat. */
    quiet(on) {
      st.quiet = Boolean(on);
      if (st.quiet && st.mode === "tip") { st.unread = true; setMode("min"); }
    },
    /** What to do now, asked from outside (a button). */
    advise() { push(adviceFor(getContext(), getLang())); setMode("open"); },
    el: root,
  };
}
