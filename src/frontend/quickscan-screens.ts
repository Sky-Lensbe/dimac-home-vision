import { HEATING_AGE_FIELDS, SKIP, activeAnswers, heatingSystems, mainHeating, questionOptions, type Answers, type Question } from "../lib/quickscan";

const GROUPS = [
  { id: "renovaties", title: "Wat werd al vernieuwd?", ids: ["Q04", "Q04A", "Q08", "Q09", "Q11", "Q13", "Q13A", "Q10"] },
  { id: "documenten", title: "Welke informatie heeft u beschikbaar?", ids: ["Q05", "Q06"] },
  { id: "overstroming", title: "Overstromingsinformatie van de woning", ids: ["FL01", "FL02"] },
  { id: "ramen", title: "Beglazing en toestand van de ramen", ids: ["G01", "Q20", "Q22", "Q21"] },
  { id: "verwarming", title: "Uw verwarming in één overzicht", ids: ["H01", "H01B", "H02", ...Object.values(HEATING_AGE_FIELDS), "Q42", "Q44", "H03"] },
  { id: "kamers", title: "Vernieuwing van keuken en badkamer", ids: ["AK01", "AB01"] },
];

export type QuestionScreen = { id: string; title?: string; questions: Question[] };

/** Alleen presentatie: de engine bepaalt nog steeds zichtbaarheid, opties en volledigheid. */
export function questionScreens(questions: readonly Question[]): QuestionScreen[] {
  const screens: QuestionScreen[] = [];
  for (const question of questions) {
    const group = GROUPS.find((item) => item.ids.includes(question.id));
    const id = group?.id ?? question.id;
    const existing = screens.find((screen) => screen.id === id);
    if (existing) existing.questions.push(question);
    else screens.push({ id, title: group?.title, questions: [question] });
  }
  return screens;
}

export function screenComplete(screen: QuestionScreen, answers: Answers) {
  const active = activeAnswers(answers);
  return screen.questions.every((question) => active[question.id] !== undefined);
}

export function ageQuestions(screen: QuestionScreen) {
  return screen.questions.filter((question) =>
    ["Q08", "Q09", "Q10", "AK01", "AB01", "H02", ...Object.values(HEATING_AGE_FIELDS)].includes(question.id));
}

export function applySharedAge(answers: Answers, questions: readonly Question[], value: string): Answers {
  if (!questions.length || !questions.every((question) => questionOptions(question, answers).some((option) => option.id === value))) {
    throw new Error("Deze leeftijd is niet geldig voor alle onderdelen.");
  }
  return activeAnswers({ ...answers, ...Object.fromEntries(questions.map((question) => [question.id, value])) });
}

/** Bewaar een leeftijd bij hetzelfde toestel wanneer de gekozen hoofdverwarming wijzigt. */
export function changeHeatingSelection(previous: Answers, next: Answers): Answers {
  const ages = new Map<string, string | string[]>();
  const previousMain = mainHeating(previous);
  if (previousMain && previous.H02 !== undefined) ages.set(previousMain, previous.H02);
  for (const [system, id] of Object.entries(HEATING_AGE_FIELDS)) {
    if (previous[id] !== undefined) ages.set(system, previous[id]);
  }
  const result = { ...next };
  delete result.H02;
  for (const id of Object.values(HEATING_AGE_FIELDS)) delete result[id];
  const nextMain = mainHeating(next);
  for (const [system, id] of Object.entries(HEATING_AGE_FIELDS)) {
    if (!heatingSystems(next).includes(system)) continue;
    const age = ages.get(system);
    if (age !== undefined && !(system === nextMain && age === SKIP)) result[system === nextMain ? "H02" : id] = age;
  }
  return activeAnswers(result);
}
