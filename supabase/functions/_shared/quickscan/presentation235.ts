/**
 * Presentation only for qs-report-2.3.5: clone the stored snapshot, reuse the 2.3.4 prose cleanup and apply the
 * frozen v235 acute-safety extension. Never recomputes scores, flags, recommendation or reason code.
 * Historical versions are returned untouched (2.3.4 keeps presentReport234 via its own renderer).
 */
import type { QuickscanReport23 } from "./report.ts";
import { PREMIUM_INFORMATION, REPORT_INFORMATION, reportText234 } from "./presentation234.ts";
import { ACUTE_ACTION_235, safetyText235, type SafetyInstruction } from "./safety235.ts";

export const REPORT_VERSION_235 = "qs-report-2.3.5";
export type Report235 = QuickscanReport23;

/** True only for a 2.3.5 snapshot whose stored v235 extension lists SAFE-01 and/or SAFE-02. */
export function isAcute235(report: { reportVersion?: string; v235?: { acute?: string[] } }): boolean {
  return report.reportVersion === REPORT_VERSION_235 && (report.v235?.acute?.length ?? 0) > 0;
}

/** Ordinary inspection must never read as the immediate answer to an acute situation. */
const INSPECTION_AS_NEXT_STEP = /\s*Een gerichte beoordeling van de gemelde punten ter plaatse is de logische volgende stap; zie het advies verder in dit rapport\./g;

export function presentReport235(report: QuickscanReport23): QuickscanReport23 {
  if (report.reportVersion !== REPORT_VERSION_235) return report;
  const result = structuredClone(report);
  for (const domain of result.v23.domains) domain.analysis = reportText234(domain.analysis);
  for (const connection of result.v23.connections) connection.text = reportText234(connection.text);
  if (result.v232) result.v232.energy.text = reportText234(result.v232.energy.text);
  if (result.v234) {
    result.v234.premiums.title = "Mogelijke premies en financiële ondersteuning";
    result.v234.premiums.intro = "Bij renovatiewerken kunnen premies of financieringsmogelijkheden relevant zijn. Bekijk de officiële informatie voor uw persoonlijke situatie.";
    result.v234.premiums.closing = PREMIUM_INFORMATION;
  }
  result.limits = REPORT_INFORMATION;
  const x5 = result.v235;
  if (x5?.acute.length) {
    const byId = new Map<string, SafetyInstruction>(x5.instructions.map((i) => [i.id, i]));
    // Show the official instructions in the safety block; ids and collective markers stay as stored.
    result.safety = result.safety.map((s) => { const i = byId.get(s.id); return i ? { ...s, title: i.title, text: safetyText235(i) } : s; });
    if (x5.conclusion) {
      result.v23.conclusion = x5.conclusion;
      if (result.v233) result.v233.conclusion = x5.conclusion;
    }
    const strip = (t: string) => t.replace(INSPECTION_AS_NEXT_STEP, "").trim();
    for (const h of result.v23.highlights) h.short = strip(h.short);
    const first = (list: { title: string; text: string; next?: string | null }[]) => {
      const i = list.findIndex((a) => a.title === "Volg eerst het veiligheidsadvies");
      const action = { id: "ACT-VEILIGHEID", icon: "shield", title: ACUTE_ACTION_235.title, text: ACUTE_ACTION_235.text, next: null };
      // Collective SAFE-01 has no private safety action in the stored list; it still comes first here.
      if (i >= 0) list[i] = { ...list[i], ...action }; else list.unshift(action);
    };
    first(result.v23.actions as never);
    if (result.v232) first(result.v232.actions.technical as never);
  }
  return result;
}
