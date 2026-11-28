import "../pages/cookies";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-cookies></dimac-page-cookies>`, "pages");
