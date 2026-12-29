/**
 * V14.1 presentation context. X14_* keys travel in the same versioned answer
 * envelope, but never enter the frozen questionnaire, scoring or recommendation.
 * The server derives all labels; only enumerated codes and bounded numbers cross
 * the wire. The optional module is a no-op on original 2.3.7 submissions.
 */
import { SKIP, SAFETY_TEXT, privateSafetyFlags, collectiveSafetyFlags, type Answers } from '../../supabase/functions/_shared/quickscan/engine.ts';
import { Q237 } from '../../supabase/functions/_shared/quickscan/v237/questions237.ts';
import { isLength, isYear, currentYear } from '../../supabase/functions/_shared/quickscan/v237/resolver.ts';
import { epcDoc241, inspectionDoc241, asbestosDoc241 } from '../../supabase/functions/_shared/quickscan/v237/personal241.ts';
import type { QuickscanReport241 } from '../../supabase/functions/_shared/quickscan/v237/report241.ts';

type Options = Record<string, string>;
type Input = { notes?: Record<string, Record<string, string>>; scores?: Record<string, string>;
  m2?: { id: string; n: number }; [key: string]: unknown };
const values = (v: unknown): string[] => Array.isArray(v) ? v : typeof v === 'string' && v !== SKIP ? [v] : [];
const choices = (id: string, a: Answers): Options => Object.fromEntries(Q237.questionOptions(Q237.map[id], a).map(o => [o.id, o.label]));
const has = (v: unknown, ...codes: string[]) => values(v).some(k => codes.includes(k));
const order = {
  Q07: ['vocht', 'dak', 'technieken', 'tocht', 'anders'],
  Q07A: ['vocht', 'technieken', 'tocht', 'gemeenschappelijk', 'anders'],
  Q30: ['groot', 'verzakking', 'haar'],
};
const neg = ['onbekend','nee','geen'];
const m2Band = (id: string, n: number) => id === 'O01'
  ? n < 100 ? 'lt100' : n < 150 ? '100-149' : n < 200 ? '150-199' : n < 300 ? '200-299' : 'gte300'
  : n < 75 ? 'lt75' : n < 100 ? '75-99' : n < 150 ? '100-149' : 'gte150';

/** Single schema used for the browser serializer and server admission.
 * Rendering labels are resolved from the whitelists, never from request text.
 */
