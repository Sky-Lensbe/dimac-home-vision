import "../pages/renovation";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-renovation></dimac-page-renovation>`, "pages", true);
