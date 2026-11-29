import { PublicElement, button, customElement, hero, html } from "../shared";

export const page = { path: "/", title: "Pagina niet gevonden | Dimac", description: "De gevraagde pagina werd niet gevonden.", kind: "not-found", noindex: true };

@customElement("dimac-page-not-found")
class DimacPageNotFound extends PublicElement {
  render() {
    return html`${hero("Pagina niet gevonden", "Deze pagina bestaat niet.", "Controleer het webadres of keer terug naar de startpagina.")}${button("/", "Naar de startpagina")}`;
  }
}