function collect(a: Answers, raw: Answers | null, x: Input = {}) {
  const extra: Answers = {};
  const details: { id: string; label: string; value: string }[] = [];
  let ok = true;
  const read = (key: string, v: unknown) => raw ? raw['X14_' + key] : v;
  const save = (key: string, v: string | string[], label: string, value: string) => {
    const id = 'X14_' + key;
    extra[id] = v;
    details.push({ id, label, value });
  };
  function field(key: string, v: unknown, label: string, opts: Options, many = false) {
    const data = read(key, v);
    if (data === undefined || !raw && (data === '' || data === SKIP || Array.isArray(data) && !data.length)) return [];
    if ((many ? !Array.isArray(data) : typeof data !== 'string')) { ok = false; return []; }
    const ids = values(data).map(id => {
      if (typeof id !== 'string') return '';
      return !raw && !Object.hasOwn(opts, id) ? Object.keys(opts).find(code => opts[code] === id) ?? '' : id;
    });
    if (!ids.length || ids.some(id => !Object.hasOwn(opts, id)) || new Set(ids).size !== ids.length ||
      ids.length > 1 && has(ids, ...neg)) { ok = false; return []; }
    save(key, many ? ids : ids[0], label, ids.map(id => opts[id]).join(', '));
    return ids;
  }
  const main = (id: string, title: string, opts: Options, multi = false) => field(id, x[id], title, { ...opts, onbekend: 'Weet ik niet' }, multi);
  const motive = field('motive', x.motive, 'Reden voor de Quickscan', {
    ...(a.Q01 === 'koper' ? { koop: 'Een woning kopen' } : {}),
    ...(a.Q01 === 'eigenaar' ? { verkoop: 'Een woning verkopen' } : {}),
    renovatie: 'Renoveren', probleem: 'Een probleem onderzoeken', energie: 'Energie besparen', inzicht: 'Inzicht in de woning'
  })[0];
  if (motive === 'verkoop') {
    for (const [id,label] of [['FL00','Overstromingsrapport aanwezig'],['FL01','P-score van het perceel'],['FL02','G-score van het gebouw']])
      if (a[id] === undefined) field(id, x.scores?.[id], label, choices(id, a));
  }
  if (a.Q06 === undefined) field('docs', x.docs, 'Beschikbare documenten', choices('Q06', a), true);
  if (a.Q14) main('roof','Dakvorm',{ hellend:'Hellend dak', plat:'Plat dak', combi:'Combinatie' });
  if (a.Q18) main('facade','Gevelafwerking',{ baksteen:'Baksteen', crepi:'Crepi of pleisterwerk', hout:'Hout', platen:'Gevelplaten', steen:'Natuursteen', mix:'Meerdere materialen' });
  if (a.G01) main('frame','Raamprofielen',{ hout:'Hout', pvc:'Pvc', alu:'Aluminium', staal:'Staal', mix:'Verschillende materialen' });
  if (has(a.Z01,'vast','luik','moeilijk')) {
    main('loft','Gebruik van de zolder',{ wonen:'Woon- of slaapruimte', berging:'Berging', leeg:'Ongebruikt' });
    if (has(a.DI01,'recent','gekend','beperkt','gedeeltelijk')) main('insulation','Plaats van de isolatie',{ dak:'Tegen het dak', vloer:'Op of in de zoldervloer', beide:'Op beide plaatsen' });
  }
  if (a.AS02) {
    const places: Options = { dak:'Dak', gevel:'Gevel', binnen:'Binnen in de woning' };
    if (a.Q02 !== 'appartement' && a.B01 !== 'nee') places.bijgebouw = 'Bijgebouw';
    const locations = !raw && Array.isArray(x.asbestos) ? x.asbestos.filter(k => k !== 'bijgebouw' || places.bijgebouw) : x.asbestos;
    field('asbestos', locations, 'Gemelde asbestmaterialen', { ...places, onbekend:'Locatie onbekend' }, true);
  }
  if (values(a.ST02).some(k => !neg.includes(k))) field('permit', x.permit, 'Vergunning', {
    aanwezig:'Vergunning aanwezig', aanvraag:'In aanvraag', onzeker:'Onzeker of ze nodig is', geen:'Geen vergunning bekend', open:'Nog niet nagegaan'
  });
  const areaId = a.Q02 === 'appartement' ? 'O02' : 'O01';
  if (a[areaId] && a[areaId] !== SKIP) {
    const area = read('m2', x.m2?.id === areaId ? String(x.m2.n) : undefined);
    if (area !== undefined) {
      if (typeof area !== 'string' || !/^[1-9]\d{0,3}$/.test(area) || m2Band(areaId, Number(area)) !== a[areaId]) ok = false;
      else save('m2', area, 'Bewoonbare oppervlakte', area + ' m²');
    }
  }

  for (const id of ['Q07','Q07A','Q30','Q25','Q25A','B03','A06','H01','Q04','Q04A']) {
    if (!a[id] || a[id] === SKIP) continue;
    const opts = choices(id,a);
    let selected = values(a[id]);
    if (Object.hasOwn(order,id)) {
      const priorities = order[id as keyof typeof order];
      const input = values(x[id]);
      const matches = input.length > 1 && priorities.find(k => input.includes(k)) === a[id];
      const all = field(id, matches ? input : undefined, id === 'Q30' ? 'Scheuren en verzakkingen' : 'Terugkerende problemen', opts, true);
      if (all.length) {
        if (all.length < 2 || priorities.find(k => all.includes(k)) !== a[id]) ok = false;
        selected = all;
      }
    }
    for (const code of selected) {
      if (neg.includes(code) || !Object.hasOwn(opts,code)) continue;
      const prefix = id + '_' + code;
      const notes = x.notes?.[prefix] ?? {};
      const label = opts[code];
      const note = (key: string, name: string, options: Options, shown = name) =>
        field(prefix + '_' + key, notes[name], label + ' · ' + shown, options);
      if (id === 'Q07' || id === 'Q07A') {
        note('freq', 'Opnieuw opgemerkt', { een:'Eén keer', soms:'Af en toe', vaak:'Regelmatig', altijd:'Voortdurend', onbekend:'Onbekend' });
        note('check', 'Al nagekeken', { ja:'Ja', nee:'Nee', deels:'Deels', onbekend:'Onbekend' });
      } else if (id === 'Q30') {
        note('loc', 'Locatie', { gevel:'Gevel', binnen:'Binnenmuur', vloer:'Vloer', plafond:'Plafond', gemeenschappelijk:'Gemeenschappelijk deel', ander:'Andere' });
        note('change', 'Evolutie', { stabiel:'Stabiel', groei:'Toegenomen', onbekend:'Nog niet duidelijk' });
      } else if (id === 'Q25' || id === 'Q25A') {
        if (['heel','meerdere','wisselend'].includes(code)) continue;
        const symptoms: Options = { combinatie:'Combinatie' };
        for (const k of values(a.Q24)) symptoms[k] = Q237.label('Q24', k, a);
        // A symptom removed by editing Q24 must not reappear via a remembered location.
        if (raw || Object.values(symptoms).includes(notes.Verschijnsel) || Object.hasOwn(symptoms,notes.Verschijnsel))
          note('symptom', 'Verschijnsel', symptoms);
        note('when', 'Wanneer', { regen:'Bij regen', koude:'Bij koude', douchen:'Na koken of douchen', geenpatroon:'Zonder vast patroon' });
        note('freq', 'Hoe vaak', { eenmalig:'Eenmalig', afentoe:'Soms', regelmatig:'Regelmatig', voortdurend:'Doorlopend' });
        note('repair', 'Herstelling', { ja:'Eerder hersteld', nee:'Geen herstelling', onbekend:'Onbekend' });
      } else if (id === 'B03') {
        for (const [key, name] of [['year','Jaar'],['length','Lengte (m)'],['width','Breedte (m)']]) {
          const k = prefix + '_' + key;
          const val = read(k, notes[name] || undefined);
          if (val === undefined) continue;
          if (typeof val !== 'string' || !(key === 'year' ? isYear(val) && +val >= 1500 && +val <= currentYear() : isLength(val))) ok = false;
          else save(k, val, label + ' · ' + name, val.replace('.',','));
        }
        if (selected.length > 1) {
          note('material', 'Materiaal', { steen:'Metselwerk of beton', hout:'Hout', golf:'Golfplaten', mix:'Gemengd', ander:'Ander', onbekend:'Onbekend' });
          note('asbestos', 'Asbest', { ja:'Ja, gekend', nee:'Niet gekend', onbekend:'Onbekend' });
        }
      } else if (id === 'A06' && selected.length > 1) note('progress', label, choices('A07',a), 'Stand van zaken');
      else if (id === 'H01' && a.Q44 && selected.length > 1 && code !== a.H01B) {
        note('age', 'Leeftijd', choices('H02',a));
        note('maintenance', 'Onderhoud', choices('Q44',a));
      } else if ((id === 'Q04' || id === 'Q04A') && ['afdichting','verwarming','sanitair'].includes(code))
        note('age', 'Vernieuwd · ' + label, choices('Q10',a), 'Vernieuwd');
    }
  }
  return { ok: ok && (!raw || Object.keys(extra).length === Object.keys(raw).length), extra, details };
}

