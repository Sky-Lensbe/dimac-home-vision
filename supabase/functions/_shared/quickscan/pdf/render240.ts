/** 2.4.0 changes prose only. Adapt the version gate to the frozen 2.3.8 layout so pagination rules stay identical. */
import { renderSnapshotPdf as render238, type ReportMeta, type PdfDependencies, type PdfLoadOptions } from './render238.ts';
import type { QuickscanReport23 } from '../report.ts';
export async function renderSnapshotPdf(snapshot: QuickscanReport23, meta: ReportMeta, deps: PdfDependencies, options: PdfLoadOptions = {}) {
  if (snapshot.reportVersion !== 'qs-report-2.4.0') throw new Error('Unsupported 2.4.0 snapshot');
  if (snapshot.v235?.acute.length) throw new Error('Acute 2.4.0 reports cannot be generated');
  return render238({ ...structuredClone(snapshot), reportVersion: 'qs-report-2.3.8' }, meta, deps, options);
}
