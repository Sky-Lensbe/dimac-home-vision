/** 2.3.8 snapshot-only presentation; stored prose is shown as composed, never recalculated. */
import type { QuickscanReport23 } from './report.ts';
import { presentReport236 } from './presentation236.ts';
export const REPORT_VERSION_238 = 'qs-report-2.3.8';
export const isAcute238 = (r: { reportVersion?: string; v235?: { acute?: string[] } }) => r.reportVersion === REPORT_VERSION_238 && (r.v235?.acute?.length ?? 0) > 0;
export function presentReport238(r: QuickscanReport23): QuickscanReport23 {
  if (r.reportVersion !== REPORT_VERSION_238) return r;
  const shown = presentReport236({ ...structuredClone(r), reportVersion: 'qs-report-2.3.6' });
  return { ...shown, reportVersion: REPORT_VERSION_238 };
}
/** Lossless paragraph boundaries for 2.3.8 prose; never rewrites, abbreviates or consults answers. */
export function paragraphs238(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ü0-9])/u);
  const result: string[] = []; let current = '';
  const topic = /^(?:Voor de verwarming|Voor sanitair|Voor de ventilatie|Voor de elektriciteit|U meldt mogelijk gas|U meldt rook|U meldt actieve waterinstroom|Laat het vocht aan de buitenmuur|Onderzoek mogelijke infiltratie|Onderzoek bij vocht|Laat in de badkamer|Laat bij condens|Laat bij actieve)/;
  for (const sentence of sentences) {
    const s = sentence.trim();
    if (current && (topic.test(s) || current.length > 420)) { result.push(current); current = ''; }
    current += (current ? ' ' : '') + s;
  }
  if (current) result.push(current);
  return result.length ? result : [text];
}
