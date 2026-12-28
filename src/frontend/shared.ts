import { LiteElement, customElement, html, listen, property, repeat } from "@vandeurenglenn/lite";
export { svg } from "lit-html";

const sharedText = document.querySelector<HTMLStyleElement>("#dimac-shared-styles")?.textContent;
if (!sharedText) throw new Error("The inline shared stylesheet is missing.");

const sharedStyles = new CSSStyleSheet();
sharedStyles.replaceSync(sharedText);

export type RouteStyle = "pages" | "quickscan" | "admin" | "v11" | "v11-home";
type V11Sheet = "v11-base" | "v11-pages" | "v11-motion";
type StyleName = "pages" | "forms" | "quickscan" | "admin" | V11Sheet;
const styles = new Map<StyleName, CSSStyleSheet>();
const pendingStyles = new Map<StyleName, Promise<CSSStyleSheet>>();

function loadStyle(name: StyleName): Promise<CSSStyleSheet> {
  const cached = styles.get(name);
  if (cached) return Promise.resolve(cached);
  const pending = pendingStyles.get(name);
  if (pending) return pending;
  const request = fetch(`/frontend/${name}.css`).then(async (response) => {
    if (!response.ok) throw new Error(`Failed to load ${name} styles: HTTP ${response.status}`);
    const sheet = new CSSStyleSheet();
    await sheet.replace(await response.text());
    styles.set(name, sheet);
    return sheet;
  }).finally(() => pendingStyles.delete(name));
  pendingStyles.set(name, request);
  return request;
}

/** V11 pages bring their own header and footer; the shell only needs a neutral <main>. */
const v11Shell = new CSSStyleSheet();
v11Shell.replaceSync(":host{display:block}main{display:block;outline:none}");
const V11_SHEETS: Record<"v11" | "v11-home", V11Sheet[]> = { "v11-home": ["v11-base", "v11-pages"], v11: ["v11-base", "v11-pages", "v11-motion"] };
export const isV11 = (name: RouteStyle): name is "v11" | "v11-home" => name === "v11" || name === "v11-home";

export async function loadRouteStyles(name: RouteStyle, needsForms = true) {
  if (isV11(name)) {
    // The existing request form inside a V11 page keeps its own look, so it still needs its two stylesheets.
    await Promise.all([...V11_SHEETS[name], ...(needsForms ? ["forms", "pages"] as const : [])].map(loadStyle));
    return [v11Shell];
  }
  const [route, forms] = await Promise.all([loadStyle(name), needsForms ? loadStyle("forms") : undefined]);
  return forms ? [sharedStyles, forms, route] : [sharedStyles, route];
}

/** Stylesheets of a V11 page, in the order of the approved design; they must be loaded before the element is created. */
export function v11Styles(name: "v11" | "v11-home") {
  return V11_SHEETS[name].map((sheet) => {
    const loaded = styles.get(sheet);
    if (!loaded) throw new Error(`${sheet} styles must load before component creation.`);
    return loaded;
  });
}

function routeStyles(name: "pages" | "quickscan" | "admin", needsForms = true) {
  const forms = styles.get("forms");
  const route = styles.get(name);
  if (!route || (needsForms && !forms)) throw new Error(`${name} styles must load before component creation.`);
  return forms && needsForms ? [sharedStyles, forms, route] : [sharedStyles, route];
}

export class DimacElement extends LiteElement {
  static get styles() {
    return [sharedStyles];
  }
}

export class PublicElement extends DimacElement {
  static get styles() { return routeStyles("pages", false); }
}

export class RequestFormElement extends DimacElement {
  static get styles() { return routeStyles("pages"); }
}

export class QuickscanElement extends DimacElement {
  static get styles() { return routeStyles("quickscan"); }
}

export class AdminElement extends DimacElement {
  static get styles() { return routeStyles("admin"); }
}

export { customElement, html, listen, property, repeat };

export function section(eyebrow: string, title: string, content: unknown, className = "", id = "") {
  return html`
    <section class="section ${className}" id=${id}>
      <div class="container">
        <div class="section-heading">
          <span class="eyebrow">${eyebrow}</span>
          <h2>${title}</h2>
        </div>
        ${content}
      </div>
    </section>
  `;
}

export function hero(eyebrow: string, title: string, intro: string, content: unknown = "") {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const projectDetail = path.startsWith("/projecten/");
  const currentLabel = projectDetail ? title : path === "/woningscan" ? "Woningscan" : eyebrow;
  return html`
    <section class="page-hero">
      <div class="container page-hero__content">
        <nav class="breadcrumbs" aria-label="Kruimelpad"><a href="/">Home</a><span aria-hidden="true">›</span>${projectDetail ? html`<a href="/projecten">Onze projecten</a><span aria-hidden="true">›</span>` : ""}<span aria-current="page">${currentLabel}</span></nav>
        <span class="eyebrow">${eyebrow}</span>
        <h1>${title}</h1>
        ${intro ? html`<p>${intro}</p>` : ""}
        ${content}
      </div>
    </section>
  `;
}

export function button(href: string, label: string, outline = false) {
  return html`<a class="button ${outline ? "button--outline" : ""}" href=${href}>${label}<span aria-hidden="true">↗</span></a>`;
}
