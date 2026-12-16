import { DRONE_OPTION, PRODUCTS, VAT_LABEL, formatEuro, formatPrice, getProduct } from "../../data/woningscan";
import { track } from "../../lib/analytics";
import { PublicElement, customElement, html, repeat } from "../shared";
import { developments, projectCards } from "../project-shared";

export const page = { path: "/", title: "DIMAC | Woningscan Diest, renovatie & vastgoedontwikkeling", description: "Een woning kopen of renoveren? Ontdek de DIMAC Woningscan, totaalrenovaties en vastgoedontwikkeling in regio Diest." };

const heroImage = "/assets/hero-living-web.webp";
const renovationImage = "/assets/total-realisation.webp";

@customElement("dimac-page-home")
class DimacPageHome extends PublicElement {
  render() {
    return html`
    <section class="home-hero" aria-labelledby="hero-title">
      <picture><source srcset="/assets/hero-living-desktop.avif" type="image/avif" media="(min-width: 1024px)" /><source srcset="/assets/hero-living.jpg" media="(min-width: 1024px)" /><source srcset="/assets/hero-living-web.avif" type="image/avif" /><img class="home-hero__image" src=${heroImage} alt="" fetchpriority="high" /></picture>
      <div class="home-hero__shade"></div>
      <div class="site-wide home-hero__content">
        <span class="eyebrow">Vastgoedontwikkeling & bouwexpertise</span>
        <h1 id="hero-title">Vastgoed met potentieel. Ontwikkeld met inzicht.</h1>
        <p>Een woning kopen of renoveren? Maak onderbouwde keuzes dankzij onze praktijkervaring in vastgoedontwikkeling. Met de Woningscan ontdekt u aandachtspunten, renovatieprioriteiten en de stappen die mogelijk volgen.</p>
        <div class="button-row"><a class="button" href="/woningscan" @click=${() => track("woningscan_click", { page_type: "home", cta_label: "Hero Ontdek de Woningscan" })}>Ontdek de Woningscan <span aria-hidden="true">→</span></a><a class="button button--outline" href="/over" @click=${() => track("cta_click", { page_type: "home", cta_label: "Hero Ontdek DIMAC" })}>Ontdek DIMAC</a></div>
        <small>Gratis online Quickscan · Woningscan ter plaatse ${formatEuro(getProduct("woningscan")!.price)} ${VAT_LABEL}</small>
        <a class="home-hero__link" href="/totaalrenovaties" @click=${() => track("cta_click", { page_type: "home", cta_label: "Hero totaalrenovaties" })}>Een volledige renovatie plannen? Ontdek onze totaalrenovaties ↗</a>
      </div>
    </section>

    <section class="home-standard" aria-labelledby="start-title"><div class="home-packages__container">
      <div class="home-packages__heading">
        <h2 id="start-title">Een woning kopen of renoveren? Start met een Woningscan.</h2>
        <p>Een woning kan heel wat mogelijkheden bieden. Maar voordat u koopt of verbouwt, wilt u weten waar u aan begint.</p>
        <p>Welke aandachtspunten zijn zichtbaar? Welke werken hebben prioriteit? En hoe krijgt u meer inzicht in de mogelijke renovatiekosten? De juiste informatie helpt u om betere beslissingen te nemen.</p>
      </div>
      <div class="home-paths">
        <a class="home-path" href="/woningscan?situatie=kopen" @click=${() => track("woningscan_click", { page_type: "home", cta_label: "Pad Ik wil een woning kopen" })}><span>Aankoop</span><h3>Ik wil een woning kopen</h3><p>Bij een aankoop kijkt u verder dan de uitstraling en vraagprijs. Een Woningscan helpt u om zichtbare technische aandachtspunten en mogelijke renovatiebehoeften beter te begrijpen.</p><strong>Bekijk de Woningscan voor uw situatie →</strong></a>
        <a class="home-path" href="/woningscan?situatie=renoveren" @click=${() => track("woningscan_click", { page_type: "home", cta_label: "Pad Ik wil mijn woning renoveren" })}><span>Renovatie</span><h3>Ik wil mijn woning renoveren</h3><p>Niet elke renovatie begint met uitbreken. Eerst bepalen welke werken nodig zijn en in welke volgorde ze best gebeuren, kan onnodig dubbel werk helpen vermijden.</p><strong>Bekijk de Woningscan voor uw situatie →</strong></a>
      </div>
    </div></section>

    <section class="home-packages" aria-labelledby="pakketten-title">
      <div class="home-packages__container">
        <div class="home-packages__heading">
          <span class="eyebrow">DIMAC Woningscan</span>
          <h2 id="pakketten-title">Vier manieren om uw woning beter te begrijpen.</h2>
          <p>Van een gratis eerste analyse tot een uitgebreide inspectie ter plaatse.</p>
        </div>
        <div class="home-packages__grid">
          ${repeat(PRODUCTS, (product) => product.id, (product) => html`
            <article class="home-package">
              <div class="home-package__top">
                <h3>${product.shortTitle}</h3>
                <span>${product.delivery === "online" ? "Online" : "Ter plaatse"}</span>
              </div>
              <p class="home-package__price"><span>${formatPrice(product)}</span>${product.price > 0 ? html`<small>${VAT_LABEL}</small>` : ""}</p>
              <p class="home-package__summary">${product.summary}</p>
              ${product.availability === "coming_soon" || !product.ctaTo
                ? html`<button class="home-packages__button" type="button" disabled aria-disabled="true">Binnenkort beschikbaar</button>`
                : html`<a class="home-packages__button" href=${product.ctaTo} @click=${() => track("woningscan_click", { page_type: "home", cta_label: product.cta, item_id: product.id })}>${product.cta}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg></a>`}
            </article>
          `)}
        </div>
        <p class="home-packages__note">Optioneel bij Woningscan en Woningscan Plus: drone-dakscreening (+${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}). Elke Woningscan is een zelfstandige dienst, zonder verplichting voor latere werken.</p>
        <div class="home-packages__action">
          <a class="home-packages__button home-packages__button--large" href="/woningscan#pakketten" @click=${() => track("woningscan_click", { page_type: "home", cta_label: "Vergelijk de vier mogelijkheden" })}>Vergelijk de vier mogelijkheden<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg></a>
        </div>
      </div>
    </section>

    <section class="home-standard" aria-labelledby="expertise-title"><div class="home-packages__container">
      <div class="home-packages__heading"><span class="eyebrow">Onze expertise</span><h2 id="expertise-title">Vastgoedontwikkeling vanuit praktijkervaring.</h2><p>DIMAC ontwikkelt eigen vastgoedprojecten, van nieuwbouw tot grondige transformaties. Die ervaring vormt ook de basis voor onze Woningscans en totaalrenovaties.</p></div>
      <div class="home-expertise">
        ${[
          ["01", "Vastgoedontwikkeling", "Wij herkennen het potentieel van bestaande panden en realiseren eigen vastgoedontwikkelingen met aandacht voor kwaliteit en toekomstwaarde.", "/projecten", "Onze ontwikkelingsaanpak"],
          ["02", "Totaalrenovaties", "Van technische voorbereiding tot een samenhangende uitvoering. We bekijken een volledige renovatie als één geïntegreerd project.", "/totaalrenovaties", "Ontdek totaalrenovaties"],
          ["03", "Woningscans", "Dezelfde praktische blik op vastgoed, toegepast op de woning die u wilt kopen of renoveren.", "/woningscan", "Ontdek de Woningscan"],
        ].map(([number, title, text, href, label]) => html`<article><span>${number}</span><h3>${title}</h3><p>${text}</p><a href=${href} @click=${() => track("cta_click", { page_type: "home", cta_label: label })}>${label} →</a></article>`)}
      </div>
    </div></section>

    <section class="home-philosophy" aria-labelledby="filosofie-title"><div class="home-packages__container home-philosophy__grid"><h2 id="filosofie-title">Eerst begrijpen.<br /><em>Dan ontwikkelen.</em></h2><div><p>Bij DIMAC begint vastgoedontwikkeling niet bij bouwen, maar bij begrijpen wat een pand nodig heeft en welke mogelijkheden het biedt.</p><p>Technische analyse, bouwervaring en een doordachte voorbereiding vormen de basis van onze aanpak. Want de juiste keuzes vóór de uitvoering bepalen mee de kwaliteit van het resultaat.</p></div></div></section>

    <section class="home-standard" aria-labelledby="ontwikkeling-title"><div class="home-packages__container">
      <div class="home-packages__heading"><span class="eyebrow">${developments.length ? "Onze projecten" : "Eigen vastgoedontwikkeling"}</span><h2 id="ontwikkeling-title">Van vastgoedpotentieel naar duurzame meerwaarde.</h2><p>${developments.length ? "Ontdek onze projecten en bekijk onze bouwexpertise in de praktijk." : "DIMAC ontwikkelt vastgoed voor eigen rekening. Zo verloopt een ontwikkeling bij ons."}</p></div>
      ${developments.length
        ? projectCards(developments.slice(0, 3))
        : html`<ol class="steps-grid">${[
            ["Potentieel beoordelen", "Wij zoeken panden en percelen waar meer mogelijk is dan op het eerste gezicht zichtbaar."],
            ["Mogelijkheden onderzoeken", "Renoveren, transformeren of nieuw bouwen: we kiezen wat het pand en de plek toelaten."],
            ["Doordacht voorbereiden", "Technische analyse, planning en de juiste volgorde van werken vóór de uitvoering start."],
            ["Realiseren", "Uitvoering met aandacht voor techniek, afwerking en duurzame meerwaarde."],
          ].map(([title, text], index) => html`<li><span>0${index + 1}</span><h3>${title}</h3><p>${text}</p></li>`)}</ol>`}
      <a class="home-projects-link" href="/projecten" @click=${() => track("cta_click", { page_type: "home", cta_label: developments.length ? "Bekijk onze projecten" : "Ontdek onze ontwikkelingsaanpak" })}>${developments.length ? "Bekijk onze projecten" : "Ontdek onze ontwikkelingsaanpak"} →</a>
    </div></section>

    <section class="home-renovation"><div class="home-packages__container home-renovation__grid"><div class="home-renovation__image"><img src=${renovationImage} alt="Lichte, gerenoveerde woonruimte" loading="lazy" decoding="async" /></div><div class="home-packages__heading"><span class="eyebrow">Totaalrenovaties</span><h2>Totaalrenovaties met een doordachte aanpak.</h2><p>Een woning volledig vernieuwen vraagt meer dan vakmanschap. Het vraagt overzicht, technische kennis en een goede afstemming tussen de verschillende werken.</p><p>DIMAC combineert zijn ervaring in vastgoedontwikkeling met een gestructureerde aanpak van volledige renovatieprojecten.</p><div class="home-renovation__action"><a class="button button--outline" href="/totaalrenovaties" @click=${() => track("cta_click", { page_type: "home", cta_label: "Bespreek uw renovatieplannen" })}>Bespreek uw renovatieplannen <span aria-hidden="true">→</span></a></div></div></div></section>
    <section class="home-closing"><div class="home-packages__container"><h2>De juiste beslissing begint met inzicht.</h2><p>Of u nu een woning overweegt te kopen, een renovatie wilt voorbereiden of een volledige transformatie plant: DIMAC helpt u de mogelijkheden helder te krijgen.</p><div class="button-row"><a class="button" href="/woningscan" @click=${() => track("woningscan_click", { page_type: "home", cta_label: "Slot Ontdek de Woningscan" })}>Ontdek de Woningscan <span aria-hidden="true">→</span></a><a class="button button--outline" href="/totaalrenovaties" @click=${() => track("cta_click", { page_type: "home", cta_label: "Slot renovatie" })}>Bespreek uw renovatieplannen <span aria-hidden="true">→</span></a></div></div></section>
    `;
  }
}

