/**
 * 2.4.0: prose-only expert composition for NEW reports. Runs after the frozen 2.3.9 composition
 * (composeReport239 → 2.3.8 prose) and never changes answers, scores, categories, safety IDs, product IDs,
 * reason codes, drone activation, prices or links. All customer text comes from knowledge/library240.ts;
 * answers are integrated per building part, general knowledge is explained once, personal findings are never dropped.
 * Stored snapshots are never recomposed.
 */
import { answerHelpers, privateSignals, isApartment, mainHeating, SKIP, type Answers } from './engine.ts';
import type { QuickscanReport23 } from './report.ts';
import { LIB, CONCEPTS, PARTS, MOIST, HEAT, ELEC, SANI, LINKS, LINKS_BRIEF, VME, RENOV, PRODUCT, SUBJECTS, RESEARCH, RESEARCH_DOMAIN, RESEARCH_ALL_ANSWERS, RESEARCH_TEXT, ENERGY_REFER, ECHO_REWRITE, ventilationInsight, vmeStatus, aboutReport, CENTRALIZED_SENTENCES, DISCLAIMER_PATTERNS, type Insight } from './knowledge/library240.ts';
const { has, buyer } = answerHelpers;

export interface Content240 { version: 'v240'; research: string[]; skipped: string[]; commonSignals: string[]; focus: string[] }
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
    return [...findings, ...items.map((i) => (i.k ? this.concept(i.k) : '')), ...items.map((i) => this.once(i.e)), ...items.map((i) => this.once(i.a))].filter(Boolean).join(' ');
  }
  part(items: Insight[]): string { return this.compose(items.map((i) => i.f), items); }
}

const insightsOf = (p: Answers, qs: string[]) => qs.flatMap((q) => many(p, q).map((id) => LIB[q]?.[id]).filter((x): x is Insight => !!x));

/** Windows and glazing: glass type and frame problems integrated into one analysis. */
export function windows240(p: Answers, w: Writer): string {
  const g = one(p, 'G01'); const glass = g ? LIB.G01[g] : undefined;
  const probs = insightsOf(p, ['Q20', 'Q22', 'Q21']).filter((i) => !/^(geen|zonder gekende)/.test(i.f));
  const fine = has(p, 'Q20', 'geen');
  if (!glass && !probs.length) return '';
  let lead: string;
  if (glass) lead = `De ramen hebben ${glass.f}${probs.length ? `, met ${joinNl(probs.map((i) => i.f))}` : fine ? ', zonder gekende problemen aan het schrijnwerk' : ''}.`;
  else lead = `Bij de ramen gaat het om ${joinNl(probs.map((i) => i.f))}.`;
  return w.compose([lead], [...(glass ? [glass] : []), ...probs]);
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
  for (const l of locIds) for (const m of MOIST.mech[l] ?? []) byMech.set(m, [...(byMech.get(m) ?? []), l]);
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
  const age = one(a, 'H02'), ageTxt = age ? HEAT.age[age] : undefined, q42 = one(a, 'Q42'), m = one(a, 'Q44');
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

// ---------- Disclaimers ----------
const isDisclaimer = (s: string) => CENTRALIZED_SENTENCES.includes(s) || DISCLAIMER_PATTERNS.some((re) => re.test(s));
/** Removes generic limitation sentences (semantic patterns, not only exact matches); never empties a text. */
export function stripDisclaimers(s: string): string {
  const parts = sentences(s); const kept = parts.filter((x) => !isDisclaimer(x));
  return kept.length && kept.length !== parts.length ? kept.join(' ') : kept.length ? s : s;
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

  // Domain analyses: one integrated paragraph per building part, research points at the end.
  for (const d of v.domains) {
    const paras: string[] = [];
    if (d.code === 'V' && moist) paras.push(moist.analysis);
    if (d.code === 'T') {
      const vent = ventilationInsight(one(p, 'V01'), one(p, 'Q39'), !!moist);
      paras.push(electric240(p), heating240(p, w), sanitary240(p), vent ? w.part([vent]) : '', renov);
    }
    if (d.code === 'S' && !many(p, 'Q30').length && many(a, 'Q30').some((x) => x !== 'geen' && x !== 'onbekend')) paras.push(VME.privateNoCracks);
    for (const part of PARTS.filter((x) => x.domain === d.code)) {
      if (part.id === 'ramen') { paras.push(windows240(p, w)); continue; }
      const items = insightsOf(p, part.questions);
      if (part.id === 'constructie' && !items.some((i) => i.e || i.a)) { paras.push(items.map((i) => i.f).join(' ')); continue; }
      if (items.length) paras.push(w.part(items));
    }
    const rs = researchSentence(researchBy[d.code] ?? [], skippedBy[d.code] ?? []);
    if (rs) paras.push(rs);
    if (d.code === 'E' && !paras.some(Boolean)) { const epc = one(a, 'Q34'); paras.push(ENERGY_REFER(epc && epc !== 'onbekend' ? (epc === 'aplus' ? 'A+ of A' : epc.toUpperCase()) : null, !!one(p, 'G01') && one(p, 'G01') !== 'onbekend')); }
    const text = paras.filter(Boolean).join(' ');
    if (text) d.analysis = text;
    else if (d.analysis) d.analysis = d.analysis.replace(/U vermeldt het volgende over ([^:]+): ([^.]+)\./g, (_m: string, t: string, l: string) => ECHO_REWRITE(t, l));
    if (rs) { d.missing = null; d.missingItems = []; }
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
      c.text = `${VME.works[status](works)} ${VME.costs}`;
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
  r.v232.energy.points = r.v232.energy.points.map((pt: string) => {
    if (pt.startsWith('Beglazing: ')) { const g = one(p, 'G01'); const i = g ? LIB.G01[g] : undefined; return i ? firstSentence(i.e) ?? pt : pt; }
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
    const ts = [...new Set(v.findings.filter((f) => !f.safety).slice(0, 3).map((f) => subjects.get(f.id) ?? f.title.toLowerCase()))];
    const when = buyer(a) ? PRODUCT.whenBuyer : PRODUCT.whenOwner;
    if (ts.length) rec.motivation = [PRODUCT.motivation(cap(joinNl(ts)), ts.length, when), focus.length ? PRODUCT.focus(joinNl(focus.slice(0, 5).map(low))) : '', PRODUCT.close, has(a, 'Q49', '2w') ? PRODUCT.soon : ''].filter(Boolean).join(' ');
  }

  // Disclaimers: one central closing section; generic limitations removed by meaning (safety and legal texts untouched).
  r.limits = aboutReport({ apartment: apt, product: rec.productId ?? null, legal: (r.v232.legal?.length ?? 0) > 0 || !!r.v234?.premiums });
  const REWRITE: Record<string, string> = { 'EPC B: een goede energieprestatie; geen ernstig renovatieprobleem.': 'EPC B wijst op een goede energieprestatie; het label zegt niets over de bouwtechnische toestand.' };
  const deep = (o: any): void => {
    if (!o || typeof o !== 'object' || o.safety === true) return;
    for (const [k, x] of Object.entries(o)) {
      if (PROTECTED_KEYS.has(k)) continue;
      if (typeof x === 'string') { const y = REWRITE[x] ?? stripDisclaimers(x); if (y !== x) o[k] = y; } else deep(x);
    }
  };
  deep(r);
  return { ...r, v240: { version: 'v240', research, skipped, commonSignals, focus } };
}
