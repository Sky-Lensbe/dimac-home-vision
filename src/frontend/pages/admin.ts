import "../elements/admin";
import { AdminElement, customElement, html } from "../shared";

// Meet ook bij een latere overstap naar de publieke site in deze tab geen beheerbezoek.
if (typeof window !== "undefined") {
  try { sessionStorage.setItem("dimac-internal", "1"); } catch { /* opslag geblokkeerd */ }
}

export const page = { path: "/admin/quickscan", title: "Quickscan-dashboard | DIMAC", description: "Beveiligd beheer van Quickscan-aanvragen.", style: "admin", needsForms: true, noindex: true };

@customElement("dimac-page-admin")
class DimacPageAdmin extends AdminElement {
  render() {
    return html`<dimac-admin></dimac-admin>`;
  }
}

