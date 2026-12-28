import { isV11, loadRouteStyles, type DimacElement } from "./shared";
import type { PageRoute } from "./start-page";

type ScrollPosition = { x: number; y: number };

export function fragmentId(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
    return hash.slice(1);
  }
}

export function findFragment(root: ShadowRoot | null | undefined, id: string): Element | null {
  if (!root) return null;
  const target = root.getElementById(id);
  if (target) return target;
  for (const element of root.querySelectorAll("*")) {
    const nested = findFragment(element.shadowRoot, id);
    if (nested) return nested;
  }
  return null;
}

function samePage(a: URL, b: URL) {
  const normalize = (path: string) => path.replace(/\/+$/, "") || "/";
  return a.origin === b.origin && normalize(a.pathname) === normalize(b.pathname) && a.search === b.search;
}

function scrollPosition(state: unknown): ScrollPosition | undefined {
  if (!state || typeof state !== "object" || !("__dimacScroll" in state)) return;
  const position = state.__dimacScroll;
  if (!position || typeof position !== "object" || !("x" in position) || !("y" in position)
    || typeof position.x !== "number" || typeof position.y !== "number") return;
  return { x: position.x, y: position.y };
}

function updateHead(source: Document) {
  document.title = source.title;
  for (const selector of [
    'meta[name="description"]', 'meta[name="robots"]', 'link[rel="canonical"]',
    'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[property="og:url"]',
    'script[type="application/ld+json"][data-page-breadcrumbs]',
  ]) {
    const incoming = source.head.querySelector(selector);
    const current = document.head.querySelector(selector);
    if (incoming && current) current.replaceWith(incoming.cloneNode(true));
    else if (incoming) document.head.append(incoming.cloneNode(true));
    else current?.remove();
  }
  const slug = source.documentElement.dataset.projectSlug;
  if (slug) document.documentElement.dataset.projectSlug = slug;
  else delete document.documentElement.dataset.projectSlug;
}

async function loadPage(url: URL, signal: AbortSignal) {
  const response = await fetch(url.href, { signal });
  if (!response.ok) throw new Error(`Page request failed: HTTP ${response.status}`);
  if (!response.headers.get("content-type")?.toLowerCase().includes("text/html")) throw new Error("The destination is not an HTML page.");
  const finalUrl = new URL(response.url);
  if (finalUrl.origin !== location.origin) throw new Error("The destination redirected to another origin.");
  finalUrl.hash = url.hash;
  const source = new DOMParser().parseFromString(await response.text(), "text/html");
  const script = source.querySelector<HTMLScriptElement>('script[type="module"][src]');
  if (!script) throw new Error("The destination has no page module.");
  const scriptUrl = new URL(script.getAttribute("src")!, finalUrl);
  if (scriptUrl.origin !== location.origin || !scriptUrl.pathname.startsWith("/frontend/") || !scriptUrl.pathname.endsWith(".js")) {
    throw new Error("The destination has an invalid page module.");
  }
  const module: { route?: PageRoute } = await import(scriptUrl.href);
  const route = module.route;
  if (!route || typeof route.render !== "function" || !["pages", "quickscan", "admin", "v11", "v11-home"].includes(route.style)
    || typeof route.needsForms !== "boolean") throw new Error("The page module has an invalid route.");
  const styles = await loadRouteStyles(route.style, route.needsForms);
  return { source, finalUrl, route, styles };
}

