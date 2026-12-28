import { DimacElement, customElement, html, repeat } from "../shared";
import { findFragment, fragmentId, startNavigation } from "../navigation";

let page: unknown;
let sheets: CSSStyleSheet[];
let pageKey = 0;
/** False on V11 pages: they render their own header and footer inside the page. */
let chrome = true;
let appConstructor: typeof DimacElement | undefined;

function registerApp() {
  @customElement("dimac-app")
  class DimacApp extends DimacElement {
    connectedCallback() {
      this.shadowRoot!.adoptedStyleSheets = sheets;
      super.connectedCallback();
      this.addConnectionEffect(() => {
        const scrollToHash = () => {
          if (!location.hash) return;
          const id = fragmentId(location.hash);
          findFragment(this.shadowRoot, id)?.scrollIntoView();
        };
        const onClick = (event: Event) => {
          const anchor = event.composedPath().find((node) => node instanceof HTMLAnchorElement);
          if (!(anchor instanceof HTMLAnchorElement) || !anchor.hasAttribute("href") || anchor.target || anchor.hasAttribute("download") || event.defaultPrevented
            || (event instanceof MouseEvent && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey))) return;
          const target = new URL(anchor.href);
          const normalized = (path: string) => path.replace(/\/+$/, "") || "/";
          if (target.origin !== location.origin || normalized(target.pathname) !== normalized(location.pathname)
            || target.search !== location.search || !target.hash) return;
          const element = findFragment(this.shadowRoot, fragmentId(target.hash));
          if (!element) return;
          event.preventDefault();
          if (location.hash !== target.hash) location.hash = target.hash;
          element.scrollIntoView();
        };
        window.addEventListener("hashchange", scrollToHash);
        this.addEventListener("click", onClick);
        const stopNavigation = startNavigation(this, mountPage);
        requestAnimationFrame(scrollToHash);
        return () => {
          stopNavigation();
          window.removeEventListener("hashchange", scrollToHash);
          this.removeEventListener("click", onClick);
        };
      });
    }

    render() {
      if (!chrome) return html`<main tabindex="-1">${repeat([pageKey], (key) => key, () => html`${page}`)}</main>`;
      return html`
      <div class="site-shell">
        <dimac-header></dimac-header>
        <main tabindex="-1">${repeat([pageKey], (key) => key, () => html`${page}`)}</main>
        <dimac-footer></dimac-footer>
      </div>
    `;
    }
  }

  return DimacApp;
}

export function mountPage(content: unknown, styles: CSSStyleSheet[], withChrome = true) {
  page = content;
  chrome = withChrome;
  sheets = styles;
  pageKey++;
  const root = document.querySelector("dimac-app");
  if (!root) throw new Error("The site root is missing.");
  if (!customElements.get("dimac-app")) appConstructor = registerApp();
  else if (appConstructor && root instanceof appConstructor) {
    root.shadowRoot!.adoptedStyleSheets = sheets;
    root.requestRender();
  } else throw new Error("The site root has an unexpected element definition.");
}
