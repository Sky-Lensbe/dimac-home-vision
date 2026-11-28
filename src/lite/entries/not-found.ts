import "../pages/not-found";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-not-found></dimac-page-not-found>`, "pages");
