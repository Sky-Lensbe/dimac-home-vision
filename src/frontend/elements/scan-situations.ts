import { VAT_LABEL, formatEuro, getProduct, type Situation } from "../../data/woningscan";
import { track } from "../../lib/analytics";
import { PublicElement, customElement, html, property, section } from "../shared";

const scanSituations: Record<Situation, { label: string; heading: string; title: string; text: string; questions: string[]; advice: string }> = {
  kopen: {
    label: "Ik wil een woning kopen", heading: "Woninginspectie vóór aankoop", title: "U overweegt een woning te kopen.",
    text: "Een woning kan er verzorgd uitzien en toch bouwtechnische aandachtspunten hebben. Met een Woningscan krijgt u beter inzicht in de toestand van het pand en de mogelijke renovatiebehoeften.",
    questions: ["Welke aandachtspunten zijn er?", "Welke werken verdienen prioriteit?", "Welke renovaties moet ik mogelijk voorzien?"],
    advice: `De gratis Quickscan geeft een eerste inzicht op basis van uw antwoorden. Voor een beoordeling van de zichtbare bouwtechnische toestand vóór aankoop is een Woningscan ter plaatse (${formatEuro(getProduct("woningscan")!.price)} ${VAT_LABEL}) relevant. Woningscan Plus (${formatEuro(getProduct("woningscan-plus")!.price)} ${VAT_LABEL}) biedt uitgebreidere documentatie en renovatievoorbereiding.`,
  },
  renoveren: {
    label: "Ik wil mijn woning renoveren", heading: "Renovatieadvies voor uw bestaande woning", title: "U wilt uw woning renoveren.",
    text: "Een goede renovatie begint met inzicht in de huidige toestand en de volgorde van de werken. Online of ter plaatse: kies het niveau van inzicht dat u nodig heeft.",
    questions: ["Wat moet eerst aangepakt worden?", "Welke werken beïnvloeden elkaar?", "Wat kan de renovatie ongeveer kosten?"],
    advice: `Start eventueel met de gratis Quickscan. Wilt u renovatiekosten online inschatten, dan is de online budgetraming (${formatEuro(getProduct("online-budgetindicator")!.price)} ${VAT_LABEL}) binnenkort beschikbaar. Voor een beoordeling ter plaatse kiest u Woningscan of Woningscan Plus. Een online analyse biedt niet dezelfde zekerheid als een plaatsbezoek.`,
  },
};

@customElement("dimac-scan-situations")
class ScanSituations extends PublicElement {
  @property({ attribute: false }) accessor situation: Situation | null = (() => {
    const value = new URLSearchParams(location.search).get("situatie");
    return value === "kopen" || value === "renoveren" ? value : null;
  })();

  choose(situation: Situation) {
    this.situation = situation;
    const root = this.getRootNode();
    if (root instanceof ShadowRoot) root.querySelector("dimac-request-form[type=woningscan]")?.setAttribute("situation", situation);
    track("woningscan_situation_select", { page_type: "woningscan", item_id: situation });
  }

  render() {
    return section("Voor wie", "Een woning kopen of renoveren? Eerst inzicht, dan beslissen.", html`
      <div class="two-cards scan-situations" role="radiogroup" aria-label="Uw situatie">
        ${(Object.keys(scanSituations) as Situation[]).map((key) => {
          const item = scanSituations[key];
          return html`<article class="text-card ${this.situation === key ? "is-selected" : ""}">
            <svg class="scan-situations__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${key === "kopen" ? html`<circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6M15.5 7.5l2 2L22 5l-2-2"></path>` : html`<path d="M3 10.5 12 3l9 7.5V21H3z"></path><path d="M9 21v-7h6v7"></path>`}</svg>
            <h3 class="eyebrow">${item.heading}</h3><p class="scan-situations__title">${item.title}</p><p>${item.text}</p>
            <ul>${item.questions.map((question) => html`<li>${question}</li>`)}</ul>
            <button type="button" role="radio" aria-checked=${String(this.situation === key)}
              tabindex=${this.situation === key || (!this.situation && key === "kopen") ? "0" : "-1"}
              @keydown=${(event: KeyboardEvent) => {
                if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
                event.preventDefault();
                const current = event.currentTarget as HTMLButtonElement;
                const group = current.closest('[role="radiogroup"]');
                if (!group) return;
                const radios = [...group.querySelectorAll<HTMLButtonElement>('button[role="radio"]')];
                const direction = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
                const next = radios[(radios.indexOf(current) + direction + radios.length) % radios.length];
                next.focus();
                next.click();
              }}
              @click=${() => this.choose(key)}>${this.situation === key ? "✓ " : ""}${item.label}.</button>
          </article>`;
        })}
      </div>
      <div aria-live="polite">${this.situation ? html`<p class="scan-situations__advice">${scanSituations[this.situation].advice} U kiest uiteraard zelf. <a href="#pakketten">Vergelijk de mogelijkheden</a></p>` : ""}</div>
    `);
  }
}
