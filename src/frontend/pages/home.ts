/**
 * Keuzescherm van het V11-ontwerp: zwart intro, logo in de bol van mat glas, daarna de twee fotokeuzes.
 * Muis, aanraking, toetsenbord en verminderde beweging volgen het goedgekeurde ontwerp; een keuze leidt naar een
 * echte pagina op deze host (/renovaties of /woningscan).
 */
import { COMPANY } from "../../lib/constants";
import { reno, scan } from "../../data/v11-media.json" with { type: "json" };
import homeMedia from "../../data/v11-home-media.json" with { type: "json" };
import { customElement, html } from "../shared";
import { V11Element, brandBall, handoff, icon, infoDialog, paths, reduced, telIcon, v11Sheets, wireInfoDialog } from "../v11/core";
import { V11_BACKGROUNDS } from "../v11/fonts.js";

export const page = { path: "/", title: "DIMAC — Renoveren of een woningscan?", description: "Wilt u renoveren of inzicht in een woning? DIMAC renoveert woningen in Limburg en Vlaams-Brabant en brengt met de Woningscan in kaart hoe een woning ervoor staat.", style: "v11-home" };

const planIcon = icon("M3 11 12 3l9 8v10H3zM9 21v-8h6v8M17 7V4h2v5");
const inspectIcon = html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20"></path><path d="M8 12V10l4-3 4 3v2m-8 3v1h8v-1"></path></svg>`;
const renoSrcset = `${homeMedia.renoSmall} ${homeMedia.smallWidth}w, ${reno} ${homeMedia.fullWidth}w`;
const scanSrcset = `${homeMedia.scanSmall} ${homeMedia.smallWidth}w, ${scan} ${homeMedia.fullWidth}w`;

@customElement("dimac-page-home")
class DimacPageHome extends V11Element {
  static get styles() { return v11Sheets("v11-home"); }
  protected readonly background = V11_BACKGROUNDS.home;
  private readonly opening = !reduced.matches;

  render() {
    return html`
    <div class="v11root ${this.opening ? "opening" : ""}"><div class="v11">
      <header>
        <div class="begin"><a href=${COMPANY.phoneHref} aria-label="Bel DIMAC op ${COMPANY.phone}">${telIcon}<span>${COMPANY.phone}</span></a></div>
        ${brandBall("DIMAC — naar het keuzescherm")}
        <nav><button class="begin" data-dialog="over">Over DIMAC</button><button data-dialog="contact">Contact</button></nav>
      </header>
      <div id="keuze">
        <h1 class="sr">Wilt u renoveren of inzicht in een woning?</h1>
        <a class="half reno" aria-label="Ik wil renoveren. Ontdek renovaties" href=${paths.renovations}>
          <div class="scene"><img sizes=${homeMedia.sizes} srcset=${renoSrcset} src=${reno} alt="" fetchpriority="high" draggable="false" /></div>
          <div class="copy">
            <h2>Ik wil <em>renoveren</em><b>.</b></h2>
            <div class="reveal"><div><p>Ik zoek een partner voor gerichte werken of voor mijn volledige renovatie.</p>
            <span class="glass">${planIcon}Ontdek renovaties</span></div></div>
          </div>
        </a>
        <a class="half scan" aria-label="Ik wil inzicht. Ontdek woningscans" href=${paths.scan}>
          <div class="scene"><img sizes=${homeMedia.sizes} srcset=${scanSrcset} src=${scan} alt="" fetchpriority="high" draggable="false" /></div>
          <div class="copy">
            <h2>Ik wil <em>inzicht</em><b>.</b></h2>
            <div class="reveal"><div><p>Ik wil weten hoe mijn eigen woning of een woning die ik wil kopen ervoor staat.</p>
            <span class="glass">${inspectIcon}Ontdek woningscans</span></div></div>
          </div>
        </a>
      </div>
      ${infoDialog()}
    </div></div>`;
  }

