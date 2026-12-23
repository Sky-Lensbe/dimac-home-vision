/**
 * Test version of questionnaire 2.3.7 with report 2.4.1, loaded only on /woningscan/quickscan?versie=nieuw.
 * Uses the same pure shared modules as the prepared server adapter; it never calls the live submit function,
 * asks no personal data and stores nothing outside this browser tab.
 */
import { Q237, QUESTION_VERSION_237, STEP_TITLES_237, stepTitle237 } from "../../supabase/functions/_shared/quickscan/v237/questions237";
import { prepareSubmission237 } from "../../supabase/functions/_shared/quickscan/v237/submit237";
import type { Answers } from "./quickscan";
import type { WizardQuestionnaire } from "./questionnaire";

export const QUESTIONNAIRE_237: WizardQuestionnaire = {
  version: QUESTION_VERSION_237, map: Q237.map, stepTitles: STEP_TITLES_237, stepTitle: stepTitle237,
  visibleQuestions: Q237.visibleQuestions, activeAnswers: Q237.activeAnswers, questionOptions: Q237.questionOptions,
  questionText: Q237.questionText, questionHelp: Q237.questionHelp,
};
export const TEST_META = { reportNumber: "TESTVERSIE", name: "Testversie – fictieve gegevens", municipality: "Niet opgegeven" };
/** Exactly the server path (validation, acute block, completeness, composition), run locally. */
export function composeTestReport(answers: Answers) {
  const prepared = prepareSubmission237(answers);
  if (!prepared.ok) return { ok: false as const, status: prepared.status };
  const meta = { ...TEST_META, date: new Date().toISOString() };
  return { ok: true as const, report: { ...prepared.report, meta }, meta };
}
