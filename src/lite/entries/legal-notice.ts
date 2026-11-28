import "../pages/legal-notice";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-legal-notice></dimac-page-legal-notice>`, "pages");
