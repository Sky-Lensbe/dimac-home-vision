import "../elements/admin";
import { AdminElement, customElement, html } from "../shared";

export const page = { path: "/admin/quickscan", title: "Quickscan-dashboard | DIMAC", description: "Beveiligd beheer van Quickscan-aanvragen.", style: "admin", needsForms: true, noindex: true };

@customElement("dimac-page-admin")
class DimacPageAdmin extends AdminElement {
  render() {
    return html`<dimac-admin></dimac-admin>`;
  }
}

