import "../pages/woningscan";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-woningscan></dimac-page-woningscan>`, "pages", true);
