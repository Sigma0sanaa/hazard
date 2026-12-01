/* "Sign-in required" notice. Some parts of the site may later be open to authorised users only; until sign-in exists, these
 * parts show the notice first and carry on after "Understood". Which parts ask is set by AUTH_GATE in config.js: an empty list
 * removes the notice from the site without touching anything else. */
import { AUTH_GATE } from "./config.js";
import { el } from "./dom.js";

/** Whether the part `key` shows the notice. */
export const gated = (key, list = AUTH_GATE) => Array.isArray(list) && list.includes(key);

/** Shows the notice for the part `key` in the dialog `dlg`, then runs `next` after "Understood". Escape or ✕ close it and
 * do nothing more. A part that is not listed runs `next` at once. */
export function requireAuth(dlg, key, next, { t, list = AUTH_GATE } = {}) {
  if (!gated(key, list) || !dlg) { next(); return; }
  let go = false;
  const ok = el("button", { class: "btn primary gate-ok", type: "button", text: t("gate_ok"), onclick: () => { go = true; dlg.close(); } });
  dlg.replaceChildren(
    el("button", { class: "dlg-x", type: "button", "aria-label": t("close"), text: "✕", onclick: () => dlg.close() }),
    el("h2", { id: "gate-title", text: t("gate_title") }),
    el("p", { class: "lead", text: t("gate_text") }),
    el("div", { class: "gate-act" }, ok));
  dlg.setAttribute("aria-labelledby", "gate-title");
  dlg.addEventListener("close", () => { if (go) next(); }, { once: true });
  dlg.showModal();
  ok.focus();
}
