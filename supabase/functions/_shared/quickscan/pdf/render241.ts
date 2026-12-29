/**
 * PDF for report 2.4.1: the frozen-layout 2.4.0 renderer with the stored context blocks (v241) after the building parts.
 * Reads the snapshot only; no engine call and no recomposition.
 */
import { renderSnapshotPdf as render240, type PdfDependencies, type PdfLoadOptions, type PdfTheme, type ReportMeta } from "./render240.ts";
import type { QuickscanReport23 } from "../report.ts";
import { renderFive } from './render5.ts';
import type { QuickscanReport241 } from '../v237/report241.ts';
import type { Context241 } from "../v237/context237.ts";

export type { PdfDependencies, PdfLoadOptions, ReportMeta };
// Shared by the browser and the server attachment. No change to older report snapshots.
const theme: PdfTheme = {
  INK: [18, 38, 51], BODY: [39, 57, 69], MUTED: [78, 97, 108],
  LINE: [206, 214, 216], SURFACE: [250, 247, 241], ORANGE: [146, 69, 17],
  light: [252, 249, 244], accentOnDark: [255, 171, 114],
};
export async function renderSnapshotPdf(r: QuickscanReport23, meta: ReportMeta, deps: PdfDependencies, opts: PdfLoadOptions = {}): Promise<Blob> {
  if (r.reportVersion !== "qs-report-2.4.1") throw new Error("Unsupported 2.4.1 snapshot");
  const context = (r as QuickscanReport23 & { v241?: Context241 }).v241;
  if (!context) throw new Error("2.4.1 snapshot without context extension");
  // Persisted on new snapshots only. Absence of the marker keeps the original 2.4.1 edition.
  if ((r as { pdfVersion?: string }).pdfVersion === 'dimac-5.1') return renderFive(r as QuickscanReport241, meta, deps, opts);
  return render240({ ...structuredClone(r), reportVersion: "qs-report-2.4.0" }, meta, deps, { ...opts, theme, keepHeadings: true, context: { topics: context.topics, details: context.details } });
}
