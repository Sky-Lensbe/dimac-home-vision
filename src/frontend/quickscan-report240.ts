/** Presentation-only version adapter for 2.4.0; never recompute stored snapshots. */
import { reportView238 } from './quickscan-report238';
import type { QuickscanReport } from '../lib/quickscan';
import type { QuickscanReport23 } from '../lib/quickscanReport';
import { html } from './shared';
export function reportView240(snapshot: QuickscanReport, number: string) {
  const report = snapshot as QuickscanReport23;
  if (report.v235?.acute.length) return html`<p role="alert">Dit rapport is niet beschikbaar wegens een acute veiligheidsblokkade.</p>`;
  return reportView238({ ...structuredClone(snapshot), reportVersion: 'qs-report-2.3.8' }, number);
}