export function startNavigation(app: DimacElement, mountPage: (content: unknown, styles: CSSStyleSheet[], chrome?: boolean) => void) {
  let displayedUrl = new URL(location.href);
  let revision = 0;
  let controller: AbortController | undefined;
  let restoring = false;
  let nextEntry = 0;
  const positions = new Map<string, ScrollPosition>();
  const currentState = () => history.state && typeof history.state === "object" ? history.state : {};
  const ensureEntryKey = () => {
    const state = currentState();
    if (typeof state.__dimacEntry === "string") return state.__dimacEntry;
    const key = `${performance.timeOrigin}:${++nextEntry}`;
    history.replaceState({ ...state, __dimacEntry: key }, "");
    return key;
  };
  let entryKey = ensureEntryKey();
  const previousRestoration = history.scrollRestoration;
  history.scrollRestoration = "manual";

  const saveScroll = () => {
    if (restoring || !samePage(displayedUrl, new URL(location.href))) return;
    positions.set(entryKey, { x: window.scrollX, y: window.scrollY });
  };
  const persistScroll = () => {
    if (restoring || !samePage(displayedUrl, new URL(location.href))) return;
    saveScroll();
    history.replaceState({ ...currentState(), __dimacScroll: positions.get(entryKey) }, "");
  };
  const scroll = (url: URL, position?: ScrollPosition) => {
    if (position) window.scrollTo({ left: position.x, top: position.y, behavior: "instant" });
    else if (url.hash) {
      const id = fragmentId(url.hash);
      const target = findFragment(app.shadowRoot, id);
      if (target) target.scrollIntoView();
      else window.scrollTo({ top: 0, behavior: "instant" });
    } else window.scrollTo({ top: 0, behavior: "instant" });
  };
  const cancel = () => {
    revision++;
    controller?.abort();
    controller = undefined;
    restoring = false;
    app.removeAttribute("aria-busy");
  };
  const navigate = async (target: URL, fromHistory: boolean, position?: ScrollPosition) => {
    cancel();
    const current = revision;
    controller = new AbortController();
    app.setAttribute("aria-busy", "true");
    try {
      const loaded = await loadPage(target, controller.signal);
      if (current !== revision) return;
      if (!fromHistory) {
        persistScroll();
        history.pushState({}, "", loaded.finalUrl);
        entryKey = ensureEntryKey();
      } else if (loaded.finalUrl.href !== location.href) {
        history.replaceState(history.state, "", loaded.finalUrl);
      }
      updateHead(loaded.source);
      restoring = true;
      mountPage(loaded.route.render(), loaded.styles, !isV11(loaded.route.style));
      displayedUrl = new URL(location.href);
      window.dispatchEvent(new Event("dimac-navigation"));
      await app.rendered;
      if (current !== revision) return;
      app.shadowRoot?.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
      requestAnimationFrame(() => {
        if (current !== revision) return;
        scroll(displayedUrl, position);
        restoring = false;
        saveScroll();
      });
    } catch (error) {
      if (current !== revision) return;
      console.error("Client navigation failed; loading the page normally.", error);
      location.assign(target.href);
    } finally {
      if (current === revision) app.removeAttribute("aria-busy");
    }
  };
  const onClick = (event: Event) => {
    const anchor = event.composedPath().find((node) => node instanceof HTMLAnchorElement);
    if (!(anchor instanceof HTMLAnchorElement) || !anchor.hasAttribute("href")) return;
    const target = new URL(anchor.href);
    if (event.defaultPrevented) {
      if (samePage(target, new URL(location.href)) && target.hash) cancel();
      return;
    }
    if (anchor.target || anchor.hasAttribute("download") || anchor.relList.contains("external")
      || (event instanceof MouseEvent && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey))
      || target.origin !== location.origin || !["http:", "https:"].includes(target.protocol)
      || (/\.[^/]+$/.test(target.pathname) && !target.pathname.endsWith(".html"))) return;
    if (samePage(target, new URL(location.href)) && target.hash) return;
    event.preventDefault();
    void navigate(target, false);
  };
  const onPopState = (event: PopStateEvent) => {
    const target = new URL(location.href);
    entryKey = ensureEntryKey();
    const position = positions.get(entryKey) ?? scrollPosition(event.state);
    if (samePage(target, displayedUrl)) {
      cancel();
      displayedUrl = target;
      restoring = true;
      const current = revision;
      requestAnimationFrame(() => {
        if (current !== revision) return;
        scroll(target, position);
        restoring = false;
      });
    } else void navigate(target, true, position);
  };
  const onHashChange = () => {
    const target = new URL(location.href);
    if (samePage(target, displayedUrl)) {
      entryKey = ensureEntryKey();
      displayedUrl = target;
    }
  };
  app.addEventListener("click", onClick);
  window.addEventListener("popstate", onPopState);
  window.addEventListener("hashchange", onHashChange);
  window.addEventListener("scroll", saveScroll, { passive: true });
  window.addEventListener("pagehide", persistScroll);
  return () => {
    cancel();
    history.scrollRestoration = previousRestoration;
    app.removeEventListener("click", onClick);
    window.removeEventListener("popstate", onPopState);
    window.removeEventListener("hashchange", onHashChange);
    window.removeEventListener("scroll", saveScroll);
    window.removeEventListener("pagehide", persistScroll);
  };
}
