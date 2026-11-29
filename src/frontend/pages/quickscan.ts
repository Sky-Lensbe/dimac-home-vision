import "../elements/quickscan";
import { QuickscanElement, customElement, html } from "../shared";

export const page = { path: "/woningscan/quickscan", title: "Gratis Renovatiecheck & Quickscan | DIMAC", description: "Ontdek met de gratis DIMAC Quickscan mogelijke renovatieaandachtspunten.", style: "quickscan", needsForms: true };

@customElement("dimac-page-quickscan")
class DimacPageQuickscan extends QuickscanElement {
  render() {
    return html`<dimac-quickscan></dimac-quickscan>`;
  }
}

