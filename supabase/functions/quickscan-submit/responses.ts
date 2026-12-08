import { QUESTION_VERSION, visibleQuestions, type Answers } from "../_shared/quickscan/engine.ts";

/** Questionnaire 2.3.5 asked V01 only conditionally; an open 2.3.5 session submits without it. 2.3.6 always asks V01. */
export const LEGACY_QUESTION_VERSION = "qs-questions-2.3.5";
export function questionVersionFor(submitted: Answers): string {
  const v01Visible = visibleQuestions(submitted).some((q) => q.id === "V01");
  return v01Visible && submitted.V01 === undefined ? LEGACY_QUESTION_VERSION : QUESTION_VERSION;
}
/** Every normalized answer is stored, including V01 when the session answered it; nothing is invented. */
export function responsesFor(active: Answers, questionVersion: string) {
  return Object.entries(active).map(([question_id, answer_value]) => ({ question_id, answer_value, question_version: questionVersion }));
}
