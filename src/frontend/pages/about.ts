import {
  PublicElement,
  button,
  customElement,
  hero,
  html,
  section,
} from "../shared";

export const page = { path: "/over", title: "Over Dimac | Vastgoedontwikkelaar met bouwexpertise", description: "Ontdek de visie en aanpak van DIMAC." };

const preparationImage = "/assets/preparation.webp";

@customElement("dimac-page-about")
class DimacPageAbout extends PublicElement {
  render() {
    return html`
      ${hero(
        "Over Dimac",
        "Vastgoed ontwikkelen. Expertise delen. Waarde creëren.",
        "Dimac is in de eerste plaats een vastgoedontwikkelaar. Wat we leren bij onze eigen projecten, maken we toegankelijk voor wie belangrijke beslissingen neemt over de eigen woning.",
      )}
      <section class="section">
        <div class="container about-intro">
          <div>
            <div>
              <h2 class="eyebrow">Visie</h2>
              <p class="about-intro__title">
                De juiste keuzes bepalen de waarde van morgen.
              </p>
              <p
                class="about-intro__description about-intro__description--spaced"
              >
                Goed vastgoed begint met inzicht: in de mogelijkheden van een
                pand, de technische uitdagingen en de keuzes die op lange
                termijn het verschil maken. Onze ambitie is om vastgoed met
                potentieel te herkennen, doordacht te ontwikkelen en duurzame
                meerwaarde te realiseren.
              </p>
            </div>
            <div>
              <h2 class="eyebrow">Missie</h2>
              <p class="about-intro__description">
                Dimac ontwikkelt eigen vastgoedprojecten, van nieuwbouw tot de
                volledige transformatie van bestaande woningen. Met diezelfde
                praktijkkennis helpen we eigenaars bij totaalrenovaties en
                ondersteunen we kandidaat-kopers en woningeigenaars met
                deskundige Woningscans.
              </p>
            </div>
          </div>
          <img
            src=${preparationImage}
            alt="Technische voorbereiding van een project"
            loading="lazy"
          />
        </div>
      </section>
      ${section(
        "Waar we voor staan",
        "Vijf principes, zichtbaar in ons werk",
        html`<div class="values-list">
          ${[
            ["Doordachtheid", "Eerst begrijpen, dan handelen."],
            [
              "Transparantie",
              "Duidelijkheid over mogelijkheden, beperkingen, kosten en verwachtingen.",
            ],
            [
              "Vakmanschap",
              "Technische expertise gecombineerd met praktische bouwervaring.",
            ],
            [
              "Eigenaarschap",
              "Verantwoordelijkheid nemen voor beslissingen, uitvoering en resultaten.",
            ],
            [
              "Duurzame waardecreatie",
              "Verder kijken dan vandaag, met aandacht voor kwaliteit, levensduur en toekomstig vastgoedpotentieel.",
            ],
          ].map(
            ([title, text]) =>
              html`<div>
                <h3>${title}</h3>
                <p>${text}</p>
              </div>`,
          )}
        </div>`,
        "section--warm",
      )}
      ${section(
        "In de praktijk",
        "Hoe dat zich vertaalt",
        html`<ul class="about-principles">
          ${[
            "Technische analyse vóór uitvoering",
            "Praktische bouwervaring",
            "Doordachte keuzes",
            "Duidelijke communicatie",
            "Een bouwtechnische partner waar je op kan rekenen, vandaag en in de toekomst",
          ].map((item) => html`<li><span></span>${item}</li>`)}
        </ul>`,
      )}
      <section class="about-cta">
        <div class="container">
          <h2>Benieuwd wat wij voor u kunnen betekenen?</h2>
          <p>
            Wilt u inzicht in een woning, of plant u een volledige renovatie?
          </p>
          <div class="button-row">
            ${button("/woningscan", "Ontdek de Woningscan")}${button(
              "/totaalrenovaties#intake",
              "Bespreek uw renovatieplannen",
              true,
            )}
          </div>
        </div>
      </section>
    `;
  }
}

