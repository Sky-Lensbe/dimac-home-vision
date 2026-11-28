import { getDevelopment } from "../data/developments";
import { ALLOW_INDEXING, absoluteUrl } from "../lib/site";
import { DimacElement, defineElement, html, loadRouteStyles } from "./shared";

class DimacApp extends DimacElement {
  page: unknown = null;
  routeError = "";
  routeRevision = 0;

  connectedCallback() {
    super.connectedCallback();
    this.addConnectionEffect(() => {
      const onPopState = () => { void this.loadCurrentRoute(); };
      const onClick = (event: Event) => {
        const anchor = event.composedPath().find((node) => node instanceof HTMLAnchorElement) as HTMLAnchorElement | undefined;
        if (!anchor || anchor.target || anchor.origin !== window.location.origin || event.defaultPrevented) return;
        const target = new URL(anchor.href);
        if (target.pathname === window.location.pathname && target.search === window.location.search) {
          if (target.hash) {
            const element = this.shadowRoot?.getElementById(decodeURIComponent(target.hash.slice(1)));
            if (element) {
              event.preventDefault();
              history.pushState({}, "", target.hash);
              element.scrollIntoView();
            }
          }
          return;
        }
        event.preventDefault();
        history.pushState({}, "", `${target.pathname}${target.search}${target.hash}`);
        void this.loadCurrentRoute(target.pathname, target.hash);
      };
      window.addEventListener("popstate", onPopState);
      this.addEventListener("click", onClick);
      void this.loadCurrentRoute();
      return () => {
        window.removeEventListener("popstate", onPopState);
        this.removeEventListener("click", onClick);
      };
    });
  }

  normalizePath(path: string) {
    let normalized = path.replace(/\/+$/, "") || "/";
    if (normalized.startsWith("/diensten/")) normalized = "/totaalrenovaties";
    else if (normalized.startsWith("/realisaties/")) normalized = "/projecten";
    return normalized;
  }

  updateMetadata(path: string) {
    const project = path.startsWith("/projecten/") ? getDevelopment(path.split("/").filter(Boolean).pop()) : undefined;
    const pages: Record<string, [string, string]> = {
      "/": ["DIMAC | Woningscan Diest, renovatie & vastgoedontwikkeling", "Een woning kopen of renoveren? Ontdek de DIMAC Woningscan, totaalrenovaties en vastgoedontwikkeling in regio Diest."],
      "/projecten": ["Onze projecten | DIMAC", "Bekijk de vastgoedprojecten van DIMAC."],
      "/totaalrenovaties": ["Totaalrenovaties | DIMAC", "Een totaalrenovatie met een doordachte aanpak, technische voorbereiding en duidelijke afstemming."],
      "/woningscan": ["Woningscan & Quickscan | DIMAC", "Gratis online Quickscan en bouwtechnische Woningscan vanuit Diest."],
      "/woningscan/quickscan": ["Gratis Renovatiecheck & Quickscan | DIMAC", "Ontdek met de gratis DIMAC Quickscan mogelijke renovatieaandachtspunten."],
      "/over": ["Over Dimac | Vastgoedontwikkelaar met bouwexpertise", "Ontdek de visie en aanpak van DIMAC."],
      "/contact": ["Contact | Dimac", "Neem contact op met Dimac over een Woningscan, totaalrenovatie of vastgoedproject."],
      "/privacy": ["Privacyverklaring | Dimac", "Hoe DIMAC uw persoonsgegevens verwerkt en welke rechten u heeft."],
      "/cookies": ["Cookiebeleid | Dimac", "Welke browseropslag DIMAC gebruikt op deze website."],
      "/algemene-voorwaarden": ["Algemene voorwaarden | Dimac", "Voor de Quickscan, Woningscan en Woningscan Plus van DIMAC."],
      "/wettelijke-vermeldingen": ["Wettelijke vermeldingen | Dimac", "Officiële bedrijfsgegevens en verantwoordelijkheden van DIMAC."],
      "/admin/quickscan": ["Quickscan-dashboard | DIMAC", "Beveiligd beheer van Quickscan-aanvragen."],
    };
    const [title, description] = project
      ? [`${project.name}, ${project.location} | Dimac`, project.summary ?? `Bekijk het project van DIMAC in ${project.location}.`]
      : pages[path] ?? ["Pagina niet gevonden | Dimac", "De gevraagde pagina werd niet gevonden."];
    document.title = title;
    const setMeta = (selector: string, value: string) => {
      const meta = document.querySelector<HTMLMetaElement>(selector);
      if (meta) meta.content = value;
    };
    setMeta('meta[name="description"]', description);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', description);
    setMeta('meta[property="og:url"]', absoluteUrl(path));
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = absoluteUrl(path);
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const knownPage = Boolean(project) || Object.prototype.hasOwnProperty.call(pages, path);
    if (robots) robots.content = path === "/admin/quickscan" || !knownPage || !ALLOW_INDEXING ? "noindex, nofollow" : "index, follow";
  }

  async loadCurrentRoute(path = window.location.pathname, hash = window.location.hash) {
    const normalizedPath = this.normalizePath(path);
    if (normalizedPath !== window.location.pathname) {
      history.replaceState({}, "", `${normalizedPath}${window.location.search}${hash}`);
    }
    this.updateMetadata(normalizedPath);
    const revision = ++this.routeRevision;
    this.page = null;
    this.routeError = "";
    this.requestRender();

    try {
      let page: unknown;
      let sheets: CSSStyleSheet[];
      if (normalizedPath === "/woningscan/quickscan") {
        [sheets] = await Promise.all([loadRouteStyles("quickscan"), import("./quickscan")]);
        page = html`<dimac-quickscan></dimac-quickscan>`;
      } else if (normalizedPath === "/admin/quickscan") {
        [sheets] = await Promise.all([loadRouteStyles("admin"), import("./admin")]);
        page = html`<dimac-admin></dimac-admin>`;
      } else if (normalizedPath === "/") {
        const [routeSheets, { homePage }] = await Promise.all([loadRouteStyles("pages", false), import("./home")]);
        sheets = routeSheets;
        page = homePage();
      } else {
        const [routeSheets, { publicPage }] = await Promise.all([loadRouteStyles("pages"), import("./pages")]);
        sheets = routeSheets;
        page = publicPage(normalizedPath);
      }

      if (revision !== this.routeRevision) return;
      this.shadowRoot!.adoptedStyleSheets = sheets;
      this.page = page;
      this.requestRender();
      await this.rendered;
      requestAnimationFrame(() => {
        if (revision !== this.routeRevision) return;
        if (hash) this.shadowRoot?.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
        else window.scrollTo({ top: 0, behavior: "instant" });
      });
    } catch (error) {
      if (revision !== this.routeRevision) return;
      console.error(`Failed to load page module for ${normalizedPath}.`, error);
      this.routeError = "Deze pagina kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.";
      this.requestRender();
    }
  }

  render() {
    return html`
      <div class="site-shell">
        <dimac-header></dimac-header>
        <main>
          ${this.page ?? (this.routeError
            ? html`<section class="section"><div class="container container--narrow"><p class="notice notice--warning" role="alert">${this.routeError}</p><button class="button" @click=${() => { void this.loadCurrentRoute(); }}>Opnieuw proberen</button></div></section>`
            : html`<div class="route-loading" role="status" aria-label="Pagina laden"><span></span><span></span><span></span></div>`)}
        </main>
        <dimac-footer></dimac-footer>
      </div>
    `;
  }
}

defineElement("dimac-app", DimacApp);
