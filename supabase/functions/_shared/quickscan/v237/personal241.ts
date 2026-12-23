/**
 * Report 2.4.1, personal layer: document cards, the planned-works sentence of the conclusion and the future part of
 * the action plan are written from the answers the visitor really gave in questionnaire 2.3.7, because the projection
 * onto the 2.3.6 model drops an inspection report nobody asked about there and folds works without an old equivalent.
 * Display only: scores, category, safety, product, reason code, price, drone, priorities and recommendation are
 * never read for a decision and never changed. Not imported by the active server chain.
 */
import { QUESTION_MAP, SKIP, isApartment, type Answers } from '../engine.ts';
import { Q237 } from './questions237.ts';
import { isYear } from './resolver.ts';
import { MOIST } from '../knowledge/library240.ts';

const list = (a: Answers, q: string): string[] => { const v = a[q]; return v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]; };
const has = (a: Answers, q: string, ...ids: string[]) => list(a, q).some((y) => ids.includes(y));
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const joinNl = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} en ${xs[xs.length - 1]}`);

// ---------- documents ----------
type Status = 'beschikbaar' | 'niet-beschikbaar' | 'onbekend' | 'verifieren';
const STATUS_LABEL: Record<Status, string> = { beschikbaar: 'Beschikbaar', 'niet-beschikbaar': 'Niet beschikbaar', onbekend: 'Onbekend', verifieren: 'Nog te verifiëren' };
/** `note: null` keeps the note of the frozen card (for example the legal context of the asbestos certificate). */
export interface DocFacts241 { status: Status; content: 'gekend' | 'niet-gecontroleerd' | 'aandachtspunt' | null; contentLabel: string | null; note: string | null }

const NOT_SEEN = 'DIMAC heeft dit verslag niet ingezien.';
const FOLLOW_UP = 'Laat de opmerkingen wegwerken door een vakbekwaam elektricien en laat de installatie daarna opnieuw keuren door een erkend controleorganisme.';
const NO_DEFECT = 'Een ontbrekend verslag bewijst geen technisch defect.';

/** Electrical inspection report, from the real Q40 answer: availability and stated result are kept apart. */
export function inspectionDoc241(a: Answers): DocFacts241 | null {
  if (has(a, 'Q40', 'conform')) return { status: 'beschikbaar', content: 'gekend', contentLabel: 'Conform volgens uw antwoord', note: `U meldt een recent keuringsverslag met een conform resultaat. ${NOT_SEEN}` };
  if (has(a, 'Q40', 'nietconform')) {
    const severity = has(a, 'Q40B', 'inbreuken') ? 'belangrijke inbreuken' : has(a, 'Q40B', 'beperkt') ? 'beperkte opmerkingen' : null;
    return { status: 'beschikbaar', content: 'aandachtspunt', contentLabel: severity ? `Niet conform: ${severity}` : 'Niet conform, ernst niet gekend',
      note: `U meldt een keuringsverslag dat niet conform is${severity ? `, met ${severity}` : '; hoe ernstig de opmerkingen zijn, is niet gekend'}. ${FOLLOW_UP} ${NOT_SEEN}` };
  }
  if (has(a, 'Q40', 'resultaatonbekend')) return { status: 'beschikbaar', content: 'niet-gecontroleerd', contentLabel: 'Resultaat nog na te lezen', note: `Er is volgens u een keuringsverslag, maar u kent het resultaat niet. Lees het resultaat en de opmerkingen na of laat het verslag beoordelen. ${NOT_SEEN}` };
  // A report listed among the available documents, without a recent one: nothing is known about its date or result.
  if (has(a, 'Q40', 'nee', 'onbekend') && has(a, 'Q06', 'keuring')) return { status: 'verifieren', content: null, contentLabel: null, note: 'U duidt een elektrische keuring aan bij de beschikbare documenten, maar meldt geen recent keuringsverslag. Ga de datum van dat verslag na.' };
  if (has(a, 'Q40', 'nee')) return { status: 'niet-beschikbaar', content: null, contentLabel: null, note: `Er is volgens u geen recent keuringsverslag. ${NO_DEFECT}` };
  if (has(a, 'Q40', 'onbekend')) return { status: 'onbekend', content: null, contentLabel: null, note: `U weet niet of er een recent keuringsverslag is. ${NO_DEFECT}` };
  return null;
}

/** EPC: a known label is not the same as a known full report. */
export function epcDoc241(a: Answers): DocFacts241 | null {
  const listed = has(a, 'Q06', 'epc');
  const full = 'Het volledige verslag bevat de isolatiegegevens en de officiële aanbevelingen.';
  if (has(a, 'Q34', 'aplus', 'a', 'b', 'c', 'd', 'e', 'f')) {
    const label = `${Q237.label('Q34', a.Q34, a)}${isYear(a.Q35) ? `, uit ${a.Q35}` : ''}`;
    return listed
      ? { status: 'beschikbaar', content: 'gekend', contentLabel: 'Label gekend', note: `U kent het label (${label}) en duidt het EPC aan bij de beschikbare documenten. ${full}` }
      : { status: 'verifieren', content: null, contentLabel: 'Alleen het label is gekend', note: `U kent het label (${label}). Of u ook over het volledige verslag beschikt, is niet bevestigd. ${full}` };
  }
  if (has(a, 'Q34', 'geenlabel')) return { status: listed ? 'beschikbaar' : 'verifieren', content: null, contentLabel: 'Ouder EPC zonder label', note: 'U meldt een ouder EPC dat alleen een kengetal vermeldt, geen label.' };
  // Contradicting answers: neither is presented as a fact.
  if (has(a, 'Q34', 'geen') && listed) return { status: 'verifieren', content: null, contentLabel: 'Tegenstrijdige antwoorden', note: 'U duidt het EPC aan bij de beschikbare documenten, maar antwoordt bij het EPC-label dat er geen EPC beschikbaar is. Ga na of er een geldig EPC is en noteer het label.' };
  if (has(a, 'Q34', 'geen')) return { status: 'niet-beschikbaar', content: null, contentLabel: null, note: 'Er is volgens u geen EPC beschikbaar.' };
  if (has(a, 'Q34', 'onbekend') && listed) return { status: 'beschikbaar', content: 'niet-gecontroleerd', contentLabel: 'Label nog na te lezen', note: 'U duidt het EPC aan bij de beschikbare documenten, maar kent het label niet. Lees het label en de aanbevelingen na in het verslag.' };
  return null;
}

const ATTEST_NOT_SEEN = 'DIMAC heeft dit attest niet ingezien.';
/**
 * Asbestos certificate: whether it is available, what it states according to the visitor, and that DIMAC did not
 * verify it are three separate things. Only an existing card is rewritten; whether the card applies stays frozen.
 */
export function asbestosDoc241(a: Answers): DocFacts241 | null {
  const listed = has(a, 'Q06', 'asbest');
  if (has(a, 'AS01', 'attest_geen')) return { status: 'beschikbaar', content: 'gekend', contentLabel: 'Geen asbestmaterialen vermeld volgens uw antwoord', note: `U meldt een asbestattest waarin geen asbestmaterialen vermeld staan. Een attest zonder vermelde materialen is geen absolute garantie dat het gebouw asbestvrij is. ${ATTEST_NOT_SEEN}` };
  if (has(a, 'AS01', 'attest_toepassingen')) return { status: 'beschikbaar', content: 'aandachtspunt', contentLabel: 'Asbestmaterialen vermeld volgens uw antwoord', note: `U meldt een asbestattest waarin asbestmaterialen vermeld staan. Laat ze passend beoordelen vóór ingrijpende werken. ${ATTEST_NOT_SEEN}` };
  if (has(a, 'AS01', 'gekend')) return { status: listed ? 'verifieren' : 'niet-beschikbaar', content: 'aandachtspunt', contentLabel: 'Asbestmaterialen gekend volgens uw antwoord', note: `U meldt gekende asbestmaterialen${listed ? ' en duidt een asbestattest aan bij de beschikbare documenten; ga na of dat attest geldig is' : ', zonder attest'}. Laat ze passend beoordelen vóór ingrijpende werken.` };
  if (has(a, 'AS01', 'geen_attest', 'onbekend') && listed) return { status: 'verifieren', content: null, contentLabel: 'Tegenstrijdige antwoorden', note: 'U duidt een asbestattest aan bij de beschikbare documenten, maar meldt bij de asbestvraag geen attest. Ga na of er een geldig asbestattest is.' };
  if (has(a, 'AS01', 'geen_attest')) return { status: 'niet-beschikbaar', content: null, contentLabel: null, note: null };
  if (has(a, 'AS01', 'onbekend')) return { status: 'onbekend', content: null, contentLabel: null, note: null };
  if (listed) return { status: 'beschikbaar', content: 'niet-gecontroleerd', contentLabel: 'Inhoud nog na te lezen', note: `U duidt een asbestattest aan bij de beschikbare documenten. Lees na welke materialen het vermeldt. ${ATTEST_NOT_SEEN}` };
  return null;
}

const DOCS: Record<string, (a: Answers) => DocFacts241 | null> = { 'DOC-KEURING': inspectionDoc241, 'DOC-EPC': epcDoc241, 'DOC-ASBEST': asbestosDoc241 };
/** Rewrites only the three cards above; `rich` keeps the content fields of the 2.3.3 shape, older shapes get status and note. */
function documents<T extends { id: string }>(docs: T[] | undefined, a: Answers, rich: boolean): T[] | undefined {
  return docs?.map((d) => {
    const f = DOCS[d.id]?.(a);
    if (!f) return d;
    return { ...d, status: f.status, statusLabel: STATUS_LABEL[f.status], note: f.note ?? (d as { note?: string | null }).note ?? null, ...(rich ? { content: f.content, contentLabel: f.contentLabel } : {}) };
  });
}

// ---------- planned works ----------
/** Definite wording per planned work, as used inside a sentence. */
const WORK: Record<string, string> = {
  afbraak: 'de afbraakwerken', ruwbouw: 'de ruwbouwwerken', uitbreiding: 'de uitbreiding of aanbouw', dak: 'de dakwerken', ramen: 'de ramen en buitendeuren', gevel: 'de gevelwerken',
  isolatie: 'de isolatiewerken', vocht: 'de vochtbestrijding', asbest: 'de asbestverwijdering', elektriciteit: 'de elektriciteitswerken', verwarming: 'de verwarming', airco: 'de airconditioning',
  ventilatie: 'de ventilatie', zonnepanelen: 'de zonnepanelen en thuisbatterij', sanitair: 'de sanitaire werken', riolering: 'de riolering en afvoer', regenwater: 'de regenwaterrecuperatie',
  badkamer: 'de badkamerrenovatie', keuken: 'de keukenrenovatie', vloeren: 'de vloer- en tegelwerken', pleister: 'de pleisterwerken', gyproc: 'de gyprocwerken', binnenschrijnwerk: 'het binnenschrijnwerk',
  trap: 'de traprenovatie', schilder: 'de schilder- en behangwerken', interieur: 'de interieurinrichting en het maatwerk', kelder: 'de kelderrenovatie', zolder: 'de zolderinrichting',
  terras: 'het terras en de oprit', tuin: 'de tuin- en omgevingswerken', garage: 'de garage of carport', andere: 'de andere werken',
};
const NOT_CONCRETE = ['geen', 'nogtebepalen'];
const ORDER = ['volledig', 'afbraak', 'asbest', 'ruwbouw', 'uitbreiding', 'vocht', 'dak', 'gevel', 'ramen', 'isolatie', 'elektriciteit', 'verwarming', 'ventilatie', 'airco', 'zonnepanelen', 'sanitair', 'riolering', 'regenwater',
  'kelder', 'zolder', 'badkamer', 'keuken', 'vloeren', 'pleister', 'gyproc', 'binnenschrijnwerk', 'trap', 'interieur', 'schilder', 'garage', 'terras', 'tuin', 'andere'];

/** The works the visitor really chose, in the order of the questionnaire, each once. */
export function plannedWorks241(a: Answers): { question: 'Q46' | 'Q46A'; ids: string[]; labels: string[]; groups: { title: string; labels: string[] }[] } {
  const question = isApartment(a) ? 'Q46A' : 'Q46';
  const chosen = new Set(list(a, question).filter((y) => !NOT_CONCRETE.includes(y)));
  const q = Q237.map[question];
  // Logical order of execution, so a sentence ends with the finishing works.
  const options = (q ? Q237.questionOptions(q, a).filter((op) => chosen.has(op.id)) : []).sort((x, y) => ORDER.indexOf(x.id) - ORDER.indexOf(y.id));
  const groups = (q?.groups ?? []).map((g) => ({ title: g.title, labels: options.filter((op) => g.ids.includes(op.id)).map((op) => low(op.label)) })).filter((g) => g.labels.length);
  return { question, ids: options.map((op) => op.id), labels: options.map((op) => low(op.label)), groups };
}

/** Compact wording: up to four works are named, more are grouped by theme. */
export function plannedSentence241(a: Answers): string | null {
  const { ids, labels, groups } = plannedWorks241(a);
  if (!ids.length) return null;
  const rest = labels.filter((_, i) => ids[i] !== 'volledig');
  const themes = groups.filter((g) => g.title !== 'Algemeen').map((g) => low(g.title));
  const many = rest.length > 4 && themes.length > 0;
  const named = many ? (themes.length > 1 ? `werken in verschillende domeinen: ${joinNl(themes)}` : `verschillende werken in het domein ${themes[0]}`) : joinNl(rest);
  if (ids.includes('volledig')) return `U overweegt een ${isApartment(a) ? 'volledige renovatie van het appartement' : 'volledige totaalrenovatie'}${rest.length ? (many ? `, met ${named}` : `, met onder meer ${named}`) : ''}.`;
  return `U overweegt ${named}.`;
}

const SENTENCES = /(?<=[.!?])\s+(?=[A-ZÀ-Ý])/;
/** Replaces the planned-works sentence of the frozen conclusion, or adds it where that conclusion had none. */
export function conclusion241(conclusion: string, a: Answers): string {
  const sentence = plannedSentence241(a);
  if (!sentence || typeof conclusion !== 'string') return conclusion;
  const parts = conclusion.split(SENTENCES);
  const existing = parts.findIndex((s) => /^U overweegt /.test(s));
  if (existing >= 0) { parts[existing] = sentence; return parts.join(' '); }
  // No such sentence in the frozen text: after the purchase sentence, else before costs or missing information, else before the closing advice.
  const purchase = parts.findIndex((s) => s.includes('mogelijke aankoop'));
  const before = parts.findIndex((s) => /^U wilt inzicht krijgen|^Over .* ontbreken nog gegevens\.$/.test(s));
  parts.splice(purchase >= 0 ? purchase + 1 : before >= 0 ? before : Math.max(parts.length - 1, 1), 0, sentence);
  return parts.join(' ');
}

export interface Phase241 { id: string; title: string; why: string; items: string[]; decide: string | null }
const PHASES: Omit<Phase241, 'items' | 'decide'>[] = [
  { id: 'A', title: 'Onderzoek en voorbereiding', why: 'Wat u nu nog niet weet, bepaalt mee welke werken zinvol zijn.' },
  { id: 'B', title: 'Vocht, buitenschil en isolatie', why: 'De buitenschil beschermt alles wat binnen volgt.' },
  { id: 'C', title: 'Technische installaties', why: 'Installaties volgen best op de schil en gaan vóór de afwerking.' },
  { id: 'D', title: 'Indeling en binnenafwerking', why: 'Afwerking komt het laatst, zodat ze niet opnieuw beschadigd raakt.' },
  { id: 'E', title: 'Buitenaanleg', why: 'De buitenaanleg volgt best op de werken aan het gebouw, zodat ze niet opnieuw beschadigd raakt.' },
];
const GENERIC_INTERIOR = 'Voer de interieurafwerking uit na de technische voorbereiding.';
const legacyLabel = (id: string) => low(QUESTION_MAP.Q46.options.find((op) => op.id === id)?.label ?? id);

/**
 * Future part of the action plan: the frozen phases stay, their wording names the works really chosen, and works
 * without an old equivalent are added to the phase where they belong. Each work is mentioned once.
 */
export function futurePhases241(a: Answers, base: Phase241[]): Phase241[] {
  const { ids } = plannedWorks241(a);
  if (!ids.length) return base;
  const w = (...xs: string[]) => xs.some((x) => ids.includes(x));
  const names = (...xs: string[]) => joinNl(xs.filter((x) => ids.includes(x)).map((x) => WORK[x]));
  const byTitle = new Map(base.map((p) => [p.title, { ...p, items: [...p.items] }]));
  const text = () => JSON.stringify([...byTitle.values()]);
  const add: Record<string, string[]> = { A: [], B: [], C: [], D: [], E: [] };

  if (w('asbest')) add.A.push(`Laat vóór de geplande asbestverwijdering door een bevoegde deskundige nagaan welke materialen onderzocht moeten worden en hoe ze veilig verwijderd kunnen worden.${has(a, 'AS01', 'gekend', 'attest_toepassingen') || has(a, 'B06', 'ja') ? '' : ' Of en waar er asbest aanwezig is, volgt niet uit uw antwoorden.'}`);
  if (w('afbraak')) add.A.push('Laat vóór de afbraakwerken nagaan welke materialen vrijkomen en of daarvoor een deskundige nodig is.');
  if (w('uitbreiding', 'ruwbouw', 'garage')) add.A.push(`Ga voor ${names('ruwbouw', 'uitbreiding', 'garage')} vooraf bij de gemeente na of een omgevingsvergunning en de medewerking van een architect nodig zijn.`);
  if (w('vocht') && !text().includes('vochtproblemen onderzoeken')) add.A.push('Laat vóór de vochtbestrijding de oorzaak ter plaatse bepalen; de geschikte aanpak hangt daarvan af.');
  if (w('andere')) add.A.push('Omschrijf de andere werken concreet; hun plaats in de volgorde hangt af van hun aard.');

  if (w('zonnepanelen')) add.C.push(`Bereid de zonnepanelen en thuisbatterij voor: laat nagaan of het dak en de elektrische installatie daarvoor geschikt zijn.${w('dak') ? ' Plaats de panelen na de geplande dakwerken.' : ''}`);
  if (w('airco', 'ventilatie')) add.C.push(`Plan de leidingen en doorvoeren voor ${names('ventilatie', 'airco')} vóór de afwerking.`);
  if (w('riolering', 'regenwater')) add.C.push(`Bereid ${names('riolering', 'regenwater')} voor vóór de buitenaanleg en vraag bij de gemeente of de rioolbeheerder na welke verplichtingen gelden.`);

  if (w('kelder')) add.D.push('Plan de kelderrenovatie nadat de toestand van de kelder, in het bijzonder vocht en verluchting, is nagekeken.');
  if (w('zolder')) add.D.push('Plan de zolderinrichting na de werken aan dak, isolatie en technieken die daarvoor nodig zijn, zodat de afwerking niet opnieuw geopend moet worden.');
  if (w('keuken', 'pleister', 'gyproc', 'binnenschrijnwerk', 'trap', 'interieur')) add.D.push(`Voer ${names('pleister', 'gyproc', 'keuken', 'binnenschrijnwerk', 'trap', 'interieur')} uit na de technische voorbereiding.`);
  if (w('schilder')) add.D.push('Voer de schilder- en behangwerken uit als laatste afwerking.');

  if (w('terras', 'tuin', 'garage')) add.E.push(`Plan ${names('garage', 'terras', 'tuin')} na de werken aan het gebouw en aan de leidingen in de grond.`);

  // The old model only knew "interieur" and "sanitair": name what was really chosen instead.
  const fix = (item: string) => (w('badkamer') && !w('sanitair') ? item.replace(legacyLabel('sanitair'), 'badkamerrenovatie') : item)
    // One work cannot be planned "together": the frozen sentence is reworded when it names a single work.
    .replace(/^Plan de ((?:(?! en |, ).)+) samen en houd rekening met openbreekwerken\.$/, 'Plan de $1 vóór de afwerking en houd rekening met openbreekwerken.');
  return PHASES.map((def) => {
    const old = byTitle.get(def.title);
    const items = [...(old?.items ?? []).filter((i) => i !== GENERIC_INTERIOR).map(fix), ...add[def.id]];
    return items.length ? { ...def, ...(old ?? {}), items, decide: old?.decide ?? null } : null;
  }).filter((p): p is Phase241 => p !== null);
}

// ---------- combined moisture reports ----------
const MOLD_EXTENT: Record<string, string> = { plaatselijk: ' op één plaats', meerdere: ' op verschillende plaatsen in dezelfde ruimte', ruimtes: ' in meerdere ruimtes' };
/** Existing severity of the mould extent (the frozen Q29 weights); unknown or condensation only adds none. */
const moldSeverity = (a: Answers): number => { const sc = typeof a.Q29 === 'string' ? QUESTION_MAP.Q29.options.find((op) => op.id === a.Q29)?.score : undefined; return sc?.v ?? 0; };
/** The action grows with the extent: one place, several places in one room, several rooms, or an unknown extent. */
const MOLD_ACTION: Record<string, string> = {
  meerdere: 'Schimmel op verschillende plaatsen in dezelfde ruimte wijst op een vochtbelasting in die hele ruimte. ',
  ruimtes: 'Schimmel in meerdere ruimtes wijst op een vochtbelasting die breder is dan één plek: laat de ventilatie en de koude oppervlakken in alle getroffen ruimtes beoordelen. ',
  onbekend: 'Hoe uitgebreid de schimmel is, is niet gekend; laat dat bij het onderzoek vaststellen. ',
};
/**
 * The old model has one moisture answer; with stains or water coming in next to mould or condensation it keeps the
 * heaviest one. The mould extent reaches the model (visibility241.ts) and counts in the moisture domain with its
 * existing weight; here it is written into the one moisture block, the attention point, the conclusion and the
 * priority, once, without a second attention point for the same moisture problem.
 */
export function combinedMoisture241(a: Answers): { text: string; action: string; also: string | null; severity: number } | null {
  if (!has(a, 'Q24', 'vochtplekken', 'insijpeling')) return null;
  const mould = has(a, 'Q24', 'schimmel') && !has(a, 'Q29', 'geen');
  // "No visible mould, only condensation" (Q29) is reported as condensation, never as mould.
  const condensation = has(a, 'Q24', 'condens') || (has(a, 'Q24', 'schimmel') && has(a, 'Q29', 'geen'));
  if (!mould && !condensation) return null;
  const extent = mould && typeof a.Q29 === 'string' ? MOLD_EXTENT[a.Q29] ?? '' : '';
  const what = mould && condensation ? `schimmel${extent} en condens` : mould ? `schimmel${extent}` : 'condens';
  return {
    text: `U meldt daarnaast ${what}. ${mould ? `${MOIST.moldEffect} ` : ''}Bekijk daarom ook de ventilatie en de koude oppervlakken, samen met het onderzoek naar de vochtbron.`,
    action: `${mould && typeof a.Q29 === 'string' ? MOLD_ACTION[a.Q29] ?? '' : ''}Neem de gemelde ${mould ? 'schimmel' : 'condens'} en de ventilatie mee in dat onderzoek.`,
    also: mould ? `Daarnaast meldt u schimmel${extent}${a.Q29 === 'onbekend' ? ', waarvan de omvang niet gekend is' : ''}.` : null,
    severity: mould ? moldSeverity(a) : 0,
  };
}

// ---------- applied to the composed report ----------
type AnyReport = { v23?: any; v232?: any; v233?: any; v240?: any };
export function personal241<T extends AnyReport>(report: T, a: Answers): T {
  const r = structuredClone(report) as AnyReport;
  if (r.v23?.documents) r.v23.documents = documents(r.v23.documents, a, false);
  if (r.v232?.documents) r.v232.documents = documents(r.v232.documents, a, false);
  if (r.v233?.documents) r.v233.documents = documents(r.v233.documents, a, true);
  if (r.v233 && typeof r.v233.conclusion === 'string') r.v233.conclusion = conclusion241(r.v233.conclusion, a);
  const phases = futurePhases241(a, (r.v232?.phases ?? []) as Phase241[]);
  if (r.v232?.phases) r.v232.phases = phases;
  if (r.v240?.plan) r.v240.plan = { ...r.v240.plan, future: phases.map(({ title, why, items }) => ({ title, why, items })) };
  const moisture = combinedMoisture241(a);
  const part = moisture && (r.v240?.parts as { id: string; text: string }[] | undefined)?.find((p) => p.id === 'vocht');
  if (moisture && part && !part.text.includes('U meldt daarnaast')) {
    // The explanation of mould is given once, with the mould itself: the copy the frozen text may already hold goes.
    part.text = `${part.text.replace(` ${MOIST.moldEffect}`, '')} ${moisture.text}`;
    const priority = (r.v240?.plan?.priorities as { title: string; text: string }[] | undefined)?.find((p) => /vocht/i.test(p.title));
    if (priority) priority.text = `${priority.text} ${moisture.action}`;
    // One moisture point: the mould the visitor also reported is named in it and its severity is never lower than
    // the existing weight of the mould extent. The conclusion names it right after its first sentence.
    const point = (r.v23?.findings as { domain: string; short: string; severity: number }[] | undefined)?.find((f) => f.domain === 'V');
    if (point && moisture.also) {
      point.short = `${point.short} ${moisture.also}`;
      point.severity = Math.max(point.severity, moisture.severity);
      if (r.v233 && typeof r.v233.conclusion === 'string') { const parts = r.v233.conclusion.split(SENTENCES); parts.splice(1, 0, moisture.also); r.v233.conclusion = parts.join(' '); }
    }
  }
  return r as T;
}
