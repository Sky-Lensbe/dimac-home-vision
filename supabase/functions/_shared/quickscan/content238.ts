/**
 * 2.3.8: prose-only editorial composition for NEW reports. Runs after the frozen 2.3.7 composition and never
 * changes answers, scores, categories, safety IDs, product IDs, reason codes, drone activation, prices or links.
 * Answer labels are written for the questionnaire; FRAG gives grammatical report fragments per question/answer ID
 * so running prose never chains "label: answer" pairs. Stored snapshots are never recomposed.
 */
import { answerHelpers, privateSignals, isApartment, mainHeating, POINTS, QUESTION_MAP, SKIP, type Answers, type Domain } from './engine.ts';
import type { QuickscanReport23, Finding, ActionCard } from './report.ts';
import { SAFETY_TRANSITION_236, electrical236, heating236 } from './content236.ts';
const { has, label, buyer, plans } = answerHelpers;
export interface Content238 { version: 'v238'; coverPlaceLabel: string }

const joinNl = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} en ${xs[xs.length - 1]}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const val = (a: Answers, q: string): string[] => { const v = a[q]; return v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]; };
const one = (a: Answers, q: string): string | undefined => { const v = a[q]; return typeof v === 'string' && v !== SKIP ? v : undefined; };

/** Grammatical report fragments per question and answer ID. Meaning is identical to the answer label. */
export const FRAG: Record<string, Record<string, string>> = {
  Q07: { vocht: 'een eerder hersteld vochtprobleem dat opnieuw optreedt', dak: 'een eerder hersteld dakprobleem dat opnieuw optreedt', technieken: 'een eerder hersteld technisch probleem dat opnieuw optreedt' },
  Q07A: { vocht: 'een eerder hersteld vochtprobleem binnen het appartement dat opnieuw optreedt', technieken: 'een eerder hersteld technisch probleem binnen het appartement dat opnieuw optreedt' },
  Q12: { gedeeltelijk: 'een eerdere vochtbehandeling die slechts gedeeltelijk hielp', nee: 'een eerdere vochtbehandeling die niet hielp' },
  Q14: { oud: 'een ouder dak zonder gekende problemen', slijtage: 'zichtbare slijtage aan het dak', beschadigd: 'beschadigde dakonderdelen', lek: 'actieve lekkage aan het dak', los: 'mogelijk gevaarlijk losse dakonderdelen' },
  Q15: { bedekking: 'beschadigde dakbedekking', los: 'losse dakonderdelen', randen: 'problemen aan dakranden of aansluitingen', meerdere: 'meerdere schadesignalen aan het dak' },
  Q16: { oud: 'oude, droge vochtsporen onder het dak', recent: 'recente vochtsporen onder het dak na regen', actief: 'actieve waterinsijpeling onder het dak' },
  Q19: { verstopt: 'regelmatig verstopte dakgoten of regenafvoer', lekkend: 'lekkende of beschadigde dakgoten', overstromend: 'een overstromende regenafvoer' },
  DI01: { beperkt: 'beperkte of oudere dakisolatie', gedeeltelijk: 'een gedeeltelijk geïsoleerd dak', niet: 'een niet-geïsoleerd dak' },
  Q18: { verwering: 'plaatselijke verwering van de gevel', voegen: 'beschadigde voegen of gevelafwerking', infiltratie: 'waterinfiltratie via de gevel of aansluitingen' },
  MI01: { gedeeltelijk: 'gedeeltelijk geïsoleerde buitenmuren', niet: 'niet-geïsoleerde buitenmuren' },
  G01: { enkel: 'voornamelijk enkel glas', dubbel: 'ouder dubbel glas', 'dubbel-recent': 'recent dubbel glas', gemengd: 'verschillende soorten beglazing' },
  Q20: { verouderd: 'verouderde ramen', tocht: 'tocht of sluitproblemen aan het schrijnwerk', beschadigd: 'beschadigd schrijnwerk' },
  Q22: { beperkt: 'beperkte tocht langs ramen of deuren', duidelijk: 'duidelijke tocht langs ramen of deuren' },
  Q21: { ja: 'condens tussen de glasplaten' },
  VL02: { gedeeltelijk: 'een gedeeltelijk geïsoleerde vloer op het gelijkvloers', nee: 'een niet-geïsoleerde vloer op het gelijkvloers' },
  Q23: { soms: 'soms vochtplekken rond ramen of gevel na regen', herhaaldelijk: 'herhaaldelijk vochtplekken rond ramen of gevel na regen' },
  M01: { vermoeden: 'mogelijk binnenkomend water bij regen', regen: 'binnenkomend water bij regen', actief: 'actieve lekkage met binnenkomend water' },
  Q28: { soms: 'soms water in de kelder na regen', regelmatig: 'regelmatig water in de kelder', actief: 'actieve waterinstroom in de kelder' },
  AB02: { beperkt: 'beperkte vochtsporen of losse voegen in de badkamer', duidelijk: 'duidelijke vochtschade of lekkage in de badkamer' },
  Q30: { haar: 'kleine, volgens u stabiele scheuren', groot: 'grote of toenemende scheuren', verzakking: 'een zichtbare verzakking of vervorming' },
  Q31: { nee: 'scheuren die voor zover bekend niet groter worden', groter: 'scheuren die duidelijk groter worden' },
  Q32: { licht: 'mogelijk licht verzakte of vervormde vloeren', duidelijk: 'duidelijk verzakte of vervormde vloeren' },
  Q33: { ja: 'klemmende ramen of deuren zonder duidelijke oorzaak' },
  Q34: { b: 'EPC-label B', c: 'EPC-label C', d: 'EPC-label D', e: 'EPC-label E', f: 'EPC-label F' },
  Q37: { kamers: 'ruimtes die moeilijk te verwarmen zijn', sterk: 'sterke koude of oververhitting' },
  SL01: { '0-15': 'sanitaire leidingen van 0 tot 15 jaar oud', '16-25': 'sanitaire leidingen van 16 tot 25 jaar oud', gt25: 'sanitaire leidingen van meer dan 25 jaar oud', gedeeltelijk: 'gedeeltelijk vernieuwde sanitaire leidingen', origineel: 'vermoedelijk originele sanitaire leidingen' },
  Q45: { geen: 'geen gekende problemen met sanitair of afvoer', verstopping: 'terugkerende verstoppingen', terugkerend: 'afvoerproblemen of rioolgeur', actief: 'een actieve lekkage aan sanitair of afvoer' },
};
/** Questions whose signals the generic 2.3.5 domain cards used (same selection set). */
const DOMAIN_QS = ['Q07', 'Q07A', 'Q12', 'Q14', 'Q15', 'Q16', 'Q19', 'DI01', 'Q18', 'MI01', 'G01', 'Q20', 'Q22', 'Q21', 'VL02', 'Q24', 'Q26', 'Q29', 'M01', 'Q23', 'Q28', 'AB02', 'Q30', 'Q31', 'Q32', 'Q33', 'Q34', 'Q37'];
const TOPIC: Record<Domain, string> = { B: 'de buitenschil', V: 'het vocht', E: 'de isolatie en beglazing', T: 'de technische installaties', S: 'scheuren en vervormingen' };
const frag = (q: string, id: string) => FRAG[q]?.[id] ?? label(q, id).toLowerCase();

