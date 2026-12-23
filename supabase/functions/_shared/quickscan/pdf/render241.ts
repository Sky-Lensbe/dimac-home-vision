/**
 * PDF for report 2.4.1: the frozen-layout 2.4.0 renderer with the stored context blocks (v241) after the building parts.
 * Reads the snapshot only; no engine call and no recomposition.
 */
import { renderSnapshotPdf as render240, type PdfDependencies, type PdfLoadOptions, type ReportMeta } from "./render240.ts";
import type { QuickscanReport23 } from "../report.ts";
import type { Context241 } from "../v237/context237.ts";

export type { PdfDependencies, PdfLoadOptions, ReportMeta };
export async function renderSnapshotPdf(r: QuickscanReport23, meta: ReportMeta, deps: PdfDependencies, opts: PdfLoadOptions = {}): Promise<Blob> {
  if (r.reportVersion !== "qs-report-2.4.1") throw new Error("Unsupported 2.4.1 snapshot");
  const context = (r as QuickscanReport23 & { v241?: Context241 }).v241;
  if (!context) throw new Error("2.4.1 snapshot without context extension");
  return render240({ ...structuredClone(r), reportVersion: "qs-report-2.4.0" }, meta, deps, { ...opts, keepHeadings: true, context: { topics: context.topics, details: context.details } });
}
