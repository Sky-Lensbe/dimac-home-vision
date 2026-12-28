/**
 * V11-woningscan: de draaibare voorbeeldwoning met dertien controlepunten, de scanvergelijking en het scrollverhaal.
 * Prijzen, de drone-optie en de beschikbaarheid komen uit de bestaande catalogus; de aanvraag loopt via de bestaande
 * aanvraagmodule (#aanvraag), zodat pakket- en rapportparameters blijven werken.
 */
import { DRONE_OPTION, PRODUCTS, VAT_LABEL, formatEuro, formatPrice, getProduct, parseScanParams, type ScanProduct } from "../../data/woningscan";
import { presentProduct } from "../../data/quickscanCopy";
import { track } from "../../lib/analytics";
import { customElement, html } from "../shared";
import { V11Element, arrow, brandBall, down, icon, infoDialog, label, left, paths, plus, renderInto, rise, v11Sheets, wireInfoDialog } from "../v11/core";
import { pic } from "../v11/media";
import { V11_BACKGROUNDS } from "../v11/fonts.js";
import { action, dockFromChoice, facts, footer, photo, rows, story } from "../v11/site";

export const page = { title: "Woningscan & Quickscan | DIMAC", description: "Gratis online Quickscan en bouwtechnische Woningscan vanuit Diest.", style: "v11", needsForms: true };

/** Redactionele toelichting bij de scanvergelijking; prijs, knop en beschikbaarheid blijven uit de catalogus komen. */
const compareCopy: Record<string, { title?: string; text: string }> = {
  quickscan: { title: "Online Quickscan", text: "U beantwoordt vragen over de woning en krijgt een eerste overzicht van mogelijke aandachtspunten. U kunt een persoonlijk rapport aanvragen." },
  woningscan: { text: "Een deskundige bekijkt de zichtbare bouwtechnische onderdelen ter plaatse. U krijgt een digitaal rapport met de vaststellingen en renovatieprioriteiten." },
  "woningscan-plus": { text: "Een uitgebreider plaatsbezoek met fotodocumentatie en een gedetailleerd rapport. U krijgt meer uitleg over de samenhang en volgorde van de werken." },
};
const expectations = ["Geen destructief onderzoek", "Geen garantie dat verborgen gebreken ontdekt worden", "Geen vervanging van wettelijke keuringen of het EPC", "Geen vervanging van een verplicht asbestattest", "Geen gespecialiseerde stabiliteitsstudie of architectenonderzoek", "Geen bindende renovatieofferte of vastgoedwaardebepaling"];
const price = (id: string) => formatEuro(getProduct(id)!.price);
const faq = (): [string, string][] => [
  ["Wat is het verschil tussen de Quickscan en de online budgetraming?", "De gratis Quickscan geeft een renovatiebarometer en aandachtspunten op basis van uw antwoorden, zonder bedragen. De online budgetraming wordt een betalende online dienst die een indicatie geeft van het mogelijke renovatiebudget."],
  ["Wat kost een online budgetraming?", `${price("online-budgetindicator")} ${VAT_LABEL}, als eenmalige online budgetraming.`],
  ["Wanneer is de online budgetraming beschikbaar?", "De online budgetraming is in ontwikkeling en binnenkort beschikbaar. Er is nog geen datum vastgelegd; bestellen is nog niet mogelijk."],
  ["Wat is het verschil tussen een online analyse en een inspectie ter plaatse?", "Een online analyse steunt op de informatie die u zelf opgeeft. Bij een Woningscan bekijkt een DIMAC-deskundige de woning ter plaatse. Een online analyse biedt daardoor niet dezelfde zekerheid als een plaatsbezoek."],
  ["Wat kost een Woningscan?", `Een Woningscan kost ${price("woningscan")} ${VAT_LABEL}.`],
  ["Wat kost Woningscan Plus?", `Woningscan Plus kost ${price("woningscan-plus")} ${VAT_LABEL}.`],
  ["Wat krijg ik extra bij Woningscan Plus?", "Een uitgebreidere beoordeling, fotodocumentatie van relevante vaststellingen, gedetailleerdere aandachtspunten, prioriteiten en aanbevelingen, een logische renovatievolgorde en een uitgebreider digitaal rapport."],
  ["Krijg ik automatisch een renovatiekostenraming?", "Nee. Woningscan en Woningscan Plus bevatten standaard geen uitgebreide kostenraming. Voor een online indicatie van het renovatiebudget komt de afzonderlijke online budgetraming beschikbaar."],
  ["Kan ik een Woningscan laten uitvoeren vóór de aankoop?", "Ja, bij voorkeur voordat u een bindend bod uitbrengt, mits de eigenaar of makelaar toestemming geeft en het pand praktisch toegankelijk is."],
  ["Kan ik een drone-dakscreening toevoegen?", `Ja, bij Woningscan en Woningscan Plus voor +${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}. Niet bij de online producten. ${DRONE_OPTION.condition}`],
  ["Vervangt de Woningscan een wettelijke keuring?", "Nee. De Woningscan is een visuele, niet-destructieve screening. Ze vervangt geen wettelijke keuring, EPC, asbestattest, stabiliteitsstudie of architectenonderzoek."],
  ["Ben ik verplicht DIMAC voor mijn renovatie in te schakelen?", "Nee. Elke Woningscan is een zelfstandige dienst. U gebruikt het advies, ongeacht wie later de werken uitvoert."],
];

