/**
 * Onderdelen die de V11-renovatiepagina's en de V11-woningscan delen: cijfers, scrollverhaal, voettekst,
 * de overgang vanaf het keuzescherm en de scrollbewegingen (zwevend menu, late kleurovergang, oprollende voettekst).
 */
import { COMPANY } from "../../lib/constants";
import { html } from "../shared";
import { V11Element, arrow, brandBall, cap, handoff, label, normalPath, paths, reduced, two } from "./core";
import { pic } from "./data";

/** Beeld onder de vouw: laadt uitgesteld. */
export const photo = (key: string, alt = "", cls = "") => html`<img class=${cls} src=${pic(key)} alt=${alt} draggable="false" loading="lazy" decoding="async" />`;
/** Het eerste zichtbare beeld van een pagina laadt meteen. */
export const firstPhoto = (key: string, alt = "") => html`<img src=${pic(key)} alt=${alt} draggable="false" fetchpriority="high" decoding="async" />`;
export const action = (id: string, title: unknown, cls = "thin") => html`<button class=${cls} data-to=${id}>${title}</button>`;
export const rows = (items: readonly (readonly [string, string])[], first = false) =>
  items.map(([question, text], i) => html`<details ?open=${!i && first}><summary>${question}</summary><p>${text}</p></details>`);

export const facts = () => html`<div class="facts" id="ervaring" role="region" aria-label="DIMAC in cijfers">
 <div><strong><small>Sinds</small> 2003</strong><span>renoveren we eigen panden</span></div>
 <div><strong><small>Sinds</small> 2013</strong><span>renoveren we voor klanten</span></div>
 <div><strong aria-label="Meer dan 100" data-total>+100</strong><span>renovaties uitgevoerd</span></div>
 <div><strong>${COMPANY.city}</strong><span>Onze uitvalsbasis voor Limburg en Vlaams-Brabant</span></div></div>`;

const renovationSteps: [string, string][] = [
  ["Kennismaking", "We luisteren naar uw plannen en bespreken welke ruimtes of werken u wilt aanpakken."],
  ["Vrijblijvend plaatsbezoek", "We bekijken de woning, bespreken uw budget en geven meteen een eerste technisch advies."],
  ["Gratis offerte", "We zetten de afgesproken werken en hun kosten op een rij. Zo ziet u wat inbegrepen is en wat u zelf voorziet."],
  ["Voorbereiding", "We stemmen de materialen en de planning af. U kiest zelf uw leverancier. Hebt u nog niemand op het oog? We kunnen u enkele betrouwbare partijen aanraden. Ontwerp en 3D-beelden zijn op aanvraag tegen meerprijs."],
  ["Uitvoering", "Wij coördineren de vakmensen, volgen het werk op en bespreken de voortgang persoonlijk met u."],
  ["Oplevering en nazorg", "We overlopen het resultaat samen en spreken af hoe we eventuele resterende punten aanpakken. Ook nadien blijven we bereikbaar."],
];
const scanSteps: [string, string][] = [
  ["Uw vragen", "Wat wilt u weten vóór u koopt of renoveert? Verzamel de plannen, het EPC en beschikbare verslagen. We bespreken waar u vooral op wilt letten."],
  ["De rondgang", "We bekijken de zichtbare delen van de woning, binnen en buiten. We wijzen de aandachtspunten aan en bespreken wat verder onderzoek vraagt."],
  ["Het rapport", "U ontvangt een digitaal overzicht van onze vaststellingen en de prioriteiten voor uw renovatie. Bij Woningscan Plus krijgt u ook fotodocumentatie."],
];

