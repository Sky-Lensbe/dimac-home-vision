/**
 * Report 2.4.1: which question is asked is decided by questionnaire 2.3.7, the weights stay those of the frozen rules.
 *
 * The frozen composition resolves visibility again with the 2.3.6 conditions. An answer that 2.3.7 asked on a route
 * 2.3.6 did not know (an inspection report without self-reported problems, a sanitary problem reached through the
 * sewer or rainwater questions, an asbestos certificate for 1991–2000, floor insulation under a recent floor, mould
 * next to damp patches, maintenance of a young installation) was therefore dropped before scoring.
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
  // Final correction round (23-12-2026): an explicit answer about floor insulation is assessed on every route that
  // asked it (2.3.6 hid it behind "recente vloeropbouw"), maintenance is assessed for a young installation as well
  // (value decided by rules235.ts), and the mould extent stays in the model next to damp patches or water coming in.
  VL02: () => true,
  Q44: () => true,
  Q29: () => true,
};
/**
 * Follow-up questions under a budget that may still be kept visible. Q29 is the only one: its group ("vocht") holds
 * the place (house or apartment), frequency, mould extent and moment, four questions at most, and the budget is at
 * least four as soon as moisture is reported, so keeping it visible can never push another question out.
 */
const BUDGET_SAFE = new Set(['Q29']);

/** Legacy question ids whose answer was asked by 2.3.7 and must not be dropped by the 2.3.6 conditions. */
export function askedIds241(a237: Answers, legacy: Answers): string[] {
  return Object.keys(ROUTE_INDEPENDENT).filter((id) => legacy[id] !== undefined && legacy[id] !== SKIP && a237[id] !== undefined && ROUTE_INDEPENDENT[id](a237));
}

export function withAsked<T>(ids: string[], compose: () => T): T {
  const saved = ids.map((id) => { const q = QUESTION_MAP[id]; if (!q || (q.group && !BUDGET_SAFE.has(id))) throw new Error(`Question ${id} cannot be kept visible`); return { q, showIf: q.showIf }; });
  try {
    for (const { q } of saved) q.showIf = undefined;
    return compose();
  } finally {
    for (const { q, showIf } of saved) q.showIf = showIf;
  }
}
