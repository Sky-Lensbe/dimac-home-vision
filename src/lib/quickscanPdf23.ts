import { BRAND, brandAssetUrl } from "../../supabase/functions/_shared/brand/assets.js";
import { renderSnapshotPdf as render236 } from "../../supabase/functions/_shared/quickscan/pdf/render236";
import { renderSnapshotPdf as render237 } from "../../supabase/functions/_shared/quickscan/pdf/render237";
import { renderSnapshotPdf as render238 } from "../../supabase/functions/_shared/quickscan/pdf/render238";
import { renderSnapshotPdf as render239 } from "../../supabase/functions/_shared/quickscan/pdf/render239";
import { renderSnapshotPdf as render240 } from "../../supabase/functions/_shared/quickscan/pdf/render240";
import { renderSnapshotPdf as render241 } from "../../supabase/functions/_shared/quickscan/pdf/render241";
import { jsPDF } from "jspdf";
import { CATEGORIES } from "./quickscan";
import { withReportRef, type QuickscanReport23, type DomainStatus, type IconId, type ReportV232, type ReportV233 } from "./quickscanReport";
import { ICONS, ILLUSTRATIONS, type Shape } from "./reportArt";
import { formatEuro, VAT_LABEL } from "../data/woningscan";
import { absoluteUrl } from "./constants";
import type { ReportMeta } from "./quickscanPdf";

import { renderSnapshotPdf, reportPdfModel as snapshotModel, type PdfDependencies } from "../../supabase/functions/_shared/quickscan/pdf/render233";
import { renderSnapshotPdf as render234, type PdfDependencies as PdfDependencies234 } from "../../supabase/functions/_shared/quickscan/pdf/render234";
import { renderSnapshotPdf as render235 } from "../../supabase/functions/_shared/quickscan/pdf/render235";
import { renderSnapshotPdf as historicalPdf } from "../../supabase/functions/_shared/quickscan/pdf/historical-frozen";
export type { PdfLoadOptions } from "../../supabase/functions/_shared/quickscan/pdf/render233";
import type { PdfLoadOptions } from "../../supabase/functions/_shared/quickscan/pdf/render233";


const playfairRegular = "/assets/fonts/PlayfairDisplay-Regular.ttf";
const playfairSemi = "/assets/fonts/PlayfairDisplay-SemiBold.ttf";
const interRegular = "/assets/fonts/Inter-Regular.ttf";
const interSemi = "/assets/fonts/Inter-SemiBold.ttf";
const artBuilding = "/assets/dimac-gebouw.png";
const artHouse = "/assets/dimac-woning.png";
export const PDF_ASSETS = {
  logo: [brandAssetUrl(BRAND.pdf)],
  fonts: { serif: [playfairRegular, playfairSemi], sans: [interRegular, interSemi] },
  art: { building: [artBuilding], house: [artHouse] },
};

export const pdfDependencies: PdfDependencies = {
  jsPDF, categories: CATEGORIES, assets: PDF_ASSETS, absoluteUrl,
  withReportRef: (path, number) => withReportRef(path, number), formatEuro, vatLabel: VAT_LABEL,
};
export function reportPdfModel(r: QuickscanReport23, meta: ReportMeta) {
  return snapshotModel(r, meta, pdfDependencies);
}
/** Load immutable brand assets and original bundled fonts/art without changing the renderer. */
async function loadPdfAsset(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok || response.headers.get("content-type")?.includes("text/html")) throw new Error("PDF asset unavailable");
  return response.arrayBuffer();
}
/** Dispatch solely by stored version. No engine call, no new report composition. */
export function buildReportPdf23(r: QuickscanReport23, meta: ReportMeta, opts: PdfLoadOptions = {}): Promise<Blob> {
  opts = { ...opts, load: opts.load ?? loadPdfAsset };
  if (r.reportVersion === "qs-report-2.4.1") return render241(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.4.0") return render240(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.3.9") return render239(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.3.8") return render238(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.3.7") return render237(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.3.6") return render236(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.3.5") return render235(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.3.4") return render234(r, meta, pdfDependencies as PdfDependencies234, opts);
  if (r.reportVersion === "qs-report-2.3.3") return renderSnapshotPdf(r, meta, pdfDependencies, opts);
  if (["qs-report-2.3", "qs-report-2.3.1", "qs-report-2.3.2"].includes(r.reportVersion)) return historicalPdf(r, meta, pdfDependencies, opts);
  throw new Error("Unsupported stored PDF report version");
}
