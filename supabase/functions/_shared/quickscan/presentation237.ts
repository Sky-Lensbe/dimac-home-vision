/** 2.3.7 is presentation only; stored prose and all decisions remain those of 2.3.6. */
import type { QuickscanReport23 } from './report.ts';
import { presentReport236 } from './presentation236.ts';
export const REPORT_VERSION_237 = 'qs-report-2.3.7';
export const isAcute237 = (r: {reportVersion?: string; v235?: {acute?: string[]}}) => r.reportVersion === REPORT_VERSION_237 && (r.v235?.acute?.length ?? 0) > 0;
export function presentReport237(r: QuickscanReport23): QuickscanReport23 {
  if (r.reportVersion !== REPORT_VERSION_237) return r;
  const shown = presentReport236({...structuredClone(r), reportVersion:'qs-report-2.3.6'});
  return {...shown, reportVersion:REPORT_VERSION_237};
}
/** Lossless paragraph boundaries; never infer facts, rewrite, abbreviate or consult answers. */
export function paragraphs237(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ü0-9])/u);
  const result: string[] = []; let current = '';
  const topic = /^(?:Uw verwarmingsinstallatie|De opgegeven leeftijd|Het laatste onderhoud|Laatste gemelde onderhoud|Sanitaire leidingen:|Sanitair en afvoer:|Ventilatiewerking:|De ventilatie-informatie|U meldt actieve waterinstroom|U vermoedt binnenkomend water|Laat het vocht aan de buitenmuur|Onderzoek mogelijke infiltratie|Laat in de badkamer)/;
  for (const sentence of sentences) {
    const s = sentence.trim();
    if (current && (topic.test(s) || current.length > 420)) {result.push(current);current='';}
    current += (current ? ' ' : '') + s;
  }
  if (current) result.push(current);
  return result.length ? result : [text];
}
