import { track } from "../../lib/analytics";
import { DimacElement, customElement, html, listen, property } from "../shared";
import { COMPANY } from "../../lib/constants";

@customElement("dimac-header")
class DimacHeader extends DimacElement {
  @property({ attribute: false }) accessor open = false;

  @listen("popstate", { target: "window" })
  @listen("dimac-navigation", { target: "window" })
  onNavigation() {
    this.open = false;
    this.requestRender();
  }

  @listen("click")
  onClick(event: Event) {
    if (event.composedPath().some((node) => node instanceof HTMLAnchorElement))
      this.onNavigation();
  }

  toggleMenu = () => {
    this.open = !this.open;
  };

  render() {
    const currentPath = location.pathname.replace(/\/+$/, "") || "/";
    const nav = [
      ["/", "Home"],
      ["/projecten", "Onze projecten"],
      ["/totaalrenovaties", "Totaalrenovaties"],
      ["/woningscan", "Woningscan"],
      ["/over", "Over Dimac"],
      ["/contact", "Contact"],
    ];
    return html`
      <header class="site-header">
        <div class="site-wide site-header__inner">
          <a class="brand" href="/" aria-label="Dimac — home"
            ><img src="${COMPANY.logo}" width="88" height="60" alt=""
          /></a>
          <nav class="desktop-nav" aria-label="Hoofdnavigatie">
            ${nav.map(
              ([href, label]) =>
                html`<a
                  href=${href}
                  class=${href === "/"
                    ? currentPath === "/"
                      ? "is-active"
                      : ""
                    : currentPath === href || currentPath.startsWith(`${href}/`)
                      ? "is-active"
                      : ""}
                  >${label}</a
                >`,
            )}
          </nav>
          <a
            class="header-cta"
            href="/woningscan#pakketten"
            @click=${() =>
              track("navigation_cta_click", {
                page_type: "navigatie",
                cta_label: "Vraag een Woningscan aan",
              })}
            >Vraag een Woningscan aan</a
          >
          <button
            class="menu-toggle"
            @click=${this.toggleMenu}
            aria-label=${this.open ? "Menu sluiten" : "Menu openen"}
            aria-expanded=${String(this.open)}
            aria-controls="mobile-menu"
          >
            ${this.open ? "×" : "☰"}
          </button>
        </div>
        ${this.open
          ? html`<nav
              id="mobile-menu"
              class="mobile-nav site-wide"
              aria-label="Mobiele navigatie"
            >
              ${nav.map(
                ([href, label]) => html`<a href=${href}>${label}</a>`,
              )}<a
                class="header-cta"
                href="/woningscan#pakketten"
                @click=${() =>
                  track("navigation_cta_click", {
                    page_type: "navigatie",
                    cta_label: "Vraag een Woningscan aan",
                  })}
                >Vraag een Woningscan aan</a
              >
            </nav>`
          : ""}
      </header>
    `;
  }
}
