import "../pages/admin";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-admin></dimac-page-admin>`, "admin", true);
