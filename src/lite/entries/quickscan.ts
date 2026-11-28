import "../pages/quickscan";
import { html } from "../shared";
import { registerPage } from "../start-page";

export const route = registerPage(import.meta.url, () => html`<dimac-page-quickscan></dimac-page-quickscan>`, "quickscan", true);