@customElement("dimac-page-woningscan")
class DimacPageWoningscan extends V11Element {
  static get styles() { return v11Sheets("v11"); }
  protected readonly background = V11_BACKGROUNDS.woningscan;

  render() {
    const turn = icon("M7 5C3 6 1 8 1 11c0 3 4 5 10 5h4m-3-3 3 3-3 3M17 5c4 1 6 3 6 6 0 1-1 2-2 3");
    const footNav = html`${action("woning", "Voorbeeldwoning")}${action("pakketten", "Vergelijk scans")}${action("aanpak", "Onze aanpak")}`;
    return html`
    <div class="v11root"><div class="v11 deep rpage blue">
      <header>${brandBall("DIMAC — naar het keuzescherm")}<div id="rnav"><a class="wideScan" href=${paths.renovations}>Renovaties</a>${action("aanpak", "Onze aanpak", "wideScan")}${action("pakketten", "Vergelijk scans")}<button id="sContact">Contact</button><a class="cta wideScan" href=${paths.quickscan} @click=${() => track("woningscan_click", { page_type: "woningscan", cta_label: "Menu Quickscan" })}>Quickscan ${rise}</a></div></header>
      <div id="detail">
 <section class="scan10" id="woning">
  <div class="first11"><div class="scanIntro">${label("DIMAC Woningscan")}
   <h1 tabindex="-1">Hoe staat de <br><em>woning ervoor?</em></h1>
   <p><span class="introAsk11">Een woning op het oog of plannen voor uw eigen huis? </span>Draai de woning en kies een plusje om te zien wat we controleren.</p>
  </div>
  <div class="model10" role="group" aria-label="Draaibare voorbeeldwoning">
   <div class="modes10"><button aria-pressed="true" data-mode="0">Buiten</button><button aria-pressed="false" data-mode="1">Binnen</button></div>
   <div class="orbit10" tabindex="0" role="slider" aria-label="Woning draaien" aria-valuemin="0" aria-valuemax="359" aria-valuenow="347" aria-describedby="hint10">
    <canvas width="1088" height="912" class="house10" aria-hidden="true"></canvas>
   </div>
   <div class="pins10"></div>
   <div class="rotate10"><button class="circle" aria-label="Woning naar links draaien" data-turn="-1">${left}</button>
   <span id="hint10">${turn} Sleep om te draaien</span><button class="circle" aria-label="Woning naar rechts draaien" data-turn="1">${arrow}</button></div>
  </div>
  <button class="read11" aria-controls="reading10">Bekijk dit controlepunt ${down}</button></div><div class="reading10" id="reading10">
   <div class="rTop"><span id="count10">Controlepunt 01 / 13</span><span class="rArrows"><button aria-label="Vorig controlepunt" data-jump="-1">${left}</button><button aria-label="Volgend controlepunt" data-jump="1">${arrow}</button></span></div>
   <div class="readSel"><h3></h3>${down}<select aria-label="Kies een controlepunt"></select></div>
   <div aria-live="polite" aria-atomic="true"><span class="sr"></span><p></p></div>
  </div>
  <div class="scanCtas ctas"><a class="cta" href=${paths.quickscan} @click=${() => track("woningscan_click", { page_type: "woningscan", cta_label: "Start de gratis Quickscan" })}>Start de gratis Quickscan ${rise}</a>${action("pakketten", html`Vergelijk scans ${down}`, "thin")}</div>
 </section>
 <section class="scanCompare wrap split5" id="pakketten"><span id="meer"></span><div>${label("Vergelijk scans")}<h2>Welke scan <em>past bij u?</em></h2><p>De gratis Quickscan vertrekt van uw antwoorden. Bij een plaatsbezoek bekijken we wat zichtbaar en bereikbaar is. De voorbeeldwoning toont mogelijke controlepunten. We breken niets open.</p></div><div>
 ${PRODUCTS.map((product, i) => this.product(presentProduct(product), i === 0))}
 <small>Prijzen ${VAT_LABEL}. Bij een plaatsbezoek in Limburg of Vlaams-Brabant kunt u voor ${formatEuro(DRONE_OPTION.price)} extra het dak met een drone laten bekijken. ${DRONE_OPTION.condition}</small></div></section>
 ${story(true, action("pakketten", html`Vergelijk de scans ${arrow}`, "cta"))}${facts()}
 <section class="wrap split5" id="verwachtingen"><div>${label("Goed om te weten")}<h2>Wat mag u <em>verwachten?</em></h2><p>De Woningscan is een visuele, niet-destructieve screening van de woning, uitgevoerd vanuit praktische bouwervaring. U krijgt een helder beeld van zichtbare vaststellingen en prioriteiten. Gebreken kunnen daarmee niet uitgesloten worden.</p></div><ul class="plain11">${expectations.map((item) => html`<li>${item}</li>`)}</ul></section>
 <section class="wrap split5" id="vragen"><div>${label("Veelgestelde vragen")}<h2>Wat wilt u nog <em>weten?</em></h2></div><div>${rows(faq(), true)}</div></section>
 <section class="scanExit"><div>${label("DIMAC Renovaties")}<h2>Al concrete <em>renovatieplannen?</em></h2><p>U kiest zelf wie de werken uitvoert. Wilt u uw plannen met ons bespreken? We komen vrijblijvend ter plaatse.</p><a class="cta" href=${paths.renovations}>Ontdek onze renovaties ${arrow}</a></div>${photo("reno")}</section>
 <div class="legacy11"><dimac-request-form id="aanvraag" type="woningscan"></dimac-request-form></div>
 ${footer(footNav)}
      </div>
      ${infoDialog()}
    </div></div>`;
  }

