/** Snapshot-only presentation. Context-specific prose is already frozen by composition, never recalculated. */
import type { QuickscanReport23 } from './report.ts';
import { presentReport235 } from './presentation235.ts';
export const REPORT_VERSION_236 = 'qs-report-2.3.6';
export function isAcute236(r: { reportVersion?: string; v235?: { acute?: string[] } }): boolean {
  return r.reportVersion === REPORT_VERSION_236 && (r.v235?.acute?.length ?? 0) > 0;
}
export function presentReport236(r: QuickscanReport23): QuickscanReport23 {
  if (r.reportVersion !== REPORT_VERSION_236) return r;
  const clone = presentReport235({ ...structuredClone(r), reportVersion: 'qs-report-2.3.5' });
  clone.reportVersion = REPORT_VERSION_236;
  clone.v234.premiums = structuredClone(r.v234.premiums);
  clone.safety = clone.safety.map(s => s.collective ? { ...s, title: `${s.title} — gemeenschappelijke delen` } : s);
  return clone;
}