/** Scrollverhaal: het beeld links volgt het hoofdstuk dat rechts in beeld komt. */
export function story(scan: boolean, cta: unknown) {
  const list = scan ? scanSteps : renovationSteps;
  const images = scan ? ["schaffen-gevel", "schulen-woonruimte", "schulen-keuken-2"] : ["living", "schaffen-gevel", "6", "7", "8", "reno"];
  return html`<section class="wrap story10 sand" id="aanpak">
 <div>${label(scan ? "De Woningscan ter plaatse" : "Onze aanpak")}<h2>${scan ? html`Van plaatsbezoek <em>tot rapport.</em>` : html`Zo verloopt <em>uw renovatie.</em>`}</h2></div>
 <div class="storyGrid"><div class="still10"><div class="storyImages">${images.map((key, i) => photo(key, "", i === 0 ? "here10" : ""))}
 <span><b>01</b> / ${two(list.length)}</span></div></div>
 <div class="storyRows">${list.map(([name, text], i) => html`<div class="chapter10${i === 0 ? " now10" : ""}"><span>${two(i + 1)}</span><div><h3>${name}</h3><p>${text}</p></div></div>`)}
 <div class="ctas">${cta}</div></div>
 </div></section>`;
}

/** Voettekst van het ontwerp; de wettelijke links en de projecten blijven bereikbaar op deze host. */
export function footer(navigation: unknown) {
  return html`<footer><div><div class="footlogo">${brandBall("DIMAC – terug naar keuze")}</div><p>Vastgoed ontwikkelen. Expertise delen. Waarde creëren.</p></div>
  <div><a href=${paths.renovations}>Renovaties</a>${navigation}<a href=${paths.projects}>Projecten</a><a href=${paths.contact}>Contact</a></div>
  <div><strong>${COMPANY.legalName}</strong><p>${COMPANY.street}<br>${COMPANY.postalCode} ${COMPANY.city}</p><a href=${COMPANY.phoneHref}>${COMPANY.phone}</a><a href="mailto:${COMPANY.email}">${COMPANY.email}</a></div>
  <div class="footbase"><span>© DIMAC · ${COMPANY.vatNumber}</span><a href=${paths.privacy}>Privacy</a><a href=${paths.terms}>Algemene voorwaarden</a><a href=${paths.cookies}>Cookies</a><a href=${paths.home}>Terug naar keuze</a></div></footer>`;
}

/** Het gekozen beeld van het keuzescherm vloeit uit over de nieuwe pagina (".docking" in het ontwerp). */
export function dockFromChoice(el: V11Element, side: "reno" | "scan", signal: AbortSignal) {
  const choice = handoff.choice;
  handoff.choice = undefined;
  if (!choice || choice.side !== side || reduced.matches || performance.now() - choice.when > 5000) return;
  const body = el.page;
  const gate = document.createElement("div");
  gate.id = "keuze";
  gate.inert = true;
  const half = document.createElement("div");
  half.className = `half ${side} active`;
  const scene = document.createElement("div");
  scene.className = "scene";
  const image = new Image();
  image.src = pic(side);
  image.alt = "";
  scene.append(image);
  half.append(scene);
  gate.append(half);
  body.prepend(gate);
  body.classList.add("docking");
  el.lockScroll("docking", true);
  const end = () => {
    clearTimeout(timer);
    gate.remove();
    body.classList.remove("docking");
    el.lockScroll("docking", false);
  };
  const timer = window.setTimeout(end, 660);
  signal.addEventListener("abort", end, { once: true });
}

/** Cijfers bouwen op zodra ze in beeld komen: tussenlijn, kop en toelichting, in die volgorde. */
function prepareFigures(strip: HTMLElement | null, signal: AbortSignal) {
  if (!strip || reduced.matches) return () => {};
  const waiting = new Set<Element>(strip.children);
  const total = strip.querySelector<HTMLElement>("[data-total]");
  let tick = 0;
  const complete = () => {
    cancelAnimationFrame(tick);
    waiting.clear();
    strip.classList.remove("stage11");
    if (total) total.textContent = "+100";
  };
  const count = (delay: number) => {
    if (!total) return;
    const starts = performance.now() + delay + 35;
    let previous = -1;
    const frame = (now: number) => {
      const progress = cap((now - starts) / 900);
      const value = Math.floor(100 * (1 - (1 - progress) ** 3));
      if (value !== previous) total.textContent = `+${value}`;
      previous = value;
      if (progress < 1) tick = requestAnimationFrame(frame);
    };
    total.textContent = "+0";
    tick = requestAnimationFrame(frame);
  };
  signal.addEventListener("abort", () => cancelAnimationFrame(tick), { once: true });
  reduced.addEventListener("change", complete, { once: true, signal });
  strip.classList.add("stage11");
  return (viewport: number) => {
    if (!waiting.size || window.scrollY <= 0) return;
    const bounds = strip.getBoundingClientRect();
    if (bounds.top >= viewport || bounds.bottom <= 0) return;
    const arriving: HTMLElement[] = [];
    for (const item of waiting) {
      const rect = item.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top + Math.min(24, rect.height * .25) < viewport) arriving.push(item as HTMLElement);
    }
    arriving.forEach((item, i) => {
      waiting.delete(item);
      const delay = 110 * i;
      item.style.setProperty("--lag11", `${delay}ms`);
      item.classList.add("arrived11");
      if (total && item.contains(total)) count(delay);
    });
  };
}

