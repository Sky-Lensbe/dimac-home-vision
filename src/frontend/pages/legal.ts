import { COMPANY } from "../../lib/constants";
import { LEGAL_POLICY } from "../../data/legal";
import { html } from "../shared";

export function legalPage(path: string, page: { title: string; intro: string; sections: [string, string][] }) {
  const sectionId = (title: string) => ({
    "Wie is verantwoordelijk?": "verantwoordelijke",
    "Welke gegevens verwerken wij?": "gegevens",
    "Doeleinden en rechtsgronden": "doeleinden",
    "Uw rapport en e-maillevering": "rapportlevering",
    "Vrijwillige commerciële toestemming": "marketing",
    "Toegang en technische dienstverleners": "dienstverleners",
    "Gegevenslocaties en internationale doorgiften": "doorgiften",
    "Automatische woninganalyse": "automatische-analyse",
    "Uw privacyrechten": "rechten",
    "Klachten en browseropslag": "klachten",
    "Beveiligde beheerderssessie": "beheer",
    "Gebeurtenissen zonder externe tracking": "events",
    "Lettertypen": "lettertypes",
    "Uw browseropslag beheren": "beheer-opslag",
    "Onderneming en toepassingsgebied": "onderneming",
    "Gratis online Quickscan": "quickscan",
    "Diensten, prijzen en onderzoeksomvang": "diensten-prijzen",
    "Aanvraag en contractsluiting": "aanvraag",
    "Uitvoering en rapportlevering": "uitvoering",
    "Betaling": "betaling",
    "Annulering en afspraakwijzigingen": "annulering",
    "Herroepingsrecht voor consumenten": "herroepingsrecht",
    "Modelformulier voor herroeping": "modelformulier",
    "Optionele drone-dakscreening": "drone",
    "Rapporten en aansprakelijkheid": "aansprakelijkheid",
    "Klachten en toepasselijk recht": "klachten",
    "Officiële bedrijfsgegevens": "bedrijfsgegevens",
    "Verantwoordelijkheden": "verantwoordelijkheden",
    "Juridische documenten": "documenten",
  } as Record<string, string>)[title] ?? title.toLowerCase().replace(/\s+/g, "-");
  return html`
    <header class="legal-header"><div class="container container--narrow">
      <nav aria-label="Broodkruimel"><a href="/">Home</a> / ${page.title}</nav>
      <p class="eyebrow">DIMAC · Juridische informatie</p><h1>${page.title}</h1>
      <p>${page.intro}</p><p class="legal-header__date">Laatst gewijzigd: <time datetime=${LEGAL_POLICY.updated}>10 november 2026</time></p>
      <p class="legal-header__notice">Concept in preview. Nog niet definitief juridisch goedgekeurd; openstaande juridische en technische controles moeten vóór publieke lancering worden afgerond.</p>
    </div></header>
    <div class="container container--narrow legal-body">
      <nav class="legal-toc" aria-label="Inhoudsopgave"><h2>Inhoud</h2><ol>${page.sections.map(([title], index) => html`<li><a href="#${sectionId(title)}">${index + 1}. ${title}</a></li>`)}</ol></nav>
      <div class="legal-content">${page.sections.map(([title, text], index) => html`<article id=${sectionId(title)}><h2>${index + 1}. ${title}</h2>
        ${path === "/wettelijke-vermeldingen" && title === "Officiële bedrijfsgegevens" ? html`<dl class="legal-company">
          <dt>Vennootschap</dt><dd>${COMPANY.legalName}</dd>
          <dt>Maatschappelijke zetel</dt><dd>${COMPANY.street}<br />${COMPANY.postalCode} ${COMPANY.city}<br />${COMPANY.country}</dd>
          <dt>Ondernemingsnummer</dt><dd>${COMPANY.enterpriseNumber}</dd>
          <dt>Btw-nummer</dt><dd>${COMPANY.vatNumber}</dd>
          <dt>Telefoon</dt><dd><a href=${COMPANY.phoneHref}>${COMPANY.phone}</a></dd>
          <dt>E-mail</dt><dd><a href=${`mailto:${COMPANY.email}`}>${COMPANY.email}</a></dd>
          <dt>Website</dt><dd><a href=${COMPANY.url}>${COMPANY.displayDomain}</a></dd>
        </dl>` : path === "/wettelijke-vermeldingen" && title === "Juridische documenten" ? html`
          <p>De <a href="/algemene-voorwaarden">algemene voorwaarden</a> betreffen de Quickscan, Woningscan, Woningscan Plus en optionele drone-dakscreening. Totaalrenovaties en vastgoedontwikkeling worden afzonderlijk overeengekomen.</p>
          <p>Meer informatie vindt u in de <a href="/privacy">privacyverklaring</a> en het <a href="/cookies">cookiebeleid</a>. Voor consumenten is er informatie over het <a href="/algemene-voorwaarden#herroepingsrecht">herroepingsrecht</a> met een <a href="/algemene-voorwaarden#modelformulier">modelformulier</a>.</p>
        ` : text.split("\n\n").map((paragraph) => html`<p>${paragraph}</p>`)}
        ${path === "/algemene-voorwaarden" && title === "Modelformulier voor herroeping" ? html`<a href="/modelformulier-herroeping.txt" download>Download het modelformulier (tekstbestand)</a>` : ""}
        ${path === "/algemene-voorwaarden" && title === "Herroepingsrecht voor consumenten" ? html`<p>Officiële toelichting: <a href="https://consumerconnect.be/nl/themas/aankoop-product-of-dienst/herroepingsrecht/aankoop-op-afstand/algemene-regel" target="_blank" rel="noopener noreferrer">FOD Economie — herroepingsrecht</a>.</p>` : ""}
        ${path === "/privacy" && title === "Klachten en browseropslag" ? html`<p><a href="https://www.gegevensbeschermingsautoriteit.be/burger" target="_blank" rel="noopener noreferrer">Gegevensbeschermingsautoriteit</a> · <a href="/cookies">Cookiebeleid</a></p>` : ""}
      </article>`)}</div>
      <nav class="legal-links" aria-label="Juridische pagina's"><a href="/algemene-voorwaarden">Algemene voorwaarden</a><a href="/privacy">Privacyverklaring</a><a href="/cookies">Cookiebeleid</a><a href="/wettelijke-vermeldingen">Wettelijke vermeldingen</a></nav>
    </div>
  `;
}