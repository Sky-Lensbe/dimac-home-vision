import { LiteElement, customElement, html, listen, property, repeat } from "@vandeurenglenn/lite";
export { svg } from "lit-html";

const sharedText = document.querySelector<HTMLStyleElement>("#dimac-shared-styles")?.textContent;
if (!sharedText) throw new Error("The inline shared stylesheet is missing.");

const sharedStyles = new CSSStyleSheet();
sharedStyles.replaceSync(sharedText);

export type RouteStyle = "pages" | "quickscan" | "admin";
type StyleName = "pages" | "forms" | "quickscan" | "admin";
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

export async function loadRouteStyles(name: RouteStyle, needsForms = true) {
  const [route, forms] = await Promise.all([loadStyle(name), needsForms ? loadStyle("forms") : undefined]);
  return forms ? [sharedStyles, forms, route] : [sharedStyles, route];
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
