import "../elements/admin";
import { AdminElement, customElement, html } from "../shared";

export const page = { path: "/admin/quickscan", style: "admin", needsForms: true, noindex: true };

@customElement("dimac-page-admin")
class DimacPageAdmin extends AdminElement {
  render() {
    return html`<dimac-admin></dimac-admin>`;
  }
}

