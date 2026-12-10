/** 2.4.0: frozen 2.3.9 admission and decisions, then prose-only expert composition from the central knowledge library. */
import { composeReport239 } from './report239.ts';
import { refineContent240 } from './content240.ts';
import type { Answers } from './engine.ts';
export const REPORT_VERSION_240 = 'qs-report-2.4.0';
export function composeReport240(answers: Answers) {
  return { ...refineContent240(composeReport239(answers)), reportVersion: REPORT_VERSION_240 };
}
