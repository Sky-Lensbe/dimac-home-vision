/**
 * V11-renovatiepagina's: het overzicht (/renovaties), de zes categorieën en de 38 diensten (/renovaties/<slug>).
 * Eén paginacomponent leest het adres; de build maakt voor elk adres een eigen HTML-bestand met eigen titel en beschrijving.
 */
import { track } from "../../lib/analytics";
import { COMPANY } from "../../lib/constants";
import { customElement, html } from "../shared";
import { V11Element, arrow, brandBall, down, icon, label, paths, rise, v11Sheets } from "../v11/core";
import { BATHROOM, categories, currentRoute, groupOf, loadServiceDetail, work, type Service, type ServiceDetail } from "../v11/data";
import { photos } from "../v11/media";
import { V11_BACKGROUNDS } from "../v11/fonts.js";
import { offer } from "../v11/offer";
import { action, dockFromChoice, facts, firstPhoto, footer, photo, rows, story } from "../v11/site";
import { buildAlbums, gallery, type Album } from "../v11/wheel";

export const page = { path: "/renovaties", title: "Renovaties in Limburg en Vlaams-Brabant | DIMAC", description: "Van een nieuwe badkamer tot een volledige verbouwing. Eén aanspreekpunt voor uw plannen, de uitvoering en de laatste afwerking.", style: "v11", needsForms: false };

const menuIcon = icon("M2 7h20M2 16h20");
const quote = (text = "Gratis offerte aanvragen") => action("offerte", html`${text}${arrow}`, "cta");
const look = () => action("realisaties", "Bekijk onze realisaties", "thin");
/** "Uw woning*renoveren." → gewone tekst met het accent in het cursieve lettertype van het ontwerp. */
function accent(title: string, hero = false) {
  const [plain, emphasis = ""] = title.split("*");
  return hero ? html`${plain} <br><em>${emphasis.replace(/\.$/, "")}</em><b>.</b>` : html`${plain} <em>${emphasis}</em>`;
}
const navLinks = () => html`${action("realisaties", "Realisaties", "")}${action("aanpak", "Onze aanpak", "")}${action("over", "Over DIMAC", "")}<a href=${paths.scan}>Woningscan</a>`;
const serviceLinks = (group: number) => groupOf(group).map((service) => html`<a class="megaLink" href=${paths.renovation(service.slug)}>${service.title}${rise}</a>`);

