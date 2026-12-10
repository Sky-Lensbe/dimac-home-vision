/** 2.3.9 has no PDF layout change. Adapt only the version gate to frozen 2.3.8. */
import { renderSnapshotPdf as render238, type ReportMeta, type PdfDependencies, type PdfLoadOptions } from './render238.ts';
import type { QuickscanReport23 } from '../report.ts';
export async function renderSnapshotPdf(snapshot: QuickscanReport23, meta: ReportMeta, deps: PdfDependencies, options: PdfLoadOptions = {}) {
  if (snapshot.reportVersion !== 'qs-report-2.3.9') throw new Error('Unsupported 2.3.9 snapshot');
  if (snapshot.v235?.acute.length) throw new Error('Acute 2.3.9 reports cannot be generated');
  return render238({ ...structuredClone(snapshot), reportVersion: 'qs-report-2.3.8' }, meta, deps, options);
}