import { COMPANY } from "../../lib/constants";
import { DimacElement, customElement, html } from "../shared";

@customElement("dimac-footer")
class DimacFooter extends DimacElement {
  render() {
    return html`
      <footer class="site-footer">
        <div class="site-wide">
          <span class="footer-rule" aria-hidden="true"></span>
          <div class="footer-grid">
            <div class="footer-brand">
              <a class="brand" href="/" aria-label="Dimac — home"
                ><img src="${COMPANY.logo}" width="88" height="60" alt=""
              /></a>
              <p>Vastgoed ontwikkelen. Expertise delen. Waarde creëren.</p>
              <a class="footer-cta" href="/woningscan#pakketten"
                >Vraag een Woningscan aan</a
              >
            </div>
            <div>
              <h2>Navigatie</h2>
              <a href="/">Home</a><a href="/projecten">Onze projecten</a
              ><a href="/totaalrenovaties">Totaalrenovaties</a
              ><a href="/woningscan">Woningscan</a><a href="/over">Over Dimac</a
              ><a href="/contact">Contact</a>
            </div>
            <div>
              <h2>Contact</h2>
              <a href="mailto:${COMPANY.email}">${COMPANY.email}</a>
              <p>Regio ${COMPANY.region}</p>
              <a href=${COMPANY.phoneHref}>${COMPANY.phone}</a>
            </div>
          </div>
          <div class="footer-bottom">
            <span
              >© ${new Date().getFullYear()} Dimac. Alle rechten
              voorbehouden.</span
            >
            <nav aria-label="Juridische informatie">
              <a href="/algemene-voorwaarden">Algemene voorwaarden</a
              ><a href="/privacy">Privacyverklaring</a
              ><a href="/cookies">Cookiebeleid</a
              ><a href="/wettelijke-vermeldingen">Wettelijke vermeldingen</a>
            </nav>
          </div>
        </div>
      </footer>
    `;
  }
}
