import "../pages/project-detail";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-project-detail></dimac-page-project-detail>`, "pages");
