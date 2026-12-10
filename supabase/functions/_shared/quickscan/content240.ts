/**
 * 2.4.0: prose-only expert composition for NEW reports. Runs after the frozen 2.3.9 composition
 * (composeReport239 → 2.3.8 prose) and never changes answers, scores, categories, safety IDs, product IDs,
 * reason codes, drone activation, prices or links. All customer text comes from knowledge/library240.ts;
 * answers are integrated per building part, general knowledge is explained once, personal findings are never dropped.
 * Stored snapshots are never recomposed.
 */
import { answerHelpers, privateSignals, isApartment, mainHeating, OLD_BUILDING, SKIP, type Answers } from './engine.ts';
import type { QuickscanReport23 } from './report.ts';
import { LIB, CONCEPTS, PARTS, MOIST, HEAT, ELEC, SANI, LINKS, LINKS_BRIEF, VME, RENOV, PRODUCT, SUBJECTS, RESEARCH, RESEARCH_DOMAIN, RESEARCH_ALL_ANSWERS, RESEARCH_TEXT, INSUL, PART_META, CHAPTERS, PLAN_ORDER, WIN, PLURAL_HEADS, ENERGY_REFER, ECHO_REWRITE, ventilationInsight, vmeStatus, aboutReport, CENTRALIZED_SENTENCES, DISCLAIMER_PATTERNS, type Insight } from './knowledge/library240.ts';
const { has, buyer } = answerHelpers;

export interface Part240 { id: string; title: string; icon: string; domain: 'B' | 'V' | 'E' | 'T' | 'S' | 'H'; status: string | null; statusLabel: string | null; text: string; next: string | null }
export interface Plan240 { order: ('priorities' | 'documents' | 'future')[]; priorities: { title: string; text: string; icon: string }[]; documents: { title: string; text: string; icon: string }[]; future: { title: string; why: string; items: string[] }[] }
export interface Content240 { version: 'v240'; research: string[]; skipped: string[]; commonSignals: string[]; focus: string[]; parts: Part240[]; plan: Plan240; chapters: typeof CHAPTERS }
export const joinNl = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} en ${xs[xs.length - 1]}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const one = (a: Answers, q: string): string | undefined => { const v = a[q]; return typeof v === 'string' && v !== SKIP ? v : undefined; };
const many = (a: Answers, q: string): string[] => { const v = a[q]; return v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]; };
export const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean);
const firstSentence = (s?: string) => (s ? sentences(s)[0] : undefined);

/**
 * Report-wide composer. General knowledge (concepts) is explained once; consequences and next steps are
 * deduplicated per sentence; personal findings (f) are always written.
 */
export class Writer {
  concepts = new Set<string>();
  seen = new Set<string>();
  concept(key: string): string { if (!CONCEPTS[key] || this.concepts.has(key)) return ''; this.concepts.add(key); return CONCEPTS[key]; }
  once(s?: string): string { if (!s) return ''; return sentences(s).filter((x) => (this.seen.has(x) ? false : (this.seen.add(x), true))).join(' '); }
  /** One integrated paragraph: findings, then each concept once, then unique consequences, then unique next steps. */
  compose(findings: string[], items: Insight[]): string {
    const next = items.map((i) => this.once(i.a)).find(Boolean) ?? '';
    return [...findings, ...items.map((i) => (i.k ? this.concept(i.k) : '')), ...items.map((i) => this.once(i.e)), next].filter(Boolean).join(' ');
  }
  part(items: Insight[]): string { return this.compose(items.map((i) => i.f), items); }
}

const insightsOf = (p: Answers, qs: string[]) => qs.flatMap((q) => many(p, q).map((id) => LIB[q]?.[id]).filter((x): x is Insight => !!x));