const benefits: [string, string, string][] = [
  ["Eén aanspreekpunt", "U hoeft geen afspraken tussen verschillende vakmensen te regelen. Eén contactpersoon volgt uw project op.", "M5 18l-2 3v-5a9 9 0 1 1 5 4M8 11h8m-8 4h5"],
  ["Een duidelijke offerte", "U krijgt een overzicht van de afgesproken werken en de kosten. Mogelijke meerwerken bespreken we met u.", "M5 2h10l4 4v16H5ZM14 2v5h5M8 11h8m-8 4h5"],
  ["Eigen vakmensen", "Onze vakmensen werken samen met vaste partners. Voor uw elektriciteitswerken komt onze eigen elektricien langs.", "M2 21h20M5 21V10l7-7 7 7v11M2 12 12 2l10 10M10 21v-7h4v7"],
  ["Een afgestemde planning", "We leggen vooraf vast welke werken wanneer aan bod komen en houden u persoonlijk op de hoogte.", "M3 5h18v16H3ZM7 2v6m10-6v6M3 11h18m-13 5 2 2 5-5"],
  ["Hulp bij uw keuzes", "Van de plaats van de stopcontacten tot de kleur van de voeg. We denken met u mee en kunnen betrouwbare leveranciers aanraden, bijvoorbeeld voor uw keuken of badkamer.", "M4 20h16M6 17 20 3l2 2L8 19l-4 1zM11 8 6 3 2 7l5 5"],
  ["Controle en nazorg", "We lopen de werken samen na bij de oplevering. Ook daarna kunt u ons blijven bereiken.", "M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM8 12l3 3 5-6"],
];
const bathroomRows: [string, string][] = [
  ["Indeling en voorbereiding", "We bekijken de bestaande leidingen, de afmetingen en de ruimte rond uw douche, bad en wastafel. Daarna spreken we af wat we uitbreken en wat kan blijven."],
  ["Water, elektriciteit en ventilatie", "Onze vakmensen stemmen de toevoer, afvoer, verlichting en ventilatie af op de plaats van uw toestellen."],
  ["Dichting, vloer en wanden", "We bereiden de ondergrond voor, verzorgen de waterdichting in de natte zones en plaatsen de gekozen vloer- en wandtegels."],
  ["Plaatsing en afwerking", "We plaatsen en verbinden het sanitair, monteren het badkamermeubel en controleren de aansluitingen bij de oplevering."],
];
const generalFaq: [string, string][] = [
  ["Zijn het plaatsbezoek en de offerte gratis?", "Ja. We komen vrijblijvend langs en maken een gratis, gedetailleerde offerte. Een apart ontwerp of een 3D-visualisatie is optioneel en betalend."],
  ["Kan ik ook voor één ruimte of één werk terecht?", "Ja. Denk aan een nieuwe badkamer, tegelwerken of het vernieuwen van een elektrische installatie. Grondwerken, betonwerken, chapewerken, rioleringswerken en schilderwerken nemen we enkel op binnen een groter project."],
  ["Wat kost mijn renovatie?", "De staat van uw woning, de omvang van het werk en de gekozen materialen bepalen de prijs. Na een plaatsbezoek krijgt u een offerte op maat."],
  ["Wanneer kunnen de werken starten?", "Dat hangt af van de voorbereiding, de beschikbaarheid van vakmensen en de levering van materialen. We overleggen met u en maken een planning vóór de start."],
  ["Wat als er onverwacht extra werk opduikt?", "We leggen uit wat we hebben vastgesteld en bespreken met u de gevolgen voor het budget en de planning."],
  ["Werkt DIMAC ook in mijn gemeente?", "We werken vanuit Diest in Limburg en Vlaams-Brabant. Vermeld uw gemeente bij uw aanvraag."],
  ["Heb ik eerst een Woningscan nodig?", "Nee. Hebt u concrete plannen, dan kunt u meteen een gratis afspraak aanvragen. Wilt u eerst weten wat aandacht vraagt, dan kan een afzonderlijke Woningscan helpen."],
];

@customElement("dimac-page-renovaties")
class DimacPageRenovaties extends V11Element {
  static get styles() { return v11Sheets("v11"); }
  protected readonly background = V11_BACKGROUNDS.renovaties;
  private readonly route = currentRoute();
  private detail?: ServiceDetail;
  private albums: Album[] = [];
  /** A service page waits for its own texts; every other page renders at once. */
  private get waiting() { const service = this.route.service; return Boolean(service && service.slug !== BATHROOM && !this.detail); }
  private get curr(): Service | undefined { return this.route.service; }
  private get cat() { return this.route.group; }

  render() {
    return html`
    <div class="v11root"><div class="v11 deep rpage">
      <header>${brandBall("DIMAC — naar het keuzescherm")}<div id="rnav">${this.navigation()}</div></header>
      <dialog id="viewer" aria-label="Projectfoto’s"></dialog>
      <div id="detail">${this.waiting ? "" : this.sections()}</div>
    </div></div>`;
  }

