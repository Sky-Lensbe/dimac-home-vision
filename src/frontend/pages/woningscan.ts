import { DRONE_OPTION, ONLINE_PRODUCTS, PHYSICAL_PRODUCTS, PRODUCTS, VAT_LABEL, formatEuro, formatPrice, getProduct, parseScanParams, type ScanProduct } from "../../data/woningscan";
import { presentProduct } from "../../data/quickscanCopy";
import { track } from "../../lib/analytics";
import "../elements/request-form";
import "../elements/scan-situations";
import { PublicElement, button, customElement, hero, html, repeat, section } from "../shared";
import { faqChevron } from "./faq";

export const page = { title: "Woningscan & Quickscan | DIMAC", description: "Gratis online Quickscan en bouwtechnische Woningscan vanuit Diest.", needsForms: true };


function updateScanChoice(event: Event, field: "packageId" | "drone", value?: string) {
  const source = event.currentTarget;
  if (!(source instanceof HTMLElement)) return;
  const root = source.getRootNode();
  const form = root instanceof ShadowRoot ? root.querySelector("dimac-request-form[type=woningscan]") : null;
  const selector = field === "packageId" ? `input[name="packageId"][value="${value}"]` : 'input[name="drone"]';
  const target = form?.shadowRoot?.querySelector<HTMLInputElement>(selector);
  if (!target) throw new Error("Woningscan request controls are unavailable.");
  target.checked = field === "drone" && source instanceof HTMLInputElement ? source.checked : true;
  target.dispatchEvent(new Event("change", { bubbles: true }));
  if (field === "packageId") form?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function scanProductCard(source: ScanProduct) {
  const product = presentProduct(source);
  return html`
    <article class="product-card product-card--large" id=${product.id}>
      <div class="product-card__top"><span class="eyebrow">${product.shortTitle}</span><small>${product.delivery === "online" ? "Online" : "Ter plaatse"}</small></div>
      <p class="product-card__tagline">${product.tagline}</p>
      <h3>${formatPrice(product)}${product.price ? html` <small>${VAT_LABEL}</small>` : ""}</h3>
      <p class="product-card__price-note">${product.priceNote ?? ""}</p>
      ${product.availability === "coming_soon" ? html`<p class="product-card__availability">Binnenkort beschikbaar</p>` : ""}
      <div class="product-card__details">
        <p>${product.description}</p>
        ${product.availability === "coming_soon" ? html`<p class="eyebrow">Voorzien</p>` : ""}
        <ul>${repeat(product.items, (item) => item, (item) => html`<li>${item}</li>`)}</ul>
        ${product.excludes.length ? html`<p class="eyebrow">Niet inbegrepen</p><ul class="product-card__excludes">${product.excludes.map((item) => html`<li>${item}</li>`)}</ul>` : ""}
        ${product.note ? html`<p class="product-card__note">${product.note}</p>` : ""}
        <p class="product-card__audience">${product.audience}</p>
      </div>
      ${product.availability === "coming_soon" ? html`<button class="button button--outline" type="button" disabled>Binnenkort beschikbaar</button>` : product.delivery === "ter-plaatse"
        ? html`<button class="button button--outline" data-scan-package=${product.id} type="button" aria-pressed="false" @click=${(event: Event) => updateScanChoice(event, "packageId", product.id)}>${product.cta} <span aria-hidden="true">→</span></button>`
        : button(product.ctaTo ?? "/woningscan/quickscan", product.cta, true)}
    </article>
  `;
}
@customElement("dimac-page-woningscan")
class DimacPageWoningscan extends PublicElement {
  render() {
    track("woningscan_view", { page_type: "woningscan" });
    const { rapport, pakket } = parseScanParams(new URLSearchParams(location.search));
    if (rapport) track("woningscan_quickscan_referral", { page_type: "woningscan", item_id: pakket ?? undefined });
    return html`
    ${hero("DIMAC Woningscan", "Van een eerste online inzicht tot een uitgebreide woninginspectie.", "Een woning kopen of renoveren? DIMAC helpt u om de bouwtechnische aandachtspunten en mogelijke renovatiebehoeften beter te begrijpen. Begin gratis online of kies voor een professionele inspectie ter plaatse.", html`<p>DIMAC voert vanuit Diest Woningscans uit in Limburg en Vlaams-Brabant.</p><div class="page-hero__actions button-row">${button("#pakketten", "Vergelijk de vier mogelijkheden")}${button("/woningscan/quickscan", "Start de gratis Quickscan", true)}</div>`)}
    <dimac-scan-situations></dimac-scan-situations>
    ${section("Inhoud", "Wat bekijken we tijdens een bouwtechnische Woningscan?", html`
      <p class="section-lead">Tijdens een visuele inspectie ter plaatse bekijken we onder meer deze onderdelen:</p>
      <div class="checks-grid">${["Dak en zichtbare dakonderdelen", "Gevels en buitenschil", "Vochtproblemen", "Ramen en buitenschrijnwerk", "Isolatie, voor zover visueel beoordeelbaar", "Zichtbare elektrische installatieonderdelen", "Sanitair en zichtbare leidingen", "Verwarming en technische installaties", "Vloeren, muren en plafonds", "Algemene afwerking", "Zichtbare scheurvorming en vervormingen", "Etc"].map((item, index) => html`<div><span>${String(index + 1).padStart(2, "0")}</span>${item}</div>`)}</div>
      <p class="fine-print">Wat we kunnen beoordelen, hangt ook af van de bereikbaarheid en zichtbaarheid van de verschillende onderdelen. Indien u twijfelt over de staat van het dak kan een drone inspectie nuttig zijn.</p>
    `, "section--warm scan-contents")}
    <section id="pakketten" class="scan-packages section--warm"><div class="site-wide">
      <header class="section-heading"><span class="eyebrow">Pakketten</span><h2>Welke Woningscan past bij uw plannen?</h2>
        <p>Vier mogelijkheden, afgestemd op de informatie die u nodig heeft. Alle prijzen ${VAT_LABEL}.</p></header>
      <div class="scan-product-group"><h3>Online — zelf inzicht verkrijgen</h3><div class="product-grid product-grid--two">${repeat(ONLINE_PRODUCTS, (product) => product.id, scanProductCard)}</div></div>
      <div class="scan-product-group"><h3>Ter plaatse — professionele inspectie</h3><div class="product-grid product-grid--two">${repeat(PHYSICAL_PRODUCTS, (product) => product.id, scanProductCard)}</div>
        <label class="drone-option"><input type="checkbox" data-scan-drone @change=${(event: Event) => updateScanChoice(event, "drone")} /><span>Optioneel bij een inspectie ter plaatse: ${DRONE_OPTION.name.toLowerCase()} <strong>+${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}</strong><small>${DRONE_OPTION.text} ${DRONE_OPTION.condition}</small></span></label>
      </div>
      <div class="scan-comparison"><h3>De vier mogelijkheden naast elkaar</h3><p>Het verschil tussen Woningscan en Woningscan Plus: Plus biedt een uitgebreidere beoordeling, fotodocumentatie, een gedetailleerder rapport en meer aandacht voor renovatieplanning en samenhang.</p>
        <div><table><thead><tr><th>Kenmerk</th>${PRODUCTS.map((product) => html`<th scope="col">${product.shortTitle}</th>`)}</tr></thead><tbody>${[
          ["Prijs", "Gratis", formatEuro(getProduct("online-budgetindicator")!.price), formatEuro(getProduct("woningscan")!.price), formatEuro(getProduct("woningscan-plus")!.price)],
          ["Uitvoering", "Online", "Online", "Ter plaatse", "Ter plaatse"],
          ["Renovatiebarometer", "Ja", "Nee", "Nee", "Nee"],
          ["Inspectie door DIMAC", "Nee", "Nee", "Ja", "Ja"],
          ["Digitaal rapport", "Ja", "In ontwikkeling", "Beknopt", "Uitgebreider"],
          ["Budgetindicatie", "Nee", "In ontwikkeling", "Nee", "Nog te bevestigen"],
          ["Fotodocumentatie", "Nee", "Nee", "Nee", "Ja"],
          ["Renovatieaanbevelingen", "Ja", "Nee", "Prioriteiten", "Ja"],
          ["Logische renovatievolgorde", "Nee", "Nee", "Nee", "Ja"],
          ["Beschikbaar", "Ja", "Binnenkort", "Ja", "Ja"],
        ].map(([label, ...values]) => html`<tr><th scope="row">${label}</th>${values.map((value) => html`<td>${value}</td>`)}</tr>`)}</tbody></table></div>
      </div>
    </div></section>
    <dimac-request-form id="aanvraag" type="woningscan"></dimac-request-form>
    ${section("Verloop", "Hoe verloopt een Woningscan?", html`<ol class="scan-steps">${[
      ["Kies uw Woningscan", "Selecteer Woningscan of Woningscan Plus en voeg eventueel de drone-dakscreening toe."],
      ["Plan het woningbezoek", "Na uw aanvraag stemmen we de locatie en een geschikt bezoekmoment af."],
      ["Visuele inspectie ter plaatse", "We bekijken de woning en brengen de zichtbare aandachtspunten volgens het gekozen pakket in kaart."],
      ["Ontvang uw digitaal rapport", "U ontvangt de afgesproken rapportage en gebruikt de bevindingen om uw volgende stappen te bepalen."],
    ].map(([title, text], index) => html`<li><span>${index + 1}.</span><h3>${title}</h3><p>${text}</p></li>`)}</ol>`)}
    ${section("Werkgebied", "Woningscan in Limburg en Vlaams-Brabant", html`<div class="scan-columns"><p>DIMAC voert vanuit Diest bouwtechnische Woningscans uit bij kandidaat-kopers en eigenaars in Limburg en Vlaams-Brabant. Of u nu een woning overweegt te kopen of renovatieplannen heeft voor uw huidige woning: met een Woningscan krijgt u meer inzicht in de zichtbare bouwtechnische aandachtspunten en de stappen die mogelijk volgen.</p><p>Een Woningscan kan ook vóór aankoop, mits toestemming voor toegang tot het pand. De praktische planning stemmen we af op de ligging van de woning en de gekozen Woningscan. Ook een <a class="text-link" href="/totaalrenovaties">totaalrenovatie</a> kan DIMAC achteraf beoordelen, zonder verplichting.</p></div>`, "section--warm")}
    ${section("Goed om te weten", "Wat mag u van een Woningscan verwachten?", html`<div class="scan-columns scan-columns--expectations"><p>De Woningscan is een visuele, niet-destructieve screening van de woning, uitgevoerd vanuit praktische bouwervaring. U krijgt een helder beeld van zichtbare vaststellingen en prioriteiten. Gebreken kunnen daarmee niet uitgesloten worden.</p><ul>${["Geen destructief onderzoek", "Geen garantie dat verborgen gebreken ontdekt worden", "Geen vervanging van wettelijke keuringen of het EPC", "Geen vervanging van een verplicht asbestattest", "Geen gespecialiseerde stabiliteitsstudie of architectenonderzoek", "Geen bindende renovatieofferte of vastgoedwaardebepaling"].map((item) => html`<li><span aria-hidden="true"></span><span>${item}</span></li>`)}</ul></div>`)}
    ${section("Veelgestelde vragen", "Veelgestelde vragen over een Woningscan", html`
      <div class="faq-list">
        ${[
          ["Wat is het verschil tussen de Quickscan en de online budgetraming?", "De gratis Quickscan geeft een renovatiebarometer en aandachtspunten op basis van uw antwoorden, zonder bedragen. De online budgetraming wordt een betalende online dienst die een indicatie geeft van het mogelijke renovatiebudget."],
          ["Wat kost een online budgetraming?", `${formatEuro(getProduct("online-budgetindicator")!.price)} ${VAT_LABEL}, als eenmalige online budgetraming.`],
          ["Wanneer is de online budgetraming beschikbaar?", "De online budgetraming is in ontwikkeling en binnenkort beschikbaar. Er is nog geen datum vastgelegd; bestellen is nog niet mogelijk."],
          ["Wat is het verschil tussen een online analyse en een inspectie ter plaatse?", "Een online analyse steunt op de informatie die u zelf opgeeft. Bij een Woningscan bekijkt een DIMAC-deskundige de woning ter plaatse. Een online analyse biedt daardoor niet dezelfde zekerheid als een plaatsbezoek."],
          ["Wat kost een Woningscan?", `Een Woningscan kost ${formatEuro(getProduct("woningscan")!.price)} ${VAT_LABEL}.`],
          ["Wat kost Woningscan Plus?", `Woningscan Plus kost ${formatEuro(getProduct("woningscan-plus")!.price)} ${VAT_LABEL}.`],
          ["Wat krijg ik extra bij Woningscan Plus?", "Een uitgebreidere beoordeling, fotodocumentatie van relevante vaststellingen, gedetailleerdere aandachtspunten, prioriteiten en aanbevelingen, een logische renovatievolgorde en een uitgebreider digitaal rapport."],
          ["Krijg ik automatisch een renovatiekostenraming?", "Nee. Woningscan en Woningscan Plus bevatten standaard geen uitgebreide kostenraming. Voor een online indicatie van het renovatiebudget komt de afzonderlijke online budgetraming beschikbaar."],
          ["Kan ik een Woningscan laten uitvoeren vóór de aankoop?", "Ja, bij voorkeur voordat u een bindend bod uitbrengt, mits de eigenaar of makelaar toestemming geeft en het pand praktisch toegankelijk is."],
          ["Kan ik een drone-dakscreening toevoegen?", `Ja, bij Woningscan en Woningscan Plus voor +${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}. Niet bij de online producten. ${DRONE_OPTION.condition}`],
          ["Vervangt de Woningscan een wettelijke keuring?", "Nee. De Woningscan is een visuele, niet-destructieve screening. Ze vervangt geen wettelijke keuring, EPC, asbestattest, stabiliteitsstudie of architectenonderzoek."],
          ["Ben ik verplicht DIMAC voor mijn renovatie in te schakelen?", "Nee. Elke Woningscan is een zelfstandige dienst. U gebruikt het advies, ongeacht wie later de werken uitvoert."],
        ].map(([question, answer], index) => html`<details name="woningscan-faq" ?open=${index === 0}><summary>${question}${faqChevron}</summary><p>${answer}</p></details>`)}
      </div>
    `, "section--warm")}
    `;
  }
}

