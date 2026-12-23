/**
 * Vragenlijst qs-questions-2.3.7 (verbeterpunten van de zaakvoerster, thema's 1–17).
 * Geïsoleerde module: de actieve serverketen (engine, report, catalog, legal, mail) importeert dit bestand niet.
 * Ongewijzigde vragen worden overgenomen uit de bevroren vragenbank; hun zichtbaarheid en het vervolgvragenbudget
 * worden berekend op de genormaliseerde 2.3.6-antwoorden (normalize237.ts), zodat gelijkwaardige invoer dezelfde
 * vragen en dezelfde scores geeft. Nieuwe vragen leveren alleen context, nooit een nieuwe score.
 */
import { QUESTION_MAP, RENOVATION_AGE, SKIP, followUpBudget, isApartment, type Answers, type Option } from '../engine.ts';
import { createQuestionnaire, currentYear, type VersionedQuestion } from './resolver.ts';
import { toLegacy } from './normalize237.ts';
import { FLOOD_REPORT, HEATING_MAINTENANCE } from './legal237.ts';

export const QUESTION_VERSION_237 = 'qs-questions-2.3.7';

const o = (id: string, label: string): Option => ({ id, label });
const x = (id: string, label: string): Option => ({ id, label, exclusive: true });
const unk = o('onbekend', 'Weet ik niet');
const xunk = x('onbekend', 'Weet ik niet');
const has = (a: Answers, q: string, ...ids: string[]) => { const v = a[q]; return v === undefined ? false : Array.isArray(v) ? v.some((y) => ids.includes(y)) : ids.includes(v); };
const L = toLegacy;
const house = (a: Answers) => a.Q02 !== undefined && !isApartment(a);
const buyer = (a: Answers) => has(a, 'Q01', 'koper');
/** Built before 2001 or unknown: the asbestos question must stay reachable, also for an owner of a 1991–2000 building. */
const pre2001OrUnknown = (a: Answers) => { const l = L(a); return has(l, 'Q03', 'voor1945', '1945-1969', '1970-1990', 'onbekend') || has(l, 'BJ01', 'voor2001'); };

/** A question taken over from the frozen bank: same id, scores and logic, evaluated on the normalised answers. */
function keep(id: string, patch: Partial<VersionedQuestion> = {}): VersionedQuestion {
  const q = QUESTION_MAP[id];
  if (!q) throw new Error(`Unknown frozen question ${id}`);
  return {
    ...q,
    showIf: q.showIf ? (a) => q.showIf!(L(a)) : undefined,
    textFor: q.textFor ? (a) => q.textFor!(L(a)) : undefined,
    options: q.options.map(({ id: oid, label, exclusive }) => ({ id: oid, label, ...(exclusive ? { exclusive } : {}) })),
    ...patch,
  };
}
const shown = (id: string) => (a: Answers) => { const f = QUESTION_MAP[id].showIf; return f ? f(L(a)) : true; };

const YEAR_ALTERNATIVES: Record<string, Option[]> = {
  voor1962: [o('voor1945', 'Vóór 1945'), o('vanaf1945', '1945–1961')],
  '1962-1978': [o('voor1970', '1962–1969'), o('vanaf1970', '1970–1978')],
  '1979-2000': [o('voor1991', '1979–1990'), o('vanaf1991', '1991–2000')],
  '2001-2020': [o('voor2011', '2001–2010'), o('vanaf2011', '2011–2020')],
  vanaf2021: [],
};
export const YEAR_RANGES: Record<string, [number, number]> = { voor1962: [1500, 1961], '1962-1978': [1962, 1978], '1979-2000': [1979, 2000], '2001-2020': [2001, 2020], vanaf2021: [2021, 2100] };

const HEATING: Option[] = [o('gas', 'Aardgas'), o('mazout', 'Mazout (stookolie)'), o('warmtepomp', 'Warmtepomp (lucht-water, bodem-water of hybride)'), o('luchtlucht', 'Lucht-luchtwarmtepomp (airco die ook verwarmt)'), o('luchtverwarming', 'Elektrische luchtverwarming'), o('elektrisch', 'Rechtstreekse elektrische verwarming'), o('accumulatie', 'Elektrische accumulatieverwarming'), o('hout', 'Houtkachel of open haard'), o('speksteen', 'Speksteenkachel'), o('pelletkachel', 'Pelletkachel'), o('pelletketel', 'Centrale pelletketel'), o('collectief', 'Collectieve verwarming of warmtenet'), o('andere', 'Andere'), x('geen', 'Geen vaste verwarming'), xunk];
const HEATING_SYSTEM_IDS = HEATING.filter((h) => !h.exclusive).map((h) => h.id);
const selectedHeating = (a: Answers) => { const v = a.H01; return (Array.isArray(v) ? v : typeof v === 'string' ? [v] : []).filter((y) => HEATING_SYSTEM_IDS.includes(y)); };