/** Windows and glazing: a main answer and its refining follow-up are composed as one observation, not as two problems. */
export function windows240(p: Answers, w: Writer): string {
  const g = one(p, 'G01'); const glass = g && g !== 'onbekend' ? LIB.G01[g] : undefined;
  const q20 = one(p, 'Q20'), q22 = one(p, 'Q22'), q21 = one(p, 'Q21');
  const out: string[] = [];
  if (glass) out.push(WIN.glass(glass.f));
  const draughtFromFrame = q20 === 'tocht', draughtFelt = q22 === 'beperkt' || q22 === 'duidelijk';
  const items: Insight[] = [];
  if (draughtFromFrame && q22 === 'beperkt') { if (glass) out.push(WIN.combo('beperkte tocht')); else out.push(WIN.refined); }
  else if (draughtFromFrame || draughtFelt) { const x = draughtFromFrame && q22 === 'duidelijk' ? 'duidelijke tocht' : draughtFromFrame ? 'tocht of sluitproblemen' : WIN.draught[q22!]; out.push(glass ? WIN.combo(x) : WIN.comboNoGlass(x)); }
  if (q20 === 'verouderd' || q20 === 'beschadigd') items.push(LIB.Q20[q20]);
  if (q21 === 'ja') items.push(LIB.Q21.ja);
  if (!out.length && !items.length) return '';
  const problems = draughtFromFrame || draughtFelt || items.length > 0;
  if (glass && !problems) { const e = w.once(glass.e); if (e) out.push(e); if (q20 === 'geen') out.push('Aan het schrijnwerk zijn geen problemen gekend.'); }
  for (const i of items) { out.push(WIN.state[i === LIB.Q21.ja ? 'condens' : q20!]); const e = w.once(i.e); if (e) out.push(e); }
  if (glass?.k) { const c = w.concept(glass.k); if (c) out.push(c); }
  if (draughtFromFrame || draughtFelt) out.push(w.once(WIN.check));
  else for (const i of items) { const x = w.once(i.a); if (x) { out.push(x); break; } }
  return out.filter(Boolean).join(' ');
}

/** Insulation and comfort: same states grouped in one sentence; comfort refines the insulation finding. */
export function insulation240(p: Answers, w: Writer): string {
  const byState = new Map<string, string[]>(); const items: Insight[] = [];
  for (const q of ['DI01', 'MI01', 'VL02']) { const v = one(p, q); if (!v || !INSUL.state[v]) continue; const key = INSUL.state[v]; byState.set(key, [...(byState.get(key) ?? []), INSUL.part[q]]); const i = LIB[q]?.[v]; if (i) items.push({ ...i, point: key }); }
  const out: string[] = [];
  for (const [st, ps] of byState) out.push(`${cap(joinNl(ps))} ${ps.length > 1 ? 'zijn' : 'is'} ${st}.`);
  const q37 = one(p, 'Q37');
  if (q37 && INSUL.comfort[q37]) out.push(byState.size ? INSUL.comfort[q37] : INSUL.comfortOnly[q37]);
  if (!out.length) return '';
  for (const i of items) if (i.k) { const c = w.concept(i.k); if (c) out.push(c); }
  // One consequence per distinct state keeps the paragraph dense.
  const seenState = new Set<string>();
  for (const i of items) { if (seenState.has(i.point!)) continue; seenState.add(i.point!); const e = w.once(i.e); if (e) out.push(e); }
  const next = items.map((i) => w.once(i.a)).find(Boolean) ?? (q37 && INSUL.comfort[q37] ? w.once(INSUL.comfortNext) : '');
  if (next) out.push(next);
  return out.filter(Boolean).join(' ');
}