/** "U vermeldt X." for one fragment; an introduced enumeration for several. */
export function reported(fragments: string[], topic: string): string {
  if (!fragments.length) return '';
  return fragments.length === 1 ? `U vermeldt ${fragments[0]}.` : `U vermeldt het volgende over ${topic}: ${joinNl(fragments)}.`;
}
/** Same selection and priority as 2.3.5: first three positively scored signals of the domain, in questionnaire order. */
export function domainFragments(p: Answers, code: Domain): { q: string; text: string }[] {
  const out: { q: string; text: string }[] = [];
  for (const [qid, v] of Object.entries(p)) {
    const q = QUESTION_MAP[qid];
    if (!q || v === SKIP || !DOMAIN_QS.includes(qid)) continue;
    const ids = (Array.isArray(v) ? v : [v]).filter((id) => { const s = q.options.find((o) => o.id === id)?.score; return s && s.d === code && s.v > 0; });
    if (ids.length) out.push({ q: qid, text: joinNl(ids.map((id) => frag(qid, id))) });
  }
  return out.slice(0, 3);
}

// ---------- Vocht ----------
const LOC: Record<string, string> = { zolder: 'onder het dak of op zolder', plafond: 'aan het plafond', buitenmuur: 'aan de buitenmuur', ramen: 'rond de ramen', badkamer: 'in de badkamer', kelder: 'in de kelder', meerdere: 'in meerdere ruimtes', gemkelder: 'in de gemeenschappelijke kelder of berging', anders: 'op een andere plaats' };
const FREQ: Record<string, string> = { eenmalig: 'Dit kwam volgens u eenmalig voor', afentoe: 'Dit komt af en toe voor', regelmatig: 'Dit komt regelmatig voor', voortdurend: 'Dit is vrijwel voortdurend aanwezig' };
const WHEN: Record<string, string> = { regen: 'na regen', koude: 'tijdens koude periodes', douchen: 'na douchen of koken' };
export function moisture238(a: Answers): { state: string; short: string; advice: string; subject: string } {
  const locQ = isApartment(a) ? 'Q25A' : 'Q25';
  const locs = val(a, locQ).filter((x) => LOC[x]).map((x) => LOC[x]);
  const where = locs.length ? ` ${joinNl(locs)}` : '';
  const mold = one(a, 'Q29');
  const moldTxt: Record<string, string> = { plaatselijk: 'plaatselijke zichtbare schimmel', meerdere: 'zichtbare schimmel op meerdere plekken', ruimtes: 'zichtbare schimmel in verschillende ruimtes' };
  let base: string; let subject: string;
  if (has(a, 'Q24', 'terugkerend')) {
    if (mold === 'geen') { base = `terugkerende condens${where}, zonder zichtbare schimmel`; subject = 'de terugkerende condens'; }
    else if (mold && moldTxt[mold]) { base = `terugkerende condens${where} en door u gemelde ${moldTxt[mold]}`; subject = 'de terugkerende condens en de door u gemelde schimmel'; }
    else { base = `terugkerende condens of schimmel${where}; of er zichtbare schimmel is, is niet gekend`; subject = 'de terugkerende condens of schimmel'; }
  } else { base = `vochtplekken${where}`; subject = 'de vochtplekken'; }
  const first = `U vermeldt ${base}.`;
  const parts = [first];
  const f = one(a, 'Q26'), w = one(a, 'Q27');
  if (f && FREQ[f]) parts.push(w && WHEN[w] ? `${FREQ[f]}, voornamelijk ${WHEN[w]}.` : w === 'geenpatroon' ? `${FREQ[f]}, zonder duidelijk patroon.` : `${FREQ[f]}.`);
  else if (w && WHEN[w]) parts.push(`Dit doet zich voornamelijk ${WHEN[w]} voor.`);
  else if (w === 'geenpatroon') parts.push('Er is volgens u geen duidelijk patroon.');
  if (val(a, locQ).includes('onbekend')) parts.push('De precieze locatie is nog niet duidelijk.');
  if (has(a, 'M01', 'actief') || has(a, 'Q28', 'actief')) parts.push('Daarnaast meldt u actieve waterinstroom.');
  else if (has(a, 'M01', 'regen')) parts.push('Daarnaast komt er volgens u water binnen bij regen.');
  else if (has(a, 'M01', 'vermoeden')) parts.push('U vermoedt dat er bij regen water binnenkomt; dat is nog geen bevestigde oorzaak.');
  else if (has(a, 'M01', 'nee')) parts.push('Er komt volgens u geen water binnen; het gaat om vochtige plekken.');
  if (has(a, 'Q28', 'soms', 'regelmatig') && !locs.includes(LOC.kelder)) parts.push(`U vermeldt ook ${FRAG.Q28[one(a, 'Q28')!]}.`);
  parts.push(has(a, 'Q24', 'terugkerend') && mold === 'geen' ? 'De oorzaak van de condens is nog niet gekend.' : 'De oorzaak is nog niet gekend.');
  // Advice belongs to the practical actions; same technical content as 2.3.6, without the reported-state sentences.
  const adv: string[] = [];
  if (val(a, locQ).includes('kelder') || has(a, 'Q28', 'soms', 'regelmatig', 'actief')) adv.push('Laat de kelderwanden, waterdichting, aansluitingen en doorvoeren onderzoeken, samen met de afwatering rond de woning en mogelijke grondwaterinvloed. Mogelijke waterinfiltratie is te onderzoeken, niet vastgesteld.');
  if (val(a, locQ).includes('buitenmuur')) adv.push('Laat het vocht aan de buitenmuur onderzoeken op mogelijke infiltratie, aansluitingen en condensatie. Bij vocht onderaan muren kan ook capillair vochttransport onderzocht worden; de Quickscan stelt geen opstijgend vocht vast.');
  if (val(a, locQ).includes('ramen') && has(a, 'Q24', 'terugkerend')) adv.push('Laat bij condens rond ramen de ventilatiewerking, binnenluchtvochtigheid, oppervlaktetemperaturen, beglazing en aansluitingen van het schrijnwerk samen bekijken. Onderzoek luchtlekken en koudebruggen afzonderlijk.');
  if (val(a, locQ).some((x) => x === 'zolder' || x === 'plafond')) adv.push(has(a, 'Q27', 'regen') || has(a, 'M01', 'regen', 'vermoeden') ? 'Onderzoek mogelijke infiltratie via dakbedekking, aansluitingen en goten bij het vocht onder het dak of aan het plafond.' : 'Onderzoek bij vocht onder het dak of aan het plafond mogelijke infiltratie, condensatie of technische leidingen, afhankelijk van waar en wanneer het optreedt.');
  if (val(a, locQ).includes('badkamer')) adv.push('Laat in de badkamer waterdichting, aansluitingen, leidingen en ventilatiewerking onderzoeken, rekening houdend met het gemelde patroon.');
  if (!adv.length) adv.push('Laat de vochtbron gericht onderzoeken voordat u een behandeling kiest.');
  if (has(a, 'M01', 'actief') || has(a, 'Q28', 'actief')) adv.push('Laat bij actieve waterinstroom eerst de instroomroute veilig beoordelen; begin niet met afwerken.');
  else if (has(a, 'M01', 'regen')) adv.push('Laat de route van het binnenkomende water onderzoeken.');
  if (mold && moldTxt[mold]) adv.push('Laat zowel de vochtbron als de veilige aanpak van de gemelde schimmel beoordelen.');
  if (has(a, 'Q39', 'onbekend') || has(a, 'V01', 'onbekend')) adv.push('De ventilatie-informatie is niet gekend; vraag de beschikbare gegevens op.');
  else if (has(a, 'Q39', 'beperkt', 'defect') || has(a, 'V01', 'geen')) adv.push('Laat ook de gemelde beperkte of ontbrekende ventilatie beoordelen, zonder die automatisch als oorzaak vast te stellen.');
  adv.push('Noteer waar en wanneer het probleem optreedt; dat ondersteunt het onderzoek.');
  return { state: parts.join(' '), short: first, advice: [...new Set(adv)].join(' '), subject };
}

