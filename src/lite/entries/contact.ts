import "../pages/contact";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-contact></dimac-page-contact>`, "pages", true);
