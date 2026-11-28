import { PublicElement, button, customElement, hero, html } from "../shared";

@customElement("dimac-page-not-found")
class DimacPageNotFound extends PublicElement {
  render() {
    return html`${hero("Pagina niet gevonden", "Deze pagina bestaat niet.", "Controleer het webadres of keer terug naar de startpagina.")}${button("/", "Naar de startpagina")}`;
  }
}

