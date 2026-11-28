import "../pages/home";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-home></dimac-page-home>`, "pages");