  protected mounted(signal: AbortSignal) {
    const frame = this.frame, body = this.page, gate = this.need("#keuze"), brand = this.need(".brand");
    const choices = this.all<HTMLAnchorElement>(".half");
    const { modal, show } = wireInfoDialog(this, signal);
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => { const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
    signal.addEventListener("abort", () => timers.forEach((id) => clearTimeout(id)), { once: true });
    let pending: number | null = null, armed: HTMLAnchorElement | null = null, touchDown = false, focusMode = false, hoverReady = false;
    let complete = () => {};

    const finish = () => frame.classList.remove("opening");
    later(() => { hoverReady = true; }, 3020);
    if (frame.classList.contains("opening")) {
      const last = this.need("header nav");
      last.addEventListener("animationend", (event) => { if (event.target === last) finish(); }, { once: true, signal });
      later(finish, 4100);
    }
    this.all("[data-dialog]").forEach((button) => button.addEventListener("click", () => show(button.dataset.dialog === "over"), { signal }));
    this.all(".glass").forEach((el) => el.addEventListener("pointermove", (event) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--x", `${event.clientX - r.left}px`);
      el.style.setProperty("--y", `${event.clientY - r.top}px`);
    }, { signal }));

    const select = (el: HTMLAnchorElement | null) => {
      if (pending || modal.open) return;
      if (el && el.classList.contains("active")) return;
      if (el) body.dataset.side = el === choices[0] ? "reno" : "scan";
      else delete body.dataset.side;
      choices.forEach((a) => a.classList.toggle("active", a === el));
    };
    const reset = () => {
      if (pending) return;
      armed = null;
      select(null);
    };
    const cancelMove = () => {
      if (pending) clearTimeout(pending);
      pending = null;
      brand.removeEventListener("transitionend", arrive);
    };
    function arrive(event?: TransitionEvent) {
      if (event && (event.target !== brand || event.propertyName !== "left")) return;
      if (!pending) return;
      cancelMove();
      complete();
    }
    const confirmChoice = (el: HTMLAnchorElement) => {
      if (pending) return;
      select(el);
      const side = el === choices[0] ? "reno" : "scan";
      const commit = () => {
        pending = null; armed = null;
        // De volgende pagina neemt het gekozen beeld over en laat het uitvloeien.
        handoff.choice = reduced.matches ? undefined : { side, when: performance.now() };
        this.go(el.href);
      };
      if (reduced.matches) { commit(); return; }
      body.classList.add("taking");
      complete = commit;
      brand.addEventListener("transitionend", arrive, { signal });
      pending = later(() => arrive(), 1600);
    };
    choices.forEach((a) => {
      a.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse" || event.buttons || pending || modal.open) return;
        if (!hoverReady && frame.classList.contains("opening")) return;
        if (!event.movementX && !event.movementY && a.classList.contains("active")) return;
        focusMode = false; touchDown = false; armed = null;
        select(a);
      }, { signal });
      a.addEventListener("focus", () => { if (focusMode) { finish(); select(a); } }, { signal });
      a.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (pending || modal.open) return;
        finish();
        const pointer = event as PointerEvent;
        const touch = event.detail !== 0 && (touchDown || pointer.pointerType === "touch" || pointer.pointerType === "pen");
        if (touch && armed !== a) { armed = a; select(a); return; }
        confirmChoice(a);
      }, { signal });
    });
    frame.addEventListener("click", (event) => {
      if (frame.classList.contains("opening") && !hoverReady && event.detail) {
        event.preventDefault(); event.stopImmediatePropagation(); finish();
      }
    }, { capture: true, signal });
    frame.addEventListener("pointerdown", (event) => {
      focusMode = false; touchDown = event.pointerType !== "mouse";
      if (hoverReady) finish();
    }, { capture: true, signal });
    frame.addEventListener("pointermove", (event) => {
      const target = event.target as Element;
      if (event.pointerType === "mouse" && target.closest("header") && !target.closest(".brand") && !pending && !modal.open) reset();
    }, { signal });
    document.documentElement.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse" && !focusMode && !modal.open) reset();
    }, { signal });
    window.addEventListener("blur", () => { if (!touchDown && !focusMode) reset(); }, { signal });
    window.addEventListener("keydown", (event) => {
      if (modal.open) return;
      finish();
      if (event.key === "Escape") {
        if (pending) { cancelMove(); body.classList.remove("taking"); }
        reset();
        return;
      }
      if (event.key === "Tab") { focusMode = true; if (pending) event.preventDefault(); }
      if (!pending) {
        const n = ["ArrowLeft", "ArrowUp"].includes(event.key) ? 0 : ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
        if (n >= 0) { event.preventDefault(); focusMode = true; select(choices[n]); choices[n].focus({ preventScroll: true }); }
      }
    }, { signal });
    frame.addEventListener("focusin", (event) => { if (focusMode && !(event.target as Element).closest(".half") && !modal.open) reset(); }, { signal });
    brand.addEventListener("click", (event) => { event.preventDefault(); finish(); reset(); }, { signal });
    // Terug uit de browsergeschiedenis: het scherm mag niet in de overgang blijven hangen.
    window.addEventListener("pageshow", (event) => {
      if (!event.persisted) return;
      cancelMove(); body.classList.remove("taking"); armed = null; select(null);
    }, { signal });
    gate.tabIndex = -1;
  }
}
