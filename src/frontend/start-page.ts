import "./elements/header";
import "./elements/footer";
import { mountPage } from "./elements/app";
import { loadRouteStyles } from "./shared";

export type PageRoute = {
  render: () => unknown;
  style: "pages" | "quickscan" | "admin";
  needsForms: boolean;
};

export function registerPage(url: string, render: () => unknown, style: PageRoute["style"], needsForms = false): PageRoute {
  const route = { render, style, needsForms };
  if ([...document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]')].some((script) => script.src === url)) {
    void startPage(route);
  }
  return route;
}

async function startPage({ render, style, needsForms }: PageRoute) {
  try {
    const sheets = await loadRouteStyles(style, needsForms);
    mountPage(render(), sheets);
  } catch (error) {
    console.error("Failed to load the page.", error);
    const root = document.querySelector("dimac-app");
    if (!root) throw new Error("The site root is missing.", { cause: error });
    const message = document.createElement("p");
    message.setAttribute("role", "alert");
    message.textContent = "De pagina kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.";
    const retry = document.createElement("button");
    retry.textContent = "Opnieuw proberen";
    retry.addEventListener("click", () => location.reload());
    root.replaceChildren(message, retry);
  }
}
