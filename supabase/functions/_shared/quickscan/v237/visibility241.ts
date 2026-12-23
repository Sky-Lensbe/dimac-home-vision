/**
 * Report 2.4.1: which question is asked is decided by questionnaire 2.3.7, the weights stay those of the frozen rules.
 *
 * The frozen composition resolves visibility again with the 2.3.6 conditions. An answer that 2.3.7 asked on a route
 * 2.3.6 did not know (an inspection report without self-reported problems, a sanitary problem reached through the
 * sewer or rainwater questions, an asbestos certificate for 1991–2000) was therefore dropped before scoring.
 * `withAsked` keeps exactly those answers visible for the duration of one synchronous composition and restores the
 * frozen question objects afterwards, also when the composition throws. engine.ts itself is never edited, no weight,
 * threshold or product rule changes, and outside the call the frozen bank behaves as before.
 */
import { QUESTION_MAP, SKIP, type Answers } from '../engine.ts';

/**
 * Answers that must reach the frozen model on every route where 2.3.7 asked them.
 * Q40 only when a report exists (conform or not conform): "no report" on a route 2.3.6 did not ask stays context,
 * so a missing report never becomes missing information for someone who reports no electrical problem.
 */
const ROUTE_INDEPENDENT: Record<string, (a237: Answers) => boolean> = {
  Q40: (a) => a.Q40 === 'conform' || a.Q40 === 'nietconform',
  Q45: () => true,
  RI01: () => true,
  AS01: () => true,
  AS02: () => true,
};

/** Legacy question ids whose answer was asked by 2.3.7 and must not be dropped by the 2.3.6 conditions. */
export function askedIds241(a237: Answers, legacy: Answers): string[] {
  return Object.keys(ROUTE_INDEPENDENT).filter((id) => legacy[id] !== undefined && legacy[id] !== SKIP && a237[id] !== undefined && ROUTE_INDEPENDENT[id](a237));
}

export function withAsked<T>(ids: string[], compose: () => T): T {
  const saved = ids.map((id) => { const q = QUESTION_MAP[id]; if (!q || q.group) throw new Error(`Question ${id} cannot be kept visible`); return { q, showIf: q.showIf }; });
  try {
    for (const { q } of saved) q.showIf = undefined;
    return compose();
  } finally {
    for (const { q, showIf } of saved) q.showIf = showIf;
  }
}