/** Klikken binnen de pagina: sprongen naar een onderdeel, een link naar de pagina zelf, en het beeld dat meevliegt. */
export function wirePage(el: V11Element, signal: AbortSignal, beforeClick: (event: Event, inNav: boolean, hit: Element | null) => void = () => {}) {
  const frame = el.frame;
  frame.addEventListener("click", (event) => {
    handoff.flight = undefined;
    if (event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || reduced.matches) return;
    const a = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
    if (!a || a.origin !== location.origin || normalPath(a.pathname) === normalPath(location.pathname)) return;
    const path = normalPath(a.pathname);
    if (path !== paths.scan && path !== paths.renovations && !path.startsWith(`${paths.renovations}/`)) return;
    let img = a.querySelector("img");
    const band = a.closest(".bridge,.scanExit");
    if (!img && band) img = band.querySelector("img");
    if (a.matches(".serviceLine") && innerWidth > 760) img = el.find<HTMLImageElement>("#servicePicture img");
    if (!img && a.closest("#mega")) img = el.find<HTMLImageElement>("#preview img");
    if (!img) return;
    const rect = img.getBoundingClientRect();
    if (rect.width > 0 && rect.bottom > 0 && rect.top < innerHeight) handoff.flight = { rect, src: img.currentSrc || img.src, path, when: performance.now() };
  }, { capture: true, signal });
  frame.addEventListener("click", (event) => {
    const target = event.target as Element;
    const jump = target.closest<HTMLElement>("[data-to]"), a = target.closest<HTMLAnchorElement>("a[href]");
    beforeClick(event, Boolean(target.closest("#rnav")), jump ?? a);
    if (jump?.dataset.to) el.jumpTo(jump.dataset.to);
    if (a && a.origin === location.origin && normalPath(a.pathname) === normalPath(location.pathname) && !a.hash && !a.search && !a.target) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
    }
  }, { signal });
}