  private product(product: ScanProduct, open: boolean) {
    const copy = compareCopy[product.id];
    const soon = product.availability === "coming_soon" || !product.ctaTo;
    return html`<details ?open=${open}><summary>${copy?.title ?? product.shortTitle}<span>${formatPrice(product)}</span></summary><p>${copy?.text ?? product.summary}</p>${soon
      ? html`<p class="soon11">Binnenkort beschikbaar</p>`
      : product.delivery === "ter-plaatse"
        ? html`<a class="thin" href=${product.ctaTo!} data-package=${product.id}>${product.cta} ${rise}</a>`
        : html`<a class="thin" href=${product.ctaTo!} @click=${() => track("woningscan_click", { page_type: "woningscan", cta_label: product.cta, item_id: product.id })}>${product.cta} ${rise}</a>`}</details>`;
  }

  /** The existing request module (below the fold) loads right after the first render. */
  private requestForm?: Promise<unknown>;

  /** Same choice as the cards on the previous page made: tick the package in the existing request form and go there. */
  private async choosePackage(id: string) {
    await this.requestForm;
    const form = this.need("dimac-request-form");
    const radio = form.shadowRoot?.querySelector<HTMLInputElement>(`input[name="packageId"][value="${id}"]`);
    if (!radio) throw new Error("Woningscan request controls are unavailable.");
    radio.checked = true;
    radio.dispatchEvent(new Event("change", { bubbles: true }));
    this.jumpTo("aanvraag");
  }

  protected async mounted(signal: AbortSignal) {
    track("woningscan_view", { page_type: "woningscan" });
    const { rapport, pakket } = parseScanParams(new URLSearchParams(location.search));
    if (rapport) track("woningscan_quickscan_referral", { page_type: "woningscan", item_id: pakket ?? undefined });
    dockFromChoice(this, "scan", signal);
    const { show } = wireInfoDialog(this, signal);
    this.need("#sContact").addEventListener("click", () => show(false), { signal });
    this.all<HTMLAnchorElement>("[data-package]").forEach((link) => link.addEventListener("click", (event) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      void this.choosePackage(link.dataset.package!);
    }, { signal }));
    this.requestForm = import("../elements/request-form");
    const [{ runMotion, wirePage }] = await Promise.all([import("../v11/motion"), this.requestForm]);
    if (signal.aborted) return;
    wirePage(this, signal);
    runMotion(this, true, signal);
    // Een adres met #aanvraag of #pakketten komt pas na het laden van de aanvraagmodule op de juiste plaats.
    if (location.hash) this.root.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();

    // De woning (WebGL met CPU-terugval) laadt als aparte module, zodat de pagina zelf licht blijft.
    const { checks10, exterior10, mountHouse10 } = await import("../v11/house11.js");
    if (signal.aborted) return;
    renderInto(html`${checks10.map(([name], i) => html`<button hidden class="point10" aria-label=${name} title=${name} aria-pressed="false" aria-controls="reading10" data-cp=${i}><span>${plus}</span></button>`)}`, this.need<HTMLElement>(".pins10"));
    const group = (title: string, from: number, to: number) => html`<optgroup label=${title}>${checks10.slice(from, to).map(([name], i) => html`<option value=${from + i}>${name}</option>`)}</optgroup>`;
    renderInto(html`${group("Buiten", 0, exterior10)}${group("Binnen", exterior10, checks10.length)}`, this.need<HTMLElement>(".readSel select"));
    const texture = new Image();
    texture.decoding = "async";
    texture.src = pic("scan");
    mountHouse10(this.root, signal, texture);
  }
}
