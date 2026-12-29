/**
 * Server adapter for questionnaire 2.3.7 / report 2.4.1.
 * Pure: validation, acute admission, completeness and composition — no database, mail or network access.
 */
import { SKIP, type Answers } from '../engine.ts';
import { resolveAcuteSafety, SAFETY_ERROR_CODE } from '../safety239.ts';
import { Q237, QUESTION_VERSION_237 } from './questions237.ts';
import { addContext141 } from './extras141.ts';
import { composeReport241 } from './report241.ts';

export const isSubmission237 = (questionVersion: unknown) => questionVersion === QUESTION_VERSION_237;

/** Shape validation per question: unknown ids are refused, and a list may hold at most as many values as the question offers. */
export function validateAnswers237(value: unknown): { ok: true; answers: Answers } | { ok: false } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false };
  const answers: Answers = {};
  for (const [key, answer] of Object.entries(value as Record<string, unknown>)) {
    if (!Object.hasOwn(Q237.map, key)) return { ok: false };
    const q = Q237.map[key];
    if (typeof answer === 'string') { if (answer.length > 40) return { ok: false }; }
    else if (!Array.isArray(answer) || !q.multi || answer.length > (q.optionsFor ? 40 : q.options.length) || new Set(answer).size !== answer.length
      || !answer.every((item: unknown) => typeof item === 'string' && item.length <= 40)) return { ok: false };
    answers[key] = answer as string | string[];
  }
  return { ok: true, answers };
}

export type Prepared237 =
  | { ok: false; status: 400 | 409; body: Record<string, unknown> }
  | { ok: true; questionVersion: string; answers: Answers; report: ReturnType<typeof composeReport241> & { pdfVersion: 'dimac-5.1' }; responses: { question_id: string; answer_value: string | string[]; question_version: string }[] };

export function prepareSubmission237(rawAnswers: unknown): Prepared237 {
  const extra: Answers = {};
  let core = rawAnswers;
  if (rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers)) {
    core = Object.fromEntries(Object.entries(rawAnswers).filter(([id, value]) => {
      if (!id.startsWith('X14_')) return true;
      extra[id] = value;
      return false;
    }));
  }
  const parsed = validateAnswers237(core);
  if (!parsed.ok) return { ok: false, status: 400, body: { error: 'Controleer de ingevulde gegevens.', fields: { answers: ['Ongeldige waarde.'] } } };
  // Same order as the live handler: acute signals stop the request before completeness, composition or storage.
  const safety = resolveAcuteSafety(parsed.answers);
  if (safety.blocked) return { ok: false, status: 409, body: { code: SAFETY_ERROR_CODE, error: safety.status, safety } };
  if (!Q237.isComplete(parsed.answers)) return { ok: false, status: 400, body: { error: 'Niet alle vragen zijn beantwoord.' } };
  // The UI can sanitise a partially edited answer. A submitted list must contain only
  // valid active choices, so a tampered extra option cannot silently disappear.
  const active = Q237.activeAnswers(parsed.answers);
  if (stable(active) !== stable(parsed.answers)) return { ok: false, status: 400, body: { error: 'Controleer de ingevulde antwoorden.', fields: { answers: ['Ongeldige waarde.'] } } };
  const report = composeReport241(active);
  if (!addContext141(report, extra)) return { ok: false, status: 400, body: { error: 'Controleer de aanvullende antwoorden.', fields: { answers: ['Ongeldige waarde.'] } } };
  const answers = { ...report.v241.answers, ...extra };
  return { ok: true, questionVersion: QUESTION_VERSION_237, answers, report: { ...report, pdfVersion: 'dimac-5.1' }, responses: Object.entries(answers).map(([question_id, answer_value]) => ({ question_id, answer_value, question_version: QUESTION_VERSION_237 })) };
}

const stable = (v: unknown): string => Array.isArray(v) ? `[${v.map(stable).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}` : JSON.stringify(v);
/** A stored 2.4.1 report is only returned for exactly the same 2.3.7 answers, not merely the same normalised model. */
export function sameAnswers237(snapshot: unknown, answers: Answers): boolean {
  const stored = (snapshot as { v241?: { answers?: Answers; extraAnswers?: Answers } } | null)?.v241;
  return !!stored?.answers && stable({ ...stored.answers, ...stored.extraAnswers }) === stable(answers);
}
export { SKIP };
