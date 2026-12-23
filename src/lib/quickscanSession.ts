import { migrateAnswers, type Answers } from "./quickscan";
import { SESSION_KEY } from "./quickscanSessionKey";

export { SESSION_KEY } from "./quickscanSessionKey";

export type Stage = "intro" | "questions" | "preview" | "form" | "report";
export const SESSION_KEY_233 = "dimac-quickscan-v2.3.3";
export const SESSION_KEY_232 = "dimac-quickscan-v2.3.2";
export const SESSION_KEY_221 = "dimac-quickscan-v2.2.1";
export const SESSION_KEY_22 = "dimac-quickscan-v2.2";
export const OLD_SESSION_KEY = "dimac-quickscan-v2.1";

export interface Saved { stage: Stage; answers: Answers; index: number; currentId?: string | null; startedAt: number; catchUp?: boolean }

/**
 * Whether a restored session was answering earlier questions that a later answer made relevant ("catch-up").
 * The stored flag is used when present; a session saved before the flag existed is recognised by its shape:
 * the current question is still open while the last question of the list is already answered. Without this,
 * a reload during catch-up walked on through the later, already answered questions again.
 */
export function resumesCatchUp(saved: Pick<Saved, "catchUp">, visibleIds: string[], active: Answers, currentId: string | null): boolean {
  if (!currentId || active[currentId] !== undefined) return false;
  if (!visibleIds.includes(currentId)) return false;
  const last = visibleIds[visibleIds.length - 1];
  return saved.catchUp === true || (last !== currentId && active[last] !== undefined);
}

/** 2.3.4: een oud enkelvoudig H01-antwoord (2.3.3 en ouder) wordt een éénkeuze-array. */
const migrate234 = (answers: Answers): Answers =>
  typeof answers?.H01 === "string" ? { ...answers, H01: [answers.H01] } : (answers ?? {});

/**
 * Leest opgeslagen voortgang: v2.3.4 rechtstreeks; v2.3.3, v2.3.2 en v2.2.1 hervatten in de vragenlijst
 * (de antwoorden blijven geldig; nieuw toepasselijke vragen — bv. de hoofdverwarming bij meerdere systemen,
 * de warmteverdeling en de vloerverwarmingsvraag — worden door de resolver alsnog gesteld);
 * v2.2 en v2.1 alleen via de veilige migratie.
 * Een gemigreerde sessie hervat altijd in de vragenlijst, zodat een oud resultaat nooit als nieuw rapport verschijnt.
 */
export function readSaved(store: Pick<Storage, "getItem" | "removeItem">): Saved | null {
  try {
    store.removeItem("dimac-quickscan-v1");
    const raw = store.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as Saved;
    for (const key of [SESSION_KEY_233, SESSION_KEY_232, SESSION_KEY_221]) {
      const prev = store.getItem(key);
      if (!prev) continue;
      store.removeItem(key);
      const s = JSON.parse(prev) as Saved;
      return { ...s, stage: s.stage === "intro" ? "intro" : "questions", index: 0, answers: migrate234(s.answers ?? {}) };
    }
    for (const [key, from] of [[SESSION_KEY_22, "2.2"], [OLD_SESSION_KEY, "2.1"]] as const) {
      const old = store.getItem(key);
      if (!old) continue;
      store.removeItem(key);
      const s = JSON.parse(old) as Saved;
      const stage: Stage = s.stage === "intro" ? "intro" : "questions";
      return { ...s, stage, index: 0, answers: migrateAnswers(s.answers ?? {}, from) };
    }
    return null;
  } catch {
    return null;
  }
}
