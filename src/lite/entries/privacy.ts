import "../pages/privacy";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-privacy></dimac-page-privacy>`, "pages");
