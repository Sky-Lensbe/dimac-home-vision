import { isComplete, isSubmittable, QUESTION_VERSION, type Answers } from "../_shared/quickscan/engine.ts";

/** Questionnaire 2.3.5 asked V01 only conditionally. */
export const LEGACY_QUESTION_VERSION = "qs-questions-2.3.5";
/** Earliest moment questionnaire 2.3.6 can have been served (commit time of the first 2.3.6 frontend). */
export const QUESTIONS_236_CUTOVER = Date.parse("2026-12-08T10:20:56Z");

/**
 * A missing V01 is tolerated only for a session that cannot have run questionnaire 2.3.6: no client version sent
 * and started before the cutover. Every other session must be complete, so a missing V01 is never "old" by itself.
 */
export function classifySubmission(answers: Answers, startedAt: number, clientVersion?: string): { ok: boolean; questionVersion: string } {
  if (isComplete(answers)) return { ok: true, questionVersion: clientVersion === LEGACY_QUESTION_VERSION ? LEGACY_QUESTION_VERSION : QUESTION_VERSION };
  const legacy = clientVersion === undefined && startedAt < QUESTIONS_236_CUTOVER;
  return legacy && isSubmittable(answers) ? { ok: true, questionVersion: LEGACY_QUESTION_VERSION } : { ok: false, questionVersion: clientVersion ?? QUESTION_VERSION };
}
/** Every normalized answer is stored, including V01 when the session answered it; nothing is invented. */
export function responsesFor(active: Answers, questionVersion: string) {
  return Object.entries(active).map(([question_id, answer_value]) => ({ question_id, answer_value, question_version: questionVersion }));
}