// ---------- Technische installaties ----------
const AGE: Record<string, string> = { '0-5': 'van 0 tot 5 jaar oud', '6-10': 'van 6 tot 10 jaar oud', '11-20': 'van 11 tot 20 jaar oud', gt20: 'van meer dan 20 jaar oud' };
const MAINT: Record<string, string> = { gt3j: 'Het laatste onderhoud dateert volgens uw antwoorden van meer dan drie jaar geleden.', '1-3j': 'Het laatste onderhoud dateert volgens uw antwoorden van één tot drie jaar geleden.', '12m': 'Het laatste onderhoud werd volgens uw antwoorden in de afgelopen 12 maanden uitgevoerd.', onbekend: 'De onderhoudshistoriek is niet gekend.' };
interface Item { topic: string; np: string | null; extra: string[]; unknown?: string[] }
export function heatingItem(a: Answers): Item | null {
  const h = val(a, 'H01');
  if (!h.length) return null;
  if (h.includes('geen')) return { topic: 'de verwarming', np: 'geen vaste verwarmingsinstallatie', extra: [] };
  if (h.includes('onbekend')) return { topic: 'de verwarming', np: null, extra: [], unknown: ['het type verwarming'] };
  const collectiveOnly = h.every((x) => x === 'collectief');
  const age = AGE[one(a, 'H02') ?? ''];
  const q42 = one(a, 'Q42');
  const func = q42 === 'normaal' ? 'die normaal functioneert' : q42 === 'ouder' ? (age ? 'die nog functioneert' : 'die nog functioneert, maar verouderd is') : q42 === 'storingen' ? 'met regelmatige storingen of onvoldoende werking' : q42 === 'onbekend' ? 'waarvan de werking niet gekend is' : '';
  const subject = collectiveOnly ? 'een collectieve verwarming of een aansluiting op een warmtenet' : (h.filter((x) => x !== 'collectief').length >= 2 || (h.length >= 2 && mainHeating(a)) ? 'een hoofdverwarming' : 'een verwarmingsinstallatie');
  const np = [subject, age, func].filter(Boolean).join(' ');
  const extra: string[] = [];
  if ((one(a, 'H02') === 'gt20' || q42 === 'ouder') && q42 !== 'storingen') extra.push('Leeftijd alleen bewijst geen technisch defect.');
  const unknown: string[] = [];
  const m = one(a, 'Q44'); if (m === 'onbekend') unknown.push('de onderhoudshistoriek van de verwarming'); else if (m && MAINT[m]) extra.push(MAINT[m]);
  if (h.includes('collectief')) extra.push('De werking en het onderhoud van de collectieve installatie volgt u op via de syndicus.');
  return { topic: 'de verwarming', np, extra, unknown };
}
export function electricItem(a: Answers): Item | null {
  const q41 = one(a, 'Q41'), q40 = one(a, 'Q40');
  if (!q41 && !q40) return null;
  const nps: string[] = []; const extra: string[] = []; const unknown: string[] = [];
  const reportIssue = q40 === 'beperkt' || q40 === 'inbreuken';
  if (q41 === 'gedateerd') nps.push(reportIssue ? 'een verouderde elektrische installatie' : 'een verouderde elektrische installatie zonder gekende problemen');
  else if (q41 === 'zekeringen') nps.push('regelmatig uitvallende zekeringen');
  else if (q41 === 'beschadigd') nps.push('beschadigde onderdelen van de elektrische installatie');
  else if (q41 === 'geen') nps.push('geen gekende problemen aan de elektrische installatie');
  else if (q41 === 'onbekend') unknown.push('de technische toestand van de elektrische installatie');
  if (q40 === 'conform') nps.push('een gunstig keuringsverslag zonder opmerkingen');
  else if (q40 === 'beperkt') nps.push('een keuringsverslag met beperkte opmerkingen');
  else if (q40 === 'inbreuken') nps.push('een keuringsverslag met belangrijke inbreuken');
  else if (q40 === 'geen') extra.push('Er is geen recent keuringsverslag gekend; een ontbrekend verslag bewijst geen defect.');
  else if (q40 === 'onbekend') unknown.push('de beschikbaarheid van een recent elektrisch keuringsverslag');
  if (q41 === 'gedateerd' && !reportIssue) extra.unshift('Ouderdom alleen bewijst geen defect.');
  if (q41 === 'geen' && !q40) extra.push('Dit is geen keuring.');
  if (q41 === 'beschadigd') extra.push('Voer zelf geen herstellingen uit.');
  return { topic: 'de elektriciteit', np: nps.length ? joinNl(nps) : null, extra, unknown };
}
export function sanitaryItem(a: Answers): Item | null {
  const sl = one(a, 'SL01'), q45 = one(a, 'Q45');
  const nps = [sl && sl !== 'onbekend' ? FRAG.SL01[sl] : null, q45 && q45 !== 'onbekend' ? FRAG.Q45[q45] : null].filter(Boolean) as string[];
  const extra: string[] = []; const unknown: string[] = [];
  if (sl === 'onbekend') unknown.push('de ouderdom van de sanitaire leidingen');
  if (q45 === 'onbekend') unknown.push('eventuele problemen met sanitair of afvoer');
  if ((sl === 'gt25' || sl === 'origineel') && q45 !== 'verstopping' && q45 !== 'terugkerend' && q45 !== 'actief') extra.push('Ouderdom alleen is geen gebrek.');
  if (!nps.length && !extra.length && !unknown.length) return null;
  return { topic: 'sanitair en afvoer', np: nps.length ? joinNl(nps) : null, extra, unknown };
}
export function ventilationItem(a: Answers): Item | null {
  const v = one(a, 'V01'), q = one(a, 'Q39');
  if (!v) return null;
  if (v === 'onbekend') return { topic: 'de ventilatie', np: null, extra: [], unknown: ['het ventilatiesysteem'] };
  const sys = v === 'natuurlijk' ? 'een natuurlijk ventilatiesysteem' : v === 'mechanisch' ? 'een mechanisch ventilatiesysteem' : 'geen duidelijk ventilatiesysteem';
  const tail = v === 'geen'
    ? ({ normaal: ' en geen gekende ventilatieproblemen', beperkt: ' en een beperkte of onduidelijke ventilatie', defect: ' en een duidelijk onvoldoende ventilatie', onbekend: '; of de ventilatie volstaat, is niet gekend' } as Record<string, string>)[q ?? ''] ?? ''
    : ({ normaal: ' zonder gekende problemen', beperkt: ' met een beperkte of onduidelijke werking', defect: ' dat defect of duidelijk onvoldoende is', onbekend: ' waarvan de werking niet gekend is' } as Record<string, string>)[q ?? ''] ?? '';
  return { topic: 'de ventilatie', np: sys + tail, extra: [] };
}
/** All actually missing technical facts in one natural sentence instead of repeated "is niet gekend". */
export function unknownSentence(xs: string[]): string {
  if (!xs.length) return '';
  return xs.length === 1 ? `${cap(xs[0])} is nog niet gekend.` : `Nog niet gekend zijn ${joinNl(xs)}.`;
}
/** First item opens with "U vermeldt"; following items name their topic, so the phrase is never repeated mechanically. */
export function composeItems(items: (Item | null)[]): string {
  const out: string[] = []; const unknown: string[] = []; let opened = false;
  for (const it of items) {
    if (!it) continue;
    if (it.np) { out.push(opened ? `Voor ${it.topic} vermeldt u ${it.np}.` : `U vermeldt ${it.np}.`); opened = true; }
    out.push(...it.extra);
    unknown.push(...(it.unknown ?? []));
  }
  out.push(unknownSentence(unknown));
  return out.filter(Boolean).join(' ');
}

