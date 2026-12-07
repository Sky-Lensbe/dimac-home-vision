/** New-report prose only. Decisions are composed by the unchanged 2.3.5 path before this module runs. */
import { answerHelpers, privateSignals, isApartment, SKIP, type Answers } from './engine.ts';
import type { QuickscanReport23, Finding } from './report.ts';
const { has, label, buyer } = answerHelpers;
export const SAFETY_TRANSITION_236 = 'Bekijk de onderstaande technische aandachtspunten pas nadat de acute situatie veilig is gesteld.';
export interface Content236 { version: string; questionsTitle: string; checklistTitle: string; adviceLabel: string; safetyTransition: string | null; premiumRelevanceLabel: string }

export function moisture236(a: Answers): { reported: string; advice: string } {
  const parts: string[] = [];
  const locations = isApartment(a) ? 'Q25A' : 'Q25';
  const mold = has(a, 'Q29', 'plaatselijk', 'meerdere', 'ruimtes');
  const reported = has(a, 'Q24', 'terugkerend')
    ? mold ? 'terugkerende condens en door u gemelde zichtbare schimmel' : has(a, 'Q29', 'geen') ? 'terugkerende condens zonder zichtbare schimmel' : 'terugkerende condens; de aanwezigheid van schimmel is niet gekend'
    : 'vochtplekken';
  if (has(a, locations, 'kelder') || has(a, 'Q28', 'soms', 'regelmatig', 'actief')) {
    parts.push(`${has(a, 'Q27', 'regen') || has(a, 'Q28', 'soms') ? 'U meldt keldervocht vooral na regen. ' : ''}Laat de kelderwanden, waterdichting, aansluitingen en doorvoeren onderzoeken, samen met de afwatering rond de woning en mogelijke grondwaterinvloed. Mogelijke waterinfiltratie is te onderzoeken, niet vastgesteld.`);
  }
  if (has(a, locations, 'buitenmuur')) parts.push('Laat het vocht aan de buitenmuur onderzoeken op mogelijke infiltratie, aansluitingen en condensatie. Bij vocht onderaan muren kan ook capillair vochttransport onderzocht worden; de Quickscan stelt geen opstijgend vocht vast.');
  if (has(a, locations, 'ramen') && has(a, 'Q24', 'terugkerend')) parts.push('Laat bij condens rond ramen de ventilatiewerking, binnenluchtvochtigheid, oppervlaktetemperaturen, beglazing en aansluitingen van het schrijnwerk samen bekijken. Onderzoek luchtlekken en koudebruggen afzonderlijk.');
  if (has(a, locations, 'zolder', 'plafond')) parts.push(has(a, 'Q27', 'regen') || has(a, 'M01', 'regen', 'vermoeden') ? 'Onderzoek mogelijke infiltratie via dakbedekking, aansluitingen en goten bij het vocht onder het dak of aan het plafond.' : 'Onderzoek bij vocht onder het dak of aan het plafond mogelijke infiltratie, condensatie of technische leidingen, afhankelijk van waar en wanneer het optreedt.');
  if (has(a, locations, 'badkamer')) parts.push('Laat in de badkamer waterdichting, aansluitingen, leidingen en ventilatiewerking onderzoeken, rekening houdend met het gemelde patroon.');
  if (!parts.length) parts.push('De locatie of oorzaak is nog niet duidelijk. Laat de vochtbron gericht onderzoeken voordat u een behandeling kiest.');
  if (has(a, 'Q26', 'eenmalig', 'afentoe', 'regelmatig', 'voortdurend')) parts.push(`U beschrijft de frequentie als: ${label('Q26', a.Q26).toLowerCase()}. Noteer de locaties en omstandigheden om het onderzoek te ondersteunen.`);
  if (has(a, 'Q27', 'koude', 'douchen', 'geenpatroon')) parts.push(`Volgens uw antwoorden treedt het probleem vooral op: ${label('Q27', a.Q27).toLowerCase()}.`);
  if (has(a, 'M01', 'actief') || has(a, 'Q28', 'actief')) parts.push('U meldt actieve waterinstroom. Laat eerst de instroomroute veilig beoordelen; begin niet met afwerken.');
  else if (has(a, 'M01', 'regen')) parts.push('U meldt binnenkomend water bij regen; laat de instroomroute onderzoeken.');
  else if (has(a, 'M01', 'vermoeden')) parts.push('U vermoedt binnenkomend water bij regen; dat is nog geen bevestigde oorzaak.');
  else if (has(a, 'M01', 'nee')) parts.push('U meldt vochtige plekken, maar geen daadwerkelijk binnenkomend water.');
  if (mold) parts.push('U meldt zichtbare schimmel. Laat zowel de vochtbron als de veilige aanpak van de gemelde schimmel beoordelen.');
  if (has(a, 'Q39', 'onbekend') || has(a, 'V01', 'onbekend')) parts.push('De ventilatie-informatie is niet gekend; vraag de beschikbare gegevens op.');
  else if (has(a, 'Q39', 'beperkt', 'defect') || has(a, 'V01', 'geen')) parts.push('Laat ook de gemelde beperkte of ontbrekende ventilatiewerking beoordelen, zonder die automatisch als oorzaak vast te stellen.');
  return { reported, advice: [...new Set(parts)].join(' ') };
}