// ---------- Vocht ----------
export function moisture240(a: Answers, p: Answers, w: Writer): { analysis: string; point: string; subject: string } | null {
  if (!has(p, 'Q24', 'terugkerend', 'vochtplekken')) return null;
  const locIds = many(p, isApartment(a) ? 'Q25A' : 'Q25').filter((x) => MOIST.loc[x]);
  const where = locIds.length ? ` ${joinNl(locIds.map((x) => MOIST.loc[x]))}` : '';
  const mold = one(p, 'Q29');
  const out: string[] = [];
  let subject: string; let point: string;
  if (has(p, 'Q24', 'terugkerend')) {
    // Q24 answers "condens óf schimmel"; never present both as established unless separately answered.
    if (mold && MOIST.mold[mold]) { out.push(`Er is sprake van een terugkerend vochtprobleem${where}, met ${MOIST.mold[mold]}.`); subject = 'het terugkerende vochtprobleem met zichtbare schimmel'; }
    else if (mold === 'geen') { out.push(`Er treedt terugkerend vocht of condens op${where}, zonder zichtbare schimmel.`); subject = 'het terugkerende vocht of de condens'; }
    else { out.push(`Er is een terugkerend probleem met condens of schimmel${where}.`); subject = 'het terugkerende vocht- of schimmelprobleem'; }
    point = MOIST.point.terugkerend;
  } else {
    out.push(`Er zijn vochtplekken${where}; ergens komt water of waterdamp terecht waar dat niet hoort.`);
    subject = locIds.length === 1 ? `de vochtplekken ${MOIST.loc[locIds[0]]}` : 'de vochtplekken';
    point = MOIST.point.plekken(where);
  }
  // Every selected location is interpreted; locations sharing a mechanism are explained together.
  const byMech = new Map<string, string[]>();
  const rising = !isApartment(a) && OLD_BUILDING.includes(one(a, 'Q03') ?? '');
  for (const l of locIds) for (const m of MOIST.mech[l] ?? []) if (m !== 'opstijgend' || rising) byMech.set(m, [...(byMech.get(m) ?? []), l]);
  // Group mechanisms by identical location sets so each location set gets one sentence.
  const byLocs = new Map<string, string[]>();
  for (const [m, ls] of byMech) byLocs.set(ls.join('|'), [...(byLocs.get(ls.join('|')) ?? []), m]);
  for (const [key, ms] of byLocs) {
    const wh = joinNl(key.split('|').map((x) => MOIST.loc[x]));
    const phrased = ms.filter((m) => MOIST.mechPhrase[m]).map((m) => MOIST.mechPhrase[m]);
    for (const m of ms.filter((m) => !MOIST.mechPhrase[m])) out.push(MOIST.mechText[m](wh));
    if (phrased.length > 1) out.push(MOIST.causes(wh, joinNl(phrased))); else if (phrased.length) out.push(MOIST.cause(wh, phrased[0]));
  }
  if (byMech.has('condensatie') || has(p, 'Q24', 'terugkerend')) { const c = w.concept('condens'); if (c) out.push(c); }
  if (byMech.has('infiltratie')) { const c = w.concept('infiltratie'); if (c) out.push(c); }
  // Time profile: one-off (historic), recurring or permanent, plus the moment it occurs.
  const f = one(p, 'Q26'), wh = one(p, 'Q27');
  if (f === 'eenmalig') { out.push(MOIST.freq.eenmalig); if (wh && MOIST.when[wh]) out.push(`Het vocht verscheen ${MOIST.when[wh]}.`); }
  else if (f && MOIST.freq[f]) out.push(wh && MOIST.when[wh] ? `${MOIST.freq[f]}, vooral ${MOIST.when[wh]}.` : `${MOIST.freq[f]}.`);
  else if (wh && MOIST.when[wh]) out.push(`Het vocht verschijnt vooral ${MOIST.when[wh]}.`);
  const water = has(p, 'M01', 'actief') || has(p, 'Q28', 'actief') ? 'actief' : ['regen', 'vermoeden', 'nee'].find((x) => has(p, 'M01', x));
  if (water) out.push(MOIST.water[water]);
  if (mold && MOIST.mold[mold]) out.push(w.once(MOIST.moldEffect));
  out.push(w.once(MOIST.finish));
  return { analysis: out.filter(Boolean).join(' '), point, subject };
}

