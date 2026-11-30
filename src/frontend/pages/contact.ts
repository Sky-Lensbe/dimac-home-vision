import "../elements/request-form";
import { PublicElement, customElement, hero, html } from "../shared";

export const page = { title: "Contact | Dimac", description: "Neem contact op met Dimac over een Woningscan, totaalrenovatie of vastgoedproject.", needsForms: true };

@customElement("dimac-page-contact")
class DimacPageContact extends PublicElement {
  render() {
    return html`
    ${hero("Contact", "Waarmee kunnen we u helpen?", "Kies de route die het best bij uw vraag past, of stuur ons een algemeen bericht.")}
    <section class="contact-routes"><div class="container contact-routes__grid">
      <a href="/woningscan#pakketten"><span>Woningscan</span><p>Woningscan of Woningscan Plus aanvragen</p><small>Naar de mogelijkheden →</small></a>
      <a href="/totaalrenovaties#intake"><span>Totaalrenovatie</span><p>Uw renovatieplannen bespreken</p><small>Naar de projectintake →</small></a>
    </div></section>
    <dimac-request-form type="contact"></dimac-request-form>
    `;
  }
}

