/** Admission-only release: keep 2.3.8 composition and all historical decisions frozen. */
import { composeReport } from './report.ts';
import { assertNoAcuteSafety } from './safety239.ts';
import type { Answers } from './engine.ts';
export const REPORT_VERSION_239 = 'qs-report-2.3.9';
export function composeReport239(answers: Answers) {
  assertNoAcuteSafety(answers);
  return { ...composeReport(answers), reportVersion: REPORT_VERSION_239 };
}