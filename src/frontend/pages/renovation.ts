import { track } from "../../lib/analytics";
import "../elements/request-form";
import { PublicElement, button, customElement, hero, html, section } from "../shared";
import { faqChevron } from "./faq";

export const page = { path: "/totaalrenovaties", title: "Totaalrenovaties | DIMAC", description: "Een totaalrenovatie met een doordachte aanpak, technische voorbereiding en duidelijke afstemming.", needsForms: true };

const renovationImage = "/assets/total-realisation.webp";

@customElement("dimac-page-renovation")
class DimacPageRenovation extends PublicElement {
  render() {
    track("renovation_view", { page_type: "totaalrenovaties" });
    return html`
    ${hero("Totaalrenovaties", "Totaalrenovaties met een doordachte aanpak.", "Een woning volledig renoveren vraagt meer dan vakmanschap alleen. Het vraagt inzicht, een duidelijke planning en een goede afstemming tussen de verschillende werken.", html`<p>Bij Dimac combineren we onze ervaring in vastgoedontwikkeling met een gestructureerde aanpak van totaalrenovaties.</p><div class="page-hero__actions">${button("#intake", "Bespreek uw renovatieplannen")}</div>`)}
    <section class="section"><div class="container renovation-intro"><div><img src=${renovationImage} alt="Totaalrenovatie van een bestaande woning" loading="lazy" decoding="async" /></div><div class="renovation-intro__items">${[
      ["Wat een totaalrenovatie inhoudt", "Een totaalrenovatie vernieuwt een woning grondig: structuur en schil, technieken zoals elektriciteit, sanitair en verwarming, en de afwerking. Die onderdelen worden samen bekeken in plaats van als losse opdrachten."],
      ["Waarom de volgorde van werken telt", "Leidingen vóór vloeren, dichting vóór afwerking, isolatie afgestemd op ventilatie. Een verkeerde volgorde betekent later opnieuw openbreken wat net klaar was."],
      ["Disciplines die op elkaar aansluiten", "Elke discipline beïnvloedt de volgende. Wij bewaken die aansluitingen, zodat details en overgangen kloppen."],
      ["Technische voorbereiding", "We starten met een analyse van het pand. Wat is de staat, wat zijn de beperkingen, waar liggen de kansen? Dat is dezelfde aanpak als bij onze eigen ontwikkelingen."],
      ["Heldere afspraken over planning en scope", "Vóór de uitvoering weet u wat er gebeurt, in welke volgorde en wat binnen of buiten de opdracht valt."],
    ].map(([title, text]) => html`<div><h2>${title}</h2><p>${text}</p></div>`)}</div></div></section>
    ${section("Verloop", "Van analyse tot uitvoering", html`<ol class="steps-grid">${[
      ["Kennismaking", "We bespreken uw woning, plannen en verwachtingen."], ["Analyse", "Technische beoordeling van het pand en de mogelijkheden."],
      ["Plan en scope", "Een samenhangend renovatieplan met duidelijke afspraken."], ["Planning", "De werken krijgen een volgorde die technisch klopt."],
      ["Uitvoering", "De disciplines worden vanuit één plan op elkaar afgestemd."], ["Oplevering", "Aansluitingen en details worden samen overlopen."],
    ].map(([title, text], index) => html`<li><span>0${index + 1}</span><h3>${title}</h3><p>${text}</p></li>`)}</ol><p class="fine-print">Eerst inzicht in de staat en kosten? <a class="text-link" href="/woningscan?pakket=woningscan-plus#aanvraag">Bekijk Woningscan Plus</a>.</p>`, "section--warm")}
    <dimac-request-form id="intake" type="renovation"></dimac-request-form>
    ${section("Vragen", "Veelgestelde vragen", html`
      <div class="faq-list">
        <details name="renovation-faq" open><summary>Voeren jullie ook kleinere renovatiewerken uit?${faqChevron}</summary><p>Onze focus ligt op volledige renovaties waarbij meerdere disciplines samenkomen. Voor afzonderlijke kleine werken zijn wij niet de juiste partner.</p></details>
        <details name="renovation-faq"><summary>Is een Woningscan nodig vóór een totaalrenovatie?${faqChevron}</summary><p>Niet verplicht. Een Woningscan Plus geeft u wel vooraf inzicht in de prioriteiten en een logische renovatievolgorde, wat helpt om uw renovatie realistisch te plannen.</p></details>
        <details name="renovation-faq"><summary>Wat gebeurt er na mijn aanvraag?${faqChevron}</summary><p>We bekijken uw informatie en nemen contact op voor een eerste gesprek. Daarin bespreken we of en hoe we u het best kunnen helpen.</p></details>
      </div>
    `, "section--warm")}
    `;
  }
}

