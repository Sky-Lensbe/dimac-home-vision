/**
 * Generic bounded fixpoint resolver for a versioned question bank (same algorithm as the frozen engine,
 * but independent of its QUESTIONS list). Pure and import-light, so browser and server share it.
 */
import { SKIP, type Answers, type FollowUpGroup, type Option, type Question } from '../engine.ts';

export interface OptionGroup { title: string; ids: string[] }
export interface VersionedQuestion extends Question {
  /**
   * Free input next to the option buttons. 'year': the stored answer is the four-digit year; 'decimal': a length in
   * metres as typed (comma or point, at most two decimals). An option id stays a valid answer in both cases.
   */
  input?: 'year' | 'decimal';
  yearRange?: (a: Answers) => [number, number];
  /** Help text depending on earlier answers (falls back to `help`). */
  helpFor?: (a: Answers) => string | undefined;
  /** Official source shown under the help text. */
  source?: (a: Answers) => { label: string; url: string } | undefined;
  /** Presentation-only grouping of the options (long multiple-choice lists). */
  groups?: OptionGroup[];
}

/** Years are never accepted beyond the current calendar year. */
export const currentYear = () => new Date().getFullYear();
export const isYear = (v: unknown): v is string => typeof v === 'string' && /^\d{4}$/.test(v);
/** A length in metres: 0,1 to 200, comma or point, at most two decimals. */
export const isLength = (v: unknown): v is string => typeof v === 'string' && /^\d{1,3}([.,]\d{1,2})?$/.test(v) && Number(v.replace(',', '.')) > 0 && Number(v.replace(',', '.')) <= 200;
export const formatLength = (v: string) => `${v.replace('.', ',')} m`;
export class ResolverError237 extends Error {}
const MAX_PASSES = 12;

export function createQuestionnaire(questions: VersionedQuestion[], budget: (g: FollowUpGroup, a: Answers) => number) {
  const map: Record<string, VersionedQuestion> = Object.fromEntries(questions.map((q) => [q.id, q]));
  if (Object.keys(map).length !== questions.length) throw new Error('Duplicate question id');
  const options = (q: VersionedQuestion, a: Answers): Option[] => (q.optionsFor ? q.optionsFor(a) : q.options);
  const validYear = (q: VersionedQuestion, v: string, ctx: Answers) => {
    if (q.input !== 'year' || !/^\d{4}$/.test(v)) return false;
    const [min, max] = q.yearRange ? q.yearRange(ctx) : [1500, currentYear()];
    return Number(v) >= min && Number(v) <= Math.min(max, currentYear());
  };
  const typed = (q: VersionedQuestion, v: string, ctx: Answers) => (q.input === 'decimal' ? isLength(v) : validYear(q, v, ctx));
  function sanitize(q: VersionedQuestion, v: unknown, ctx: Answers): string | string[] | undefined {
    if (v === SKIP) return q.optional && !q.safety ? SKIP : undefined;
    const opts = options(q, ctx);
    const ids = new Set(opts.map((y) => y.id));
    if (q.multi) {
      if (!Array.isArray(v)) return undefined;
      const vals = [...new Set(v.filter((y): y is string => typeof y === 'string' && ids.has(y)))];
      if (!vals.length) return undefined;
      const excl = vals.filter((y) => opts.find((op) => op.id === y)?.exclusive);
      if (excl.length) return vals.length === 1 ? vals : undefined;
      return vals;
    }
    if (typeof v !== 'string') return undefined;
    return ids.has(v) || typed(q, v, ctx) ? v : undefined;
  }
  function pass(answers: Answers, ctx: Answers) {
    const active: Answers = {};
    const visible: VersionedQuestion[] = [];
    const used: Partial<Record<FollowUpGroup, number>> = {};
    for (const q of questions) {
      const view = { ...ctx, ...active };
      if (q.showIf && !q.showIf(view)) continue;
      if (q.group && !q.safety) {
        const n = used[q.group] ?? 0;
        if (n >= budget(q.group, view)) continue;
        used[q.group] = n + 1;
      }
      visible.push(q);
      const v = sanitize(q, answers[q.id], view);
      if (v !== undefined) active[q.id] = v;
    }
    return { visible, active };
  }
  const sig = (r: { visible: VersionedQuestion[]; active: Answers }) => JSON.stringify([r.visible.map((q) => q.id), r.active]);
  function walk(answers: Answers) {
    let cur = pass(answers, {});
    let key = sig(cur);
    for (let i = 0; i < MAX_PASSES; i++) {
      const next = pass(answers, cur.active);
      const k = sig(next);
      if (k === key) return next;
      cur = next; key = k;
    }
    throw new ResolverError237('Vragenlogica convergeert niet.');
  }
  return {
    questions, map,
    questionOptions: options,
    questionText: (q: VersionedQuestion, a: Answers) => q.textFor?.(a) ?? q.text,
    questionHelp: (q: VersionedQuestion, a: Answers) => q.helpFor?.(a) ?? q.help,
    visibleQuestions: (a: Answers) => walk(a).visible,
    activeAnswers: (a: Answers) => walk(a).active,
    /** Fails closed: a non-converging or incomplete questionnaire is never complete. */
    isComplete: (a: Answers) => { try { const r = walk(a); return r.visible.every((q) => r.active[q.id] !== undefined); } catch { return false; } },
    label(qid: string, v: string | string[] | undefined, a: Answers) {
      if (v === undefined) return 'Niet ingevuld';
      if (v === SKIP) return 'Overgeslagen';
      const q = map[qid]; const opts = options(q, a);
      return (Array.isArray(v) ? v : [v]).map((id) => opts.find((y) => y.id === id)?.label ?? (q.input === 'decimal' && isLength(id) ? formatLength(id) : id)).join(', ');
    },
  };
}
export type Questionnaire237 = ReturnType<typeof createQuestionnaire>;