  private navigation() {
    return html`<div class="bar"><button id="renMenu" aria-expanded="false" aria-controls="mega">Renovaties ${down}</button>${navLinks()}</div>
 <div class="quick">${quote("Gratis offerte")}<button id="burger" aria-controls="drawer" aria-label="Menu" aria-expanded="false">${menuIcon}</button></div>
 <div id="mega" hidden><div class="megaIn">
 <div class="cats"><a class="smallink" href=${paths.renovations}>Alle renovaties ${arrow}</a>${categories.map((category, i) => html`<a data-g=${i} href=${paths.renovation(category.slug)}>${category.name}${icon("m9 6 6 6-6 6")}</a>`)}</div>
 <div id="subs"></div><button data-to="realisaties" class="menuPhoto"><span id="preview"></span><strong>Bekijk onze realisaties ${rise}</strong></button></div></div>
 <div id="drawer" hidden><div><a class="drawerAll" href=${paths.renovations}>Alle renovaties ${arrow}</a>${categories.map((category, i) => html`<details><summary>${category.name}</summary><a href=${paths.renovation(category.slug)}>Overzicht ${arrow}</a>${serviceLinks(i)}</details>`)}${navLinks()}<a href=${paths.home}>Terug naar keuze</a></div><div class="bottom">${quote()}</div></div>`;
  }

  private sections() {
    const { curr, cat } = this;
    const selection = curr?.slug === BATHROOM ? "badkamer" : this.detail?.tag;
    this.albums = buildAlbums(selection);
    return html`${this.top()}${cat < 0 ? facts() : ""}${this.services()}${curr || cat < 0 || cat === 1 ? this.why() : ""}${gallery(this.albums)}${story(false, quote())}${curr ? this.related() : ""}${this.bridge()}${this.about()}${this.faq()}${offer(curr?.slug)}${footer(navLinks())}`;
  }

  private top() {
    const { curr, cat, detail } = this;
    const hero = cat === -1, bathroom = curr?.slug === BATHROOM;
    const plainTitle = curr && detail ? detail.title.replace("*", " ") : cat >= 0 ? categories[cat].name : "";
    const longest = Math.max(0, ...plainTitle.split(/\s+/).map((word) => word.length));
    const serviceTitle = Boolean(curr) || (cat !== -1 && cat !== 1);
    const titleClass = `${serviceTitle ? "serviceTitle" : ""} ${serviceTitle && longest >= 18 ? "longName" : serviceTitle && longest >= 14 ? "mediumName" : ""}`;
    const title = hero ? html`Uw renovatie.<br>Onze <em>verantwoordelijkheid<b>.</b></em>`
      : bathroom ? html`Uw nieuwe<br><em>badkamer</em><b>.</b>`
      : curr && detail ? accent(detail.title, true)
      : cat === 1 ? html`Interieur en<br><em>afwerking</em><b>.</b>` : html`${categories[cat].name}<b>.</b>`;
    const text = hero ? "Van een nieuwe badkamer tot een volledige verbouwing. Eén aanspreekpunt voor uw plannen, de uitvoering en de laatste afwerking." : curr ? curr.text : categories[cat].intro;
    const key = hero ? "reno" : curr ? curr.image : categories[cat].image;
    const crumbs = hero ? label("Renovaties in Limburg en Vlaams-Brabant") : html`<div class="crumb"><a href=${paths.renovations}>Renovaties</a><span> / </span>${curr ? html`<a href=${paths.renovation(categories[cat].slug)}>${categories[cat].name}</a><span> / </span>${curr.title}` : categories[cat].name}</div>`;
    return html`<section class="lead ${hero ? "cover" : "sublead"}"><div class="leadphoto">${firstPhoto(key)}</div>
 <div class="leadcopy">${crumbs}
 <h1 tabindex="-1" class=${titleClass}>${title}</h1>
 <p>${text}</p><div class="ctas">${quote(hero ? "Gratis plaatsbezoek aanvragen" : "Gratis offerte aanvragen")}${hero || curr ? look() : action("diensten", "Ontdek onze diensten")}</div></div>
 ${hero ? html`<button class="circle explore" data-to="ervaring" aria-label="Naar DIMAC in cijfers">${icon("M12 3v18m-7-7 7 7 7-7")}</button>` : ""}</section>`;
  }

