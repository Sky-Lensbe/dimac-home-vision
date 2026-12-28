/**
 * Bewegingen en klikgedrag van de V11-pagina's (run10 in het ontwerp): zwevend menu, cijfers die opbouwen,
 * het scrollverhaal, de late kleurovergang, de oprollende voettekst en het beeld dat meevliegt naar een volgende pagina.
 * Deze module laadt na het eerste beeld, zodat het eerste JavaScript van een pagina licht blijft.
 */
import { V11Element, cap, handoff, normalPath, paths, reduced, two } from "./core";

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
