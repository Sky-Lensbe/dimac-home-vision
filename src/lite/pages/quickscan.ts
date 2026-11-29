import "../elements/quickscan";
import { QuickscanElement, customElement, html } from "../shared";

export const page = { path: "/woningscan/quickscan", style: "quickscan", needsForms: true };

@customElement("dimac-page-quickscan")
class DimacPageQuickscan extends QuickscanElement {
  render() {
    return html`<dimac-quickscan></dimac-quickscan>`;
  }
}

