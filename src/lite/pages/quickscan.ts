import "../elements/quickscan";
import { QuickscanElement, customElement, html } from "../shared";

@customElement("dimac-page-quickscan")
class DimacPageQuickscan extends QuickscanElement {
  render() {
    return html`<dimac-quickscan></dimac-quickscan>`;
  }
}

