import { renderSnapshotPdf as render240 } from "../supabase/functions/_shared/quickscan/pdf/render240.ts";
import { renderSnapshotPdf as render241 } from "../supabase/functions/_shared/quickscan/pdf/render241.ts";
import { renderSnapshotPdf as render239 } from "../supabase/functions/_shared/quickscan/pdf/render239.ts";
import { BRAND, brandAssetUrl } from "../supabase/functions/_shared/brand/assets.js";
/** Local Node.js probe. No backend access, deployment or provider connection.
 * node --import ./test/register.js scripts/check-quickscan-server-pdf.ts
 * <snapshot.json> <asset-directory> <output.pdf>
 * Use a SYNTHETIC snapshot only; output remains under /tmp.
 */
import { constants } from "node:fs";
import { open, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { jsPDF } from "jspdf";
import { renderSnapshotPdf } from "../supabase/functions/_shared/quickscan/pdf/render233.ts";
import { renderSnapshotPdf as render234 } from "../supabase/functions/_shared/quickscan/pdf/render234.ts";
import { renderSnapshotPdf as render236 } from "../supabase/functions/_shared/quickscan/pdf/render236.ts";
import { renderSnapshotPdf as render237 } from "../supabase/functions/_shared/quickscan/pdf/render237.ts";
import { renderSnapshotPdf as render238 } from "../supabase/functions/_shared/quickscan/pdf/render238.ts";
import { renderSnapshotPdf as render235 } from "../supabase/functions/_shared/quickscan/pdf/render235.ts";
import { renderSnapshotPdf as historical } from "../supabase/functions/_shared/quickscan/pdf/historical-frozen.ts";
const [snapshotPath, assetsPath, output] = process.argv.slice(2);
if (!snapshotPath || !assetsPath || !output || !path.isAbsolute(output) || !path.resolve(output).startsWith("/tmp/")) throw new Error("Provide snapshot, assets directory and /tmp PDF output");
const tmpDirectory = await realpath("/tmp");
const outputDirectory = await realpath(path.dirname(output));
if (outputDirectory !== tmpDirectory && !outputDirectory.startsWith(`${tmpDirectory}${path.sep}`)) throw new Error("PDF output directory must be under /tmp");
const snapshot = JSON.parse(await readFile(snapshotPath, "utf8"));
const dependencies = {
  jsPDF,
  categories: ["Beperkte renovatiesignalen", "Enkele aandachtspunten", "Verhoogde renovatiesignalen", "Prioritaire beoordeling aanbevolen"].map((label) => ({ label })),
  assets: { logo: [BRAND.pdf.url], fonts: { serif: ["PlayfairDisplay-Regular.ttf", "PlayfairDisplay-SemiBold.ttf"], sans: ["Inter-Regular.ttf", "Inter-SemiBold.ttf"] }, art: { building: ["dimac-gebouw.png"], house: ["dimac-woning.png"] } },
  absoluteUrl: (path: string) => /^https?:/.test(path) ? path : `https://www.dimac.be${path}`,
  withReportRef: (path: string, number: string) => {
    const [base, hash] = path.split("#");
    return `${base}${base.includes("?") ? "&" : "?"}rapport=${number}${hash ? `#${hash}` : ""}`;
  },
  formatEuro: (n: number) => `€${n.toLocaleString("nl-BE", { maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })}`,
  vatLabel: "incl. 21% btw",
};
const render = snapshot.reportVersion === "qs-report-2.4.1" ? render241 : snapshot.reportVersion === "qs-report-2.4.0" ? render240 : snapshot.reportVersion === "qs-report-2.3.9" ? render239 : snapshot.reportVersion === "qs-report-2.3.8" ? render238 : snapshot.reportVersion === "qs-report-2.3.7" ? render237 : snapshot.reportVersion === "qs-report-2.3.6" ? render236 : snapshot.reportVersion === "qs-report-2.3.5" ? render235 : snapshot.reportVersion === "qs-report-2.3.4" ? render234 : snapshot.reportVersion === "qs-report-2.3.3" ? renderSnapshotPdf : historical;
const meta = snapshot.meta ?? { reportNumber: "QS-20261109-ABC12345", name: "Synthetisch", municipality: "Diest", date: "2026-11-09" };
const pdf = await render(snapshot, meta, dependencies, { strictAssets: true, load: async (name: string) => {
  if (name === BRAND.pdf.url) {
    const response = await fetch(brandAssetUrl(BRAND.pdf));
    if (!response.ok) throw new Error(`Brand logo unavailable: ${response.status}`);
    return response.arrayBuffer();
  }
  const bytes = await readFile(path.join(assetsPath, name));
  return Uint8Array.from(bytes).buffer;
} });
const file = await open(path.join(outputDirectory, path.basename(output)), constants.O_WRONLY | constants.O_CREAT | constants.O_TRUNC | constants.O_NOFOLLOW, 0o666);
try {
  await file.writeFile(new Uint8Array(await pdf.arrayBuffer()));
} finally {
  await file.close();
}
console.log("Strict local snapshot PDF generated", pdf.size);