/** For an answered questionnaire. Never transport the memo or hidden branches.
 * Keep raw core answers, including a possible acute flag, until server admission. */
export function serialize141(answers: Answers, x: Input = {}): Answers {
  const core = Object.fromEntries(Object.entries(answers).filter(([id]) => !id.startsWith('X14_')));
  const result = collect(Q237.activeAnswers(core), null, x);
  if (!result.ok) throw new Error('Controleer de aanvullende gegevens van de Quickscan.');
  return { ...core, ...result.extra };
}

/** Enrich a *new* report only. The core answer model and score stay unchanged. */
export function addContext141(report: QuickscanReport241, raw: Answers): boolean {
  if (!Object.keys(raw).length) return true;
  const a = report.v241.answers;
  const { ok, extra, details } = collect(a, raw);
  if (!ok) return false;
  Object.assign(report.v241, { extraAnswers: extra });
  report.v241.details.push(...details);
  for (const { id, label, value } of details) report.answerLabels[id] = { q: label, a: value };

  // With both large cracks and settlement, the scalar supplied to the scoring
  // engine is 'groot'. Use the same safety resolver for each remaining signal,
  // preserving private and collective origins without recomputing the score.
  for (const code of values(extra.X14_Q30)) {
    const view = { ...a, Q30: code };
    for (const collective of [false, true]) {
      const flags = collective ? collectiveSafetyFlags(view) : privateSafetyFlags(view);
      for (const id of flags) {
        if (id !== 'SAFE-03' && id !== 'SAFE-06') continue;
        if (report.safety.some(s => s.id === id && s.collective === collective)) continue;
        const { title, text } = SAFETY_TEXT[id];
        report.safety.push({ id, title: collective ? title + ' (gemeenschappelijke delen of installatie)' : title, text, collective });
      }
    }
  }

  // The actual document list must also be reflected in the checklist on owner
  // routes where the bank doesn't normally ask Q06.
  const cards = report.v233.documents;
  const docs = extra.X14_docs ?? a.Q06;
  const facts = { ...a, Q06: docs };
  const docTypes: Record<string,[string,string]> = {
    epc:['DOC-EPC','EPC en volledig EPC-verslag'], asbest:['DOC-ASBEST','Asbestattest'],
    keuring:['DOC-KEURING','Keuringsverslag elektrische installatie'], plannen:['DOC-PLANNEN','Bouwplannen'],
    onderhoud:['DOC-ONDERHOUD','Onderhoudsverslagen'], stedenbouw:['DOC-STEDENBOUW','Stedenbouwkundig uittreksel']
  };
  for (const code of values(docs)) {
    if (!Object.hasOwn(docTypes, code)) continue;
    const [id, label] = docTypes[code];
    const existing = cards.find(c => c.id === id);
    const f = code === 'epc' ? epcDoc241(facts) : code === 'keuring' ? inspectionDoc241(facts) : code === 'asbest' ? asbestosDoc241(facts) : null;
    const status = f?.status ?? 'beschikbaar';
    const item = { id, label: existing?.label ?? label, status, statusLabel: { beschikbaar:'Beschikbaar', verifieren:'Nog te verifiëren', onbekend:'Onbekend', 'niet-beschikbaar':'Niet beschikbaar' }[status],
      content: f?.content ?? null, contentLabel: f?.contentLabel ?? null, note: f?.note ?? existing?.note ?? 'Door u als beschikbaar aangeduid.' };
    if (existing) Object.assign(existing, item); else cards.push(item);
  }
  const flood = extra.X14_FL00 ?? a.FL00;
  if (flood && flood !== SKIP) {
    const id = 'DOC-OVERSTROMING';
    const status = flood === 'ja' ? 'beschikbaar' as const : flood === 'nee' ? 'niet-beschikbaar' as const : 'onbekend' as const;
    const item = { id, label:'Overstromingsrapport', status, statusLabel: { beschikbaar:'Beschikbaar', 'niet-beschikbaar':'Niet beschikbaar', onbekend:'Onbekend' }[status],
      content:null, contentLabel:null, note:'De P-score hoort bij het perceel. De G-score hoort bij het gebouw.' };
    const existing = cards.find(c => c.id === id);
    if (existing) Object.assign(existing, item); else cards.push(item);
  }
  return true;
}
