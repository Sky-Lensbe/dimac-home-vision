import "../pages/projects";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-projects></dimac-page-projects>`, "pages");
