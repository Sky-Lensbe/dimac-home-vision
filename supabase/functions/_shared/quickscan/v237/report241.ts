/**
 * Report 2.4.1 for questionnaire 2.3.7: acute admission first, then the frozen 2.4.0 composition on the normalised
 * 2.3.6 answers (existing weights, thresholds, safety, product rules, prices and drone; rules 2.3.5 only decide the
 * value of the heating maintenance answer),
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
import { RULE_VERSION_235, applyRules235, maintenance235 } from './rules235.ts';

export const REPORT_VERSION_241 = 'qs-report-2.4.1';

export function composeReport241(answers: Answers) {
  // Raw answers first: no prerequisite or hidden question can bypass the acute block.
  assertNoAcuteSafety(answers);
  const a = Q237.activeAnswers(answers);
  assertNoAcuteSafety(a);
  // Rules 2.3.5 (test version): only the value of the maintenance answer is decided there; see rules235.ts.
  const legacy = applyRules235(a, toLegacy(a));
  // Decisions come from the frozen composition; prose241 only rewrites visible sentences.
  // personal241 then writes the document cards, the planned-works sentence and the future plan from the real answers.
  // Answers 2.3.7 asked on a route the old conditions did not know stay visible for the frozen composition (visibility241.ts).
  const base = personal241(prose241(withAsked(askedIds241(a, legacy), () => composeReport240(legacy)), a, legacy), a);
  const answerLabels = Object.fromEntries(Object.entries(a).map(([q, v]) => [q, { q: Q237.questionText(Q237.map[q], a), a: Q237.label(q, v, a) }]));
  return {
    ...base,
    ruleVersion: RULE_VERSION_235,
    reportVersion: REPORT_VERSION_241,
    questionVersion: QUESTION_VERSION_237,
    // Labels as shown to the visitor; `answers` stays the normalised model the frozen renderers read.
    answerLabels,
    profile: profile241(a, base.profile),
    v23: { ...base.v23, facts: facts241(a, base.v23.facts) },
    v241: { ...context241(a, base.answers), maintenance: maintenance235(a) },
  };
}
export type QuickscanReport241 = ReturnType<typeof composeReport241>;
