/* Installing the site as an app on a phone or a laptop (sw.js, manifest.webmanifest, icons/).
 * Chrome, Edge, Samsung Internet and other Chromium browsers on Android, Windows, macOS and Linux offer their own install
 * prompt: the button in the menu opens it. Safari has no prompt, so the button explains the two taps instead (iPhone,
 * iPad: Share, then Add to Home Screen; Mac: File, then Add to Dock). Once the app is installed, the button is gone. */
import { el } from "./dom.js";

let deferred = null; // the install prompt Chromium hands over, kept until the button is pressed
let installed = false;
let onChange = () => {};

/** How the site can be installed here: "prompt" (Chromium's own prompt), "ios", "mac" (Safari's menus), or null
 * (already installed, or a browser that cannot install, such as Firefox). Pure, so the tests can call it. */
export function installWay({ standalone = false, hasPrompt = false, ua = "", touch = 0 } = {}) {
  if (standalone) return null;
  if (hasPrompt) return "prompt";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1); // iPadOS reports itself as a Mac
  if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua) ? "ios-other" : "ios";
  if (/Macintosh/.test(ua) && /Version\/(\d+)/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) {
    return Number(ua.match(/Version\/(\d+)/)[1]) >= 17 ? "mac" : null; // Add to Dock came with Safari 17 (macOS Sonoma)
  }
  return null;
}

/** The scripts and styles this page has loaded (the worker keeps the app's own and ignores the rest). */
function loadedFiles() {
  const urls = (performance.getEntriesByType?.("resource") ?? []).filter((r) => /^(script|link|css|other)$/.test(r.initiatorType)).map((r) => r.name);
  return [...new Set([...urls, ...[...document.querySelectorAll("script[src], link[rel=stylesheet]")].map((n) => n.src || n.href)])];
}

/** Whether the page runs in the installed app's own window, which has no address bar and so no reload button of the
 * browser (standalone, fullscreen, window-controls-overlay; Safari's Home Screen app). "minimal-ui" keeps the browser's
 * back and reload buttons, so it does not count. `match` and `nav` are window.matchMedia and navigator (the tests pass
 * stand-ins). */
export function inAppWindow(match = globalThis.matchMedia, nav = globalThis.navigator) {
  if (nav?.standalone === true) return true;
  if (typeof match !== "function") return false;
  return ["standalone", "fullscreen", "window-controls-overlay"].some((m) => match(`(display-mode: ${m})`)?.matches);
}

/** Calls `changed` when the page moves into or out of the app's window (Chrome moves the tab into the app window when it
 * is installed from it). */
export function onAppWindowChange(changed) {
  for (const m of ["standalone", "fullscreen", "window-controls-overlay"]) window.matchMedia?.(`(display-mode: ${m})`)?.addEventListener?.("change", changed);
}

function isStandalone() {
  return installed || window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function way() {
  return installWay({ standalone: isStandalone(), hasPrompt: !!deferred, ua: navigator.userAgent, touch: navigator.maxTouchPoints || 0 });
}

/** Registers the service worker and listens for the install prompt. `changed` is called when the button should be drawn
 * again (the prompt arrived, or the app was installed). */
export function initInstall(changed) {
  onChange = changed || onChange;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; onChange(); });
  window.addEventListener("appinstalled", () => { installed = true; deferred = null; onChange(); });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    // after the page has loaded, so the map and its data come first on a slow connection
    const go = () => navigator.serviceWorker.register("sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.active?.postMessage({ type: "keep", urls: loadedFiles() }))
      .catch(() => { /* no app install, the site works as before */ });
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
  }
}

/** Fills `box` with the install button (or leaves it empty and hidden). `dlg` shows Safari's steps. */
export function renderInstall(box, { t, dlg }) {
  const w = way();
  box.hidden = !w;
  if (!w) { box.replaceChildren(); return; }
  const btn = el("button", { class: "btn install-btn", type: "button" }, el("img", { src: "icons/icon-192.png", alt: "", width: 22, height: 22 }), t("install"));
  btn.addEventListener("click", async () => {
    if (w === "prompt" && deferred) {
      const p = deferred;
      deferred = null; // a prompt can be shown only once
      await p.prompt();
      const choice = await p.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") installed = true;
      onChange();
      return;
    }
    const steps = { ios: t("install_ios"), "ios-other": t("install_ios_other"), mac: t("install_mac") }[w] ?? "";
    dlg.replaceChildren(
      el("button", { class: "dlg-x", type: "button", "aria-label": t("close"), text: "✕", onclick: () => dlg.close() }),
      el("h2", { id: "install-title" }, t("install")),
      el("div", { class: "install-how" }, el("img", { src: "icons/apple-touch-icon.png", alt: "", width: 60, height: 60 }), el("p", { class: "lead", text: steps })));
    dlg.setAttribute("aria-labelledby", "install-title");
    dlg.showModal();
  });
  box.replaceChildren(btn, el("small", { text: t("install_sub") }));
}
