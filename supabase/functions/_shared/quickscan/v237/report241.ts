/**
 * Report 2.4.1 for questionnaire 2.3.7: acute admission first, then the frozen 2.4.0 composition on the normalised
 * 2.3.6 answers (identical scores, category, safety, product, reason code, price and drone for equivalent input),
 * then the report-only context layer. Not imported by the active server chain.
 */
import type { Answers } from '../engine.ts';
import { composeReport240 } from '../report240.ts';
import { assertNoAcuteSafety } from '../safety239.ts';
import { Q237, QUESTION_VERSION_237 } from './questions237.ts';
import { toLegacy } from './normalize237.ts';
import { context241, facts241, profile241 } from './context237.ts';
import { prose241 } from './content241.ts';
import { personal241 } from './personal241.ts';
import { askedIds241, withAsked } from './visibility241.ts';

export const REPORT_VERSION_241 = 'qs-report-2.4.1';

export function composeReport241(answers: Answers) {
  // Raw answers first: no prerequisite or hidden question can bypass the acute block.
  assertNoAcuteSafety(answers);
  const a = Q237.activeAnswers(answers);
  assertNoAcuteSafety(a);
  const legacy = toLegacy(a);
  // Decisions come from the frozen composition; prose241 only rewrites visible sentences.
  // personal241 then writes the document cards, the planned-works sentence and the future plan from the real answers.
  // Answers 2.3.7 asked on a route the old conditions did not know stay visible for the frozen composition (visibility241.ts).
  const base = personal241(prose241(withAsked(askedIds241(a, legacy), () => composeReport240(legacy)), a, legacy), a);
  const answerLabels = Object.fromEntries(Object.entries(a).map(([q, v]) => [q, { q: Q237.questionText(Q237.map[q], a), a: Q237.label(q, v, a) }]));
  return {
    ...base,
    reportVersion: REPORT_VERSION_241,
    questionVersion: QUESTION_VERSION_237,
    // Labels as shown to the visitor; `answers` stays the normalised model the frozen renderers read.
    answerLabels,
    profile: profile241(a, base.profile),
    v23: { ...base.v23, facts: facts241(a, base.v23.facts) },
    v241: context241(a, base.answers),
  };
}
export type QuickscanReport241 = ReturnType<typeof composeReport241>;