// ---------- Technische installaties ----------
/** Age (H02) belongs only to the main heating (H01B or the single system); maintenance (Q44) to "the installation". */
export function heating240(a: Answers, w = new Writer()): string {
  const h = many(a, 'H01').filter((x) => x !== 'onbekend'); if (!h.length) return '';
  if (h.includes('geen')) return HEAT.none;
  const main = mainHeating(a);
  const age = h.length === 1 || main ? one(a, 'H02') : undefined, ageTxt = age ? HEAT.age[age] : undefined, q42 = one(a, 'Q42'), m = one(a, 'Q44');
  const state = q42 ? HEAT.state[q42] : undefined;
  const s: string[] = [];
  if (h.length === 1) {
    const name = cap(HEAT.name[h[0]] ?? HEAT.name.andere);
    if (ageTxt && state) s.push(`${name} is ${ageTxt} en ${state}.`);
    else if (state) s.push(`${name} ${state}.`);
    else if (ageTxt) s.push(`${name} is ${ageTxt}.`);
  } else {
    if (state) s.push(`De verwarming ${state}.`);
    if (main) {
      s.push(`De hoofdverwarming is ${HEAT.name[main] ?? HEAT.name.andere}${ageTxt ? `, ${ageTxt}` : ''}.`);
      const others = h.filter((x) => x !== main).map((x) => HEAT.name[x] ?? 'een ander systeem');
      if (others.length) s.push((ageTxt ? HEAT.secondary : HEAT.secondaryNoAge)(joinNl(others)));
    } else s.push(HEAT.noMain);
  }
  if (q42 === 'storingen') s.push(HEAT.storingen);
  if (ageTxt && (age === '11-20' || age === 'gt20') && q42 !== 'storingen') {
    s.push(w.concept('levensduur'));
    s.push(age === '11-20' ? HEAT.age1120 : HEAT.agegt20);
  }
  if (m && HEAT.maint[m]) s.push(HEAT.maint[m]);
  if (h.includes('collectief')) s.push(HEAT.collective);
  return s.filter(Boolean).join(' ');
}
export function electric240(a: Answers): string {
  const q41 = one(a, 'Q41'), q40 = one(a, 'Q40'); const s: string[] = [];
  if (q41 === 'gedateerd' || q41 === 'zekeringen' || q41 === 'beschadigd') s.push(ELEC[q41]);
  if (q40 === 'conform') s.push(q41 === 'geen' ? ELEC.conformGeen : ELEC.conform);
  else if (q40 === 'beperkt' || q40 === 'inbreuken') s.push(ELEC[q40]);
  else if (q40 === 'geen') s.push(ELEC.geenVerslag);
  if (q41 === 'geen' && q40 !== 'conform') s.unshift(ELEC.geen);
  return s.join(' ');
}
export function sanitary240(a: Answers): string {
  const sl = one(a, 'SL01'), q45 = one(a, 'Q45'); const s: string[] = [];
  if (q45 === 'geen' || q45 === 'verstopping' || q45 === 'terugkerend' || q45 === 'actief') s.push(SANI[q45]);
  if (sl === 'gt25' || sl === 'origineel') s.push(SANI.old(sl === 'gt25' ? 'meer dan 25 jaar oud' : 'vermoedelijk nog origineel'));
  return s.join(' ');
}

/** Plural when the head of the noun phrase (before its first preposition) is a plural noun. */
export function isPluralSubject(s: string): boolean {
  const head = s.toLowerCase().split(/\s(?:met|van|aan|langs|in|op|bij|rond|onder)\s/)[0];
  return head.split(/\s+/).some((x) => PLURAL_HEADS.includes(x));
}

// ---------- Disclaimers ----------
const isDisclaimer = (s: string) => CENTRALIZED_SENTENCES.includes(s) || DISCLAIMER_PATTERNS.some((re) => re.test(s));
/** Removes generic limitation sentences (semantic patterns, not only exact matches); never empties a text. */
export function stripDisclaimers(s: string): string {
  const parts = sentences(s); const kept = parts.filter((x) => !isDisclaimer(x));
  if (kept.length === parts.length) return s;
  return kept.join(' ');
}
const PROTECTED_KEYS = new Set(['answers', 'answerLabels', 'safety', 'v235', 'limits', 'legal', 'premiums', 'sources']);

