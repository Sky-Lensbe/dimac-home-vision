import "../pages/about";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-about></dimac-page-about>`, "pages");
