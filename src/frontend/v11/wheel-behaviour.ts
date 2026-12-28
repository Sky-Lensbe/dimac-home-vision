/** Gedrag van het projectenwiel en de fotoviewer; laadt na het eerste beeld. */
import { html } from "../shared";
import { V11Element, arrow, cap, cross, left, mod, reduced, renderInto, two } from "./core";
import type { Photo } from "./media";
import type { Album } from "./wheel";

/** Wiel, sleepgebaar, toetsen, late scrollmorphing van de beelden en de fotoviewer. */
export function setupGallery(el: V11Element, albums: Album[], signal: AbortSignal) {
  const viewer = el.need<HTMLDialogElement>("#viewer");
  const lead = el.find(".leadphoto"), leadImg = el.find(".leadphoto img");
  const morphNodes = el.all("#diensten .tile:first-child,#diensten figure img,#servicePicture,.bridge>img");
  const stage = el.find(".wheel");
  const frames = el.all<HTMLButtonElement>(".frame8"), dots = el.all<HTMLButtonElement>("[data-dot]"), N = frames.length;
  const on = <K extends keyof HTMLElementEventMap>(target: EventTarget, type: K | string, fn: (event: any) => void, options: AddEventListenerOptions = {}) =>
    target.addEventListener(type, fn, { ...options, signal });
  let width = 0, height = 0, distance = 1, small = false, entry = 1, exit = 0, position = 0, target = 0, active = -1, spin = 0, scrollFrame = 0, discard = false, lastWheel = -Infinity;
  let drag: { id: number; x: number; y: number; last: number; time: number; speed: number; moved: boolean; origin: number } | null = null;
  const nearest = (i: number, p: number) => mod(i - p + N / 2, N) - N / 2;

  // ----- fotoviewer -----
  let view: Photo[] = [], index = 0, currentAlbum = "";
  const movePic = (step: number) => openPic(index + step);
  function openPic(n: number) {
    index = mod(n, view.length);
    const p = view[index], part = p.part.split("-")[0], caption = part[0].toUpperCase() + part.slice(1);
    renderInto(html`<div class="lightbar"><div aria-live="polite" aria-atomic="true"><strong>${p.town}</strong><span>${caption} · ${index + 1} / ${view.length}</span></div><button class="circle" aria-label="Galerij sluiten" id="dismiss" @click=${() => viewer.close()}>${cross}</button></div>
  <div class="bigPhoto"><img src=${p.src} alt="${caption} in ${p.town}" draggable="false" loading="lazy" decoding="async" /></div><button id="prev" class="circle" aria-label="Vorige foto" @click=${() => movePic(-1)}>${left}</button><button class="circle" id="next" aria-label="Volgende foto" @click=${() => movePic(1)}>${arrow}</button>
  <div class="towns">${[{ town: "" }, ...albums].map((album) => html`<button class="${album.town ? "" : "all8"} ${album.town === currentAlbum ? "chosen" : ""}" aria-pressed=${String(album.town === currentAlbum)} @click=${() => showAlbum(album.town, null)}>${album.town || "Alle foto’s"}</button>`)}</div>`, viewer);
    // Hetzelfde beeldelement wordt hergebruikt; de overgang van het ontwerp start opnieuw bij elke foto.
    const big = viewer.querySelector<HTMLElement>(".bigPhoto img");
    if (big && !reduced.matches) big.animate?.([{ opacity: .55, transform: "scale(.985)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.72,.21,1)" });
    if (!viewer.open) { viewer.showModal(); el.lockScroll("viewer", true); }
  }
  function showAlbum(town: string, source: Element | null) {
    const album = albums.find((item) => item.town === town);
    currentAlbum = town;
    view = album ? album.list : albums.flatMap((item) => item.list);
    if (!view.length) return;
    const bounds = source?.getBoundingClientRect();
    openPic(0);
    if (album) sync(town);
    if (bounds && !reduced.matches && viewer.animate) {
      const pos = `inset(${[bounds.top, innerWidth - bounds.right, innerHeight - bounds.bottom, bounds.left].map((x) => `${Math.max(0, x)}px`).join(" ")} round 18px)`;
      viewer.animate([{ clipPath: pos }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 480, easing: "cubic-bezier(.22,.74,.18,1)" });
    }
  }
  on(viewer, "close", () => el.lockScroll("viewer", false));
  let touchStart: Touch | null = null;
  on(viewer, "touchstart", (event: TouchEvent) => { touchStart = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
  on(viewer, "touchend", (event: TouchEvent) => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX, dy = event.changedTouches[0].clientY - touchStart.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) movePic(dx > 0 ? -1 : 1);
    touchStart = null;
  });
  on(viewer, "touchcancel", () => { touchStart = null; });
  on(window, "keydown", (event: KeyboardEvent) => {
    if (viewer.open && (event.key === "ArrowRight" || event.key === "ArrowLeft")) { event.preventDefault(); movePic(event.key === "ArrowRight" ? 1 : -1); }
  });
  signal.addEventListener("abort", () => { if (viewer.open) viewer.close(); }, { once: true });

  // ----- wiel -----
  function size() {
    if (!stage || !N) return;
    width = frames[0].offsetWidth; height = stage.offsetHeight;
    small = matchMedia("(max-width:760px)").matches;
    distance = width * (small ? 1.015 : .992);
  }
  function selectSlide(i: number) {
    if (i === active) return;
    const keep = frames.includes(el.root.activeElement as HTMLButtonElement);
    active = i;
    frames.forEach((card, j) => {
      const main = j === i;
      card.tabIndex = main ? 0 : -1;
      card.setAttribute("aria-current", String(main));
      card.setAttribute("aria-label", `${main ? "Open project in " : "Toon project in "}${albums[j].town}, ${albums[j].list.length} foto’s`);
      dots[j].setAttribute("aria-current", String(main));
    });
    el.need(".counter8").textContent = two(i + 1);
    el.need("#status8").textContent = `${albums[i].town}, project ${i + 1} van ${N}`;
    if (keep) frames[i].focus({ preventScroll: true });
  }
  function draw() {
    const expand = 1 - entry;
    frames.forEach((card, j) => {
      const d = nearest(j, position), a = Math.abs(d), f = cap(a), side = f * f * (3 - 2 * f);
      const angle = d * (small ? 6.2 : 7.6) * entry;
      const x = d * distance * (.23 + .77 * entry);
      const y = height * ((small ? .093 : .12) * a * a * entry + expand * .085 * side + exit * .055 * side);
      const scale = 1 - side * .16 + expand * (small ? .08 : .18) * (1 - side) - .04 * exit;
      card.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px),${y.toFixed(2)}px,0) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      card.style.zIndex = String(100 - Math.round(a * 30));
      card.style.opacity = String(cap((1.85 - a) * 2.1) * (1 - side * expand * .76));
      card.style.setProperty("--focus8", String(cap(1 - 1.6 * a)));
      card.style.setProperty("--outside8", String(cap((a - .65) * 3.3) * entry));
      card.style.setProperty("--shade8", (.23 * side).toFixed(3));
      card.style.pointerEvents = a < 1.53 ? "auto" : "none";
      (card.lastElementChild as HTMLElement).style.textAlign = d < 0 ? "right" : "left";
    });
  }
  function go(p: number, instant = false) {
    cancelAnimationFrame(spin);
    target = Math.round(p);
    selectSlide(mod(target, N));
    const from = position, delta = target - from;
    if (reduced.matches || instant || Math.abs(delta) < .002) { position = target; draw(); return; }
    const start = performance.now(), duration = 330 + Math.min(290, Math.abs(delta) * 220);
    const step = (now: number) => {
      const t = cap((now - start) / duration);
      position = from + delta * (1 - Math.pow(1 - t, 3.55));
      draw();
      if (t < 1) spin = requestAnimationFrame(step);
    };
    spin = requestAnimationFrame(step);
  }
  function sync(town: string) {
    const i = albums.findIndex((album) => album.town === town);
    if (i >= 0 && N) go(position + nearest(i, position), true);
  }
  function cancelDrag() {
    if (!drag || !stage) return;
    if (stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
    drag = null; stage.classList.remove("drag8");
  }
  if (stage && N) {
    frames.forEach((card, i) => {
      on(card, "click", (event: MouseEvent) => {
        if (discard && event.detail > 0) { discard = false; return; }
        if (active === i) { go(target, true); showAlbum(albums[i].town, card); }
        else go(position + nearest(i, position));
      });
      on(dots[i], "click", () => go(position + nearest(i, position)));
    });
    el.all("[data-spin]").forEach((button) => on(button, "click", () => go(target + Number(button.dataset.spin))));
    on(el.need("#seeAll"), "click", () => showAlbum("", null));
    on(el.need(".gallery"), "keydown", (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault(); cancelDrag();
      if (event.key === "Home" || event.key === "End") go(position + nearest(event.key === "Home" ? 0 : N - 1, position));
      else go(target + (event.key === "ArrowRight" ? 1 : -1));
    });
    on(stage, "pointerdown", (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      discard = false;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, last: event.clientX, time: event.timeStamp, speed: 0, moved: false, origin: position };
    });
    on(stage, "pointermove", (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
        if (Math.abs(dx) < Math.abs(dy)) { cancelDrag(); return; }
        stage.setPointerCapture(event.pointerId);
        cancelAnimationFrame(spin); drag.origin = position; drag.moved = true;
        discard = true; stage.classList.add("drag8");
      }
      const elapsed = event.timeStamp - drag.time;
      if (elapsed > 0) { drag.speed = (event.clientX - drag.last) / elapsed; drag.time = event.timeStamp; drag.last = event.clientX; }
      if (!reduced.matches) { position = drag.origin - dx / distance; draw(); }
    });
    const endDrag = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const gesture = drag; cancelDrag();
      if (!gesture.moved) return;
      if (event.type === "pointercancel") { go(target); return; }
      const dx = event.clientX - gesture.x;
      const velocity = event.timeStamp - gesture.time < 95 ? gesture.speed : 0;
      const dir = Math.sign(dx || velocity);
      const pages = Math.max(1, Math.round(Math.abs(dx) / distance));
      const turn = Math.abs(dx) > Math.min(distance * .17, 65) || Math.abs(velocity) > .36;
      go(turn ? Math.round(gesture.origin) - dir * pages : Math.round(gesture.origin));
    };
    on(window, "pointerup", endDrag);
    on(window, "pointercancel", endDrag);
    on(window, "blur", () => { if (drag) { cancelDrag(); go(target); } });
    on(stage, "wheel", (event: WheelEvent) => {
      if (event.ctrlKey || drag) return;
      const horizontal = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!horizontal || (!event.shiftKey && Math.abs(horizontal) <= Math.abs(event.deltaY))) return;
      event.preventDefault();
      const gap = event.timeStamp - lastWheel; lastWheel = event.timeStamp;
      if (gap > 190) go(target + Math.sign(horizontal));
    }, { passive: false });
  }

  // ----- scroll: het wiel ontvouwt, de hoofdfoto schuift mee en beelden krijgen laat hun volle vorm -----
  function scroll() {
    scrollFrame = 0;
    const vh = innerHeight;
    const rects = morphNodes.map((node) => node.getBoundingClientRect());
    const soft = (x: number) => { const t = cap(x); return t * t * (3 - 2 * t); };
    const still = reduced.matches;
    if (stage && N) {
      const rect = stage.getBoundingClientRect();
      const opened = still ? 1 : soft((vh - rect.top) / Math.min(vh * .52, height * .94));
      const leaving = still ? 0 : soft((-rect.top + vh * .14) / height);
      if (opened !== entry || leaving !== exit) { entry = opened; exit = leaving; draw(); }
    }
    if (lead && leadImg) {
      const pct = still ? 0 : cap((window.scrollY || 0) / Math.max(1, lead.getBoundingClientRect().height));
      leadImg.style.transform = pct ? `translate3d(0,${pct * 6}%,0) scale(${1 + pct * .125})` : "";
    }
    morphNodes.forEach((node, i) => {
      const r = rects[i];
      const delay = Math.min(vh * .14, r.height * .28);
      const progress = still ? 1 : soft((vh - r.top - delay) / Math.min(vh * .57, r.height * .84 || 1));
      const t = 1 - progress;
      node.style.clipPath = t ? `inset(${t * 3}% ${t * 11}% round ${t * Math.min(r.height * .24, 94)}px)` : "";
    });
  }
  const requestScroll = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(scroll); };
  on(window, "scroll", requestScroll, { passive: true });
  on(window, "resize", () => { size(); if (N) draw(); requestScroll(); }, { passive: true });
  on(reduced, "change", () => { if (N) go(target, true); requestScroll(); });
  const observer = new ResizeObserver(requestScroll);
  observer.observe(el.need("#detail"));
  size();
  if (N) go(0, true);
  scroll();
  signal.addEventListener("abort", () => { observer.disconnect(); cancelDrag(); cancelAnimationFrame(spin); cancelAnimationFrame(scrollFrame); }, { once: true });
}