/** Scrollbewegingen van het ontwerp (run10). Alles stopt wanneer de pagina verlaten wordt. */
export function runMotion(el: V11Element, scan: boolean, signal: AbortSignal) {
  const head = el.need("header"), detail = el.need("#detail"), end = el.need("#detail footer");
  const h2s = el.all("#detail h2"), chapters = el.all(".chapter10"), images = el.all(".storyImages img");
  const mark = el.find(".storyImages b"), transition = el.find(".bridge") ?? el.find(".scanExit"), modelArea = el.find(".model10");
  let raf = 0, active = 0;
  const revealFigures = prepareFigures(el.find(".facts"), signal);
  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const target = entry.target as HTMLElement;
      watch.unobserve(target);
      if (reduced.matches) continue;
      if (target === modelArea) {
        target.animate?.([{ opacity: 0, transform: "scale(.96) translateY(15px)" }, { opacity: 1, transform: "none" }], { duration: 820, easing: "ease-out" });
      } else {
        target.animate?.([{ opacity: 0, clipPath: "inset(-10% -10% 110% -10%)", transform: "translateY(24px)" }, { opacity: 1, clipPath: "inset(-10% -10% -24% -10%)", transform: "translateY(0)" }], { duration: 730, easing: "cubic-bezier(.24,.7,.21,1)" });
      }
    }
  }, { rootMargin: "0px 0px -7% 0px", threshold: .08 });
  [...h2s, modelArea].forEach((item) => { if (item) watch.observe(item); });
  const mouse = matchMedia("(hover:hover) and (pointer:fine)");
  el.all(".rpage .cta").forEach((cta) => {
    cta.addEventListener("pointermove", (event) => {
      if (reduced.matches || !mouse.matches || event.pointerType !== "mouse") return;
      const b = cta.getBoundingClientRect();
      cta.style.translate = `${Math.max(-6, Math.min(6, (event.clientX - b.x - b.width / 2) * .063))}px ${(event.clientY - b.y - b.height / 2) * .145}px`;
    }, { signal });
    for (const type of ["pointerleave", "blur", "pointerdown"]) cta.addEventListener(type, () => { cta.style.translate = ""; }, { signal });
  });
  const fadeNodes = el.all(".scanExit>img");
  const update = () => {
    raf = 0;
    const vh = innerHeight, small = innerWidth <= 760, box = end.getBoundingClientRect();
    const current = chapters.map((chapter) => chapter.getBoundingClientRect());
    const still = reduced.matches;
    const focus = vh * (small ? .59 : .5);
    let pick = 0;
    current.forEach((rect, i) => { if (rect.top <= focus) pick = i; });
    if (active !== pick) {
      active = pick;
      images.forEach((image, i) => image.classList.toggle("here10", i === pick));
      chapters.forEach((chapter, i) => chapter.classList.toggle("now10", i === pick));
      if (mark) mark.textContent = two(pick + 1);
    }
    revealFigures(vh);
    head.classList.toggle("floats10", window.scrollY > 65);
    if (transition) {
      const r = transition.getBoundingClientRect();
      const reveal = still ? 1 : cap((vh - r.top - vh * .07) / Math.min(vh * .7, r.height * .84));
      transition.style.setProperty("--tone10", reveal.toFixed(3));
      transition.classList.toggle("on10", reveal > .49);
      fadeNodes.forEach((node) => { node.style.clipPath = reveal === 1 ? "" : `inset(0 ${(1 - reveal) * 9}% round ${(1 - reveal) * 70}px)`; });
    }
    const hidden = still ? 0 : 1 - cap((vh - box.top) / Math.min(box.height, vh * .7));
    end.style.setProperty("--roll10", `${(hidden * Math.min(125, box.height * .38)).toFixed(2)}px`);
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener("scroll", schedule, { passive: true, signal });
  window.addEventListener("resize", schedule, { passive: true, signal });
  reduced.addEventListener("change", schedule, { signal });
  const resize = new ResizeObserver(schedule);
  resize.observe(detail);
  signal.addEventListener("abort", () => {
    head.classList.remove("floats10"); watch.disconnect(); resize.disconnect(); cancelAnimationFrame(raf);
  }, { once: true });
  update();

  // Het aangeklikte beeld vliegt naar zijn plaats op de nieuwe pagina.
  const first = handoff.flight;
  handoff.flight = undefined;
  const dest = el.find(scan ? ".orbit10" : ".leadphoto");
  if (first && dest && !reduced.matches && normalPath(location.pathname) === first.path && performance.now() - first.when < 1600) {
    const b = dest.getBoundingClientRect();
    if (b.top < innerHeight && b.width > 0) {
      const ghost = new Image();
      ghost.className = "flight10"; ghost.src = first.src; ghost.alt = "";
      Object.assign(ghost.style, { width: `${b.width}px`, height: `${b.height}px`, left: `${b.left}px`, top: `${b.top}px` });
      el.page.append(ghost);
      const a = first.rect;
      const fx = ghost.animate([
        { transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, borderRadius: "16px", opacity: 1 },
        { transform: "none", opacity: 1, borderRadius: scan ? "60px" : "0px", offset: .73 },
        { transform: "none", opacity: 0 },
      ], { duration: 735, easing: "cubic-bezier(.22,.74,.18,1)" });
      fx.onfinish = fx.oncancel = () => ghost.remove();
      signal.addEventListener("abort", () => { fx.cancel(); ghost.remove(); }, { once: true });
    }
  }
}

export { arrow };
