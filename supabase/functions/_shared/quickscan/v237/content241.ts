/**
 * Prose-only corrections for report 2.4.1, applied to the composed 2.4.0 texts before they are stored.
 * Decisions (scores, category, safety ids, product, reason code, price, links) are never touched: only visible
 * sentences change, so web and PDF read the same corrected snapshot. Older report versions do not use this file.
 */
import { safetyFlags, type Answers } from '../engine.ts';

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
  // "Recent" or "known insulation" is the visitor's statement, not proven quality.
  if (a.DI01 === 'recent' || a.DI01 === 'gekend') out.push(
    [lit('recent of aantoonbaar degelijk geïsoleerd'), a.DI01 === 'recent' ? 'volgens u recent geïsoleerd' : 'volgens u geïsoleerd, met gekende isolatie'],
    [lit('Bewaar de attesten of facturen; ze tonen materiaal en dikte bij een latere verkoop of renovatie.'), 'Attesten of facturen kunnen materiaal en dikte aantonen bij een latere verkoop of renovatie.'],
  );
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