export function heating236(a: Answers, acute = false): string {
  if (acute) return 'U meldt mogelijk gas- of CO-gevaar. Volg eerst de veiligheidsinstructies; gewoon verwarmingsonderhoud is geen onmiddellijke oplossing. Laat verdere technische beoordeling pas uitvoeren nadat de situatie veilig is gesteld.';
  const parts: string[] = [];
  const old = has(a, 'H02', 'gt20') || has(a, 'Q42', 'ouder');
  if (old && has(a, 'Q42', 'normaal', 'ouder')) parts.push(`Uw verwarmingsinstallatie is volgens uw antwoorden ouder, maar ${has(a, 'Q42', 'normaal') ? 'functioneert normaal' : 'functioneert nog'}. Leeftijd alleen bewijst geen technisch defect. Laat de toestand en toekomstige vervangingsbehoefte beoordelen.`);
  else if (old) parts.push('Uw verwarmingsinstallatie is volgens uw antwoorden meer dan 20 jaar oud.');
  else if (has(a, 'H02', '0-5', '6-10', '11-20')) parts.push(`De opgegeven leeftijd van ${has(a, 'H01B', 'gas', 'mazout', 'warmtepomp', 'elektrisch', 'hout', 'andere') ? 'de hoofdverwarming' : 'de verwarmingsinstallatie'} is ${label('H02', a.H02)}.`);
  if (has(a, 'Q42', 'storingen')) parts.push('U meldt regelmatige storingen of onvoldoende werking. Laat de storingen, werking en betrouwbaarheid technisch beoordelen.');
  else if (has(a, 'Q42', 'normaal') && !old) parts.push('De verwarming functioneert volgens uw antwoorden normaal.');
  else if (has(a, 'Q42', 'onbekend')) parts.push('De technische werking van de verwarming is niet gekend.');
  if (has(a, 'Q44', 'gt3j')) parts.push('Het laatste onderhoud dateert volgens uw antwoorden van meer dan drie jaar geleden. Laat nagaan of onderhoud nodig of achterstallig is, rekening houdend met installatietype, vermogen en toepasselijke voorschriften.');
  else if (has(a, 'Q44', 'onbekend')) parts.push('De onderhoudshistoriek is niet gekend. Vraag de beschikbare onderhoudsdocumenten op.');
  else if (has(a, 'Q44', '12m', '1-3j')) parts.push(`Laatste gemelde onderhoud: ${label('Q44', a.Q44).toLowerCase()}.`);
  if (has(a, 'H01', 'collectief')) parts.push('Vraag uw syndicus naar de werking en onderhoudsdocumenten van de collectieve installatie.');
  return parts.join(' ') || 'Vraag de beschikbare gegevens over de verwarmingsinstallatie op; er is geen concreet defect vastgesteld door deze online analyse.';
}

