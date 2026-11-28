import "../elements/admin";
import { AdminElement, customElement, html } from "../shared";

@customElement("dimac-page-admin")
class DimacPageAdmin extends AdminElement {
  render() {
    return html`<dimac-admin></dimac-admin>`;
  }
}