// ---------- Kortere aandachtspunten en conclusieonderwerpen ----------
function shortFor(f: Finding, p: Answers, acute: boolean): { title?: string; short?: string; subject: string } {
  const m = moisture238(p);
  const heat = heatingItem(p), el = electricItem(p), vent = ventilationItem(p);
  switch (f.id) {
    case 'AP-ELEK': if (acute && has(p, 'Q41', 'rook')) return { subject: 'de elektrische veiligheid' };
      return { short: has(p, 'Q40', 'inbreuken') ? 'Het keuringsverslag vermeldt volgens u belangrijke inbreuken die verdere opvolging vereisen.' : has(p, 'Q40', 'beperkt') ? 'Het keuringsverslag vermeldt volgens u beperkte opmerkingen die opvolging vragen.' : el?.np ? `U vermeldt ${el.np}.` : undefined, subject: has(p, 'Q40', 'inbreuken') ? 'de belangrijke inbreuken in het elektrische keuringsverslag' : 'de elektrische installatie' };
    case 'AP-VERW': if (acute && (has(p, 'Q42', 'gas') || has(p, 'Q43', 'ja'))) return { subject: 'de veiligheid van de verwarming' };
      return { short: heat?.np ? [`U vermeldt ${heat.np}.`, MAINT[one(p, 'Q44') ?? ''] && has(p, 'Q44', 'gt3j', 'onbekend') ? MAINT[one(p, 'Q44')!] : ''].filter(Boolean).join(' ') : undefined, subject: has(p, 'Q42', 'storingen') ? 'de storingen of onvoldoende werking van de verwarming' : 'de ouderdom en toestand van de verwarming' };
    case 'AP-SCHIMMEL': case 'AP-VOCHTPLEKKEN': return { short: m.short, subject: m.subject };
    case 'AP-DAKISOL': return has(p, 'DI01', 'niet') ? { title: 'Niet-geïsoleerd dak', short: 'U vermeldt een niet-geïsoleerd dak. Dakisolatie is vaak een van de eerste energetische verbeteringen om te bekijken.', subject: 'het niet-geïsoleerde dak' } : { title: 'Gedeeltelijk geïsoleerd dak', short: 'U vermeldt een gedeeltelijk geïsoleerd dak. Dakisolatie is vaak een van de eerste energetische verbeteringen om te bekijken.', subject: 'het gedeeltelijk geïsoleerde dak' };
    case 'AP-MUURISOL': return { title: 'Niet-geïsoleerde buitenmuren', short: 'U vermeldt niet-geïsoleerde buitenmuren. Welke isolatiemethode past, hangt af van de muuropbouw en de gevel.', subject: 'de niet-geïsoleerde buitenmuren' };
    case 'AP-ENKELGLAS': return { short: 'U vermeldt voornamelijk enkel glas. Dat zegt niets over de technische staat van het schrijnwerk.', subject: 'het enkel glas' };
    case 'AP-RAMEN-OUD': return { short: has(p, 'Q20', 'beschadigd') ? 'U vermeldt beschadigd schrijnwerk.' : 'U vermeldt verouderde ramen.', subject: has(p, 'Q20', 'beschadigd') ? 'het beschadigde schrijnwerk' : 'de verouderde ramen' };
    case 'AP-GEVEL': return { short: `U vermeldt ${FRAG.Q18[one(p, 'Q18') ?? ''] ?? 'aandachtspunten aan de gevel'}.`, subject: 'de toestand van de gevel' };
    case 'AP-LEIDINGEN': return { short: `U vermeldt ${FRAG.SL01[one(p, 'SL01') ?? ''] ?? 'oudere sanitaire leidingen'}. Ouderdom alleen is geen gebrek.`, subject: 'de oudere sanitaire leidingen' };
    case 'AP-VENT': case 'FND-VENT': return { short: vent?.np ? `U vermeldt ${vent.np}.` : undefined, subject: 'de werking van de ventilatie' };
    case 'AP-VLOERISOL': return { short: 'U vermeldt een niet-geïsoleerde vloer op het gelijkvloers en plant vloerwerken.', subject: 'de niet-geïsoleerde vloer' };
    case 'AP-TOCHT': return { subject: 'de tocht langs ramen of deuren' };
    case 'FND-RAMEN': return { subject: 'de tocht en sluitproblemen aan het schrijnwerk' };
    case 'AP-EPC': { const l = one(p, 'Q34'); const lbl = l === 'e' || l === 'f' ? l.toUpperCase() : null;
      return lbl ? { title: `Energieprestatie (EPC ${lbl})`, subject: `de energieprestatie van uw ${isApartment(p) ? 'appartement' : 'woning'} (EPC ${lbl})` } : { subject: 'de energieprestatie' }; }
    case 'AP-DAK-SLIJTAGE': return { subject: 'de slijtage aan het dak' };
    case 'AP-DAK-LOS': return { subject: 'de mogelijk losse dakonderdelen' };
    case 'AP-VOCHT-REGEN': return { subject: 'het vocht tijdens of na regen' };
    case 'AP-VOCHT-TERUG': return { subject: 'het terugkerende vochtprobleem' };
    case 'AP-KELDER': return { subject: 'het water in de kelder' };
    case 'AP-BADKAMER': return { subject: 'het vocht of de waterdichting in de badkamer' };
    case 'AP-DAK-TERUG': return { subject: 'het terugkerende dakprobleem' };
    case 'AP-TECH-TERUG': return { subject: 'het terugkerende technische probleem' };
    case 'AP-HERHAALD-ANDERS': return { subject: 'het terugkerende probleem' };
    case 'AP-SANITAIR': return { subject: 'de problemen met sanitair of afvoer' };
    case 'AP-COMFORT': return { subject: 'de temperatuurproblemen' };
    case 'AP-CONDENS-GLAS': return { subject: 'de condens tussen de glasplaten' };
    case 'AP-GOTEN': return { subject: 'de dakgoten en regenafvoer' };
    case 'AP-SCHEUR-TOENAME': return { subject: 'de toenemende scheuren' };
    case 'AP-VERZAKKING': return { subject: 'de verzakking of vervorming' };
    default: return { subject: `de ${f.title.charAt(0).toLowerCase()}${f.title.slice(1)}` };
  }
}
const ACTION_TITLE: Record<string, string> = {
  'AP-DAKISOL': 'Bekijk de dakisolatie', 'AP-MUURISOL': 'Laat de muurisolatie bekijken', 'AP-ENKELGLAS': 'Bekijk de beglazing', 'AP-EPC': 'Bekijk de energieprestatie als geheel',
  'AP-DAK-SLIJTAGE': 'Laat het dak gericht controleren', 'AP-GOTEN': 'Laat goten en afvoeren nakijken', 'AP-GEVEL': 'Laat de gevel bekijken', 'AP-LEIDINGEN': 'Laat de sanitaire leidingen bekijken',
  'AP-SANITAIR': 'Laat sanitair en afvoer beoordelen', 'AP-VLOERISOL': 'Bekijk de vloerisolatie', 'AP-DAK-LOS': 'Laat de losse dakonderdelen dringend bekijken', 'AP-SCHEUR-TOENAME': 'Laat de scheuren prioritair beoordelen',
  'AP-VERZAKKING': 'Laat de verzakking prioritair beoordelen', 'AP-DAK-TERUG': 'Laat het terugkerende dakprobleem onderzoeken', 'AP-TECH-TERUG': 'Laat het terugkerende technische probleem onderzoeken',
  'AP-HERHAALD-ANDERS': 'Bespreek het terugkerende probleem', 'AP-VOCHT-REGEN': 'Laat de mogelijke infiltratieroute onderzoeken',
};
const WORK_NP: Record<string, string> = { dak: 'het dak', ramen: 'de ramen', gevel: 'de gevel', isolatie: 'de isolatie', elektriciteit: 'de elektriciteit', verwarming: 'de verwarming', sanitair: 'het sanitair', vloeren: 'de vloeren', interieur: 'het interieur' };
const CATEGORY_OLD = ['U meldt meerdere of duidelijke signalen.', 'Uw antwoorden bevatten meerdere of duidelijke signalen.'];
const CATEGORY_NEW = 'Uw antwoorden wijzen op meerdere of duidelijke renovatiesignalen.';
const POINT_NEXT = Object.fromEntries(POINTS.map((x) => [x.id, x.next]));

