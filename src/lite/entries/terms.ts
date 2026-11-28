import "../pages/terms";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-terms></dimac-page-terms>`, "pages");
