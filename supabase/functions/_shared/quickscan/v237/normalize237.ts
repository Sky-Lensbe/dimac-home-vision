/**
 * Compatible normalisation between questionnaire 2.3.7 and the frozen 2.3.6 answer model.
 *
 * toLegacy(): projects 2.3.7 answers onto the 2.3.6 answer ids and option ids, so the frozen engine (rules 2.3.4)
 * keeps scoring equivalent input exactly as before. New context is never turned into a score, several interior
 * works never count as several legacy works, and nothing is invented: what 2.3.6 cannot express is left out here
 * and shown by the report context layer (context237.ts).
 *
 * upgradeFrom236(): carries an open 2.3.6 session into 2.3.7. Only unambiguous answers are kept; everything else is
 * asked again by the resolver.
 */
import { SKIP, type Answers } from '../engine.ts';
import { currentYear, isYear } from './resolver.ts';

type V = string | string[];
const list = (v: V | undefined): string[] => (v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]);
const uniq = (xs: string[]) => [...new Set(xs)];
const first = (vals: string[], order: string[]) => order.find((o) => vals.includes(o));

/** Questions that exist only in 2.3.7 (context or clarification); they never reach the frozen engine by themselves. */
export const NEW_ONLY_237 = ['BJ00', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08', 'B09', 'B10', 'ST02', 'R00', 'FL00', 'QG08', 'QI08', 'MI02', 'MI03', 'BM01', 'SI01', 'Q40B', 'RW01', 'AF01'];

/** Build period: the 2.3.7 groups are refined by the exact year or the clarification, never by an assumed year. */
export function legacyBuildPeriod(a: Answers): { Q03?: string; BJ01?: string } {
  const g = a.Q03;
  if (typeof g !== 'string' || g === SKIP) return {};
  const c = typeof a.BJ00 === 'string' && a.BJ00 !== SKIP ? a.BJ00 : undefined;
  const year = c && /^\d{4}$/.test(c) ? Number(c) : undefined;
  const before = (limit: number, id: string) => (year !== undefined ? year < limit : c === id);
  const after = (limit: number, id: string) => (year !== undefined ? year >= limit : c === id);
  switch (g) {
    case 'voor1962': return { Q03: before(1945, 'voor1945') ? 'voor1945' : '1945-1969' };
    // Unknown within the group: the older legacy period keeps the cellar and drainage follow-ups reachable; no score depends on it.
    case '1962-1978': return { Q03: after(1970, 'vanaf1970') ? '1970-1990' : '1945-1969' };
    // Unknown within the group: built before 2001 is certain; the younger legacy period avoids an age-based product escalation.
    case '1979-2000': return before(1991, 'voor1991') ? { Q03: '1970-1990' } : { Q03: '1991-2010', BJ01: 'voor2001' };
    case '2001-2020': return after(2011, 'vanaf2011') ? { Q03: 'vanaf2011' } : { Q03: '1991-2010', BJ01: 'vanaf2001' };
    case 'vanaf2021': return { Q03: 'vanaf2011' };
    case 'onbekend': return { Q03: 'onbekend' };
    default: return {};
  }
}

const rename = (table: Record<string, string>) => (v: V): V => (Array.isArray(v) ? uniq(v.map((y) => table[y] ?? y)) : table[v] ?? v);

const HOUSE_WORKS: Record<string, string> = { badkamer: 'sanitair', keuken: 'interieur', pleister: 'interieur', gyproc: 'interieur', binnenschrijnwerk: 'interieur', trap: 'interieur', schilder: 'interieur', nogtebepalen: 'geen' };
const LEGACY_Q46 = ['geen', 'dak', 'ramen', 'gevel', 'isolatie', 'elektriciteit', 'verwarming', 'sanitair', 'vloeren', 'interieur', 'volledig'];
const LEGACY_Q46A = ['geen', 'ramen', 'isolatie', 'elektriciteit', 'verwarming', 'sanitair', 'vloeren', 'interieur', 'volledig'];
/** Planned works: every interior choice maps to the one legacy "interieur", so counts never grow; context-only works stay out. */
const works = (allowed: string[]) => (v: V): V => {
  const vals = uniq(list(v).map((y) => HOUSE_WORKS[y] ?? y).filter((y) => allowed.includes(y)));
  const concrete = vals.filter((y) => y !== 'geen');
  return concrete.length ? concrete : ['geen'];
};
const HEAT: Record<string, string> = { luchtlucht: 'warmtepomp', accumulatie: 'elektrisch', luchtverwarming: 'elektrisch', speksteen: 'hout', pelletkachel: 'hout', pelletketel: 'hout' };
/**
 * EPC year → the existing age estimate. Only whole calendar years are known, so the two boundary years fall in
 * "5 tot 10 jaar": that estimate carries no statement of its own, and "older than 10 years" is only used when certain.
 */
export const legacyEpcAge = (year: number, now = currentYear()) => (now - year <= 4 ? 'lt5' : now - year <= 10 ? '5-10' : 'ouder');

/** One legacy value per changed question. `undefined` leaves the legacy question unanswered. */
const MAP: Record<string, (v: V, a: Answers) => V | undefined> = {
  Q04: (v) => { const vals = list(v); const out = uniq([...vals.filter((y) => ['dak', 'ramen', 'gevel', 'isolatie', 'elektriciteit', 'verwarming', 'sanitair', 'geen', 'onbekend'].includes(y)), ...(vals.includes('beglazing') ? ['isolatie'] : [])]); return out.length ? out : ['geen']; },
  Q04A: (v) => { const vals = list(v); const out = uniq([...vals.filter((y) => ['ramen', 'isolatie', 'elektriciteit', 'verwarming', 'sanitair', 'geen', 'onbekend'].includes(y)), ...(vals.includes('beglazing') ? ['isolatie'] : [])]); return out.length ? out : ['geen']; },
  Q13: rename({ zoldervloer: 'andere', binnenzijde: 'andere', binnenmuren: 'andere', kelder: 'andere' }),
  Q13A: rename({ binnenmuren: 'andere' }),
  Q06: rename({ stedenbouw: 'andere' }),
  Q07: rename({ tocht: 'anders' }),
  Q07A: rename({ tocht: 'anders' }),
  ST01: rename({ nietnagegaan: 'onbekend', twijfel: 'onduidelijk', geen: 'nee' }),
  DI01: rename({ gekend: 'degelijk', recent: 'degelijk' }),
  Q35: (v) => (isYear(v) ? legacyEpcAge(Number(v)) : v),
  Z01: rename({ vast: 'bereikbaar', luik: 'bereikbaar' }),
  // Several observations become the one legacy answer with the strongest existing signal.
  Q18: (v) => { const x = list(v); return x.includes('infiltratie') ? 'infiltratie' : x.some((y) => y === 'voegen' || y === 'afwerking') ? 'voegen' : x.some((y) => ['verwering', 'vochtplekken', 'barsten'].includes(y)) ? 'verwering' : first(x, ['geen', 'onbekend']); },
  MI01: (v, a) => (v === 'ja' ? 'geisoleerd' : v === 'deels' ? 'gedeeltelijk' : v === 'nee' ? 'niet' : v === 'onbekend' ? (a.MI03 === 'spouw' || a.MI03 === 'massief' ? a.MI03 : 'onbekend') : undefined),
  G01: rename({ 'dubbel-oud': 'dubbel', 'hr-dubbel': 'hr', 'hr-drie': 'driedubbel', 'hr-onbekend': 'onbekend' }),
  Q20: (v) => { const x = list(v); return x.some((y) => y === 'glas' || y === 'schrijnwerk') ? 'beschadigd' : first(x, ['tocht', 'verouderd', 'onbekend']) ?? (x.length ? 'geen' : undefined); },
  VL01: rename({ isolatiechape: 'andere' }),
  Q24: (v) => { const x = list(v); return x.some((y) => y === 'vochtplekken' || y === 'insijpeling') ? 'vochtplekken' : x.some((y) => y === 'condens' || y === 'schimmel') ? 'terugkerend' : first(x, ['geen', 'onbekend']); },
  Q25: rename({ plafond: 'anders', binnenmuur: 'anders', buurmuur: 'anders' }),
  Q25A: rename({ binnenmuur: 'anders', buurmuur: 'anders' }),
  Q27: (v) => { const x = list(v); return first(x, ['regen', 'koude', 'douchen', 'geenpatroon']) ?? (x.length ? 'onbekend' : undefined); },
  M01: rename({ zonderregen: 'actief' }),
  Q23: rename({ regelmatig: 'herhaaldelijk', altijd: 'herhaaldelijk' }),
  Q28: rename({ seizoen: 'soms' }),
  Q34: rename({ a: 'aplus', geenlabel: 'onbekend', geen: 'onbekend' }),
  // Only one comfort zone that 2.3.6 knew is passed on; a combination has no legacy equivalent.
  Q38: (v) => { const x = list(v); return x.length === 1 && ['dak', 'leef', 'slaap', 'heel', 'wisselend'].includes(x[0]) ? x[0] : undefined; },
  H01: rename(HEAT),
  H01B: rename(HEAT),
  Q42: rename({ vervanging: 'ouder' }),
  Q44: rename({ '13-24': '1-3j', '25-36': '1-3j', gt36: 'gt3j', nooit: 'onbekend' }),
  H03: rename({ wand: 'andere', accumulatie: 'andere' }),
  Q40: (v, a) => (v === 'nee' ? 'geen' : v === 'conform' ? 'conform' : v === 'nietconform' ? (a.Q40B === 'beperkt' || a.Q40B === 'inbreuken' ? a.Q40B : 'onbekend') : v === 'onbekend' || v === 'resultaatonbekend' ? 'onbekend' : undefined),
  V01: rename({ roosters: 'natuurlijk', A: 'natuurlijk', B: 'mechanisch', C: 'mechanisch', Cplus: 'mechanisch', D: 'mechanisch', lokaal: 'geen', verluchten: 'geen', andere: 'geen' }),
  SL01: rename({ '0-5': '0-15', '6-10': '0-15', '11-15': '0-15', '16-20': '16-25', '21-25': '16-25' }),
  RI01: rename({ septisch_riolering: 'riolering_septisch', septisch_onbekend: 'septisch', septisch_geen: 'niet', iba: 'niet', opvangput: 'niet', gracht: 'niet', andere: 'onbekend' }),
  Q46: works(LEGACY_Q46),
  Q46A: works(LEGACY_Q46A),
  Q49: rename({ week: '2w', '2m': '3m', resultaat: 'onbekend' }),
};

export function toLegacy(a: Answers): Answers {
  const out: Answers = {};
  for (const [q, v] of Object.entries(a)) {
    if (q === 'Q03' || NEW_ONLY_237.includes(q)) continue;
    if (v === SKIP || !MAP[q]) { out[q] = v; continue; }
    const m = MAP[q](v, a);
    if (m !== undefined) out[q] = m;
  }
  Object.assign(out, legacyBuildPeriod(a));
  // "Renovated at all?" comes first in 2.3.7; without a thorough renovation the old model has "never thoroughly renovated".
  if (out.R01 === undefined && typeof a.R00 === 'string') { const r = { los: 'nooit', nee: 'nooit', onbekend: 'onbekend' }[a.R00]; if (r) out.R01 = r; }
  // Glazing replaced on its own was "insulation → glazing" in 2.3.6.
  for (const [q04, q13] of [['Q04', 'Q13'], ['Q04A', 'Q13A']] as const) {
    if (!list(a[q04]).includes('beglazing')) continue;
    out[q13] = uniq([...list(out[q13]).filter((y) => y !== 'onbekend'), 'beglazing']);
  }
  return out;
}

/** 2.3.7 option ids that carry more detail than their legacy projection; the context layer shows them. */
export const DETAIL_OPTIONS: Record<string, string[] | '*'> = {
  Q04: ['afdichting'], Q04A: ['afdichting'], Q13: ['zoldervloer', 'binnenzijde', 'binnenmuren', 'kelder'], Q13A: ['binnenmuren'], Q06: ['stedenbouw'],
  Q07: ['tocht'], Q07A: ['tocht'], DI01: ['recent', 'gekend'], Z01: ['vast', 'luik'], Q18: ['barsten', 'vochtplekken', 'afwerking'], G01: ['hr-onbekend'],
  Q20: ['aansluiting', 'glas', 'schrijnwerk'], VL01: ['isolatiechape'], Q24: ['condens', 'schimmel', 'insijpeling'], Q25: ['plafond', 'binnenmuur', 'buurmuur'], Q25A: ['binnenmuur', 'buurmuur'],
  Q27: ['seizoen'], M01: ['zonderregen'], Q28: ['seizoen'], Q34: ['geenlabel', 'geen'], H01: ['luchtlucht', 'accumulatie', 'luchtverwarming', 'speksteen', 'pelletkachel', 'pelletketel'],
  H01B: ['luchtlucht', 'accumulatie', 'luchtverwarming', 'speksteen', 'pelletkachel', 'pelletketel'], Q42: ['vervanging'], Q44: ['nooit'], H03: ['wand', 'accumulatie'], Q40: ['resultaatonbekend'],
  V01: ['roosters', 'A', 'B', 'C', 'Cplus', 'D', 'lokaal', 'verluchten', 'geen', 'andere'], RI01: ['septisch_geen', 'iba', 'opvangput', 'gracht', 'andere'], Q49: ['week', 'resultaat'],
};
/** Multiple-choice questions that 2.3.6 asked as a single choice: a combination is always shown as detail. */
export const COLLAPSED = ['Q18', 'Q20', 'Q24', 'Q27', 'Q38'];

// ---------- 2.3.6 → 2.3.7 (open sessions) ----------
const one = (table: Record<string, V>) => (v: V): V | undefined => (typeof v === 'string' ? table[v] : undefined);
const UP: Record<string, (v: V) => Record<string, V | undefined> | undefined> = {
  // Only "vóór 1945" lies inside one new group; every other old period spans two new groups and is asked again.
  Q03: (v) => (v === 'voor1945' ? { Q03: 'voor1962', BJ00: 'voor1945' } : v === 'onbekend' ? { Q03: 'onbekend' } : undefined),
  BJ01: () => undefined,
  // "Never thoroughly renovated" does not say whether separate works were done: asked again.
  R01: (v) => (v === 'nooit' ? undefined : v === 'onbekend' ? { R00: 'onbekend' } : typeof v === 'string' ? { R00: 'grondig', R01: v } : undefined),
  ST01: (v) => { const m = one({ nee: 'geen', ja: 'ja', onduidelijk: 'twijfel', onbekend: 'nietnagegaan' })(v); return m ? { ST01: m } : undefined; },
  DI01: (v) => (v === 'degelijk' ? undefined : { DI01: v }),
  Z01: (v) => (v === 'bereikbaar' ? undefined : { Z01: v }),
  Q18: (v) => (typeof v === 'string' ? { Q18: [v] } : undefined),
  MI01: (v) => (v === 'geisoleerd' ? { MI01: 'ja' } : v === 'gedeeltelijk' ? { MI01: 'deels' } : v === 'niet' ? { MI01: 'nee' } : v === 'spouw' || v === 'massief' ? { MI01: 'onbekend', MI03: v as string } : v === 'onbekend' ? { MI01: 'onbekend' } : undefined),
  G01: (v) => (v === 'hr' ? undefined : { G01: v === 'dubbel' ? 'dubbel-oud' : v }),
  Q20: (v) => (v === 'beschadigd' || typeof v !== 'string' ? undefined : { Q20: [v] }),
  Q24: (v) => (v === 'terugkerend' || typeof v !== 'string' ? undefined : { Q24: [v] }),
  Q27: (v) => (typeof v === 'string' ? { Q27: [v] } : undefined),
  Q23: (v) => (v === 'herhaaldelijk' ? undefined : { Q23: v }),
  Q34: (v) => (v === 'aplus' ? undefined : { Q34: v }),
  Q38: (v) => (typeof v === 'string' ? { Q38: [v] } : undefined),
  Q44: (v) => (v === '12m' || v === 'nvt' ? { Q44: v } : v === 'gt3j' ? { Q44: 'gt36' } : undefined),
  Q40: (v) => (v === 'conform' ? { Q40: 'conform' } : v === 'beperkt' || v === 'inbreuken' ? { Q40: 'nietconform', Q40B: v as string } : v === 'geen' ? { Q40: 'nee' } : v === 'onbekend' ? { Q40: 'onbekend' } : undefined),
  V01: (v) => (v === 'onbekend' ? { V01: 'onbekend' } : undefined),
  SL01: (v) => (v === '0-15' || v === '16-25' ? undefined : { SL01: v }),
  RI01: (v) => { const m = one({ riolering: 'riolering', riolering_septisch: 'septisch_riolering', septisch: 'septisch_onbekend', onbekend: 'onbekend' })(v); return m ? { RI01: m } : undefined; },
  Q49: (v) => (v === '3m' ? undefined : { Q49: v }),
};
/** Hout- of pelletverwarming does not say which of the new systems is present: the heating questions are asked again. */
const HEATING_AGAIN = ['H01', 'H01B'];

export function upgradeFrom236(a: Answers): Answers {
  const out: Answers = {};
  const heatingAmbiguous = list(a.H01).includes('hout');
  for (const [q, v] of Object.entries(a ?? {})) {
    if (heatingAmbiguous && HEATING_AGAIN.includes(q)) continue;
    if (v === SKIP || !UP[q]) { out[q] = v; continue; }
    for (const [k, val] of Object.entries(UP[q](v) ?? {})) if (val !== undefined) out[k] = val;
  }
  // 2.3.6 recorded glazing-only replacement under the insulation works; 2.3.7 asks it with the renovated parts.
  for (const [q04, q13] of [['Q04', 'Q13'], ['Q04A', 'Q13A']] as const) {
    if (!list(out[q13]).includes('beglazing')) continue;
    out[q04] = uniq([...list(out[q04]), 'beglazing']);
    const rest = list(out[q13]).filter((y) => y !== 'beglazing');
    if (rest.length) out[q13] = rest; else delete out[q13];
  }
  return out;
}
