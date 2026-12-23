/**
 * Inactive server adapter for questionnaire 2.3.7 / report 2.4.1. Nothing in the deployed functions imports this file;
 * docs/quickscan-2.3.7-activering.patch wires it into quickscan-submit once the linked frontend is approved.
 * Pure: validation, acute admission, completeness and composition — no database, mail or network access.
 */
import { SKIP, type Answers } from '../engine.ts';
import { resolveAcuteSafety, SAFETY_ERROR_CODE } from '../safety239.ts';
import { Q237, QUESTION_VERSION_237 } from './questions237.ts';
import { composeReport241 } from './report241.ts';

export const isSubmission237 = (questionVersion: unknown) => questionVersion === QUESTION_VERSION_237;

/** Shape validation per question: unknown ids are refused, and a list may hold at most as many values as the question offers. */
export function validateAnswers237(value: unknown): { ok: true; answers: Answers } | { ok: false } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false };
  const answers: Answers = {};
  for (const [key, answer] of Object.entries(value as Record<string, unknown>)) {
    const q = Q237.map[key];
    if (!q) return { ok: false };
    if (typeof answer === 'string') { if (answer.length > 40) return { ok: false }; }
    else if (!Array.isArray(answer) || !q.multi || answer.length > (q.optionsFor ? 40 : q.options.length) || new Set(answer).size !== answer.length
      || !answer.every((item: unknown) => typeof item === 'string' && item.length <= 40)) return { ok: false };
    answers[key] = answer as string | string[];
  }
  return { ok: true, answers };
}

export type Prepared237 =
  | { ok: false; status: 400 | 409; body: Record<string, unknown> }
  | { ok: true; questionVersion: string; answers: Answers; report: ReturnType<typeof composeReport241>; responses: { question_id: string; answer_value: string | string[]; question_version: string }[] };

export function prepareSubmission237(rawAnswers: unknown): Prepared237 {
  const parsed = validateAnswers237(rawAnswers);
  if (!parsed.ok) return { ok: false, status: 400, body: { error: 'Controleer de ingevulde gegevens.', fields: { answers: ['Ongeldige waarde.'] } } };
  // Same order as the live handler: acute signals stop the request before completeness, composition or storage.
  const safety = resolveAcuteSafety(parsed.answers);
  if (safety.blocked) return { ok: false, status: 409, body: { code: SAFETY_ERROR_CODE, error: safety.status, safety } };
  if (!Q237.isComplete(parsed.answers)) return { ok: false, status: 400, body: { error: 'Niet alle vragen zijn beantwoord.' } };
  const report = composeReport241(parsed.answers);
  const answers = report.v241.answers;
  return { ok: true, questionVersion: QUESTION_VERSION_237, answers, report, responses: Object.entries(answers).map(([question_id, answer_value]) => ({ question_id, answer_value, question_version: QUESTION_VERSION_237 })) };
}

const stable = (v: unknown): string => Array.isArray(v) ? `[${v.map(stable).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}` : JSON.stringify(v);
/** A stored 2.4.1 report is only returned for exactly the same 2.3.7 answers, not merely the same normalised model. */
export function sameAnswers237(snapshot: unknown, answers: Answers): boolean {
  const stored = (snapshot as { v241?: { answers?: unknown } } | null)?.v241?.answers;
  return stored != null && stable(stored) === stable(answers);
}
export { SKIP };