export function electrical236(a: Answers, acute = false): string {
  const parts: string[] = [];
  if (acute) parts.push('U meldt rook, vonken of brandlucht. Volg eerst de acute veiligheidsinstructies; laat verdere beoordeling pas uitvoeren wanneer de situatie veilig is.');
  else if (has(a, 'Q41', 'gedateerd')) parts.push(has(a, 'Q40', 'inbreuken', 'beperkt') ? 'U omschrijft de elektrische installatie als verouderd; de afzonderlijk gemelde opmerkingen of inbreuken uit het keuringsverslag blijven van belang.' : 'U vermeldt een verouderde elektrische installatie zonder gekende problemen. Ouderdom alleen bewijst geen defect.');
  else if (has(a, 'Q41', 'beschadigd')) parts.push('U meldt beschadigde onderdelen van de elektrische installatie. Laat die gericht beoordelen en voer zelf geen herstellingen uit.');
  else if (has(a, 'Q41', 'zekeringen')) parts.push('U meldt regelmatig uitvallende zekeringen. Laat de oorzaak technisch beoordelen.');
  else if (has(a, 'Q41', 'onbekend')) parts.push('De technische toestand van de elektrische installatie is niet gekend.');
  else if (has(a, 'Q41', 'geen')) parts.push('U meldt geen gekende problemen aan de elektrische installatie; dit is geen keuring.');
  if (has(a, 'Q40', 'inbreuken')) parts.push('U geeft aan dat het elektrische keuringsverslag belangrijke inbreuken vermeldt. Laat deze beoordelen door een vakbekwaam elektricien en volg de herstel- en herkeuringsverplichtingen uit het keuringsverslag.');
  else if (has(a, 'Q40', 'beperkt')) parts.push('U geeft aan dat het elektrische keuringsverslag beperkte opmerkingen vermeldt. Laat de genoemde punten beoordelen volgens het verslag en de toepasselijke officiële voorschriften.');
  else if (has(a, 'Q40', 'conform')) parts.push('U vermeldt een gunstig keuringsverslag zonder opmerkingen.');
  else if (has(a, 'Q40', 'geen')) parts.push('Er is geen recent keuringsverslag gekend. Een ontbrekend verslag bewijst geen defect. Vraag beschikbare keuringsinformatie op.');
  else if (has(a, 'Q40', 'onbekend')) parts.push('De beschikbaarheid van het elektrische keuringsverslag is niet gekend. Vraag dit na.');
  return parts.join(' ');
}

function drone236(a: Answers): string {
  const parts: string[] = [];
  if (has(a, 'Q17', 'gedeeltelijk', 'nauwelijks')) parts.push('Omdat u aangeeft dat het dak vanaf de begane grond slechts gedeeltelijk of moeilijk zichtbaar is, kan een drone-dakscreening bijkomend zicht bieden op de zichtbare dakonderdelen.');
  if (has(a, 'Q14', 'slijtage', 'beschadigd', 'los') || has(a, 'Q15', 'bedekking', 'los', 'randen', 'meerdere')) parts.push('U meldt concrete aandachtspunten aan het dak; een drone-dakscreening kan helpen om zichtbare dakonderdelen nader te bekijken.');
  if (has(a, 'Q50', 'ja')) parts.push('U geeft aan moeilijk zichtbare delen van het dak beter te willen laten beoordelen.');
  if (has(a, 'Q50', 'twijfel') && has(a, 'Q14', 'onbekend')) parts.push('U twijfelt over bijkomende dakbeoordeling en kent de daktoestand niet; een drone kan aanvullend zicht bieden.');
  return parts.join(' ') + ' De drone blijft optioneel, detecteert geen verborgen gebreken en garandeert geen volledige inspecteerbaarheid.';
}

