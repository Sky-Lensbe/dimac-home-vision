import { developments, projectCards } from "../project-shared";
import { PublicElement, button, customElement, hero, html, section } from "../shared";

export const page = { path: "/projecten", title: "Onze projecten | DIMAC", description: "Bekijk de vastgoedprojecten van DIMAC." };

@customElement("dimac-page-projects")
class DimacPageProjects extends PublicElement {
  render() {
    return html`
    ${hero("Onze projecten", "Bouwexpertise in de praktijk.", "Ontdek onze projecten in Diest, Herk-de-Stad, Paal, Schaffen en Schulen.")}
    ${section("Projecten", developments.length ? "Onze projecten" : "Projecten volgen binnenkort", developments.length
      ? projectCards(developments)
      : html`<p class="section-lead">We tonen hier enkel projecten die effectief gerealiseerd of in ontwikkeling zijn, met de oorspronkelijke situatie, onze visie, de ingrepen en het resultaat. Deze pagina wordt binnenkort aangevuld.</p><div class="button-row">${button("/woningscan", "Ontdek de Woningscan")}${button("/totaalrenovaties", "Ontdek totaalrenovaties", true)}</div>`, "section--warm")}
    `;
  }
}

