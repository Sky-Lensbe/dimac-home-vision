/** Gedrag van de V11-renovatiepagina's: menu, dienstenlijst, projectenwiel, offerteformulier en scrollbewegingen. */
import { html } from "../shared";
import { V11Element, arrow, cross, icon, paths, renderInto, rise } from "./core";
import { categories, groupOf } from "./data";
import { runMotion, wirePage } from "./motion";
import { wireOffer } from "./offer-wire";
import { photo } from "./site";
import { setupGallery } from "./wheel-behaviour";
import type { Album } from "./wheel";

const menuIcon = icon("M2 7h20M2 16h20");

export function wireRenovation(el: V11Element, albums: Album[], cat: number, signal: AbortSignal) {
  wireHeader(el, cat, signal);
  const picture = el.find("#servicePicture");
  if (picture) el.all<HTMLAnchorElement>(".serviceLine").forEach((line) => {
    const swap = () => renderInto(photo(line.dataset.picture ?? ""), picture);
    line.addEventListener("mouseenter", swap, { signal });
    line.addEventListener("focus", swap, { signal });
  });
  setupGallery(el, albums, signal);
  wireOffer(el, signal);
  runMotion(el, false, signal);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("visible5"); observer.unobserve(entry.target); }
    }), { rootMargin: "100px" });
    el.all(".reveal5").forEach((section) => observer.observe(section));
    signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  }
}

/** Groot menu op brede schermen, lade op smalle schermen; beide sluiten bij Escape, een klik ernaast of focus elders. */
function wireHeader(el: V11Element, cat: number, signal: AbortSignal) {
  const nav = el.need("#rnav"), trigger = el.need("#renMenu"), mega = el.need("#mega"), burger = el.need("#burger"), drawer = el.need("#drawer");
  const preview = el.need("#preview"), subs = el.need("#subs");
  let closeMenu = 0;
  const open = () => !mega.hidden || !drawer.hidden;
  const hideMenu = () => {
    clearTimeout(closeMenu);
    el.lockScroll("drawer", false);
    mega.hidden = drawer.hidden = true;
    renderInto(menuIcon, burger);
    burger.setAttribute("aria-expanded", "false"); trigger.setAttribute("aria-expanded", "false");
  };
  const showImage = (key: string) => { if (preview.dataset.k === key) return; preview.dataset.k = key; renderInto(photo(key), preview); };
  const setCat = (n: number) => {
    el.all(".cats a[data-g]").forEach((link, i) => link.classList.toggle("hot", n === i));
    renderInto(html`<a class="smallink" href=${paths.renovation(categories[n].slug)}>Overzicht ${arrow}</a>${groupOf(n).map((service) => html`<a class="megaLink" href=${paths.renovation(service.slug)} @focus=${() => showImage(service.image)} @mouseenter=${() => showImage(service.image)}>${service.title}${rise}</a>`)}`, subs);
    showImage(categories[n].image);
  };
  el.all(".cats a[data-g]").forEach((link, i) => {
    link.addEventListener("focus", () => setCat(i), { signal });
    link.addEventListener("mouseenter", () => setCat(i), { signal });
  });
  const show = () => {
    clearTimeout(closeMenu);
    if (!mega.hidden) return;
    setCat(cat < 0 ? 0 : cat);
    mega.hidden = false; trigger.setAttribute("aria-expanded", "true");
  };
  const delayedHide = () => { clearTimeout(closeMenu); closeMenu = window.setTimeout(hideMenu, 230); };
  trigger.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") show(); }, { signal });
  trigger.addEventListener("click", (event) => {
    const pointer = event as PointerEvent;
    if (!mega.hidden && (event.detail === 0 || pointer.pointerType === "touch")) { hideMenu(); return; }
    show();
    if (!event.detail) el.find<HTMLElement>("#mega a")?.focus();
  }, { signal });
  trigger.addEventListener("keydown", (event) => { if (event.key === "ArrowDown") { event.preventDefault(); show(); el.find<HTMLElement>("#mega a")?.focus(); } }, { signal });
  trigger.addEventListener("mouseleave", delayedHide, { signal });
  mega.addEventListener("mouseleave", delayedHide, { signal });
  mega.addEventListener("mouseenter", () => clearTimeout(closeMenu), { signal });
  burger.addEventListener("click", () => {
    if (!drawer.hidden) { hideMenu(); return; }
    drawer.hidden = false; renderInto(cross, burger); burger.setAttribute("aria-expanded", "true"); el.lockScroll("drawer", true);
  }, { signal });
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !open()) return;
    const button = drawer.hidden ? trigger : burger;
    hideMenu(); button.focus();
  }, { signal });
  el.frame.addEventListener("focusin", (event) => { if (!nav.contains(event.target as Node) && open()) hideMenu(); }, { signal });
  matchMedia("(max-width:980px)").addEventListener("change", hideMenu, { signal });
  signal.addEventListener("abort", () => clearTimeout(closeMenu), { once: true });
  wirePage(el, signal, (_event, inNav, hit) => { if ((!inNav || hit) && open()) hideMenu(); });
}