// ---------- Hoofdcompositie ----------
export function refineContent240(input: QuickscanReport23): QuickscanReport23 & { v240: Content240 } {
  const r = structuredClone(input) as QuickscanReport23 & Record<string, any>;
  const a = r.answers, p = privateSignals(a), v = r.v23, rec = v.recommendation;
  const apt = isApartment(a);
  const w = new Writer();
  const moist = moisture240(a, p, w);
  const target = buyer(a) ? 'de verkoper, makelaar of syndicus' : 'uw syndicus';
  void target;

  // Research points: explicit "Weet ik niet" → research point; skipped visible question → "niet ingevuld"; hidden/nvt → nothing.
  const researchBy: Record<string, string[]> = {}; const skippedBy: Record<string, string[]> = {};
  for (const [q, txt] of Object.entries(RESEARCH)) {
    const src = RESEARCH_ALL_ANSWERS.includes(q) ? a : p;
    if (many(src, q).includes('onbekend')) (researchBy[RESEARCH_DOMAIN[q]] ??= []).push(txt);
    else if (src[q] === SKIP) (skippedBy[RESEARCH_DOMAIN[q]] ??= []).push(txt);
  }
  const research = Object.values(researchBy).flat(); const skipped = Object.values(skippedBy).flat();
  const what = (x: string) => x.split('; ')[0];
  const researchSentence = (xs: string[], sk: string[]) => {
    const out: string[] = [];
    if (xs.length) out.push(xs.length === 1 ? RESEARCH_TEXT.one(what(xs[0])) : RESEARCH_TEXT.many(joinNl(xs.map(what))), ...xs.map((x) => x.split('; ')[1]).filter(Boolean).map((x) => `${cap(x)}.`));
    if (sk.length) out.push(RESEARCH_TEXT.skipped(joinNl(sk.map(what))));
    return out.join(' ');
  };

  // Renovation history: a recent renovation is not proof of technical renewal.
  const renov = (() => {
    const r01 = one(a, 'R01'); const parts = many(a, apt ? 'Q04A' : 'Q04');
    if (!r01 || !['0-5', '6-10'].includes(r01)) return '';
    if (parts.includes('onbekend') || !parts.length) return RENOV.unknownParts(r01 === '0-5' ? 'de afgelopen vijf jaar' : 'zes tot tien jaar geleden');
    if (parts.includes('geen')) return RENOV.none;
    return '';
  })();

  // Building-part blocks (chapter 03). The five scoring domains stay the technical structure underneath.
  const resOf = (qs: string[]) => {
    const r1 = qs.filter((q) => RESEARCH[q] && many(RESEARCH_ALL_ANSWERS.includes(q) ? a : p, q).includes('onbekend')).map((q) => RESEARCH[q]);
    const r2 = qs.filter((q) => RESEARCH[q] && (RESEARCH_ALL_ANSWERS.includes(q) ? a : p)[q] === SKIP).map((q) => RESEARCH[q]);
    return researchSentence(r1, r2) || null;
  };
  const vent = ventilationInsight(one(p, 'V01'), one(p, 'Q39'), !!moist);
  const ventC = vent ? w.compose([vent.f], [vent]) : '';
  const raw: { id: string; text: string; next?: string | null }[] = [];
  for (const meta of PART_META) {
    let text = '', next: string | null = null;
    if (meta.id === 'vocht') text = [moist?.analysis ?? '', ...PARTS.filter((x) => x.id === 'vocht-regen' || x.id === 'badkamer').map((x) => { const it = insightsOf(p, x.questions); return it.length ? w.part(it) : ''; })].filter(Boolean).join(' ');
    else if (meta.id === 'ramen') text = windows240(p, w);
    else if (meta.id === 'isolatie') text = insulation240(p, w);
    else if (meta.id === 'verwarming') text = heating240(p, w);
    else if (meta.id === 'elektriciteit') text = electric240(p);
    else if (meta.id === 'ventilatie') text = ventC;
    else if (meta.id === 'sanitair') text = sanitary240(p);
    else if (meta.id === 'historiek') text = renov;
    else if (meta.id === 'constructie') {
      const it = insightsOf(p, PARTS.find((x) => x.id === 'constructie')!.questions);
      text = !many(p, 'Q30').length && many(a, 'Q30').some((x) => x !== 'geen' && x !== 'onbekend') ? VME.privateNoCracks : it.some((i) => i.e || i.a) ? w.part(it) : it.map((i) => i.f).join(' ');
    } else {
      const it = insightsOf(p, PARTS.filter((x) => x.id === meta.id || (meta.id === 'isolatie' && x.id === 'comfort')).flatMap((x) => x.questions));
      text = it.length ? w.part(it) : '';
    }
    if (meta.id === 'isolatie' && !text) { const epc = one(a, 'Q34'); void epc; }
    // The last sentence that is a next step is shown separately (concrete next step), never repeated in the paragraph.
    const ss = sentences(text); const last = ss[ss.length - 1];
    if (ss.length > 2 && last && /^(Laat|Ga na|Een (gerichte |periodieke )?(controle|beoordeling|visuele)|Een deskundige|Leg |Noteer|Bescherm|Breng|Volg op|Hoe sneller)/.test(last)) { next = last; text = ss.slice(0, -1).join(' '); }
    const open = resOf(meta.research);
    if (text || open) raw.push({ id: meta.id, text: [text, open].filter(Boolean).join('\n\n'), next });
  }
  const parts: Part240[] = raw.map((x) => {
    const meta = PART_META.find((m) => m.id === x.id)!;
    const d = meta.domain === 'H' ? undefined : v.domains.find((dd) => dd.code === meta.domain);
    const siblings = raw.filter((y) => PART_META.find((m) => m.id === y.id)!.domain === meta.domain).length;
    // Existing domain status only when this block is the sole block of its domain, so no new status is invented.
    const show = d && siblings === 1 && d.status !== 'onvoldoende';
    return { id: x.id, title: meta.title, icon: meta.icon, domain: meta.domain, status: show ? d!.status : null, statusLabel: show ? d!.statusLabel : null, text: x.text, next: x.next ?? null };
  });
  for (const d of v.domains) {
    const ps = parts.filter((x) => x.domain === d.code);
    // Domain analysis = its blocks as separate paragraphs (never glued with a single space).
    if (ps.length) d.analysis = ps.map((x) => [x.text, x.next].filter(Boolean).join(' ')).join('\n\n');
    else if (d.code === 'E') { const epc = one(a, 'Q34'); d.analysis = ENERGY_REFER(epc && epc !== 'onbekend' ? (epc === 'aplus' ? 'A+ of A' : epc.toUpperCase()) : null, !!one(p, 'G01') && one(p, 'G01') !== 'onbekend') || d.analysis; }
    else if (d.analysis) d.analysis = d.analysis.replace(/U vermeldt het volgende over ([^:]+): ([^.]+)\./g, (_m: string, t: string, l: string) => ECHO_REWRITE(t, l));
    if ((researchBy[d.code] ?? []).length) d.missing = null;
  }

  // Attention points: why it matters, not what was answered.
  const POINT_Q: Record<string, string> = {
    'AP-TOCHT': 'Q20', 'FND-RAMEN': 'Q20', 'AP-RAMEN-OUD': 'Q20', 'AP-DAKISOL': 'DI01', 'AP-MUURISOL': 'MI01', 'AP-ENKELGLAS': 'G01',
    'AP-GEVEL': 'Q18', 'AP-DAK-SLIJTAGE': 'Q14', 'AP-DAK-LOS': 'Q14', 'AP-CONDENS-GLAS': 'Q21', 'AP-BADKAMER': 'AB02', 'AP-SCHEUR-TOENAME': 'Q31', 'AP-VERZAKKING': 'Q30', 'AP-VLOERISOL': 'VL02', 'AP-COMFORT': 'Q37',
  };
  const subjects = new Map<string, string>();
  for (const f of [...v.findings, ...v.highlights]) {
    if (f.safety) continue;
    if ((f.id === 'AP-VOCHTPLEKKEN' || f.id === 'AP-SCHIMMEL') && moist) { f.short = moist.point; subjects.set(f.id, moist.subject); continue; }
    if (SUBJECTS[f.id]) subjects.set(f.id, SUBJECTS[f.id]);
    if (f.id === 'AP-VENT' || f.id === 'FND-VENT') { const vi = ventilationInsight(one(p, 'V01'), one(p, 'Q39'), !!moist); if (vi?.point) f.short = vi.point; continue; }
    const q = POINT_Q[f.id]; if (!q) continue;
    const id = one(p, q) ?? many(p, q)[0]; const i = id ? LIB[q]?.[id] : undefined;
    if (i) f.short = i.point ?? firstSentence(i.e) ?? i.f;
  }

  // Information coverage: never claim "no uncertainties" when relevant answers are unknown or skipped.
  if (research.length || skipped.length) {
    v.information.sentence = RESEARCH_TEXT.coverage(research.length + skipped.length);
    if (r.unknown && research.length) r.unknown.sentence = RESEARCH_TEXT.unknown(joinNl(research.map((x) => what(x).split(', die ')[0])));
  }

  // Connections: why signals may relate; never as proven causality. Concepts explained earlier are not repeated.
  const { status, conflict } = vmeStatus(one(a, 'A02'), one(a, 'A07'));
  const parts06 = many(a, 'A06').filter((x) => x !== 'onbekend');
  const works = parts06.length ? ` aan ${joinNl(parts06.map((x) => VME.part[x] ?? x))}` : '';
  for (const c of v.connections) {
    if (LINKS[c.id]) c.text = w.concepts.has('condens') && LINKS_BRIEF[c.id] ? LINKS_BRIEF[c.id] : LINKS[c.id];
    else if (c.id === 'LINK-VME-KOSTEN' && status) {
      // The VME card already states the works status; the connection explains only the cost relation.
      c.text = v.coOwnership?.cards.some((k: any) => k.id === 'VME-WORKS') ? VME.costs : `${VME.works[status](works)} ${VME.costs}`;
      for (const n of c.nodes) if (/Aangekondigde|Besproken|Goedgekeurde|Gekende/.test(n.caption)) n.caption = VME.caption[status];
    }
  }

  // Co-ownership: explicit decision status (A07) wins over the general scope answer (A02); conflicts become an information point.
  const commonSignals: string[] = [];
  if (apt) {
    const sc = one(a, 'SC01');
    if ((sc === 'gemeenschappelijk' || sc === 'beide') && has(a, 'Q30', 'haar')) commonSignals.push(VME.crackSmall);
    if ((sc === 'gemeenschappelijk' || sc === 'beide') && has(a, 'Q30', 'groot', 'verzakking')) commonSignals.push(VME.crackLarge);
    if (has(a, 'KV01', 'soms', 'regelmatig', 'actief')) commonSignals.push(VME.cellar);
    if (conflict) commonSignals.push(VME.conflict);
    const OLD_BESPROKEN = 'De werken zijn besproken maar nog niet goedgekeurd door de algemene vergadering.';
    const DROP = ['Er werden werken besproken, maar de omvang is nog niet bekend.', ...(status && status !== 'besproken' ? [OLD_BESPROKEN] : [])];
    const REPL: Record<string, string> = {
      'U vermeldt aandachtspunten aan de gemeenschappelijke delen. Ernstige collectieve signalen verdienen opvolging via de syndicus, ook al wegen ze niet mee in de privatieve barometer.': VME.signalsGeneral,
      'Er zijn geen VME-documenten beschikbaar of gekend.': VME.docsNone,
      [OLD_BESPROKEN]: 'De werken zijn besproken, maar nog niet goedgekeurd door de algemene vergadering; het gaat dus nog niet om beslist uit te voeren werken.',
    };
    if (r.apartment) r.apartment.signals = [...commonSignals, ...r.apartment.signals.filter((s: string) => !(status && DROP.includes(s))).map((s: string) => REPL[s] ?? s)];
    const co = v.coOwnership;
    if (co) for (const card of co.cards) {
      if (card.id === 'VME-STATE' && has(a, 'A01', 'enkele')) card.text = VME.stateEnkele;
      if (card.id === 'VME-STATE' && has(a, 'A01', 'duidelijk')) card.text = VME.stateDuidelijk;
      if (card.id === 'VME-WORKS' && status) card.text = VME.works[status](works);
      if (card.id === 'VME-DECISIONS' && status && VME.decisions[status]) card.text = VME.decisions[status];
      if (card.id === 'VME-DOCUMENTS' && has(a, 'A05', 'geen')) card.text = VME.docsNone;
      card.text = card.text.replace(/^Volgens uw antwoorden: ([^.]+)\./, (_m: string, x: string) => `${cap(x.toLowerCase())}.`);
    }
  }

  // Energy: full sentences; EPC never as proof of technical state.
  const epc = one(a, 'Q34');
  if (epc && LIB.Q34[epc]) r.v232.energy.text = LIB.Q34[epc].f;
  // Answer echoes already integrated in the building-part blocks are not repeated in the energy chapter.
  r.v232.energy.points = r.v232.energy.points.filter((pt: string) => !/^Volgens uw antwoorden /.test(pt)).map((pt: string) => {
    if (pt.startsWith('Beglazing: ')) { const g = one(p, 'G01'); const i = g ? LIB.G01[g] : undefined; const e = i ? firstSentence(i.e) : undefined; return e && !w.seen.has(e) ? e : pt; }
    return pt;
  });

  // Conclusion: grammatical, connected sentences.
  if (!r.v235.acute.length) {
    let c = r.v233.conclusion;
    const main = v.findings[0];
    const subj = main ? (subjects.get(main.id) ?? null) : null;
    if (subj) c = c.replace(/Uw belangrijkste aandachtspunt is [^.]+\./, `Het belangrijkste aandachtspunt betreft ${subj}.`);
    else c = c.replace(/Uw belangrijkste aandachtspunt is (de [^.]+)\./, 'Het belangrijkste aandachtspunt betreft $1.');
    c = c.replace('U bereidt een mogelijke aankoop voor. U wilt inzicht krijgen in de mogelijke kosten.', 'U bereidt een mogelijke aankoop voor en wilt inzicht krijgen in de mogelijke kosten.');
    r.v233.conclusion = c;
  }

  // Product motivation: concrete value from the main points; singular/plural agreement; no empty enumerations.
  const F = PRODUCT.focusItems; const focus: string[] = [];
  if (moist) focus.push(F.moisture(moist.subject));
  if (has(p, 'Q20', 'tocht', 'verouderd', 'beschadigd') || has(p, 'Q22', 'beperkt', 'duidelijk')) focus.push(F.windows);
  if (has(p, 'Q39', 'beperkt', 'defect') || has(p, 'V01', 'geen') || has(p, 'Q42', 'ouder', 'storingen') || has(p, 'H02', 'gt20')) focus.push(F.install);
  if (has(p, 'Q14', 'slijtage', 'beschadigd', 'lek', 'los') || has(p, 'Q16', 'recent', 'actief')) focus.push(F.roof);
  if (has(p, 'Q30', 'groot', 'verzakking') || has(p, 'Q31', 'groter')) focus.push(F.cracks);
  if (apt) focus.push(F.aptPrivate, F.aptCommon);
  if (rec.productId && !r.v235.acute.length && /^(WS|PLUS)-/.test(rec.reasonCode ?? '')) {
    const ts = [...new Set(v.findings.filter((f) => !f.safety).slice(0, 3).map((f) => subjects.get(f.id) ?? low(f.title)))];
    const when = buyer(a) ? PRODUCT.whenBuyer : PRODUCT.whenOwner;
    if (ts.length) rec.motivation = [PRODUCT.motivation(cap(joinNl(ts)), ts.length > 1 || isPluralSubject(ts[0]), when), focus.length ? PRODUCT.focus(joinNl(focus.slice(0, 5).map(low))) : '', PRODUCT.close, has(a, 'Q49', '2w') ? PRODUCT.soon : ''].filter(Boolean).join(' ');
  }

  // Disclaimers: one central closing section; generic limitations removed by meaning (safety and legal texts untouched).
  r.limits = aboutReport({ apartment: apt, product: rec.productId ?? null, legal: (r.v232.legal?.length ?? 0) > 0 || !!r.v234?.premiums });
  const REWRITE: Record<string, string> = { 'EPC B: een goede energieprestatie; geen ernstig renovatieprobleem.': 'EPC B wijst op een goede energieprestatie; het label zegt niets over de bouwtechnische toestand.' };
  const deep = (o: any): void => {
    if (!o || typeof o !== 'object' || o.safety === true) return;
    for (const [k, x] of Object.entries(o)) {
      if (PROTECTED_KEYS.has(k)) continue;
      if (typeof x === 'string') { const y = REWRITE[x] ?? stripDisclaimers(x); if (y !== x) o[k] = y; } else deep(x);
      // A standalone block that only held a generic disclaimer disappears (aboutReport covers it).
      if (Array.isArray(o[k])) o[k] = o[k].filter((e: unknown) => e !== '');
    }
  };
  deep(r);
  // Practical action plan (chapter 07): technical priorities, useful documents and future investments, ordered by profile.
  const x = r.v232;
  const plan: Plan240 = {
    order: PLAN_ORDER[buyer(a) ? 'koper' : has(a, 'Q01', 'eigenaar') ? 'eigenaar' : 'interesse'],
    priorities: (x?.actions.technical ?? v.actions).map((t: any) => ({ title: t.title, text: [t.text, t.next].filter(Boolean).join(' '), icon: t.icon })),
    documents: (x?.actions.documents ?? []).map((t: any) => ({ title: t.title, text: t.text, icon: t.icon })),
    future: (x?.phases ?? []).map((ph: any) => ({ title: ph.title, why: ph.why, items: ph.items })),
  };
  // Part next steps that the plan already contains verbatim are not repeated in chapter 03.
  const planText = JSON.stringify(plan);
  for (const pt of parts) if (pt.next && planText.includes(pt.next)) pt.next = null;
  return { ...r, v240: { version: 'v240', research, skipped, commonSignals, focus, parts, plan, chapters: CHAPTERS } };
}