/** Only prose fields of a fresh 2.3.7 composition change; never called for stored history. */
export function refineContent238(input: QuickscanReport23): QuickscanReport23 & { v238: Content238 } {
  const r = structuredClone(input);
  const a = r.answers, p = privateSignals(a), v = r.v23, rec = v.recommendation;
  const acute = r.v235.acute.length > 0;
  const apt = isApartment(a);
  const m = moisture238(p);
  const target = buyer(a) ? 'de verkoper, makelaar of syndicus' : has(a, 'Q01', 'eigenaar') ? 'uw syndicus' : 'de eigenaar of syndicus';

  // Aandachtspunten: korte titel en één of twee zinnen; acute veiligheid behoudt zijn volledige tekst.
  const subjects = new Map<string, string>();
  for (const f of [...v.findings, ...v.highlights]) {
    const s = shortFor(f, p, acute);
    subjects.set(f.id, s.subject);
    if ((f.id.startsWith('AP-VOCHT') || f.id === 'AP-KELDER' || f.id === 'AP-SCHIMMEL') && !(f.safety && acute)) f.next = m.advice;
    if (f.safety && acute) continue;
    if (s.title) f.title = s.title;
    if (s.short) f.short = s.short;
  }

  // Analyse per bouwdeel: gemelde toestand en ontbrekende informatie, zonder handelingsinstructies.
  const MISSING = ' Daarnaast ontbreekt bijkomende informatie; zie de opsomming onder Nog onbekend.';
  for (const d of v.domains) {
    const hadMissing = d.analysis.endsWith(MISSING);
    let text = hadMissing ? d.analysis.slice(0, -MISSING.length) : d.analysis;
    const frs = domainFragments(p, d.code);
    if (d.code === 'V' && (has(p, 'Q24', 'terugkerend', 'vochtplekken') || has(p, 'Q28', 'soms', 'regelmatig', 'actief'))) text = has(p, 'Q24', 'terugkerend', 'vochtplekken') ? m.state : reported(frs.map((x) => x.text), TOPIC.V) || text;
    else if (d.code === 'T') {
      // Acute SAFE-01/02: de volledige 2.3.6-veiligheidszin blijft letterlijk staan; alleen de overige onderdelen worden herschreven.
      const s1 = r.v235.acute.includes('SAFE-01'), s2 = r.v235.acute.includes('SAFE-02');
      const el: Item | null = s2 ? { topic: 'de elektriciteit', np: null, extra: [electrical236(p, true)] } : electricItem(p);
      const ht: Item | null = s1 ? { topic: 'de verwarming', np: null, extra: [heating236(p, true)] } : heatingItem(p);
      const t = composeItems([el, ht, sanitaryItem(p), ventilationItem(p)]);
      if (t) text = t;
    } else if (d.code === 'S' && has(p, 'Q30', 'haar') && frs.length <= 1) text = 'U vermeldt kleine, volgens u stabiele scheuren. Dat is op zich geen ernstig structureel signaal. Volg op of ze groter worden.';
    else if (text.startsWith('U vermeldt ') || (d.code === 'E' && has(a, 'Q34', 'aplus', 'b'))) {
      const topic = d.code === 'E' && frs.some((x) => x.q === 'Q34' || x.q === 'Q37') ? 'de energieprestatie en isolatie' : TOPIC[d.code];
      const good = d.code === 'E' && has(a, 'Q34', 'aplus', 'b');
      const rep = reported(frs.filter((x) => !(good && x.q === 'Q34')).map((x) => x.text), good ? TOPIC.E : topic);
      text = good ? `U vermeldt een EPC-label ${has(a, 'Q34', 'b') ? 'B' : 'A+ of A'}, wat wijst op een goede energieprestatie.${rep ? ' ' + rep.replace(/^U vermeldt /, 'Daarnaast vermeldt u ') : ''} Een EPC is geen bouwkundige keuring.` : rep || text;
    }
    if (d.code === 'T' && has(p, 'V01', 'onbekend') && !d.missingItems.includes('het ventilatiesysteem')) {
      d.missingItems = [...d.missingItems, 'het ventilatiesysteem'];
      d.missing = `Nog onbekend: ${joinNl(d.missingItems)}.`;
    }
    d.analysis = text + (d.missingItems.length && hadMissing && !text.includes('niet gekend') ? ' Enkele gegevens ontbreken nog; zie hieronder.' : '');
  }

  // Praktische acties: uitvoerbare vervolgstap, geen herhaling van de domeinanalyse.
  // Acuut: de eerste vervolgactie zegt expliciet dat gewone controle of onderhoud het acute gevaar niet oplost.
  let firstAcute = true;
  const prefix = (s: string) => { if (!acute) return s; const lead = firstAcute ? `${SAFETY_TRANSITION_236} Gewone controle of onderhoud is geen oplossing voor het acute gevaar.` : SAFETY_TRANSITION_236; firstAcute = false; return `${lead} ${s}`; };
  const hasClog = has(p, 'Q45', 'verstopping');
  const oldPipes = has(p, 'SL01', 'gt25', 'origineel');
  const rewrite = (list: ActionCard[], limit = Infinity) => {
    for (const action of list) {
      const id = action.id.replace(/^ACT-/, '');
      if (action.id === 'ACT-VOCHT') { action.text = prefix(m.advice); action.next = null; }
      else if (action.id === 'ACT-AP-ELEK' && !(acute && has(p, 'Q41', 'rook'))) {
        if (has(p, 'Q40', 'inbreuken')) { action.title = 'Laat de gemelde inbreuken beoordelen'; action.text = prefix('Laat de gemelde inbreuken beoordelen door een vakbekwaam elektricien en volg de herstel- en herkeuringsverplichtingen uit het keuringsverslag.'); }
        else if (has(p, 'Q40', 'beperkt')) { action.title = 'Volg de opmerkingen uit het keuringsverslag op'; action.text = prefix('Laat de beperkte opmerkingen beoordelen volgens het keuringsverslag en de toepasselijke officiële voorschriften.'); }
        else if (has(p, 'Q41', 'beschadigd')) { action.title = 'Laat de elektrische installatie beoordelen'; action.text = prefix('Laat de beschadigde onderdelen beoordelen door een vakbekwaam elektricien en voer zelf geen herstellingen uit.'); }
        else if (has(p, 'Q41', 'zekeringen')) { action.title = 'Laat de uitvallende zekeringen onderzoeken'; action.text = prefix('Laat de oorzaak van de uitvallende zekeringen beoordelen door een vakbekwaam elektricien.'); }
        action.next = null;
      } else if (action.id === 'ACT-AP-VERW' && !(acute && (has(p, 'Q42', 'gas') || has(p, 'Q43', 'ja')))) {
        action.title = 'Laat de verwarming nakijken';
        const old = has(p, 'H02', 'gt20') || has(p, 'Q42', 'ouder');
        action.text = prefix([
          has(p, 'Q42', 'storingen') ? 'Laat de storingen en de werking van de verwarming beoordelen door een vakbekwaam technicus.' : old ? 'Laat de toestand en de toekomstige vervangingsbehoefte van de verwarming beoordelen door een vakbekwaam technicus.' : 'Laat de verwarming controleren door een vakbekwaam technicus.',
          has(p, 'Q44', 'gt3j', 'onbekend') ? 'Laat nagaan of onderhoud nodig of achterstallig is, rekening houdend met installatietype, vermogen en toepasselijke voorschriften.' : '',
          'Vraag de relevante technische en onderhoudsdocumenten op.',
        ].filter(Boolean).join(' '));
        action.next = null;
      } else if (action.id.startsWith('ACT-AP-') && POINT_NEXT[id] && !['AP-COMFORT'].includes(id)) {
        if (ACTION_TITLE[id]) action.title = ACTION_TITLE[id];
        action.text = prefix(POINT_NEXT[id]); action.next = null;
      } else if (action.id === 'ACT-VENT' && apt) action.text = action.text.replace('hoe de woning geventileerd wordt', 'hoe het appartement geventileerd wordt');
      else if (action.id === 'ACT-SYNDICUS') action.text = `Bespreek de vragen uit het onderdeel over de mede-eigendom met ${target}.`;
    }
    if (hasClog) {
      const i = list.findIndex((x) => x.id === 'ACT-AP-LEIDINGEN');
      const card: ActionCard = { id: 'ACT-VERSTOPPING', icon: 'pipe', title: 'Laat terugkerende verstoppingen onderzoeken', text: prefix(`Laat de betrokken afvoerleidingen en hun werking gericht onderzoeken om de oorzaak van de terugkerende verstoppingen te verduidelijken.${oldPipes ? ` Neem daarbij ook de ${FRAG.SL01[one(p, 'SL01')!]} mee; ouderdom alleen bewijst geen gebrek of noodzaak tot vervanging.` : ''}`), next: null };
      if (i >= 0) list.splice(i, 1, card);
      else if (list.length < limit && !list.some((x) => x.id === card.id)) list.push(card);
    }
  };
  rewrite(r.v232.actions.technical);
  rewrite(v.actions, 5);
  for (const action of r.v232.actions.documents) if (action.id === 'ACT-SYNDICUS') action.text = `Bespreek de vragen uit het onderdeel over de mede-eigendom met ${target}.`;

  // Documenten: belangrijke inbreuken nooit afgezwakt tot een algemeen aandachtspunt.
  for (const doc of r.v233.documents) if (doc.id === 'DOC-KEURING' && doc.status === 'beschikbaar') {
    if (has(a, 'Q40', 'inbreuken')) doc.contentLabel = 'Belangrijke inbreuken gemeld';
    else if (has(a, 'Q40', 'beperkt')) doc.contentLabel = 'Beperkte opmerkingen gemeld';
  }

  // Energie: exacte isolatietoestand (niet geïsoleerd blijft niet geïsoleerd).
  const exact = (q: string, part: string, plural = false) => has(p, q, 'niet', 'nee') ? `Volgens uw antwoorden ${plural ? 'zijn' : 'is'} ${part} niet geïsoleerd.` : has(p, q, 'gedeeltelijk') ? `Volgens uw antwoorden ${plural ? 'zijn' : 'is'} ${part} gedeeltelijk geïsoleerd.` : has(p, q, 'beperkt') ? 'Volgens uw antwoorden is de dakisolatie beperkt of ouder.' : '';
  r.v232.energy.points = r.v232.energy.points.map((pt) =>
    pt === 'Volgens uw antwoorden is de dakisolatie beperkt of onvolledig.' ? exact('DI01', 'het dak')
      : pt === 'De buitenmuren zijn volgens u niet of gedeeltelijk geïsoleerd.' ? exact('MI01', 'de buitenmuren', true)
        : pt === 'De vloer op het gelijkvloers is volgens u niet of gedeeltelijk geïsoleerd.' ? exact('VL02', 'de vloer op het gelijkvloers')
          : pt.startsWith('Beglazing: ') && one(p, 'G01') ? `Beglazing: ${FRAG.G01[one(p, 'G01')!] ?? pt.slice(11, -1)}.` : pt).filter(Boolean);

  // Eerste conclusie: natuurlijke samenvatting met privatieve afbakening; acute conclusie blijft ongewijzigd.
  if (!acute) {
    const main = v.findings[0];
    let c = r.v233.conclusion;
    const works = val(a, apt ? 'Q46A' : 'Q46').filter((w) => WORK_NP[w]);
    if (works.length) c = c.replace(/U overweegt (?!een volledige|een oudere)[^.]+\./, `U overweegt renovatiewerken aan ${joinNl(works.map((w) => (w === 'isolatie' && apt ? 'de isolatie binnen het appartement' : WORK_NP[w])))}.`);
    if (main) c = c.replace(/Uw belangrijkste aandachtspunt is [^.]+\./, `Uw belangrijkste aandachtspunt is ${subjects.get(main.id) ?? main.title.toLowerCase()}.`);
    const common = apt && ((r.apartment?.signals.length ?? 0) > 0 || has(a, 'CD01', 'verouderd', 'problemen') || has(a, 'A01', 'enkele', 'duidelijk'));
    c = c.replace('U meldt geen duidelijke bouwtechnische problemen.', common ? 'U vermeldt geen duidelijke bouwtechnische problemen binnen uw appartement. Er zijn wel aandachtspunten aan de gemeenschappelijke delen.' : apt ? 'U vermeldt geen duidelijke bouwtechnische problemen binnen uw appartement.' : 'U vermeldt geen duidelijke bouwtechnische problemen.');
    c = c.replace('Vraag eerst de relevante VME-documenten op en bespreek de gemeenschappelijke punten met de syndicus.', `Vraag eerst de relevante VME-documenten op en bespreek deze met ${target}.`);
    r.v233.conclusion = c;
    // Productmotivatie: persoonlijk geformuleerd; dezelfde productbeslissing en reasoncode.
    const topics = joinNl(v.findings.slice(0, 3).map((f) => subjects.get(f.id) ?? f.title.toLowerCase()));
    const full = plans(a, 'volledig');
    const decision = buyer(a) ? 'voordat u een aankoopbeslissing neemt' : 'voordat u werken laat uitvoeren';
    if (topics) {
      if (rec.reasonCode === 'PLUS-COMPLEX-TECH') rec.motivation = `U overweegt ${full ? 'een volledige renovatie' : 'werken aan verschillende technische onderdelen'} en vermeldt daarnaast technische aandachtspunten, zoals ${topics}. Woningscan Plus brengt die punten uitgebreider in kaart en vertaalt ze naar een renovatiestappenplan, zodat u de werken in een logische volgorde kunt voorbereiden.`;
      else if (rec.reasonCode === 'PLUS-BUYER-RENOVATION') rec.motivation = `U overweegt een oudere woning die volgens u nooit of lang geleden grondig gerenoveerd werd, met technische aandachtspunten zoals ${topics} en geplande werken. Woningscan Plus helpt u de toestand en de renovatieprioriteiten grondig voor te bereiden ${decision}.`;
      else if (rec.reasonCode === 'WS-TECH-OWNER') rec.motivation = `Uw antwoorden bevatten technische aandachtspunten, zoals ${topics}, die online niet definitief beoordeeld kunnen worden. Een plaatsbezoek helpt om prioriteiten te bepalen ${decision}.`;
    }
  }
  rec.motivation = rec.motivation.replace('bespreek de gemeenschappelijke punten met de syndicus.', `bespreek de gemeenschappelijke punten met ${target}.`);
  // Categorietekst: geen "U meldt …" voor een samenvattend oordeel.
  const fixCat = (t: string) => CATEGORY_OLD.reduce((x, o) => x.replace(o, CATEGORY_NEW), t);
  r.category = { ...r.category, text: fixCat(r.category.text) } as unknown as typeof r.category;
  const deep = (o: unknown): void => { if (o && typeof o === 'object') for (const [k, x] of Object.entries(o as Record<string, unknown>)) { if (typeof x === 'string' && CATEGORY_OLD.some((c) => x.includes(c))) (o as Record<string, unknown>)[k] = fixCat(x); else deep(x); } };
  deep(r.v23); deep(r.v232); deep(r.v233);
  // VME + privatieve ventilatiesignalen: niet suggereren dat er geen technische aandachtspunten in het appartement zijn.
  const ventSignal = apt && !acute && (has(p, 'Q39', 'beperkt', 'defect') || has(p, 'V01', 'geen'));
  if (ventSignal) {
    const vt = ventilationItem(p)?.np;
    const sentence = `Binnen uw appartement vermeldt u ${vt ?? 'een ventilatieprobleem'}. Of dit een privatieve of collectieve verantwoordelijkheid is, hangt af van het ventilatiesysteem en de basisakte; vraag na welke delen van de ventilatie privatief zijn en wie het onderhoud opvolgt.`;
    r.v233.conclusion = r.v233.conclusion.replace(/U vermeldt geen duidelijke bouwtechnische problemen binnen uw appartement\.( Er zijn wel aandachtspunten aan de gemeenschappelijke delen\.)?/, (_m, g) => `${sentence}${g ?? ''}`);
    if (rec.reasonCode === 'NONE-VME') rec.motivation = `${sentence} Een Woningscan is voorlopig niet de eerste stap: vraag eerst de relevante VME-documenten op en bespreek de gemeenschappelijke punten met ${target}.`;
  }
  // Verbanden: exacte isolatiecaption blijft; geen bewezen oorzaken (tekst van 2.3.7 behouden).
  if (r.v23.coOwnership) for (const card of r.v23.coOwnership.cards) if (card.id === 'VME-HEATING' && !acute) { const h = composeItems([heatingItem(a)]); if (h) card.text = h; }
  return { ...r, v238: { version: 'v238', coverPlaceLabel: 'Gemeente of postcode' } };
}
