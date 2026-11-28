import { PublicElement, button, customElement, html } from "../shared";

@customElement("dimac-cta")
class DimacCta extends PublicElement {
  render() {
    return html`
      
      <section class="closing-cta"><div class="container">
        <span class="eyebrow">DIMAC</span><h2>${this.getAttribute("title") ?? ""}</h2>
        <p>${this.getAttribute("description") ?? ""}</p>
        ${button(this.getAttribute("href") ?? "/contact", this.getAttribute("label") ?? "Neem contact op")}
      </div></section>
    `;
  }
}