const plan = (id: string, label: string) => o(id, label);
const PLAN_GROUPS = [
  { title: 'Structuur en uitbreiding', options: [plan('afbraak', 'Afbraakwerken'), plan('ruwbouw', 'Ruwbouwwerken'), plan('uitbreiding', 'Uitbreiding of aanbouw')] },
  { title: 'Buitenschil', options: [plan('dak', 'Dakwerken'), plan('ramen', 'Ramen en buitendeuren'), plan('gevel', 'Gevelwerken'), plan('isolatie', 'Isolatiewerken'), plan('vocht', 'Vochtbestrijding'), plan('asbest', 'Asbestverwijdering')] },
  { title: 'Technieken', options: [plan('elektriciteit', 'Elektriciteitswerken'), plan('verwarming', 'Verwarming'), plan('airco', 'Airconditioning'), plan('ventilatie', 'Ventilatie'), plan('zonnepanelen', 'Zonnepanelen en thuisbatterij'), plan('sanitair', 'Sanitaire werken'), plan('riolering', 'Riolering en afvoer'), plan('regenwater', 'Regenwaterrecuperatie')] },
  { title: 'Binnenafwerking', options: [plan('badkamer', 'Badkamerrenovatie'), plan('keuken', 'Keukenrenovatie'), plan('vloeren', 'Vloer- en tegelwerken'), plan('pleister', 'Pleisterwerken'), plan('gyproc', 'Gyprocwerken'), plan('binnenschrijnwerk', 'Binnenschrijnwerk'), plan('trap', 'Traprenovatie'), plan('schilder', 'Schilder- en behangwerken'), plan('interieur', 'Interieurinrichting en maatwerk'), plan('kelder', 'Kelderrenovatie'), plan('zolder', 'Zolderinrichting')] },
  { title: 'Buitenaanleg', options: [plan('terras', 'Terras en oprit'), plan('tuin', 'Tuin- en omgevingswerken'), plan('garage', 'Garage of carport')] },
  { title: 'Algemeen', options: [plan('volledig', 'Volledige totaalrenovatie'), plan('andere', 'Andere werken')] },
];
const APARTMENT_PLAN_IDS = ['ramen', 'isolatie', 'vocht', 'asbest', 'elektriciteit', 'verwarming', 'airco', 'ventilatie', 'sanitair', 'badkamer', 'keuken', 'vloeren', 'pleister', 'gyproc', 'binnenschrijnwerk', 'schilder', 'interieur', 'volledig', 'andere'];
const APARTMENT_LABEL: Record<string, string> = { ramen: 'Ramen (indien privatief)', isolatie: 'Isolatie binnen het appartement', volledig: 'Volledige renovatie van het appartement' };
const planOptions = (apartment: boolean): Option[] => [
  x('geen', 'Geen concrete renovatieplannen'),
  ...PLAN_GROUPS.flatMap((g) => g.options).filter((p) => !apartment || APARTMENT_PLAN_IDS.includes(p.id)).map((p) => (apartment && APARTMENT_LABEL[p.id] ? o(p.id, APARTMENT_LABEL[p.id]) : p)),
  x('nogtebepalen', 'Nog te bepalen'),
];
const planGroups = (apartment: boolean) => [
  { title: 'Geen plannen', ids: ['geen'] },
  ...PLAN_GROUPS.map((g) => ({ title: g.title, ids: g.options.map((p) => p.id).filter((id) => !apartment || APARTMENT_PLAN_IDS.includes(id)) })).filter((g) => g.ids.length),
  { title: 'Nog niet beslist', ids: ['nogtebepalen'] },
];
const outbuildingDetail = (a: Answers) => has(a, 'B01', 'ja') && (has(a, 'B02', 'beoordelen', 'uitbreiden', 'beide') || has(a, 'Q46', 'uitbreiding', 'garage'));
const maintenanceHelp = (a: Answers) => {
  // Central appliances only: a pellet stove or wood stove never gets the legal rule.
  const parts = Object.entries(HEATING_MAINTENANCE.central).filter(([id]) => has(a, 'H01', id)).map(([, rule]) => HEATING_MAINTENANCE[rule]);
  return parts.length ? `${parts.join(' ')} ${HEATING_MAINTENANCE.scope}` : undefined;
};
const floodSource = (a: Answers) => (has(a, 'FL00', 'nee', 'onbekend') ? FLOOD_REPORT.source : undefined);
const OUTBUILDING_NAME: Record<string, string> = { garage: 'de garage', duiventil: 'de duiventil', tuinhuis: 'het tuinhuis' };
const outbuildingName = (a: Answers) => { const v = a.B03; return (Array.isArray(v) && v.length === 1 && OUTBUILDING_NAME[v[0]]) || 'het bijgebouw'; };
const outbuildingTarget = (a: Answers) => `${outbuildingName(a)}${Array.isArray(a.B03) && a.B03.length > 1 ? ' dat u het belangrijkst vindt' : ''}`;
const sewerShown = (a: Answers) => shown('RI01')(a) || (house(a) && has(a, 'Q46', 'riolering', 'regenwater'));

