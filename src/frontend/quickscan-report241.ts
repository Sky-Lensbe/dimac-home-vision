/**
 * Online presentation of rapportversie 2.4.1 (vragenlijst 2.3.7): the 2.4.0 chapter layout plus the stored
 * context blocks (v241) after the building parts. Reads the snapshot only; nothing is recomputed.
 */
import type { QuickscanReport } from "../lib/quickscan";
import type { Context241 } from "../../supabase/functions/_shared/quickscan/v237/context237";
import { reportIcon240, reportView240 } from "./quickscan-report240";
import { html } from "./shared";

export function reportView241(snapshot: QuickscanReport, reportNumber: string) {
  const context = (snapshot as QuickscanReport & { v241?: Context241 }).v241;
  const extra = context && (context.topics.length || context.details.length) ? html`
    <div class="report-context"><h3>Aanvullende gegevens uit uw antwoorden</h3>
      <ul class="report-items report-domains report-parts">${context.topics.map((t) => html`<li data-context=${t.id}>${reportIcon240(t.icon)}<div class="report-item-content"><strong>${t.title}</strong><div class="report-prose"><p>${t.text}</p></div>${t.source ? html`<p class="report-small">Bron: <a href=${t.source.url} target="_blank" rel="noopener noreferrer">${t.source.label}</a></p>` : ""}</div></li>`)}</ul>
      ${context.details.length ? html`<details class="report-context__details"><summary>Overige antwoorden in dit rapport</summary><dl>${context.details.map((d) => html`<div><dt>${d.label}</dt><dd>${d.value}</dd></div>`)}</dl></details>` : ""}
    </div>` : "";
  // The stored safety advice is shown at the top, as in the PDF: the plan and the recommendation refer to it.
  const safety = snapshot.safety.length ? html`<div class="report-safety" role="alert"><p class="eyebrow">Veiligheid eerst</p>${snapshot.safety.map((item) => html`<article><strong>${item.title}</strong><p>${item.text}</p></article>`)}</div>` : "";
  return reportView240({ ...structuredClone(snapshot), reportVersion: "qs-report-2.4.0" }, reportNumber, extra, safety);
}
