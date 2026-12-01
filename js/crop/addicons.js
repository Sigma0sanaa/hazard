/* Outline icons of the three ways to add a field (js/crop/panel.js addSection), in the stroke of the hazard bar's icons. */
import { el } from "../dom.js";

const PATHS = {
  draw: '<path d="M4 20l1.2-4.6L15.8 4.8a1.9 1.9 0 0 1 2.7 0l.7.7a1.9 1.9 0 0 1 0 2.7L8.6 18.8z"/><path d="M14.2 6.4l3.4 3.4"/>',
  here: '<path d="M12 21s-6.5-6.1-6.5-11.1a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>',
  file: '<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4"/><path d="M12 11v6m0-6-2.5 2.5M12 11l2.5 2.5"/>',
};

export function addIcon(key) {
  const s = el("span", { class: "crop-way-ico", "aria-hidden": "true" });
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${PATHS[key]}</svg>`;
  return s;
}