  private services() {
    const { curr, cat, detail } = this;
    if (cat < 0) return html`<section class="wrap reveal5" id="diensten">${label("Onze diensten")}<h2>Wat wilt u <em>renoveren?</em></h2>
 <div class="tiles">${categories.map((category, i) => html`<a class="tile" href=${paths.renovation(category.slug)}>${photo(category.image)}<div class="tiletext"><div><small>0${i + 1}</small><h3>${category.name}</h3>${i ? "" : html`<p>Van één verdieping tot een volledige woning.</p>`}</div><span class="circle">${rise}</span></div></a>`)}</div></section>`;
    if (!curr) return html`<section class="wrap split5 reveal5" id="diensten"><div class="top5">${label("Onze diensten")}<h2>${cat === 1 ? html`Van vloer tot <em>plafond.</em>` : html`Waarmee kunnen we <em>helpen?</em>`}</h2><p>${cat === 1 ? "Eén ruimte aanpakken of verschillende werken combineren? Kies waar u wilt beginnen." : "Kies een dienst en ontdek hoe we uw plannen kunnen uitvoeren."}</p><div id="servicePicture">${photo(groupOf(cat)[0].image)}</div></div>
 <div class="serviceList">${groupOf(cat).map((service, i) => html`<a class="serviceLine" data-picture=${service.image} href=${paths.renovation(service.slug)}>${photo(service.image)}<small>${String(i + 1).padStart(2, "0")}</small><div><h3>${service.title}</h3><p>${service.text}</p></div>${rise}</a>`)}</div></section>`;
    if (curr.slug === BATHROOM) return html`<section id="diensten" class="wrap reveal5"><div class="split5"><div>${label("Wat we voor u doen")}<h2>Van de leidingen tot <em>de laatste tegel.</em></h2>${rows(bathroomRows, true)}</div>
 <figure>${photo("schaffen-badkamer", "Inloopdouche in de badkamer van Schaffen")}<figcaption>Badkamer in Schaffen · DIMAC</figcaption></figure></div>
 <div class="note5"><h3>U kiest het sanitair.<br><em>Wij zorgen voor de plaatsing.</em></h3><p>De douche, kranen, meubels en accessoires koopt u doorgaans zelf. Op aanvraag geven we u de namen van enkele betrouwbare sanitairleveranciers. We kijken samen met u na of de afmetingen en aansluitingen kloppen. Een ontwerp of 3D-visualisatie kan op aanvraag tegen meerprijs.</p></div></section>`;
    if (!detail) return "";
    const real = photos.find((item) => item.key === detail.second);
    const caption = real ? `${real.part.split("-")[0].replace(/^./, (c) => c.toUpperCase())} in ${real.town} · DIMAC` : `Sfeerbeeld · ${curr.title}`;
    return html`<section id="diensten" class="wrap reveal5"><div class="split5"><div>${label("Wat we voor u doen")}<h2>${accent(detail.section)}</h2>${rows(detail.items, true)}</div>
 <figure>${photo(detail.second, caption)}<figcaption>${caption}</figcaption></figure></div>
 <div class="note5"><h3>${accent(detail.note[0])}</h3><p>${detail.note[1]}</p></div></section>`;
  }

  private why() {
    return html`<section class="wrap sand reveal5">${label("Waarom DIMAC")}<h2>Zelf kiezen. <em>De rest laten regelen.</em></h2><div class="benefits">${benefits.map(([title, text, path]) => html`<div>${icon(path)}<h3>${title}</h3><p>${text}</p></div>`)}</div></section>`;
  }

  private related() {
    const { curr, cat, detail } = this;
    const list = detail ? detail.related.map((slug) => work.find((service) => service.slug === slug)).filter((service): service is Service => Boolean(service))
      : curr?.slug === BATHROOM ? work.filter((service) => ["sanitairwerken", "vloer-en-tegelwerken", "ventilatiesystemen"].includes(service.slug))
      : groupOf(cat).filter((service) => service !== curr).slice(0, 3);
    return html`<section class="wrap more5 reveal5">${label("Verder kijken")}<h2>Ook interessant <em>voor u.</em></h2>${list.map((service) => html`<a href=${paths.renovation(service.slug)}>${service.title}${rise}</a>`)}</section>`;
  }

