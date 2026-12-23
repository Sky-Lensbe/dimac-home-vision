/**
 * Rules 2.3.5 — test version only (questionnaire 2.3.7, report 2.4.1). Approved on 23-12-2026.
 * The frozen engine (qs-rules-2.3.4) is not edited: this module decides which value the frozen model receives for
 * the heating maintenance answer, with the existing severity scale (0, 1, 3 or unknown) and nothing else.
 *
 * What differs from 2.3.4:
 *  - Maintenance (Q44) is also assessed for an installation of 0–5 years; 2.3.4 did not ask it there.
 *  - "13 to 24 months ago" adds nothing for a central gas appliance (two-yearly maintenance) when no appliance with
 *    a yearly rule is present; every other appliance keeps the existing value 1.
 *  - "Never" is a backlog (3) only when the main installation it concerns is older than five years; for one young
 *    installation it is neutral, otherwise it is an unknown. 2.3.4 treated every "never" as unknown.
 * Mould extent (Q29) and floor insulation (VL02) keep their 2.3.4 weights; only their route to the model is repaired
 * (visibility241.ts), so they need no rule of their own.
 *
 * The Quickscan never states that a legal term is exceeded: appliance type and power (20 kW) are not asked.
 * Not imported by the active server chain.
 */
import { SKIP, type Answers } from '../engine.ts';

export const RULE_VERSION_235 = 'qs-rules-2.3.5';

const list = (a: Answers, q: string): string[] => { const v = a[q]; return v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]; };

/** Heating systems (2.3.7 option ids) the maintenance question is asked for. */
export const MAINTAINED_SYSTEMS = ['gas', 'mazout', 'pelletketel', 'warmtepomp', 'luchtlucht', 'hout', 'speksteen', 'pelletkachel', 'andere'];
/** Central appliances with a legal periodic maintenance in Flanders (see legal237.ts): months between two services. */
export const LEGAL_TERM_MONTHS: Record<string, 12 | 24> = { mazout: 12, pelletketel: 12, gas: 24 };
const NOT_A_SYSTEM = ['geen', 'onbekend'];

export type MaintenanceBasis = 'recent' | 'binnen-termijn' | 'ouder' | 'achterstand' | 'nooit-jong' | 'nooit-achterstand' | 'onbekend' | 'nvt';
export interface Maintenance235 {
  /** The answer the visitor gave (2.3.7 option id). */
  answer: string;
  /** Selected systems the answer can be about. */
  systems: string[];
  /** Shortest legal term among the selected central appliances; null when none has a legal term. */
  termMonths: 12 | 24 | null;
  /** Age of the main installation, only when that installation is one the answer is about. */
  age: string | null;
  basis: MaintenanceBasis;
  /** Existing technical scale; null = unknown or not weighed. */
  score: 0 | 1 | 3 | null;
  /** Value passed to the frozen model; undefined = nothing is passed (neutral). */
  model: '12m' | '1-3j' | 'gt3j' | 'onbekend' | 'nvt' | undefined;
}

const MODEL: Record<string, Maintenance235['model']> = { 0: '12m', 1: '1-3j', 3: 'gt3j' };

export function maintenance235(a: Answers): Maintenance235 | null {
  const answer = a.Q44;
  if (typeof answer !== 'string' || answer === SKIP) return null;
  const selected = list(a, 'H01').filter((y) => !NOT_A_SYSTEM.includes(y));
  const systems = selected.filter((y) => MAINTAINED_SYSTEMS.includes(y));
  const terms = systems.map((y) => LEGAL_TERM_MONTHS[y]).filter(Boolean);
  const termMonths = terms.length ? (Math.min(...terms) as 12 | 24) : null;
  const main = selected.length === 1 ? selected[0] : typeof a.H01B === 'string' && a.H01B !== SKIP ? a.H01B : undefined;
  const age = main && systems.includes(main) && typeof a.H02 === 'string' && a.H02 !== SKIP && a.H02 !== 'onbekend' ? a.H02 : null;
  const out = (basis: MaintenanceBasis, score: Maintenance235['score'], model: Maintenance235['model'] = score === null ? undefined : MODEL[score]): Maintenance235 => ({ answer, systems, termMonths, age, basis, score, model });
  switch (answer) {
    case '12m': return out('recent', 0);
    // Within the two-yearly rhythm of a central gas appliance, and no appliance with a yearly rule is present.
    case '13-24': return termMonths === 24 ? out('binnen-termijn', 0) : out('ouder', 1);
    case '25-36': return out('ouder', 1);
    case 'gt36': return out('achterstand', 3);
    case 'nooit':
      // Older than five years and never serviced: more than three years without maintenance, for this installation.
      if (age && age !== '0-5') return out('nooit-achterstand', 3);
      // One young installation: the first service may simply not be due yet.
      if (age === '0-5' && systems.length === 1) return out('nooit-jong', null);
      // Age unknown, or a second appliance whose age is not known.
      return out('onbekend', null, 'onbekend');
    case 'onbekend': return out('onbekend', null, 'onbekend');
    case 'nvt': return out('nvt', null, 'nvt');
    default: return null;
  }
}

/** Legacy answers as the frozen model receives them under rules 2.3.5. Everything except Q44 is left as projected. */
export function applyRules235(a: Answers, legacy: Answers): Answers {
  const m = maintenance235(a);
  if (!m) return legacy;
  const out = { ...legacy };
  if (m.model === undefined) delete out.Q44; else out.Q44 = m.model;
  return out;
}
