/**
 * Prose-only corrections for report 2.4.1, applied to the composed 2.4.0 texts before they are stored.
 * Decisions (scores, category, safety ids, product, reason code, price, links) are never touched: only visible
 * sentences change, so web and PDF read the same corrected snapshot. Older report versions do not use this file.
 */
import { safetyFlags, type Answers } from '../engine.ts';
import { HEAT } from '../knowledge/library240.ts';
import { maintenance235 } from './rules235.ts';

type Rule = [RegExp, string];
const lit = (text: string): RegExp => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
/** Keys that hold identifiers, links or the stored answers; never rewritten. */
const SKIP_KEYS = new Set(['id', 'icon', 'url', 'href', 'ctaPath', 'answers', 'answerLabels', 'reasonCode', 'productId', 'reportVersion', 'questionVersion', 'ruleVersion']);

function rules(a: Answers, legacy: Answers): Rule[] {
  const out: Rule[] = [
    // A repair is done by a skilled electrician; "erkend" belongs to the inspection body.
    [/\berkend(e?) elektricien/g, 'vakbekwaam$1 elektricien'],
    [/\b(De|de) buitenmuren is\b/g, '$1 buitenmuren zijn'],
  ];
  if (legacy.Q45 === 'actief') out.push(
    [lit('U vermeldt terugkerende problemen met sanitair of afvoer. Een verdere beoordeling kan nuttig zijn, zeker wanneer ook andere renovatiewerken gepland zijn.'), 'U meldt een actieve lekkage aan het sanitair of de afvoer. Laat ze zo snel mogelijk herstellen om gevolgschade aan vloeren, plafonds en muren te beperken.'],
    [lit('U vermeldt terugkerende problemen met sanitair of afvoer.'), 'U meldt een actieve lekkage aan het sanitair of de afvoer.'],
    [lit('de problemen met sanitair of afvoer'), 'de actieve lekkage aan sanitair of afvoer'],
    [lit('Laat sanitair en afvoer beoordelen'), 'Laat de lekkage aan sanitair of afvoer herstellen'],
  );
  if (a.M01 === 'actief') out.push(
    [lit('U merkt vochtsporen of binnenkomend water op tijdens of na regen.'), 'U meldt dat er nu water binnenkomt.'],
    [lit('Vochtsporen of binnenkomend water tijdens of na regen.'), 'Er komt volgens u nu water binnen.'],
  );
  if (a.M01 === 'zonderregen') {
    // Water that also comes in without rain keeps its safety priority, but is not proof that it is running right now.
    out.push(
      [lit('U merkt vochtsporen of binnenkomend water op tijdens of na regen.'), 'U meldt dat er water binnenkomt, ook wanneer het niet regent.'],
      [lit('Vochtsporen of binnenkomend water tijdens of na regen.'), 'Binnenkomend water, ook wanneer het niet regent.'],
      [lit('Er komt actief water binnen.'), 'Er komt volgens u water binnen, ook wanneer het niet regent. Dat bewijst niet dat er op dit moment water binnenloopt, maar de herkomst moet wel tijdig onderzocht worden.'],
    );
    // Only when no other answer reports water that is coming in now.
    if (!safetyFlags({ ...legacy, M01: 'regen' }).includes('SAFE-04')) out.push(
      [/^Actieve waterinfiltratie$/g, 'Waterinfiltratie, ook zonder regen'],
      [lit('Laat actieve waterinfiltratie tijdig controleren'), 'Laat de waterinfiltratie tijdig controleren'],
    );
  }
  // Places 2.3.6 did not know were projected on "another place": the report names what the visitor chose.
  const placeQ = a.Q25A !== undefined ? 'Q25A' : 'Q25';
  const chosen = Array.isArray(a[placeQ]) ? (a[placeQ] as string[]) : [];
  const named = [chosen.includes('plafond') && 'aan de plafonds', chosen.includes('binnenmuur') && 'aan de binnenmuren', chosen.includes('buurmuur') && (placeQ === 'Q25A' ? 'aan de muur naast een ander appartement' : 'aan de muur naast de buurwoning')].filter(Boolean) as string[];
  if (named.length && !chosen.includes('anders')) out.push([lit('op een andere plaats'), named.length === 1 ? named[0] : `${named.slice(0, -1).join(', ')} en ${named[named.length - 1]}`]);
  out.push([/^Scheuren en vervormingen$/g, 'Scheuren en verzakkingen']);
  // The system the visitor chose is named as such; nothing is assumed about filters and no diagnosis is put in their mouth.
  const system = typeof a.V01 === 'string' && ['A', 'B', 'C', 'Cplus', 'D'].includes(a.V01) ? `het ventilatiesysteem (systeem ${a.V01 === 'Cplus' ? 'C+' : a.V01})` : null;
  if (system) out.push(
    [/De (?:mechanische|natuurlijke) ventilatie werkt volgens u zonder problemen\./g, `U meldt geen gekende problemen met de werking van ${system}.`],
    [/Regelmatig onderhoud, zoals het reinigen van ventielen(?: en filters)?, helpt om dat zo te houden\./g, 'Regelmatig onderhoud volgens de voorschriften van de fabrikant helpt om dat zo te houden.'],
    [/De (?:mechanische|natuurlijke) ventilatie is volgens u defect of duidelijk onvoldoende\./g, `U meldt een gekend probleem of defect aan ${system}.`],
    [lit(', de filters en de onderhoudstoestand'), ' en de onderhoudstoestand'],
    [/\bhet (?:mechanische|natuurlijke) systeem\b/g, system],
    [/\bDe (?:mechanische|natuurlijke) ventilatie\b/g, `H${system.slice(1)}`],
    [/\bde (?:mechanische|natuurlijke) ventilatie\b/g, system],
  );
  // Inspection report: the old model kept it only next to reported problems and knew no "report without known result".
  const severity = a.Q40B === 'inbreuken' ? ', met belangrijke inbreuken' : a.Q40B === 'beperkt' ? ', met beperkte opmerkingen' : '';
  // The visitor's own observation and the findings of the report are kept apart; DIMAC did not read the report.
  if (a.Q40 === 'conform') out.push([lit('en er is een gunstig keuringsverslag'), 'en u meldt een recent, conform keuringsverslag']);
  if (a.Q40 === 'nietconform') {
    if (legacy.Q41 === 'geen') out.push([/^Er zijn geen gekende problemen met de elektriciteit\./g, 'U meldt zelf geen problemen met de elektriciteit.']);
    out.push([lit('Het keuringsverslag vermeldt '), 'Het keuringsverslag vermeldt volgens u ']);
    if (!severity && legacy.Q41 === 'geen') out.push([/^U meldt zelf geen problemen met de elektriciteit\.(?=\s|$)/g, 'U meldt zelf geen problemen met de elektriciteit, maar het keuringsverslag is volgens u niet conform.']);
  }
  if (a.Q40 === 'resultaatonbekend') out.push([lit('Over het elektrische keuringsverslag ontbreken nog gegevens.'), 'Het resultaat van het elektrische keuringsverslag is nog niet nagelezen.']);
  if (a.Q40 === 'resultaatonbekend' || (a.Q40 === 'nietconform' && !severity)) {
    const what = a.Q40 === 'resultaatonbekend' ? 'het resultaat van het keuringsverslag van de elektrische installatie' : 'de ernst van de opmerkingen in het niet-conforme keuringsverslag van de elektrische installatie';
    out.push(
      [lit('of er een recent keuringsverslag van de elektrische installatie is'), what],
      [lit('Vraag het elektrische keuringsverslag op'), 'Lees het elektrische keuringsverslag na'],
      [/Een ontbrekend verslag bewijst geen defect, maar (?:het verslag )?geeft duidelijkheid over de installatie\./g, a.Q40 === 'resultaatonbekend' ? 'Er is volgens u een verslag, maar u kent het resultaat niet; de opmerkingen in het verslag geven duidelijkheid over de installatie.' : 'Het verslag is volgens u niet conform; de opmerkingen tonen wat hersteld moet worden.'],
      [lit('Vraag de elektrische documenten op.'), 'Lees het elektrische keuringsverslag na.'],
      [lit('de beschikbaarheid van een recent elektrisch keuringsverslag'), what],
      [lit('De beschikbaarheid van het elektrische keuringsverslag is niet gekend. Vraag dit na.'), a.Q40 === 'resultaatonbekend' ? 'Het resultaat van het elektrische keuringsverslag is niet gekend. Lees het verslag na.' : 'Het elektrische keuringsverslag is volgens u niet conform; de ernst van de opmerkingen is niet gekend. Lees het verslag na.'],
    );
  }
  // "Recent" or "known insulation" is the visitor's statement, not proven quality.
  if (a.DI01 === 'recent' || a.DI01 === 'gekend') out.push(
    [lit('recent of aantoonbaar degelijk geïsoleerd'), a.DI01 === 'recent' ? 'volgens u recent geïsoleerd' : 'volgens u geïsoleerd, met gekende isolatie'],
    [lit('Bewaar de attesten of facturen; ze tonen materiaal en dikte bij een latere verkoop of renovatie.'), 'Attesten of facturen kunnen materiaal en dikte aantonen bij een latere verkoop of renovatie.'],
  );
  // Maintenance (rules 2.3.5): the sentence names the period the visitor chose, not the coarser value of the old model.
  const m = maintenance235(a);
  const period = m && ({ '13-24': '13 tot 24 maanden geleden', '25-36': '25 tot 36 maanden geleden' } as Record<string, string>)[m.answer];
  if (m && period && m.model) out.push([lit(HEAT.maint[m.model]), `Het laatste gekende onderhoud van de verwarmingsinstallatie dateert van ${period}${m.basis === 'binnen-termijn' ? '.' : '; ga na welke onderhoudsfrequentie voor uw installatietype geldt.'}`]);
  if (m?.basis === 'nooit-achterstand') out.push([lit(HEAT.maint.gt3j), 'De verwarmingsinstallatie werd volgens u nog nooit onderhouden. Ga na welke onderhoudsfrequentie voor uw installatietype verplicht of aanbevolen is; achterstallig onderhoud kan verbruik en storingsgevoeligheid verhogen.']);
  return out;
}

export function prose241<T>(report: T, a: Answers, legacy: Answers): T {
  const rs = rules(a, legacy);
  const fix = (s: string) => rs.reduce((t, [re, to]) => t.replace(re, to), s);
  const walk = (v: unknown): unknown => (typeof v === 'string' ? fix(v)
    : Array.isArray(v) ? v.map(walk)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, SKIP_KEYS.has(k) ? x : walk(x)]))
    : v);
  return walk(report) as T;
}