  private bridge() {
    return html`<section class="bridge reveal5">${photo("scan")}<div>${label("DIMAC Woningscan")}<h2>Eerst inzicht.<br><em>Dan renoveren.</em></h2><p>Nog onzeker over de staat van uw woning of de volgorde van de werken? Met een Woningscan krijgt u zicht op de aandachtspunten en prioriteiten.</p><p>Laat u de renovatie door DIMAC uitvoeren? Dan kan de scanprijs volgens de afgesproken voorwaarden verrekend worden op uw eindfactuur. Extra diensten vallen hierbuiten.</p><div class="ctas"><a class="cta" href=${paths.scan}>Ontdek de Woningscan ${arrow}</a><a class="thin" href=${paths.quickscan}>Gratis Quickscan ${rise}</a></div></div></section>`;
  }

  private about() {
    return html`<section class="wrap split5 reveal5" id="over"><div>${label("Over DIMAC")}<h2>Vastgoed ontwikkelen.<br>Expertise delen.<br><em>Waarde creëren.</em></h2></div><div><p>Sinds 2003 kopen, renoveren en verkopen we eigen panden in en rond Diest. Voor elk eigen project moesten we beslissen wat kon blijven, wat eerst moest gebeuren en waar een investering het verschil zou maken.</p><p>Sinds 2013 renoveren we ook voor klanten. We hebben intussen meer dan 100 renovaties uitgevoerd. Vandaag werken we in Limburg en Vlaams-Brabant.</p><p>We zagen hoe vaak kopers pas na de aankoop ontdekten welke werken hen nog te wachten stonden. Daarom ontwikkelden we de Woningscan.</p></div></section>`;
  }

  private faq() {
    const { curr, cat, detail } = this;
    const extra: [string, string][] = detail ? detail.faq
      : curr?.slug === BATHROOM ? [["Wie koopt het sanitair en het badkamermeubel?", "Doorgaans koopt u die zelf bij een leverancier naar keuze. We bekijken de maten en technische fiches samen met u en verzorgen de plaatsing."], ["Kan ik de badkamer tijdens de werken gebruiken?", "Tijdens het uitbreken en aansluiten is de badkamer tijdelijk niet bruikbaar. We bespreken vooraf welke voorzieningen u wanneer kunt gebruiken."]]
      : cat === 1 ? [["Kan ik zelf mijn keuken kiezen?", "Ja. U koopt de keuken bij uw leverancier. We bespreken de technische plannen en zorgen voor de voorbereiding, plaatsing en afwerking."]] : [];
    return html`<section class="wrap split5 reveal5" id="vragen"><div>${label("Veelgestelde vragen")}<h2>Wat wilt u nog <em>weten?</em></h2><a class="thin" href=${COMPANY.phoneHref}>Bel ${COMPANY.phone} ${rise}</a></div><div>${rows([...extra, ...generalFaq])}</div></section>`;
  }

  protected async mounted(signal: AbortSignal) {
    dockFromChoice(this, "reno", signal);
    const service = this.route.service;
    if (this.waiting && service) {
      this.detail = await loadServiceDetail(service.slug);
      if (signal.aborted) return;
      this.requestRender();
      await this.rendered;
      if (signal.aborted) return;
    }
    track("renovation_view", { page_type: "renovaties", item_id: service?.slug ?? (this.cat >= 0 ? categories[this.cat].slug : undefined) });
    // Menu, projectenwiel, formulier en scrollbewegingen laden na het eerste beeld.
    const { wireRenovation } = await import("../v11/renovation-behaviour");
    if (signal.aborted) return;
    wireRenovation(this, this.albums, this.cat, signal);
    // Een adres met een anker (bijvoorbeeld #offerte) komt op een dienstpagina pas na het laden van de teksten in beeld.
    if (service && location.hash) this.root.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }
}