export const QUESTIONS_237: VersionedQuestion[] = [
  // STAP 1 — Uw woning
  keep('Q01', { options: [o('eigenaar', 'Eigenaar met renovatieplannen'), o('koper', 'Kandidaat-koper'), o('interesse', 'Algemene interesse in de staat van de woning')] }),
  keep('Q02', { options: [o('open', 'Open bebouwing'), o('halfopen', 'Halfopen bebouwing'), o('gesloten', 'Gesloten bebouwing'), o('appartement', 'Appartement'), o('ander', 'Ander type, bijvoorbeeld een vakantieverblijf of chalet')] }),
  keep('Q03', { options: [o('voor1962', 'Vóór 1962'), o('1962-1978', '1962–1978'), o('1979-2000', '1979–2000'), o('2001-2020', '2001–2020'), o('vanaf2021', 'Vanaf 2021'), unk] }),
  {
    id: 'BJ00', step: 1, input: 'year', text: 'Kent u het exacte bouwjaar?',
    textFor: (a) => (isApartment(a) ? 'Kent u het exacte bouwjaar van het appartementsgebouw?' : undefined),
    help: 'Vul het jaar in of kies een antwoord. U vindt het bouwjaar bijvoorbeeld in de akte, het EPC of het kadaster.',
    showIf: (a) => typeof a.Q03 === 'string' && a.Q03 in YEAR_ALTERNATIVES,
    yearRange: (a) => { const [min, max] = YEAR_RANGES[a.Q03 as string] ?? [1500, 2100]; return [min, Math.min(max, currentYear())]; },
    options: [], optionsFor: (a) => [...(YEAR_ALTERNATIVES[a.Q03 as string] ?? []), o('onbekend', 'Ik ken het exacte jaar niet')],
  },
  keep('O01', { text: 'Hoe groot is de bewoonbare oppervlakte van de woning ongeveer?', help: 'Tel de leefruimtes, keuken, slaapkamers en badkamer samen. Kelder, garage, onafgewerkte zolder en terras tellen niet mee. Een schatting volstaat.' }),
  keep('O02', { text: 'Hoe groot is de bewoonbare oppervlakte van het appartement ongeveer?', help: 'Tel de leefruimtes, keuken, slaapkamers en badkamer samen. Terras, kelderberging en garage tellen niet mee. Een schatting volstaat.' }),
  keep('K01', { text: 'Heeft de woning een kelder of kruipkelder?', options: [o('kelder', 'Kelder'), o('kruip', 'Kruipkelder'), o('beide', 'Kelder en kruipkelder'), o('geen', 'Geen van beide'), unk] }),
  { id: 'B01', step: 1, optional: true, showIf: house, text: 'Zijn er bijgebouwen op het perceel?', help: 'Bijvoorbeeld een garage, duiventil, tuinhuis of berging.', options: [o('ja', 'Ja'), o('nee', 'Nee'), unk] },
  { id: 'B02', step: 1, showIf: (a) => has(a, 'B01', 'ja'), text: 'Wilt u de bijgebouwen laten meebeoordelen of overweegt u er een uitbreiding of verbouwing?', options: [o('beoordelen', 'Ja, ik wil ze laten meebeoordelen'), o('uitbreiden', 'Ja, ik overweeg een uitbreiding of verbouwing'), o('beide', 'Beide'), o('nee', 'Nee'), o('twijfel', 'Ik twijfel')] },
  { id: 'B03', step: 1, multi: true, showIf: outbuildingDetail, text: 'Welke bijgebouwen zijn er?', help: 'Meerdere antwoorden mogelijk.', options: [o('garage', 'Garage'), o('duiventil', 'Duiventil'), o('tuinhuis', 'Tuinhuis'), o('andere', 'Ander bijgebouw, bijvoorbeeld een berging, stal of atelier')] },
  { id: 'B04', step: 1, showIf: outbuildingDetail, text: 'Wanneer werden de bijgebouwen gebouwd, vergeleken met de woning?', options: [o('vroeger', 'Vroeger dan de woning'), o('gelijktijdig', 'Samen met de woning'), o('later', 'Later dan de woning'), o('verschillend', 'In verschillende periodes'), unk] },
  { id: 'B05', step: 1, multi: true, showIf: outbuildingDetail, text: 'Uit welke materialen bestaan de bijgebouwen?', help: 'Meerdere antwoorden mogelijk.', options: [o('metselwerk', 'Metselwerk of beton'), o('hout', 'Hout'), o('golfplaten', 'Golfplaten als dak of wand'), o('andere', 'Andere materialen'), xunk] },
  { id: 'B06', step: 1, showIf: outbuildingDetail, text: 'Is er asbest gekend in een bijgebouw?', help: 'Oudere golfplaten kunnen asbest bevatten, maar dat ziet u niet aan de buitenkant. Kies alleen "ja" wanneer het gekend is, bijvoorbeeld via een asbestattest.', options: [o('ja', 'Ja, gekend'), o('nee', 'Nee, niet voor zover bekend'), unk] },
  { id: 'B07', step: 1, optional: true, showIf: outbuildingDetail, text: 'Hoe groot zijn de bijgebouwen samen ongeveer?', options: [o('lt10', 'Minder dan 10 m²'), o('10-24', '10–24 m²'), o('25-49', '25–49 m²'), o('gte50', '50 m² of meer'), unk] },
  { id: 'B08', step: 1, optional: true, input: 'year', showIf: outbuildingDetail, text: 'In welk jaar werd het bijgebouw ongeveer gebouwd?', textFor: (a) => `In welk jaar werd ${outbuildingTarget(a)} ongeveer gebouwd?`, yearRange: () => [1500, currentYear()], options: [unk] },
  // Loose dimensions of the outbuilding concerned: optional, in metres, never turned into a verdict on permits or demolition.
  { id: 'B09', step: 1, optional: true, input: 'decimal', showIf: outbuildingDetail, text: 'Hoe lang of diep is het bijgebouw ongeveer, in meter?', textFor: (a) => `Hoe lang of diep is ${outbuildingTarget(a)} ongeveer, in meter?`, help: 'Een schatting volstaat, bijvoorbeeld 6 of 6,5. De maten worden ter plaatse bevestigd.', options: [unk] },
  { id: 'B10', step: 1, optional: true, input: 'decimal', showIf: outbuildingDetail, text: 'Hoe breed is het bijgebouw ongeveer, in meter?', textFor: (a) => `Hoe breed is ${outbuildingTarget(a)} ongeveer, in meter?`, options: [unk] },
  {
    id: 'ST01', step: 1, optional: true, showIf: (a) => buyer(a) || has(a, 'Q01', 'eigenaar'), text: 'Vermoedt u stedenbouwkundige onregelmatigheden aan het pand?',
    help: 'Bijvoorbeeld een veranda of aanbouw zonder vergunning, een grotere bouwdiepte dan vergund of een constructie te dicht bij de perceelsgrens.',
    options: [o('ja', 'Ja, er zijn vermoedelijke onregelmatigheden'), o('twijfel', 'Ik twijfel'), o('nietnagegaan', 'Ik heb er geen weet van of ging het niet na'), o('geen', 'Nee, geen gekende overtredingen')],
  },
  { id: 'ST02', step: 1, optional: true, multi: true, showIf: (a) => has(a, 'ST01', 'ja', 'twijfel'), text: 'Waarover gaat het?', help: 'Meerdere antwoorden mogelijk.', options: [o('veranda', 'Een veranda of aanbouw'), o('bouwdiepte', 'De bouwdiepte'), o('afstand', 'De afstand tot de perceelsgrens'), o('andere', 'Iets anders'), xunk] },
  { id: 'FL00', source: () => FLOOD_REPORT.source, step: 1, showIf: buyer, text: 'Beschikt u over het overstromingsrapport van het pand?', help: 'Het rapport vermeldt de P-score van het perceel en de G-score van het gebouw. De verkoper of makelaar kan het bezorgen; u kunt het ook zelf opvragen.', options: [o('ja', 'Ja'), o('nee', 'Nee'), unk] },
  keep('FL01', { help: 'De score loopt van A tot D en staat in de vastgoedadvertentie of het overstromingsrapport.', source: floodSource }),
  keep('FL02', { help: undefined, source: floodSource }),
  // First whether the home was renovated at all; "when" only after a thorough renovation. Separate works stay reachable through Q04.
  { id: 'R00', step: 1, main: true, text: 'Is de woning sinds de bouw gerenoveerd?', textFor: (a) => (isApartment(a) ? 'Is het appartement zelf sinds de bouw gerenoveerd?' : undefined), help: 'Met een grondige renovatie bedoelen we een samenhangende vernieuwing van meerdere belangrijke onderdelen.', options: [o('grondig', 'Ja, grondig gerenoveerd'), o('los', 'Ja, alleen afzonderlijke werken'), o('nee', 'Nee'), unk] },
  keep('R01', { help: undefined, showIf: (a) => has(a, 'R00', 'grondig'), options: [o('0-5', '0–5 jaar geleden'), o('6-10', '6–10 jaar geleden'), o('11-20', '11–20 jaar geleden'), o('21-30', '21–30 jaar geleden'), o('gt30', 'Meer dan 30 jaar geleden'), unk] }),
  keep('Q04', { textFor: (a) => (has(a, 'R00', 'nee') ? 'Werden er toch afzonderlijke onderdelen vernieuwd?' : has(a, 'R00', 'los') ? 'Welke onderdelen werden vernieuwd?' : undefined), options: [o('dak', 'Dak'), o('ramen', 'Volledige ramen (kozijnen en glas)'), o('beglazing', 'Alleen de beglazing'), o('afdichting', 'Afdichting of tochtstrips van ramen en deuren'), o('gevel', 'Gevel'), o('isolatie', 'Isolatie'), o('elektriciteit', 'Elektriciteit'), o('verwarming', 'Verwarming'), o('sanitair', 'Sanitair'), x('geen', 'Geen gekende renovaties'), xunk] }),
  keep('Q04A', { options: [o('ramen', 'Volledige ramen (kozijnen en glas)'), o('beglazing', 'Alleen de beglazing'), o('afdichting', 'Afdichting of tochtstrips van ramen en deuren'), o('isolatie', 'Isolatie binnen het appartement'), o('elektriciteit', 'Elektriciteit'), o('verwarming', 'Eigen verwarming'), o('sanitair', 'Sanitair'), x('geen', 'Geen gekende renovaties'), xunk] }),
  keep('Q08'),
  keep('Q09', { text: 'Wanneer werden de ramen of de beglazing vernieuwd?', showIf: (a) => has(a, 'Q04', 'ramen', 'beglazing') || has(a, 'Q04A', 'ramen', 'beglazing') }),
  keep('Q11'),
  { id: 'QG08', step: 1, showIf: (a) => house(a) && has(a, 'Q04', 'gevel'), text: 'Wanneer werden de gevelwerken uitgevoerd?', options: RENOVATION_AGE.map(({ id, label }) => o(id, label)) },
  keep('Q13A', { showIf: (a) => isApartment(a) && has(a, 'Q04A', 'isolatie'), options: [o('muren', 'Binnenzijde van buitenmuren'), o('binnenmuren', 'Binnenmuren'), o('vloer', 'Vloer'), o('plafond', 'Plafond'), o('andere', 'Andere'), xunk] }),
  keep('Q13', { showIf: (a) => house(a) && has(a, 'Q04', 'isolatie'), options: [o('dak', 'Dak'), o('zoldervloer', 'Zoldervloer'), o('gevel', 'Buitenmuren, langs buiten of in de spouw'), o('binnenzijde', 'Binnenzijde van buitenmuren'), o('binnenmuren', 'Binnenmuren'), o('vloer', 'Vloer'), o('kelder', 'Kelder of kelderplafond'), o('andere', 'Andere'), xunk] }),
  { id: 'QI08', step: 1, showIf: (a) => has(a, 'Q04', 'isolatie') || has(a, 'Q04A', 'isolatie'), text: 'Wanneer werden de isolatiewerken uitgevoerd?', options: RENOVATION_AGE.map(({ id, label }) => o(id, label)) },
  keep('Q10'),
  keep('Q05', { text: 'Hebt u documenten of foto\'s die tonen welke renovatiewerken zijn uitgevoerd?', options: [o('facturen', 'Ja, bijvoorbeeld facturen, aankoopbewijzen of foto\'s'), o('mondeling', 'Nee, enkel mondelinge informatie'), o('geen', 'Nee'), unk] }),
  keep('Q06', { options: [o('epc', 'EPC'), o('keuring', 'Elektrische keuring'), o('plannen', 'Bouwplannen'), o('stedenbouw', 'Stedenbouwkundig uittreksel'), o('asbest', 'Asbestattest'), o('onderhoud', 'Onderhoudsverslagen'), o('andere', 'Andere'), x('geen', 'Geen documenten'), xunk] }),
  keep('Q07', { options: [o('nee', 'Nee'), o('vocht', 'Ja, vocht'), o('dak', 'Ja, dak'), o('technieken', 'Ja, technieken'), o('tocht', 'Ja, tocht'), o('anders', 'Ja, iets anders'), unk] }),
  keep('Q07A', { options: [o('nee', 'Nee'), o('vocht', 'Ja, vocht binnen het appartement'), o('technieken', 'Ja, technieken binnen het appartement'), o('tocht', 'Ja, tocht binnen het appartement'), o('gemeenschappelijk', 'Ja, aan gemeenschappelijke delen, zoals dak of gevel'), o('anders', 'Ja, iets anders'), unk] }),
  keep('Q12'),

  // STAP 2 — Bouwkundige toestand
  keep('Q14', { options: [o('geen', 'Geen gekende problemen'), o('oud', 'Verouderd dak zonder gekende problemen'), o('slijtage', 'Zichtbare slijtage'), o('beschadigd', 'Beschadigde onderdelen'), o('lek', 'Actieve lekkage'), o('los', 'Mogelijk gevaarlijk losse dakonderdelen'), unk] }),
  keep('Q17'), keep('Q15'), keep('Q16'), keep('Q19'),
  keep('Z01', { options: [o('vast', 'Ja, bereikbaar via een vaste trap'), o('luik', 'Ja, bereikbaar via een luik of ladder'), o('moeilijk', 'Ja, maar niet of moeilijk bereikbaar'), o('nee', 'Nee'), unk] }),
  keep('DI01', { text: 'Is het dak geïsoleerd?', textFor: (a) => (has(a, 'Z01', 'nee') ? 'Is het dak (of het plafond onder het dak) geïsoleerd?' : undefined), options: [o('recent', 'Ja, recent'), o('gekend', 'Ja, met gekende isolatie (bv. dikte of materiaal)'), o('beperkt', 'Ja, maar beperkt of ouder'), o('gedeeltelijk', 'Gedeeltelijk geïsoleerd'), o('niet', 'Nee, niet geïsoleerd'), unk] }),
  keep('Q18', { multi: true, text: 'Wat ziet u aan de gevel?', help: 'Meerdere antwoorden mogelijk.', options: [x('geen', 'Geen gekende problemen'), o('verwering', 'Plaatselijke verwering of verkleuring'), o('voegen', 'Beschadigde of uitgevallen voegen'), o('afwerking', 'Loskomende afwerking, bepleistering of verf'), o('barsten', 'Barsten in de gevel'), o('vochtplekken', 'Vochtplekken of groene aanslag'), o('infiltratie', 'Water dat via de gevel of aansluitingen binnendringt'), xunk] }),
  keep('MI01', { text: 'Zijn de buitenmuren geïsoleerd?', help: undefined, options: [o('ja', 'Ja'), o('deels', 'Deels'), o('nee', 'Nee'), unk] }),
  { id: 'MI02', step: 2, multi: true, showIf: (a) => house(a) && has(a, 'MI01', 'ja', 'deels'), text: 'Welke muurisolatie is aanwezig?', help: 'Meerdere antwoorden mogelijk.', options: [o('strips', 'Isolatiepanelen met steenstrips'), o('onafgewerkt', 'Buitenisolatie die nog niet is afgewerkt'), o('buiten', 'Andere buitenisolatie, bijvoorbeeld met crepi of gevelbekleding'), o('spouw', 'Spouwmuurisolatie'), o('binnen', 'Isolatie aan de binnenzijde'), o('skelet', 'Isolatie in de constructie (houtskelet)'), xunk] },
  { id: 'MI03', step: 2, showIf: (a) => house(a) && has(a, 'MI01', 'onbekend'), text: 'Weet u hoe de buitenmuren zijn opgebouwd?', help: 'Een spouwmuur bestaat uit twee muren met een luchtlaag ertussen; een massieve muur uit één stuk.', options: [o('spouw', 'Spouwmuur'), o('massief', 'Massieve muur'), unk] },
  keep('G01', { options: [o('enkel', 'Enkel glas'), o('gemengd', 'Deels dubbel, deels enkel glas'), o('dubbel-oud', 'Dubbel glas, verouderd'), o('dubbel-recent', 'Dubbel glas, recent'), o('hr-dubbel', 'Dubbel hoogrendementsglas'), o('driedubbel', 'Driedubbel glas'), o('hr-drie', 'Driedubbel hoogrendementsglas'), o('hr-onbekend', 'Dubbel of driedubbel glas, onbekend of het hoogrendementsglas is'), unk] }),
  keep('Q20', { multi: true, text: 'Wat is de huidige staat van de ramen?', help: 'Meerdere antwoorden mogelijk.', options: [x('geen', 'Geen gekende problemen'), o('verouderd', 'Verouderd'), o('tocht', 'Tocht of ramen die slecht sluiten'), o('glas', 'Beschadigd glas'), o('schrijnwerk', 'Beschadigde kozijnen of profielen'), o('aansluiting', 'Geen isolatie rond de ramen, voor zover u weet (bv. geen PUR- of PIR-schuim)'), xunk] }),
  keep('Q22', { options: [o('nee', 'Nee'), o('beperkt', 'Ja, beperkt'), o('duidelijk', 'Ja, duidelijk'), unk] }),
  keep('Q21'),
  keep('VL01', { help: undefined, options: [o('recent', 'Recente vloeropbouw'), o('isolatiechape', 'Vloer met isolatiechape'), o('beton', 'Beton of chape, verdere opbouw onbekend'), o('grond', 'Vloer op volle grond'), o('hout', 'Houten vloerconstructie'), o('andere', 'Andere opbouw'), unk] }),
  keep('VL02', { showIf: (a) => house(a) && a.VL01 !== undefined }),
  keep('Q24', { multi: true, text: 'Zijn er problemen met vocht, condens, schimmel of waterinsijpeling?', help: 'Meerdere antwoorden mogelijk.', options: [x('geen', 'Geen gekende problemen'), o('condens', 'Condens, bijvoorbeeld op ramen of koude muren'), o('schimmel', 'Schimmel'), o('vochtplekken', 'Vochtplekken op muren, plafonds of vloeren'), o('insijpeling', 'Waterinsijpeling: water dat binnenkomt'), xunk] }),
  keep('Q25A', { options: [o('plafond', 'Plafonds'), o('buitenmuur', 'Buitenmuur van het appartement'), o('binnenmuur', 'Binnenmuren'), o('buurmuur', 'Muur die grenst aan een ander appartement'), o('ramen', 'Ramen'), o('badkamer', 'Badkamer'), o('meerdere', 'Meerdere ruimtes in het appartement'), o('gemkelder', 'Gemeenschappelijke kelder of berging'), o('anders', 'Andere plaats'), x('onbekend', 'Weet ik niet of niet duidelijk')] }),
  keep('Q25', {
    options: [],
    optionsFor: (a) => [o('zolder', 'Dak of zolder'), o('plafond', 'Plafonds'), o('buitenmuur', 'Buitenmuur'), o('binnenmuur', 'Binnenmuren'), ...(has(a, 'Q02', 'halfopen', 'gesloten') ? [o('buurmuur', 'Muur die grenst aan de buurwoning')] : []), o('ramen', 'Ramen'), o('badkamer', 'Badkamer'), o('kelder', 'Kelder'), o('meerdere', 'Meerdere ruimtes'), o('anders', 'Andere plaats'), x('onbekend', 'Weet ik niet of niet duidelijk')],
  }),
  { id: 'BM01', step: 2, showIf: (a) => has(a, 'Q25', 'buurmuur') || has(a, 'Q25A', 'buurmuur'), text: 'Is er bij de buren een vochtprobleem gekend aan die muur?', options: [o('ja', 'Ja'), o('nee', 'Nee, niet voor zover bekend'), unk] },
  keep('Q26', { text: 'Hoe vaak doet het probleem zich voor?', options: [o('eenmalig', 'Eenmalig'), o('afentoe', 'Af en toe'), o('regelmatig', 'Regelmatig'), o('voortdurend', '(Bijna) altijd'), unk] }),
  keep('Q29', { showIf: (a) => has(a, 'Q24', 'condens', 'schimmel') && shown('Q26')(a), options: [o('geen', 'Geen zichtbare schimmel, alleen condens'), o('plaatselijk', 'Op één plaats'), o('meerdere', 'Op verschillende plaatsen in dezelfde ruimte'), o('ruimtes', 'In meerdere ruimtes'), unk] }),
  keep('Q27', { multi: true, help: 'Meerdere antwoorden mogelijk.', options: [o('regen', 'Na regen'), o('koude', 'In koude periodes'), o('douchen', 'Na douchen of koken'), o('seizoen', 'Seizoensgebonden'), x('geenpatroon', 'Geen duidelijk patroon'), xunk] }),
  keep('M01', { help: 'Bijvoorbeeld druppels, natte plekken die groeien of water dat binnenloopt.', options: [o('nee', 'Nee, alleen vochtplekken'), o('vermoeden', 'Mogelijk, bij regen'), o('regen', 'Ja, bij regen'), o('zonderregen', 'Ja, ook wanneer het niet regent'), o('actief', 'Ja, er komt nu water binnen'), unk] }),
  keep('Q23', { options: [o('nee', 'Nee'), o('soms', 'Soms'), o('regelmatig', 'Regelmatig'), o('altijd', 'Altijd'), unk] }),
  keep('Q28', { options: [o('nee', 'Nee'), o('soms', 'Soms na regen'), o('seizoen', 'Seizoensgebonden of bij hoog grondwater'), o('regelmatig', 'Regelmatig'), o('actief', 'Er stroomt nu water binnen'), unk] }),
  keep('KV01'),
  // An observable fact, not a diagnosis: the visitor never has to judge whether a wall is load-bearing.
  { id: 'SI01', step: 2, text: 'Is er, voor zover u weet, een binnenmuur weggenomen of geopend, of een steunbalk geplaatst?', help: 'U hoeft niet te weten of de muur dragend is.', options: [o('nee', 'Nee, niet voor zover bekend'), o('begeleid', 'Ja, met begeleiding van een architect of ingenieur'), o('ja', 'Ja, begeleiding niet gekend'), unk] },
  keep('Q30', { text: 'Ziet u scheuren, barsten of verzakkingen?', options: [o('geen', 'Geen gekende problemen'), o('haar', 'Kleine barsten of scheurtjes die volgens u stabiel zijn'), o('groot', 'Grote of toenemende scheuren'), o('verzakking', 'Zichtbare verzakking of doorbuiging, bijvoorbeeld een doorhangende vloer of balk'), unk] }),
  keep('SC01', { text: 'Waar ziet u deze scheuren of verzakkingen?' }),
  keep('Q31'),
  keep('Q32', { text: 'Zijn vloeren opvallend verzakt of doorgebogen?' }),
  keep('Q33'),
  keep('AS01', { showIf: (a) => buyer(a) || pre2001OrUnknown(a), options: [o('attest_geen', 'Asbestattest beschikbaar, geen asbestmaterialen vermeld'), o('attest_toepassingen', 'Asbestattest beschikbaar, asbestmaterialen vermeld'), o('gekend', 'Asbestmaterialen gekend, zonder attest'), o('geen_attest', 'Geen attest en geen gekende asbestmaterialen'), unk] }),
  keep('AS02'),

  // STAP 3 — Energie en installaties (appartement: ook mede-eigendom)
  keep('Q34', { help: 'Het label staat op het EPC en in de vastgoedadvertentie.', options: [o('aplus', 'A+'), o('a', 'A'), o('b', 'B'), o('c', 'C'), o('d', 'D'), o('e', 'E'), o('f', 'F'), o('geenlabel', 'Ouder EPC zonder label (alleen een kengetal)'), o('geen', 'Geen EPC beschikbaar'), unk] }),
  // Optional year of the EPC (never a future year); the estimates and "unknown" stay available, so no precision is invented.
  keep('Q35', { text: 'Uit welk jaar dateert het EPC?', input: 'year', yearRange: () => [2000, currentYear()], help: 'Vul het jaar in als u het kent, of kies een schatting. U mag deze vraag overslaan.', showIf: (a) => has(a, 'Q34', 'aplus', 'a', 'b', 'c', 'd', 'e', 'f', 'geenlabel'), options: [o('lt5', 'Minder dan 5 jaar oud'), o('5-10', '5 tot 10 jaar oud'), o('ouder', 'Ouder dan 10 jaar'), unk] }),
  keep('Q37', { text: 'Ervaart u temperatuurproblemen of sterke temperatuurschommelingen?' }),
  keep('Q38', { multi: true, help: 'Meerdere antwoorden mogelijk.', options: [o('dak', 'Dakverdieping'), o('eerste', 'Eerste verdieping'), o('slaap', 'Slaapkamers'), o('badkamer', 'Badkamer'), o('gelijkvloers', 'Gelijkvloers'), o('leef', 'Leefruimte'), x('heel', 'Hele woning'), x('wisselend', 'Wisselend')] }),
  keep('H01', { help: 'Meerdere antwoorden mogelijk. Duid alles aan waarmee de woning verwarmd wordt.', options: HEATING }),
  keep('H01B', { showIf: (a) => selectedHeating(a).length >= 2, options: [], optionsFor: (a) => HEATING.filter((h) => selectedHeating(a).includes(h.id)) }),
  keep('H02'),
  keep('Q42', { options: [o('normaal', 'Werkt normaal'), o('ouder', 'Werkt, maar is verouderd'), o('vervanging', 'Vervanging werd aangeraden, bijvoorbeeld door een technicus'), o('storingen', 'Regelmatige storingen of onvoldoende warmte'), o('gas', 'Mogelijk onveilig: gaslucht of een CO-alarm'), unk] }),
  keep('Q43'),
  keep('Q44', {
    // Not skipped just because the installation is 0–5 years old.
    showIf: (a) => has(L(a), 'H01', 'gas', 'mazout', 'hout', 'andere', 'warmtepomp') && !has(a, 'Q42', 'gas'),
    helpFor: maintenanceHelp, source: (a) => (maintenanceHelp(a) ? HEATING_MAINTENANCE.source : undefined),
    options: [o('12m', 'In de afgelopen 12 maanden'), o('13-24', '13 tot 24 maanden geleden'), o('25-36', '25 tot 36 maanden geleden'), o('gt36', 'Meer dan 36 maanden geleden'), o('nooit', 'Nooit'), unk, o('nvt', 'Niet van toepassing')],
  }),
  keep('H03', { options: [o('radiatoren', 'Radiatoren'), o('convectoren', 'Convectoren'), o('vloerverwarming', 'Vloerverwarming'), o('wand', 'Wand- of plafondverwarming'), o('accumulatie', 'Accumulatietoestellen'), o('lucht', 'Luchtverwarming'), o('andere', 'Andere'), xunk] }),
  // Inspection report before the reported problems; the severity keeps the existing values (0/4/8), unknown adds no score.
  keep('Q40', { showIf: undefined, text: 'Is er een recent keuringsverslag van de elektrische installatie?', options: [o('conform', 'Ja, conform'), o('nietconform', 'Ja, niet conform'), o('resultaatonbekend', 'Ja, maar ik ken het resultaat niet'), o('nee', 'Nee'), unk] }),
  { id: 'Q40B', step: 3, showIf: (a) => has(a, 'Q40', 'nietconform'), text: 'Hoe ernstig zijn de opmerkingen in het keuringsverslag?', options: [o('beperkt', 'Beperkte opmerkingen'), o('inbreuken', 'Belangrijke inbreuken'), unk] },
  keep('Q41'),
  keep('V01', {
    help: undefined,
    options: [o('roosters', 'Alleen ventilatieroosters in ramen of muren'), o('A', 'Systeem A: verse lucht via roosters, afvoer via verticale kanalen, zonder ventilator'), o('B', 'Systeem B: een ventilator blaast verse lucht in, afvoer via kanalen'), o('C', 'Systeem C: verse lucht via roosters, een ventilator voert de lucht af'), o('Cplus', 'Systeem C+: zoals C, maar vraaggestuurd met sensoren'), o('D', 'Systeem D: ventilatoren voor aanvoer en afvoer, meestal met warmteterugwinning'), o('lokaal', 'Alleen een plaatselijke ventilator, bijvoorbeeld in de badkamer'), o('verluchten', 'Ik verlucht alleen door ramen of deuren te openen'), o('geen', 'Geen ventilatievoorzieningen'), o('andere', 'Ander systeem'), unk],
  }),
  keep('Q39', { text: 'Zijn er problemen met de werking van de ventilatie?', options: [o('normaal', 'Nee, geen gekende problemen'), o('defect', 'Ja, een gekend probleem of defect'), o('beperkt', 'De werking is beperkt of onduidelijk'), unk] }),
  keep('SL01', { options: [o('0-5', '0–5 jaar'), o('6-10', '6–10 jaar'), o('11-15', '11–15 jaar'), o('16-20', '16–20 jaar'), o('21-25', '21–25 jaar'), o('gt25', 'Meer dan 25 jaar'), o('gedeeltelijk', 'Deels vernieuwd'), o('origineel', 'Vermoedelijk origineel'), unk] }),
  keep('RI01', { showIf: sewerShown, text: 'Hoe wordt het afvalwater afgevoerd?', help: 'Een septische put is op zich geen probleem. Dit is geen beoordeling van de conformiteit.', options: [o('riolering', 'Rechtstreeks naar de openbare riolering'), o('septisch_riolering', 'Via een septische put naar de openbare riolering'), o('septisch_geen', 'Septische put, niet aangesloten op de riolering'), o('septisch_onbekend', 'Septische put, aansluiting onbekend'), o('iba', 'Individuele behandeling van afvalwater (IBA)'), o('opvangput', 'Gesloten opvangput'), o('gracht', 'Naar een gracht of waterloop'), o('andere', 'Andere'), unk] }),
  { id: 'RW01', step: 3, optional: true, showIf: sewerShown, text: 'Worden het regenwater en het afvalwater afzonderlijk afgevoerd?', options: [o('ja', 'Ja'), o('nee', 'Nee'), o('gedeeltelijk', 'Gedeeltelijk'), o('onbekend', 'Ik weet het niet')] },
  keep('Q45', { text: 'Zijn er problemen met het sanitair of de afvoer in de woning?', textFor: (a) => (isApartment(a) ? 'Zijn er problemen met het sanitair of de afvoer in het appartement?' : undefined) }),
  keep('AK01'), keep('AB01'), keep('AB02'),
  keep('A01'), keep('CD01'), keep('CL01'), keep('A02'), keep('A03'), keep('A06'), keep('A07'), keep('A04'), keep('A05'),

  // STAP 4 — Renovatieplannen
  keep('Q46A', { help: 'Meerdere antwoorden mogelijk. Over werken aan het gemeenschappelijke dak of de gevel beslist de VME.', options: planOptions(true), groups: planGroups(true) }),
  keep('Q46', { help: 'Meerdere antwoorden mogelijk.', options: planOptions(false), groups: planGroups(false) }),
  { id: 'AF01', step: 4, showIf: (a) => has(a, 'Q46', 'afbraak'), text: 'Welke afbraakwerken overweegt u?', options: [o('beperkt', 'Beperkte afbraak binnen de woning'), o('gedeeltelijk', 'Gedeeltelijke afbraak, bijvoorbeeld een aanbouw'), o('sloop', 'Volledige sloop en heropbouw'), unk] },
  keep('VL03', { text: 'Overweegt u vloerverwarming bij het plaatsen van een nieuwe vloer?' }),
  keep('Q47'), keep('Q48'),
  keep('Q49', {
    // Buyer: the decision about the purchase; owner: the start of the works; general interest: next steps.
    textFor: (a) => (buyer(a) ? 'Wanneer verwacht u te beslissen over de aankoop?' : has(a, 'Q01', 'eigenaar') ? 'Wanneer wilt u met de renovatiewerken starten?' : 'Wanneer verwacht u verdere stappen te zetten?'),
    options: [o('week', 'Deze week'), o('2w', 'Binnen twee weken'), o('2m', 'Binnen twee maanden'), o('1j', 'Binnen het jaar'), o('later', 'Later dan een jaar'), o('resultaat', 'Dat hangt af van het resultaat'), o('onbekend', 'Weet ik nog niet')] }),
  keep('Q50'),
];

export const Q237 = createQuestionnaire(QUESTIONS_237, (g, a) => followUpBudget(g, L(a)));
export const STEP_TITLES_237 = ['Uw woning', 'Bouwkundige toestand', 'Energie en installaties', 'Renovatieplannen'];
export const stepTitle237 = (step: number, a: Answers) => (step === 3 && isApartment(a) ? 'Energie, installaties en mede-eigendom' : STEP_TITLES_237[step - 1]);
export { SKIP };
