/**
 * The wizard talks to a question bank through this interface, so the live questionnaire and a next version
 * share one wizard. The live implementation is the frozen engine; nothing here changes its behaviour.
 */
import { QUESTION_MAP, QUESTION_VERSION, STEP_TITLES, activeAnswers, questionOptions, questionText, stepTitle, visibleQuestions, type Answers, type Option, type Question } from "./quickscan";

export type WizardQuestion = Question & {
  input?: "year" | "decimal";
  yearRange?: (a: Answers) => [number, number];
  source?: (a: Answers) => { label: string; url: string } | undefined;
  groups?: { title: string; ids: string[] }[];
};
export interface WizardQuestionnaire {
  version: string;
  map: Record<string, WizardQuestion>;
  stepTitles: string[];
  stepTitle(step: number, a: Answers): string;
  visibleQuestions(a: Answers): WizardQuestion[];
  activeAnswers(a: Answers): Answers;
  questionOptions(q: WizardQuestion, a: Answers): Option[];
  questionText(q: WizardQuestion, a: Answers): string;
  questionHelp(q: WizardQuestion, a: Answers): string | undefined;
}
export const LIVE_QUESTIONNAIRE: WizardQuestionnaire = {
  version: QUESTION_VERSION, map: QUESTION_MAP, stepTitles: STEP_TITLES, stepTitle,
  visibleQuestions, activeAnswers, questionOptions, questionText, questionHelp: (q) => q.help,
};
/** The next version is offered only as a clearly labelled test on ?versie=nieuw; the normal route stays on the live bank. */
export const isTestVersion = (search: string) => new URLSearchParams(search).get("versie") === "nieuw";
export const TEST_SESSION_KEY = "dimac-quickscan-testversie-2.3.7";
