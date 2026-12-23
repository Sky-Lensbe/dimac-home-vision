/**
 * Report 2.4.1 context layer: does justice to every 2.3.7 answer that the frozen 2.3.6 model cannot express.
 * Report-only and neutral: it never changes scores, categories, safety ids, products, reason codes, prices or links.
 * Each active answer is either read by the frozen composition, written in a topic below, or listed under "details",
 * so no answer disappears silently (see coverage237 and its test).
 */
import { SKIP, contextNotices, isApartment, type Answers } from '../engine.ts';
import { Q237 } from './questions237.ts';
import { formatLength, isLength, isYear } from './resolver.ts';
import { COLLAPSED, DETAIL_OPTIONS, NEW_ONLY_237 } from './normalize237.ts';
import { FLOOD_REPORT, HEATING_MAINTENANCE } from './legal237.ts';
import { plannedWorks241 } from './personal241.ts';
import { maintenance235 } from './rules235.ts';

export interface Topic241 { id: string; title: string; icon: string; text: string; source?: { label: string; url: string } }
export interface Context241 { version: 'v241'; questionVersion: string; answers: Answers; topics: Topic241[]; details: { id: string; label: string; value: string }[] }

const list = (a: Answers, q: string): string[] => { const v = a[q]; return v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]; };
const has = (a: Answers, q: string, ...ids: string[]) => list(a, q).some((y) => ids.includes(y));
const lab = (a: Answers, q: string) => Q237.label(q, a[q], a);
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const joinNl = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} en ${xs[xs.length - 1]}`);
const labels = (a: Answers, q: string) => { const opts = Q237.questionOptions(Q237.map[q], a); return list(a, q).map((id) => opts.find((op) => op.id === id)?.label ?? id); };

const ON_SITE = 'Afmetingen, materialen en toestand van bijgebouwen worden pas bij een bezoek ter plaatse bevestigd.';
const NO_PERMIT_OPINION = 'De Quickscan oordeelt niet over vergunningen en doet geen uitspraak over wat eventueel aangepast moet worden.';

/** Topics with the question ids they account for. */
function topics(a: Answers, legacy: Answers): { topic: Topic241; covers: string[] }[] {
  const out: { topic: Topic241; covers: string[] }[] = [];
  const add = (covers: string[], id: string, title: string, icon: string, parts: (string | false | null | undefined)[], source?: Topic241['source']) => out.push({ covers, topic: { id, title, icon, text: parts.filter(Boolean).join(' '), ...(source ? { source } : {}) } });
  const apt = isApartment(a);

  if (has(a, 'B01', 'ja')) {
    const kinds = labels(a, 'B03').map(low), mats = labels(a, 'B05').filter((m) => m !== 'Weet ik niet').map(low);
    const year = typeof a.B08 === 'string' && /^\d{4}$/.test(a.B08) ? a.B08 : null;
    const dims = [isLength(a.B09) && `${formatLength(a.B09)} lang of diep`, isLength(a.B10) && `${formatLength(a.B10)} breed`].filter(Boolean) as string[];
    add(['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08', 'B09', 'B10'], 'CTX-BIJGEBOUW', 'Bijgebouwen', 'house', [
      kinds.length ? `U meldt bijgebouwen op het perceel: ${joinNl(kinds)}.` : 'U meldt bijgebouwen op het perceel.',
      has(a, 'B04', 'vroeger', 'gelijktijdig', 'later', 'verschillend') && `Bouwperiode ten opzichte van de woning: ${low(lab(a, 'B04'))}.`,
      year && `Het bijgebouw waarover het gaat, dateert volgens u van ongeveer ${year}.`,
      dims.length > 0 && `Opgegeven afmetingen van dat bijgebouw: ongeveer ${joinNl(dims)}.`,
      has(a, 'B07', 'lt10', '10-24', '25-49', 'gte50') && `Geschatte oppervlakte samen: ${low(lab(a, 'B07'))}.`,
      mats.length > 0 && `Materialen: ${joinNl(mats)}.`,
      has(a, 'B05', 'golfplaten') && !has(a, 'B06', 'ja') && 'Oudere golfplaten kunnen asbest bevatten; dat is niet aan de buitenkant te zien en wordt hier niet verondersteld.',
      has(a, 'B06', 'ja') && 'U meldt gekend asbest in een bijgebouw. Raadpleeg het asbestattest en schakel vóór werken of afbraak een bevoegde deskundige in.',
      has(a, 'B02', 'uitbreiden', 'beide') && 'Overweegt u een uitbreiding of verbouwing, ga dan vooraf bij de gemeente na wat vergund is en wat mogelijk is.',
      has(a, 'B02', 'nee') ? 'U wenst de bijgebouwen niet te laten meebeoordelen.' : ON_SITE,
    ]);
  }
  const stedenbouw = labels(a, 'ST02').filter((l) => l !== 'Weet ik niet').map(low);
  if (has(a, 'ST01', 'ja', 'twijfel', 'nietnagegaan')) add(['ST01', 'ST02'], 'CTX-STEDENBOUW', 'Stedenbouwkundige toestand', 'doc', [
    has(a, 'ST01', 'ja') ? 'U vermoedt stedenbouwkundige onregelmatigheden aan het pand.' : has(a, 'ST01', 'twijfel') ? 'U twijfelt of het pand stedenbouwkundig in orde is.' : 'U hebt er geen weet van of bent niet nagegaan of het pand stedenbouwkundig in orde is. Dat wijst op zich niet op een probleem.',
    stedenbouw.length > 0 && `Het gaat volgens u om: ${joinNl(stedenbouw)}.`,
    'Vergelijk de vergunningen en het stedenbouwkundig uittreksel met de werkelijke toestand en vraag bij twijfel inlichtingen bij de gemeente. Bij een bezoek ter plaatse kan de bestaande toestand naast de documenten gelegd worden.',
    NO_PERMIT_OPINION,
  ]);
  if (a.FL00 !== undefined || has(a, 'FL01', 'a', 'b', 'c', 'd') || has(a, 'FL02', 'a', 'b', 'c', 'd')) {
    const scores = [has(a, 'FL01', 'a', 'b', 'c', 'd') && `P-score van het perceel: ${lab(a, 'FL01')}`, has(a, 'FL02', 'a', 'b', 'c', 'd') && `G-score van het gebouw: ${lab(a, 'FL02')}`].filter(Boolean) as string[];
    const missing = has(a, 'FL00', 'nee', 'onbekend');
    add(['FL00', 'FL01', 'FL02'], 'CTX-OVERSTROMING', 'Overstromingsgevoeligheid', 'drop', [
      has(a, 'FL00', 'ja') ? 'U beschikt over het overstromingsrapport.' : missing ? 'U beschikt nog niet over het overstromingsrapport. Vraag het op bij de verkoper of makelaar, of raadpleeg het zelf via Waterinfo.' : '',
      scores.length ? `${joinNl(scores)}. De scores lopen van A tot D en worden afzonderlijk gegeven voor het perceel en het gebouw.` : 'De P-score van het perceel en de G-score van het gebouw zijn nog niet gekend.',
      'Deze gegevens wijzigen de renovatiebarometer niet.',
    ], missing || !scores.length ? FLOOD_REPORT.source : undefined);
  }
  if (has(a, 'SI01', 'begeleid', 'ja')) add(['SI01'], 'CTX-DRAAGSTRUCTUUR', 'Weggenomen of geopende muur, of geplaatste steunbalk', 'crack', [
    has(a, 'SI01', 'begeleid') ? 'U meldt dat een binnenmuur werd weggenomen of geopend, of dat een steunbalk werd geplaatst, met begeleiding van een architect of ingenieur.' : 'U meldt dat een binnenmuur werd weggenomen of geopend, of dat een steunbalk werd geplaatst; of dat begeleid werd door een architect of ingenieur is niet gekend.',
    'Of de muur dragend is, volgt niet uit uw antwoord, en de Quickscan kan de draagkracht niet beoordelen. Hebt u zorgen, of ziet u scheuren of doorbuiging in de buurt van de ingreep, raadpleeg dan een architect of stabiliteitsingenieur.',
  ]);
  if (has(a, 'Q25', 'buurmuur') || has(a, 'Q25A', 'buurmuur')) add(['BM01'], 'CTX-BUURMUUR', apt ? 'Vocht aan de muur naast een ander appartement' : 'Vocht aan de muur naast de buurwoning', 'drop', [
    apt ? 'U meldt vocht aan de muur die grenst aan een ander appartement.' : 'U meldt vocht aan de muur die grenst aan de buurwoning.',
    has(a, 'BM01', 'ja') ? 'Volgens u is aan de andere zijde van die muur ook een vochtprobleem gekend.' : has(a, 'BM01', 'nee') ? 'Aan de andere zijde van die muur is volgens u geen vochtprobleem gekend.' : 'Of er aan de andere zijde van die muur ook een vochtprobleem is, weet u niet.',
    'Dit rapport beschrijft alleen de plaats en wijst geen oorzaak aan; de herkomst kan enkel ter plaatse onderzocht worden.',
    apt && 'Of deze muur privatief of gemeenschappelijk is, hangt af van de basisakte.',
  ]);
  if (has(a, 'Q24', 'insijpeling') || has(a, 'M01', 'zonderregen', 'actief')) add([], 'CTX-INSIJPELING', 'Waterinsijpeling', 'drop', [
    has(a, 'M01', 'actief') ? 'U meldt dat er nu water binnenkomt.' : has(a, 'M01', 'zonderregen') ? 'U meldt dat er water binnenkomt, ook wanneer het niet regent. Of er op dit moment water binnenloopt, volgt daar niet uit.' : 'U meldt waterinsijpeling.',
    'Dat is een concreet signaal dat tijdig onderzocht moet worden. Beperk waar mogelijk verdere schade en laat de herkomst ter plaatse bepalen.',
  ]);
  // Asbestos answers of an owner of a 1991–2000 building were not asked in 2.3.6: the existing wording is reused.
  if (a.AS01 !== undefined && a.AS01 !== SKIP && legacy.AS01 === undefined) {
    const n = contextNotices({ AS01: a.AS01, ...(a.AS02 !== undefined ? { AS02: a.AS02 } : {}) })[0];
    if (n) add(['AS01', 'AS02'], 'CTX-ASBEST', n.title, 'shield', [n.text]);
  }
  if (a.Q40 !== undefined && legacy.Q40 === undefined) add(['Q40', 'Q40B'], 'CTX-KEURING', 'Keuringsverslag van de elektrische installatie', 'bolt', [
    has(a, 'Q40', 'conform') ? 'U beschikt over een recent, conform keuringsverslag.'
      : has(a, 'Q40', 'nietconform') ? `U beschikt over een keuringsverslag dat niet conform is${has(a, 'Q40B', 'inbreuken') ? ', met belangrijke inbreuken' : has(a, 'Q40B', 'beperkt') ? ', met beperkte opmerkingen' : '; de ernst van de opmerkingen is niet gekend'}. Laat de opmerkingen wegwerken door een vakbekwaam elektricien en laat de installatie daarna opnieuw keuren door een erkend controleorganisme.`
      : has(a, 'Q40', 'resultaatonbekend') ? 'Er is volgens u een keuringsverslag, maar u kent het resultaat niet. Lees het resultaat en de opmerkingen na of laat het verslag beoordelen.'
      : 'Er is geen recent keuringsverslag gekend. Dat betekent niet dat de installatie onveilig is.',
  ]);
  // Maintenance: the legal duty (central appliances), the manufacturer's recommendation (heat pump, stove) and the
  // verification advice are kept apart; nothing here says that a term is exceeded.
  const m = maintenance235(a);
  if (m && m.basis !== 'nvt') {
    const rules = Object.entries(HEATING_MAINTENANCE.central).filter(([id]) => has(a, 'H01', id)).map(([, rule]) => HEATING_MAINTENANCE[rule]);
    const heatPump = m.systems.some((y) => y === 'warmtepomp' || y === 'luchtlucht'), stove = m.systems.some((y) => ['hout', 'speksteen', 'pelletkachel'].includes(y));
    const central = has(a, 'H01', 'gas', 'mazout');
    const advice: Record<string, string | false> = {
      'nooit-jong': 'Dat de installatie nog niet onderhouden werd, bewijst bij een installatie van minder dan vijf jaar geen achterstand. Ga na wanneer ze in gebruik werd genomen en wanneer het eerste onderhoud nodig is.',
      'nooit-achterstand': `De installatie is volgens uw antwoorden ouder dan vijf jaar en werd nog niet onderhouden. Laat ze nakijken en onderhouden.${rules.length ? ` ${HEATING_MAINTENANCE.noVerdict}` : ''}`,
      achterstand: `Laat de installatie nakijken en onderhouden.${rules.length ? ` ${HEATING_MAINTENANCE.noVerdict}` : ''}`,
      onbekend: `${m.answer === 'nooit' ? 'Uit uw antwoorden blijkt niet hoe oud de betrokken installatie is, zodat niet duidelijk is of een onderhoud al nodig was.' : 'Wanneer het laatste onderhoud plaatsvond, is niet gekend. Dat is geen aanwijzing voor een gebrek.'} Vraag de onderhoudsattesten op.${central ? ` ${HEATING_MAINTENANCE.attest}` : ''}`,
      ouder: rules.length ? 'Vergelijk de datum van het laatste onderhoud met de termijn die voor uw toestel geldt.' : 'Vergelijk de datum van het laatste onderhoud met de voorschriften van de fabrikant.',
    };
    // A recent service of an appliance without a legal rule needs no separate block: the heating paragraph says it.
    if (rules.length || advice[m.basis]) add(['Q44'], 'CTX-ONDERHOUD', 'Onderhoud van de verwarming', 'flame', [
      `Laatste onderhoud volgens uw antwoord: ${low(lab(a, 'Q44'))}.`, ...rules, rules.length > 0 && HEATING_MAINTENANCE.scope,
      rules.length > 0 && 'Controleer op het typeplaatje of in de documentatie of uw toestel onder deze regel valt.',
      heatPump && HEATING_MAINTENANCE.heatPump, stove && HEATING_MAINTENANCE.separate,
      m.systems.length > 1 && 'Uw antwoord geldt voor de installatie als geheel; bij meerdere toestellen kan het onderhoud per toestel verschillen.',
      advice[m.basis] ?? false,
    ], rules.length ? HEATING_MAINTENANCE.source : stove ? HEATING_MAINTENANCE.separateSource : heatPump ? HEATING_MAINTENANCE.heatPumpSource : undefined);
  }
  // Floor: a recent build-up or an insulating screed is not proof of an insulated floor; only the explicit answer counts.
  if (has(a, 'VL01', 'recent', 'isolatiechape') && !has(a, 'VL02', 'ja', 'gedeeltelijk', 'nee')) add(['VL01'], 'CTX-VLOER', 'Vloer op het gelijkvloers', 'leaf', [
    has(a, 'VL01', 'recent') ? 'U meldt een recente vloeropbouw.' : 'U meldt een vloer met isolatiechape.',
    has(a, 'VL01', 'recent') ? 'Een recente vloeropbouw bewijst op zichzelf niet dat de vloer geïsoleerd is.' : 'Een isolatiechape bewijst op zichzelf niet dat de vloer volledig en voldoende geïsoleerd is.',
    has(a, 'VL02', 'nvt') ? '' : 'Of en hoe de vloer geïsoleerd is, blijft daarom te verifiëren, bijvoorbeeld in het EPC-verslag, de facturen of de technische fiches.',
  ]);
  if (has(a, 'V01', 'lokaal', 'verluchten', 'geen', 'andere', 'roosters', 'A', 'B', 'C', 'Cplus', 'D')) add(['V01'], 'CTX-VENTILATIE', 'Ventilatiesysteem', 'fan', [
    has(a, 'V01', 'verluchten') ? 'U verlucht alleen door ramen of deuren te openen.' : `U duidt aan: ${low(lab(a, 'V01'))}.`,
    has(a, 'V01', 'lokaal', 'verluchten', 'geen') && 'Ramen of deuren tijdelijk openzetten is verluchten. Het vervangt geen systeem dat permanent verse lucht aanvoert en vochtige lucht afvoert.',
  ]);
  if (a.RI01 !== undefined && a.RI01 !== SKIP || a.RW01 !== undefined && a.RW01 !== SKIP) add(['RI01', 'RW01'], 'CTX-AFVOER', 'Afvoer van afvalwater en regenwater', 'pipe', [
    a.RI01 !== undefined && a.RI01 !== SKIP && `Afvoer van afvalwater volgens u: ${low(lab(a, 'RI01'))}.`,
    has(a, 'RW01', 'ja') ? 'Regenwater en afvalwater worden afzonderlijk afgevoerd.' : has(a, 'RW01', 'nee') ? 'Regenwater en afvalwater worden niet afzonderlijk afgevoerd.' : has(a, 'RW01', 'gedeeltelijk') ? 'Regenwater en afvalwater worden gedeeltelijk afzonderlijk afgevoerd.' : has(a, 'RW01', 'onbekend') ? 'Of regenwater en afvalwater afzonderlijk worden afgevoerd, is niet gekend.' : '',
    'Dit is geen beoordeling van de conformiteit. Plant u sanitaire of buitenwerken, vraag dan bij de gemeente of de rioolbeheerder na welke verplichtingen gelden.',
  ]);
  const planQ = apt ? 'Q46A' : 'Q46';
  const plans = plannedWorks241(a);
  if (plans.ids.length) add([planQ, 'AF01'], 'CTX-PLANNEN', 'Uw renovatieplannen', 'plan', [
    // Many choices are grouped by theme so the block stays compact; every work is named once.
    plans.ids.length > 6 ? `U overweegt werken in verschillende domeinen. ${plans.groups.map((g) => `${g.title}: ${joinNl(g.labels)}.`).join(' ')}` : `U overweegt: ${joinNl(plans.labels)}.`,
    has(a, 'AF01', 'sloop') ? 'U overweegt een volledige sloop en heropbouw. Bespreek dat vroeg met een architect en de gemeente; de bestaande toestand weegt dan anders dan bij een renovatie.' : has(a, 'AF01', 'gedeeltelijk') ? 'U overweegt een gedeeltelijke afbraak, bijvoorbeeld van een aanbouw.' : has(a, 'AF01', 'beperkt') ? 'De afbraakwerken blijven volgens u beperkt tot de binnenzijde van de woning.' : '',
    'Een zinvolle volgorde voor deze werken vindt u in uw praktische actieplan.',
  ]);
  else if (has(a, planQ, 'nogtebepalen')) add([planQ], 'CTX-PLANNEN', 'Uw renovatieplannen', 'plan', ['Welke werken u wilt uitvoeren, ligt nog niet vast.']);
  return out;
}

const YEAR_DETAIL = (a: Answers) => (typeof a.BJ00 === 'string' && /^\d{4}$/.test(a.BJ00) ? a.BJ00 : null);

/** How each active 2.3.7 answer is accounted for. */
export function coverage237(a: Answers, legacy: Answers) {
  const tp = topics(a, legacy);
  const inTopic = new Set(tp.flatMap((t) => t.covers));
  const status: Record<string, 'model' | 'topic' | 'detail'> = {};
  for (const q of Object.keys(a)) {
    if (inTopic.has(q)) { status[q] = 'topic'; continue; }
    if (q === 'Q03' || q === 'BJ00') { status[q] = 'model'; continue; }               // cover facts (facts241)
    if (q === 'MI03' && legacy.MI01 !== undefined) { status[q] = 'model'; continue; }  // carried by MI01
    if (q === 'R00' && legacy.R01 !== undefined) { status[q] = 'model'; continue; }    // carried by R01 (profile241)
    if (q === 'Q35' && isYear(a.Q35)) { status[q] = 'detail'; continue; }              // the year itself is listed, the model only gets the estimate
    const detail = DETAIL_OPTIONS[q];
    const lossy = detail === '*' || (detail ? list(a, q).some((y) => detail.includes(y)) : false) || (COLLAPSED.includes(q) && list(a, q).length > 1);
    status[q] = !NEW_ONLY_237.includes(q) && legacy[q] !== undefined && !lossy ? 'model' : 'detail';
  }
  return { topics: tp.map((t) => t.topic), status };
}

export function context241(a: Answers, legacy: Answers): Context241 {
  const { topics: tps, status } = coverage237(a, legacy);
  const details = Q237.questions.filter((q) => status[q.id] === 'detail' && a[q.id] !== SKIP)
    .map((q) => ({ id: q.id, label: Q237.questionText(q, a), value: lab(a, q.id) }));
  return { version: 'v241', questionVersion: 'qs-questions-2.3.7', answers: a, topics: tps, details };
}

/** Cover facts with the 2.3.7 wording (exact year, new periods, separate A+ and A); display only. */
export function facts241(a: Answers, base: { label: string; value: string }[]) {
  const year = YEAR_DETAIL(a);
  return base.map((f) => {
    if (f.label === 'Bouwperiode') return year ? { label: 'Bouwjaar', value: year } : { label: f.label, value: lab(a, 'Q03') };
    if (f.label === 'EPC-label') return { label: f.label, value: `EPC ${lab(a, 'Q34')}${isYear(a.Q35) ? ` (${a.Q35})` : ''}` };
    if (f.label === 'Woningtype') return { label: f.label, value: has(a, 'Q02', 'ander') ? 'Ander type woning' : lab(a, 'Q02') };
    return f;
  });
}

const PROFILE_QUESTION: Record<string, (apt: boolean) => string> = {
  'Situatie': () => 'Q01', 'Woningtype': () => 'Q02', 'Geschatte bewoonbare oppervlakte': (apt) => (apt ? 'O02' : 'O01'), 'Laatste grondige renovatie': () => 'R01',
  'Gekende renovaties': () => 'Q04', 'Gekende renovaties binnen het appartement': () => 'Q04A', 'Kelder of kruipruimte': () => 'K01', 'Zolder': () => 'Z01',
  'Geplande werken': () => 'Q46', 'Geplande werken binnen het appartement': () => 'Q46A',
};
/** Stored profile with the wording the visitor saw in 2.3.7 (display only). */
export function profile241(a: Answers, base: { label: string; value: string }[]) {
  const year = YEAR_DETAIL(a), apt = isApartment(a);
  return base.map((p) => {
    if (p.label === 'Bouwperiode') return year ? { label: 'Bouwjaar', value: year } : { label: p.label, value: lab(a, 'Q03') };
    if (p.label === 'Laatste grondige renovatie' && a.R01 === undefined) return a.R00 === undefined ? p : { label: 'Renovatie sinds de bouw', value: lab(a, 'R00') };
    const q = PROFILE_QUESTION[p.label]?.(apt);
    return q && a[q] !== undefined ? { label: p.label, value: lab(a, q) } : p;
  });
}