/** Modify prose fields only, on a clone of a freshly composed snapshot; never called for stored history. */
export function refineContent236(input: QuickscanReport23): QuickscanReport23 & { v236: Content236 } {
  const r = structuredClone(input);
  const a = r.answers, p = privateSignals(a), rec = r.v23.recommendation;
  const acute = r.v235.acute.length > 0;
  const moisture = moisture236(p), heat = heating236(p, r.v235.acute.includes('SAFE-01')), electric = electrical236(p, r.v235.acute.includes('SAFE-02'));
  const corrections = (s: string): string => s.replace(/Renovatie stappenplan/g, 'Renovatiestappenplan').replace(/EPC: ([bcdef])\b/g, (_, x: string) => `EPC: ${x.toUpperCase()}`).replace(/EPC \(([bcdef])\)/g, (_, x: string) => `EPC (${x.toUpperCase()})`).replace(/De gemelde vocht tijdens of na regen/g, 'Het gemelde vochtprobleem tijdens of na regen').replace(/Tocht en sluitproblemen kunnen leiden tot koudebruggen en condens\./g, 'Luchtlekken en koude oppervlakken kunnen het comfort verminderen en onder bepaalde omstandigheden condensvorming bevorderen.').replace(/terugkerende condens of schimmel|condens- of schimmelvorming/g, moisture.reported);
  // Only presentation prose is traversed; answers, decisions, links, statuses and numbers remain untouched.
  const clean = (value: unknown, key = ''): void => {
    if (!value || typeof value !== 'object') return;
    for (const [k, v] of Object.entries(value)) {
      if (typeof v === 'string' && ['title', 'text', 'short', 'next', 'analysis', 'conclusion', 'motivation', 'caption', 'note', 'value'].includes(k) && key !== 'answers') (value as Record<string, unknown>)[k] = corrections(v);
      else if (typeof v === 'object') clean(v, k);
    }
  };
  for (const section of [r.v23, r.v232, r.v233, r.v234, r.notices]) clean(section);
  rec.benefits = rec.benefits.map(corrections);
  const updateFinding = (f: Finding) => {
    const oldTitle = f.title;
    if (f.id === 'AP-SCHIMMEL') { f.title = has(p, 'Q29', 'plaatselijk', 'meerdere', 'ruimtes') ? 'Condens en zichtbare schimmel (door u gemeld)' : 'Terugkerende condens'; f.short = `U meldt ${moisture.reported}. De oorzaak is nog niet gekend.`; f.next = moisture.advice; }
    if (f.id.startsWith('AP-VOCHT') || f.id === 'AP-KELDER') f.next = moisture.advice;
    if (f.id === 'AP-ELEK') { f.title = has(p, 'Q40', 'inbreuken') ? 'Belangrijke elektrische inbreuken in het keuringsverslag' : 'Elektrische installatie: gemelde aandachtspunten'; f.short = electric; f.next = acute ? SAFETY_TRANSITION_236 : 'Raadpleeg het keuringsverslag en de toepasselijke officiële voorschriften.'; }
    if (f.id === 'AP-VERW') { f.title = r.v235.acute.includes('SAFE-01') ? 'Verwarming: veiligheid eerst' : has(p, 'Q42', 'storingen') ? 'Storingen of onvoldoende verwarmingswerking' : 'Ouderdom en toestand van de verwarming'; f.short = heat; f.next = acute ? SAFETY_TRANSITION_236 : 'Laat de gemelde toestand beoordelen; leeftijd of onbekend onderhoud bewijst geen defect.'; }
    if (oldTitle !== f.title) rec.motivation = rec.motivation.replace(oldTitle.toLowerCase(), f.title.toLowerCase());
  };
  for (const f of [...r.v23.findings, ...r.v23.highlights]) updateFinding(f);
  const core: Record<string, string[]> = { B: ['Q14', 'Q20'], V: ['Q24'], E: ['Q34', 'DI01', 'MI01', 'G01'], T: ['Q41', 'Q42'], S: ['Q30'] };
  for (const d of r.v23.domains) {
    const questions = core[d.code];
    const noSignal = !d.analysis.startsWith('U vermeldt ') && questions.every(q => !has(p, q, 'slijtage', 'beschadigd', 'tocht', 'vochtplekken', 'terugkerend', 'storingen', 'gas', 'rook'));
    if (d.status === 'onvoldoende' && noSignal) d.analysis = 'Er is onvoldoende informatie beschikbaar om de toestand van dit onderdeel te beoordelen.';
    else if (d.status === 'geen') d.analysis = 'Op basis van uw antwoorden zijn voor dit onderdeel geen concrete problemen gemeld.';
    if (d.code === 'V' && (has(p, 'Q24', 'terugkerend', 'vochtplekken') || has(p, 'Q28', 'soms', 'regelmatig', 'actief'))) d.analysis = `U meldt ${moisture.reported}. ${moisture.advice}`;
    if (d.code === 'T' && (d.status !== 'onvoldoende' || has(p, 'Q40', 'inbreuken', 'beperkt'))) {
      // Existing sanitary/ventilation signals are retained; electricity and heating are no longer capped away.
      const extra = [['SL01', 'Sanitaire leidingen'], ['Q45', 'Sanitair en afvoer'], ['Q39', 'Ventilatiewerking']].filter(([q]) => p[q] !== undefined && p[q] !== SKIP && !has(p, q, 'onbekend')).map(([q, name]) => `${name}: ${label(q, p[q])}.`);
      d.analysis = [electric, heat, ...extra].filter(Boolean).join(' ');
    }
    if (d.missingItems.length && (d.status !== 'onvoldoende' || !noSignal)) d.analysis += ' Daarnaast ontbreekt bijkomende informatie; zie de opsomming onder Nog onbekend.';
  }
  for (const list of [r.v23.actions, r.v232.actions.technical]) for (const action of list) {
    if (action.id === 'ACT-VOCHT') { action.text = `U meldt ${moisture.reported}.`; action.next = moisture.advice; }
    if (action.id === 'ACT-AP-ELEK') { action.title = 'Beoordeel de gemelde elektrische toestand'; action.text = electric; action.next = 'Volg de verplichtingen uit het keuringsverslag en de toepasselijke officiële voorschriften.'; }
    if (action.id === 'ACT-AP-VERW') { action.title = acute ? 'Verwarming: eerst veiligheid' : 'Beoordeel de gemelde verwarmingscontext'; action.text = heat; action.next = acute ? null : 'Vraag de technische en onderhoudsdocumenten op.'; }
    if (acute && action.id !== 'ACT-VEILIGHEID') action.text = `${SAFETY_TRANSITION_236} ${action.text}`;
  }
  const main = r.v23.findings[0];
  if (main && !acute) r.v233.conclusion = r.v233.conclusion.replace(/^Uw belangrijkste aandachtspunt is [^.]+\./, `Uw belangrijkste aandachtspunt is ${main.title.charAt(0).toLowerCase() + main.title.slice(1)}.`);
  if (acute && r.v235.conclusion) { r.v23.conclusion = r.v235.conclusion; r.v233.conclusion = r.v235.conclusion; }
  else if (r.category.id === 'onvoldoende') r.v233.conclusion = 'Er is onvoldoende informatie voor een algemene beoordeling. ' + r.v233.conclusion;
  if (rec.drone) rec.drone.text = drone236(a);
  if (rec.productId === 'woningscan' && rec.reasonCode === 'WS-TECH-BUYER') rec.motivation = 'Uw antwoorden bevatten technische aandachtspunten die online niet definitief beoordeeld kunnen worden. Een plaatsbezoek kan de gemelde punten gerichter beoordelen voordat u een aankoopbeslissing neemt.';
  // Existing heat pump ownership is never a planned heat pump investment.
  r.v234.premiums.relevant = r.v234.premiums.relevant.filter(x => x !== 'warmtepompinstallaties');
  const planned = a[isApartment(a) ? 'Q46A' : 'Q46'];
  if (Array.isArray(planned) && planned.includes('verwarming')) r.v234.premiums.relevant.push('verwarmingswerken, afhankelijk van de daadwerkelijk gekozen installatie');
  r.v234.premiums.intro = 'Raadpleeg de officiële informatie over premies en financiering voor uw woning en plannen. De genoemde categorieën zijn onderzoekspunten, geen bevestiging van persoonlijke premiegeschiktheid.';
  const sewer = r.notices.find(n => n.id === 'NOT-RIOLERING');
  if (sewer) sewer.text = has(a, 'RI01', 'niet') ? 'U geeft aan niet aangesloten te zijn op de openbare riolering. Vraag de eigenaar, gemeente of bevoegde rioolbeheerder naar de bestaande afvalwaterafvoer en mogelijke vervolgstappen. Dit is geen conformiteitsbeoordeling.' : has(a, 'RI01', 'septisch') ? 'U meldt een septische put of eigen behandeling; de aansluiting op openbare riolering is niet gekend. Een septische put is op zich geen technisch probleem. Vraag de beschikbare informatie op bij de eigenaar, gemeente of bevoegde rioolbeheerder.' : 'De aansluiting en afvoer van afvalwater zijn niet gekend. Dat betekent niet dat aansluiting ontbreekt. Vraag de beschikbare informatie op bij de eigenaar, gemeente of bevoegde rioolbeheerder. Dit is geen conformiteitsbeoordeling.';
  const co = r.v23.coOwnership;
  if (co) {
    const target = buyer(a) ? 'de verkoper, makelaar of syndicus' : has(a, 'Q01', 'eigenaar') ? 'uw syndicus' : 'de eigenaar of syndicus';
    const val = (q: string) => a[q] === undefined || a[q] === SKIP || has(a, q, 'onbekend') ? `Nog te verifiëren bij ${target}.` : `Volgens uw antwoorden: ${label(q, a[q])}.`;
    co.cards = [
      { id: 'VME-STATE', title: 'Overige gemeenschappelijke delen', icon: 'building', text: val('A01') + ' Deze vraag betreft de overige gemeenschappelijke delen, bijvoorbeeld balkons, lift, traphal en collectieve installaties; dak en gevel zijn afzonderlijk bevraagd.', uncertain: has(a, 'A01', 'onbekend') },
      { id: 'VME-SHELL', title: 'Gemeenschappelijk dak en gevel', icon: 'roof', text: val('CD01') + (has(a, 'A01', 'geen') && has(a, 'CD01', 'problemen', 'verouderd') ? ' Dit specifieke signaal blijft van belang, ook wanneer u voor de overige gemeenschappelijke delen geen problemen meldt.' : '') + ' De basisakte bepaalt de afbakening.', uncertain: has(a, 'CD01', 'onbekend') },
      { id: 'VME-PIPES', title: 'Vernieuwing gemeenschappelijke leidingen', icon: 'pipe', text: val('CL01') + ' Dit antwoord gaat over vernieuwing, niet over een technische keuring of een vastgesteld defect.', uncertain: has(a, 'CL01', 'onbekend') },
      ...(has(a, 'H01', 'collectief') ? [{ id: 'VME-HEATING', title: 'Collectieve verwarming', icon: 'flame' as const, text: heating236(a, r.v235.acute.includes('SAFE-01')), uncertain: has(a, 'Q42', 'onbekend') }] : []),
      { id: 'VME-WORKS', title: 'Geplande gemeenschappelijke werken', icon: 'plan', text: val('A02') + (a.A06 !== undefined && a.A06 !== SKIP && !has(a, 'A06', 'onbekend') ? ` Betrokken onderdelen: ${label('A06', a.A06)}.` : ''), uncertain: a.A02 === undefined || has(a, 'A02', 'onbekend', 'besproken') },
      { id: 'VME-DECISIONS', title: 'Besluitvorming binnen de VME', icon: 'doc', text: val('A07'), uncertain: a.A07 === undefined || has(a, 'A07', 'onbekend') },
      ...co.cards.filter(c => c.id === 'VME-FUNDS').map(c => ({ ...c, text: c.text.replace(/de verkoper of syndicus/g, target) })),
      { id: 'VME-DOCUMENTS', title: 'Beschikbaarheid VME-documenten', icon: 'doc', text: val('A05') + ' Niet gekend of niet geselecteerd betekent niet automatisch onbestaand.', uncertain: a.A05 === undefined || has(a, 'A05', 'onbekend') },
    ];
    co.questions = co.questions.map(q => buyer(a) ? q : q.replace(/verkoper of syndicus/g, 'uw syndicus'));
    co.checklist = co.checklist.map(q => buyer(a) ? `${q} — opvragen vóór aankoop` : q);
    if (!buyer(a)) for (const action of [...r.v23.actions, ...r.v232.actions.documents]) action.text = action.text.replace(/verkoper of syndicus/g, 'uw syndicus');
  }
  return { ...r, reportVersion: 'qs-report-2.3.6', v236: { version: 'v236', questionsTitle: buyer(a) ? 'Vragen voor de verkoper, makelaar of syndicus' : has(a, 'Q01', 'eigenaar') ? 'Vragen voor uw syndicus' : 'Vragen voor de eigenaar of syndicus', checklistTitle: buyer(a) ? 'Aankoopchecklist' : has(a, 'Q01', 'eigenaar') ? 'VME-documentenchecklist' : 'VME-documenten om na te gaan', adviceLabel: rec.productId ? 'Waarom deze dienst?' : 'Waarom dit advies?', safetyTransition: acute ? SAFETY_TRANSITION_236 : null, premiumRelevanceLabel: 'Mogelijk relevante renovatiecategorieën om bij de officiële instanties na te gaan' } };
}
