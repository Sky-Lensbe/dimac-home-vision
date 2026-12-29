import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';
import { BRAND } from '../supabase/functions/_shared/brand/assets.js';
import { QUESTIONS, SKIP, isComplete } from '../supabase/functions/_shared/quickscan/engine.ts';
import { composeReport239 } from '../supabase/functions/_shared/quickscan/report239.ts';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
import { AcuteSafetyError, resolveAcuteSafety, SAFETY_ERROR_CODE } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { PRODUCTS } from '../supabase/functions/_shared/quickscan/catalog.ts';
import { Q237, QUESTIONS_237, QUESTION_VERSION_237, YEAR_RANGES } from '../supabase/functions/_shared/quickscan/v237/questions237.ts';
import { toLegacy, upgradeFrom236, legacyBuildPeriod, legacyEpcAge, NEW_ONLY_237 } from '../supabase/functions/_shared/quickscan/v237/normalize237.ts';
import { applyRules235 } from '../supabase/functions/_shared/quickscan/v237/rules235.ts';
import { composeReport241, REPORT_VERSION_241 } from '../supabase/functions/_shared/quickscan/v237/report241.ts';
import { coverage237 } from '../supabase/functions/_shared/quickscan/v237/context237.ts';
import { prepareSubmission237, validateAnswers237, sameAnswers237, isSubmission237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';
import { currentYear, isLength } from '../supabase/functions/_shared/quickscan/v237/resolver.ts';
import { FLOOD_REPORT, HEATING_MAINTENANCE, LEGAL_237_VERIFIED_AT } from '../supabase/functions/_shared/quickscan/v237/legal237.ts';
import { renderSnapshotPdf as render241 } from '../supabase/functions/_shared/quickscan/pdf/render241.ts';
import { renderSnapshotPdf as render240 } from '../supabase/functions/_shared/quickscan/pdf/render240.ts';
import { validateQuickscan } from '../supabase/functions/quickscan-submit/validation.ts';
import { classifySubmission, responsesFor } from '../supabase/functions/quickscan-submit/responses.ts';
import { CONFLICT_ERROR, sameSubmission } from '../supabase/functions/_shared/quickscan/persist.ts';
import { presentProduct } from '../src/data/quickscanCopy.ts';
import { MESSAGE_LIMIT, OTHER_DOCUMENTS_LABEL, composeRequestMessage, offersOtherDocuments } from '../src/lib/requestMessage.ts';
import { validateContact } from '../supabase/functions/contact-submit/validation.ts';
import { transpileTypescript } from '../scripts/transpile-typescript.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const fx = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
const tc06 = JSON.parse(await readFile(new URL('./fixtures/quickscan-tc06.json', import.meta.url), 'utf8'));
const CASES = { TC01: fx.TC01.answers, TC02: fx.TC02.answers, TC03: fx.TC03.answers, TC04: fx.TC04.answers, TC06: tc06.answers };
const list = (v) => (v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]);
const decisions = (r) => JSON.stringify([r.scoreInternal, r.category.id, r.level, r.domainScores, r.coverage, r.safety.map((s) => [s.id, s.collective]), r.v23.recommendation.productId, r.v23.recommendation.reasonCode, r.v23.recommendation.price, r.v23.recommendation.ctaPath, r.drone, r.v23.findings.map((f) => f.id), r.v23.connections.map((c) => c.id), r.unknown.level]);
// The rule version is asserted separately: report 2.4.1 runs on qs-rules-2.3.5 (test version) since the final correction round.

// ---------- helpers ----------
/** Walks the 2.3.7 bank like a visitor; `choose` returns the answer for the next open question. */
function walk237(choose) {
  let a = {};
  for (let i = 0; i < 400; i++) {
    const active = Q237.activeAnswers(a);
    const q = Q237.visibleQuestions(active).find((item) => active[item.id] === undefined);
    if (!q) return active;
    const value = choose(q, Q237.questionOptions(q, active), active);
    a = { ...active, [q.id]: value };
    assert.notEqual(Q237.activeAnswers(a)[q.id], undefined, `antwoord geweigerd voor ${q.id}: ${JSON.stringify(value)}`);
  }
  throw new Error('vragenlijst eindigt niet');
}
const neutral = (q, opts) => (q.optional && !q.safety ? SKIP : (() => { const o = opts.find((x) => ['nee', 'geen', 'normaal'].includes(x.id)) ?? opts.find((x) => x.id === 'onbekend') ?? opts[opts.length - 1]; return q.multi ? [o.id] : o.id; })());
const PERIOD = { voor1945: ['voor1962', 'voor1945'], '1945-1969': ['voor1962', 'vanaf1945'], '1970-1990': ['1962-1978', 'vanaf1970'], vanaf2011: ['2001-2020', 'vanaf2011'], onbekend: ['onbekend', undefined] };
/** The 2.3.7 answers a visitor would give for the same situation as a 2.3.6 answer set (equivalent input). */
function equivalent237(legacy) {
  const period = legacy.Q03 === '1991-2010' ? (legacy.BJ01 === 'vanaf2001' ? ['2001-2020', 'voor2011'] : ['1979-2000', 'vanaf1991']) : PERIOD[legacy.Q03];
  return walk237((q, opts, a) => {
    if (q.id === 'Q03') return period[0];
    if (q.id === 'BJ00') return period[1];
    // 2.3.7 first asks whether the home was renovated at all.
    if (q.id === 'R00') return legacy.R01 === 'nooit' ? 'nee' : legacy.R01 === 'onbekend' ? 'onbekend' : 'grondig';
    if (q.id === 'MI03') return ['spouw', 'massief'].includes(legacy.MI01) ? legacy.MI01 : 'onbekend';
    if (q.id === 'Q40') return { conform: 'conform', beperkt: 'nietconform', inbreuken: 'nietconform', geen: 'nee', onbekend: 'onbekend' }[legacy.Q40] ?? 'nee';
    if (q.id === 'Q40B') return legacy.Q40;
    const target = legacy[q.id];
    if (target === undefined || NEW_ONLY_237.includes(q.id)) return neutral(q, opts);
    if (target === SKIP) return SKIP;
    const projects = (ids) => toLegacy({ ...a, [q.id]: q.multi ? ids : ids[0] })[q.id];
    const pick = (t) => (opts.find((o) => o.id === t && list(projects([o.id])).includes(t)) ?? opts.find((o) => list(projects([o.id])).includes(t)))?.id;
    const ids = list(target).map(pick);
    assert.ok(ids.every(Boolean), `geen gelijkwaardig 2.3.7-antwoord voor ${q.id}=${JSON.stringify(target)}`);
    return q.multi ? ids : ids[0];
  });
}
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
const ACUTE = { Q41: ['rook'], Q42: ['gas'], Q43: ['ja'] };
function randomWalk(seed, force = {}) {
  const r = rng(seed);
  return walk237((q, opts, active) => {
    if (force[q.id] !== undefined) return force[q.id];
    if (q.optional && !q.safety && r() < 0.15) return SKIP;
    const allowed = opts.filter((o) => !(ACUTE[q.id] ?? []).includes(o.id));
    if (q.input === 'decimal' && r() < 0.5) return ['6', '6,5', '3.25', '12,75'][Math.floor(r() * 4)];
    if (q.input === 'year' && r() < 0.5) { const [min, max] = q.yearRange ? q.yearRange(active) : [1900, 2020]; return String(Math.min(max, Math.max(min, 1900 + Math.floor(r() * 125)))); }
    if (!q.multi) return allowed[Math.floor(r() * allowed.length)].id;
    const first = allowed[Math.floor(r() * allowed.length)];
    if (first.exclusive) return [first.id];
    return [...new Set([first.id, ...allowed.filter((o) => !o.exclusive && r() < 0.3).map((o) => o.id)])];
  });
}

// ---------- isolation of the deployed server ----------
function importClosure(entry) {
  const seen = new Set();
  const visit = (file) => {
    if (seen.has(file) || !existsSync(file)) return;
    seen.add(file);
    for (const m of readFileSync(file, 'utf8').matchAll(/from\s+['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]/g)) visit(path.resolve(path.dirname(file), m[1] ?? m[2]));
  };
  visit(path.join(root, entry));
  return [...seen].map((f) => path.relative(root, f).split(path.sep).join('/'));
}
test('only Quickscan imports both approved question banks, report composers and PDF versions, and both server chains are pinned', async () => {
  const recorded = JSON.parse(await readFile(new URL('./fixtures/quickscan-active-chain-hashes.json', import.meta.url), 'utf8')).files;
  const quickscan = importClosure('supabase/functions/quickscan-submit/index.ts');
  const contact = importClosure('supabase/functions/contact-submit/index.ts');
  for (const required of ['engine.ts', 'report239.ts', 'pdf/render239.ts', 'v237/submit237.ts', 'v237/questions237.ts', 'v237/report241.ts', 'pdf/render241.ts']) {
    assert.ok(quickscan.includes('supabase/functions/_shared/quickscan/' + required), required);
  }
  for (const file of contact) assert.doesNotMatch(file, /v237|24[01]|content240|library240/);
  const chain = [...new Set([...quickscan, ...contact])].sort();
  assert.deepEqual(chain, Object.keys(recorded).sort(), 'the import chain of a deployed function changed: Lovable would deploy it');
  for (const file of chain) {
    assert.equal(createHash('sha256').update(readFileSync(path.join(root, file))).digest('hex'), recorded[file], `${file} changed: Lovable would deploy the function`);
  }
});

// ---------- question bank ----------
test('2.3.7 keeps every 2.3.6 question id except the build-year clarification it replaces, in four steps', () => {
  const ids = new Set(QUESTIONS_237.map((q) => q.id));
  assert.deepEqual(QUESTIONS.filter((q) => !ids.has(q.id)).map((q) => q.id), ['BJ01']);
  assert.deepEqual([...new Set(QUESTIONS_237.map((q) => q.step))], [1, 2, 3, 4]);
  for (const q of QUESTIONS) if (ids.has(q.id)) { const n = Q237.map[q.id]; assert.deepEqual([n.step, !!n.safety, !!n.optional, n.group], [q.step, !!q.safety, !!q.optional, q.group], q.id); }
  // The electrical inspection report is asked before the reported problems.
  const order = QUESTIONS_237.map((q) => q.id);
  assert.ok(order.indexOf('Q40') < order.indexOf('Q41'));
  assert.ok(order.indexOf('V01') < order.indexOf('Q46'), 'ventilation comes before the plans');
});
test('planned works: all 35 choices, grouped, with the two exclusive answers', () => {
  const q = Q237.map.Q46;
  assert.equal(q.options.length, 35);
  assert.deepEqual(q.options.filter((o) => o.exclusive).map((o) => o.id), ['geen', 'nogtebepalen']);
  assert.deepEqual(q.groups.flatMap((g) => g.ids).sort(), q.options.map((o) => o.id).sort(), 'every option sits in exactly one group');
  const apt = Q237.map.Q46A.options.map((o) => o.id);
  for (const common of ['dak', 'gevel', 'afbraak', 'ruwbouw', 'uitbreiding', 'tuin', 'terras', 'garage', 'riolering']) assert.equal(apt.includes(common), false, `${common} is not a private apartment work`);
});
test('EPC labels A+ to F only; an old EPC without label and "unknown" add no score', () => {
  const ids = Q237.map.Q34.options.map((o) => o.id);
  assert.deepEqual(ids, ['aplus', 'a', 'b', 'c', 'd', 'e', 'f', 'geenlabel', 'geen', 'onbekend']);
  for (const v of ['geenlabel', 'geen', 'onbekend']) assert.equal(toLegacy({ Q34: v }).Q34, 'onbekend');
  assert.equal(toLegacy({ Q34: 'a' }).Q34, 'aplus');
});
test('build year: the exact year or the clarification restores the old boundaries; no year is invented', () => {
  assert.deepEqual(Q237.map.Q03.options.map((o) => o.id), ['voor1962', '1962-1978', '1979-2000', '2001-2020', 'vanaf2021', 'onbekend']);
  const p = (Q03, BJ00) => legacyBuildPeriod({ Q03, ...(BJ00 ? { BJ00 } : {}) });
  assert.deepEqual(p('voor1962', '1930'), { Q03: 'voor1945' });
  assert.deepEqual(p('voor1962', '1950'), { Q03: '1945-1969' });
  assert.deepEqual(p('1962-1978', '1969'), { Q03: '1945-1969' });
  assert.deepEqual(p('1962-1978', 'vanaf1970'), { Q03: '1970-1990' });
  assert.deepEqual(p('1979-2000', '1990'), { Q03: '1970-1990' });
  assert.deepEqual(p('1979-2000', '1991'), { Q03: '1991-2010', BJ01: 'voor2001' });
  assert.deepEqual(p('1979-2000', 'onbekend'), { Q03: '1991-2010', BJ01: 'voor2001' }, 'before 2001 is certain for the whole group');
  assert.deepEqual(p('2001-2020', '2010'), { Q03: '1991-2010', BJ01: 'vanaf2001' });
  assert.deepEqual(p('2001-2020', '2011'), { Q03: 'vanaf2011' });
  assert.deepEqual(p('vanaf2021'), { Q03: 'vanaf2011' });
  // A year outside the chosen period is refused, so the two answers can never contradict each other.
  assert.equal(Q237.activeAnswers({ Q01: 'eigenaar', Q02: 'open', Q03: '1979-2000', BJ00: '1975' }).BJ00, undefined);
  assert.equal(Q237.activeAnswers({ Q01: 'eigenaar', Q02: 'open', Q03: '1979-2000', BJ00: '1995' }).BJ00, '1995');
  assert.deepEqual(YEAR_RANGES['1979-2000'], [1979, 2000]);
});
test('asbestos stays reachable for an owner of a 1991–2000 building and is written in the report', () => {
  const a = walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'open', Q03: '1979-2000', BJ00: '1996', AS01: 'gekend', AS02: 'werken' }[q.id] ?? neutral(q, opts)));
  assert.equal(a.AS01, 'gekend');
  const r = composeReport241(a);
  // 2.4.1 correction (A1): the answer now reaches the model itself instead of a separate context block.
  assert.equal(r.answers.AS01, 'gekend');
  assert.match(prose(r), /asbesthoudende toepassingen/);
  assert.equal(r.v233.documents.find((d) => d.id === 'DOC-ASBEST').contentLabel, 'Asbestmaterialen gekend volgens uw antwoord');
  const later = walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'open', Q03: '2001-2020', BJ00: 'voor2011' }[q.id] ?? neutral(q, opts)));
  assert.equal(later.AS01, undefined, 'not asked for an owner of a building from 2001 on');
});
test('heating maintenance: asked for a 0–5 year old boiler; the legal help is conditional and never applied to stoves', () => {
  const pick = (extra) => walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'open', H02: '0-5', ...extra }[q.id] ?? neutral(q, opts)));
  assert.notEqual(pick({ H01: ['gas'] }).Q44, undefined);
  const help = (H01) => Q237.questionHelp(Q237.map.Q44, { H01 }) ?? '';
  assert.match(help(['gas']), /gas vanaf 20 kW.*om de twee jaar/);
  assert.match(help(['mazout']), /vanaf 20 kW.*jaarlijks/);
  assert.match(help(['gas']), /niet voor afzonderlijke kachels/);
  assert.equal(help(['hout']), '', 'a wood stove gets no legal claim');
  assert.equal(help(['speksteen']), '');
  assert.equal(/verzeker/i.test(JSON.stringify(HEATING_MAINTENANCE)), false, 'no insurance claim');
  assert.match(HEATING_MAINTENANCE.source.url, /^https:\/\/www\.vlaanderen\.be\/verplicht-onderhoud-van-uw-cv-installatie-centrale-verwarming$/);
  assert.match(LEGAL_237_VERIFIED_AT, /^\d{4}-\d{2}-\d{2}$/);
});
test('ventilation: the follow-up stays skipped only for an unknown system', () => {
  const vis = (V01) => Q237.visibleQuestions({ Q01: 'eigenaar', Q02: 'open', V01 }).some((q) => q.id === 'Q39');
  assert.equal(vis('onbekend'), false);
  for (const v of ['roosters', 'A', 'B', 'C', 'Cplus', 'D', 'lokaal', 'verluchten', 'geen', 'andere']) assert.equal(vis(v), true, v);
});
test('the neighbour-wall option appears only for semi-detached or terraced houses, with its follow-up', () => {
  const opts = (Q02) => Q237.questionOptions(Q237.map.Q25, { Q02 }).map((o) => o.id);
  assert.equal(opts('open').includes('buurmuur'), false);
  assert.equal(opts('halfopen').includes('buurmuur'), true);
  assert.equal(opts('gesloten').includes('buurmuur'), true);
  const a = { Q01: 'eigenaar', Q02: 'gesloten', Q24: ['vochtplekken'], Q25: ['buurmuur'] };
  assert.equal(Q237.visibleQuestions(a).some((q) => q.id === 'BM01'), true);
});

// ---------- equivalent input keeps every decision ----------
for (const [name, legacy] of Object.entries(CASES)) test(`${name}: equivalent 2.3.7 input gives the same score, category, safety, product, reason code, price and drone`, () => {
  const a = equivalent237(legacy);
  assert.equal(Q237.isComplete(a), true);
  const neu = composeReport241(a), old = composeReport240(legacy);
  assert.equal(neu.reportVersion, REPORT_VERSION_241);
  assert.equal(neu.questionVersion, QUESTION_VERSION_237);
  assert.equal(decisions(neu), decisions(old));
});
test('reference scores stay 41 / 8 / 51 / 80 for equivalent 2.3.7 input', () => {
  assert.deepEqual(['TC01', 'TC02', 'TC03', 'TC04'].map((n) => composeReport241(equivalent237(CASES[n])).scoreInternal), [41, 8, 51, 80]);
});

// ---------- neutral context, no escalation by counts ----------
test('many interior works count as one existing work: no Plus by numbers, same decisions', () => {
  const base = (Q46) => walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'open', Q46 }[q.id] ?? neutral(q, opts)));
  const one = composeReport241(base(['schilder']));
  const many = composeReport241(base(['schilder', 'pleister', 'gyproc', 'binnenschrijnwerk', 'trap', 'keuken', 'interieur', 'tuin', 'terras', 'zonnepanelen', 'airco', 'regenwater', 'garage', 'kelder', 'zolder']));
  assert.deepEqual(many.answers.Q46, ['interieur']);
  assert.deepEqual([many.scoreInternal, many.v23.recommendation.productId, many.v23.recommendation.reasonCode], [one.scoreInternal, one.v23.recommendation.productId, one.v23.recommendation.reasonCode]);
  assert.match(many.v241.topics.find((t) => t.id === 'CTX-PLANNEN').text, /zolderinrichting/);
});
test('new context answers never change the barometer or the recommendation', () => {
  const run = (extra) => composeReport241(walk237((q, opts) => ({ Q01: 'koper', Q02: 'halfopen', ...extra }[q.id] ?? neutral(q, opts))));
  const plain = run({});
  const rich = run({ B01: 'ja', B02: 'beide', B03: ['garage', 'duiventil'], B05: ['golfplaten'], B06: 'ja', ST01: 'ja', FL00: 'nee', FL01: 'd', FL02: 'd', SI01: 'ja', RW01: 'nee' });
  assert.equal(decisions(rich), decisions(plain));
  for (const id of ['CTX-BIJGEBOUW', 'CTX-STEDENBOUW', 'CTX-OVERSTROMING', 'CTX-DRAAGSTRUCTUUR']) assert.ok(rich.v241.topics.some((t) => t.id === id), id);
  const st = rich.v241.topics.find((t) => t.id === 'CTX-STEDENBOUW').text;
  assert.match(st, /gemeente/);
  assert.equal(/afbraak|afbreken|3 ?m|drie meter|illegaal/i.test(st), false, 'no verdict on permits, demolition or distances');
  assert.match(rich.v241.topics.find((t) => t.id === 'CTX-OVERSTROMING').source.url, /waterinfo/);
  assert.match(rich.v241.topics.find((t) => t.id === 'CTX-BIJGEBOUW').text, /ter plaatse bevestigd/);
});
test('moisture at the wall to the neighbours: the place is described, no cause or neighbour is blamed', () => {
  const r = composeReport241(walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'gesloten', Q24: ['vochtplekken'], Q25: ['buurmuur'], BM01: 'ja' }[q.id] ?? neutral(q, opts))));
  const t = r.v241.topics.find((x) => x.id === 'CTX-BUURMUUR').text;
  assert.match(t, /wijst geen oorzaak aan/);
  assert.equal(/douche|veroorzaakt door|schuld|aansprakelijk/i.test(t), false);
});
test('water coming in is always named concretely and keeps its existing safety priority', () => {
  const r = composeReport241(walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'open', Q24: ['insijpeling'], M01: 'zonderregen' }[q.id] ?? neutral(q, opts))));
  assert.ok(r.safety.some((s) => s.id === 'SAFE-04'));
  assert.match(r.v241.topics.find((t) => t.id === 'CTX-INSIJPELING').text, /water binnenkomt, ook wanneer het niet regent/);
});
test('electrical inspection severity keeps the existing values and "unknown" adds no score', () => {
  const run = (Q40, Q40B) => composeReport241(walk237((q, opts) => ({ Q01: 'koper', Q02: 'open', Q40, Q40B }[q.id] ?? neutral(q, opts))));
  assert.equal(run('nietconform', 'beperkt').answers.Q40, 'beperkt');
  assert.equal(run('nietconform', 'inbreuken').answers.Q40, 'inbreuken');
  assert.equal(run('nietconform', 'onbekend').answers.Q40, 'onbekend');
  assert.equal(run('resultaatonbekend').answers.Q40, 'onbekend');
  assert.equal(run('nietconform', 'onbekend').domainScores.T, run('nee').domainScores.T, 'missing information is not scored');
  assert.ok(run('nietconform', 'inbreuken').domainScores.T > run('conform').domainScores.T);
});

// ---------- no answer disappears, on any route ----------
test('220 random routes (houses, apartments, VME): complete, composable and every answer is accounted for', () => {
  let apartments = 0, withDetails = 0;
  for (let seed = 1; seed <= 220; seed++) {
    const a = randomWalk(seed, seed % 3 === 0 ? { Q02: 'appartement' } : {});
    assert.equal(Q237.isComplete(a), true, `seed ${seed}`);
    const prepared = prepareSubmission237(a);
    assert.equal(prepared.ok, true, `seed ${seed}`);
    const r = prepared.report;
    if (r.apartment) apartments++;
    const { status } = coverage237(a, r.answers);
    const shown = new Set(r.v241.details.map((d) => d.id));
    for (const q of Object.keys(a)) {
      assert.ok(['model', 'topic', 'detail'].includes(status[q]), `${q} unaccounted (seed ${seed})`);
      if (status[q] === 'detail' && a[q] !== SKIP) assert.ok(shown.has(q), `${q} missing from the report (seed ${seed})`);
      assert.ok(r.answerLabels[q], `${q} has no stored label (seed ${seed})`);
    }
    if (r.v241.details.length) withDetails++;
    // The frozen model never receives an option id it does not know.
    for (const [q, v] of Object.entries(applyRules235(a, toLegacy(a)))) if (v !== SKIP) assert.deepEqual(r.answers[q] === undefined ? undefined : list(r.answers[q]).filter((id) => !list(v).includes(id)), r.answers[q] === undefined ? undefined : [], `${q} (seed ${seed})`);
    // Private VME separation is the frozen engine's: a common-only origin never scores privately.
    if (r.apartment && list(a.Q25A).length && list(a.Q25A).every((x) => x === 'gemkelder')) assert.equal(r.domainScores.V, 0, `seed ${seed}`);
    const text = JSON.stringify({ ...r, answers: undefined, answerLabels: undefined, context: undefined, v241: undefined });
    for (const stale of ['1945–1969', '1970–1990', '1991–2010']) assert.equal(text.includes(stale), false, `old period label "${stale}" in the report (seed ${seed})`);
  }
  assert.ok(apartments >= 60 && withDetails >= 100);
});

// ---------- more than twelve choices ----------
test('all 33 concrete works can be selected and submitted; exclusive answers stay exclusive', () => {
  const all = Q237.map.Q46.options.filter((o) => !o.exclusive).map((o) => o.id);
  assert.equal(all.length, 33);
  const a = walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'open', Q46: all }[q.id] ?? neutral(q, opts)));
  assert.equal(a.Q46.length, 33);
  assert.equal(prepareSubmission237(a).ok, true);
  assert.equal(validateAnswers237({ Q46: [...all, 'geen'] }).ok, true, 'shape is valid …');
  assert.equal(Q237.activeAnswers({ Q01: 'eigenaar', Q02: 'open', Q46: [...all, 'geen'] }).Q46, undefined, '… but an exclusive answer cannot be combined');
  assert.equal(validateAnswers237({ Q46: [...all, ...all] }).ok, false, 'duplicates and oversized lists are refused');
  assert.equal(validateAnswers237({ Q01: ['eigenaar'] }).ok, false);
  assert.equal(validateAnswers237({ ONBEKEND: 'x' }).ok, false);
});

// ---------- acute safety cannot be bypassed ----------
test('smoke, sparks or a burning smell block immediately, whatever the inspection report says', () => {
  for (const Q40 of [undefined, 'conform', 'nietconform', 'resultaatonbekend', 'nee', 'onbekend']) {
    const answers = { Q01: 'eigenaar', Q02: 'open', ...(Q40 ? { Q40 } : {}), Q41: 'rook' };
    const p = prepareSubmission237(answers);
    assert.deepEqual([p.ok, p.status, p.body.code], [false, 409, SAFETY_ERROR_CODE], String(Q40));
    assert.equal(p.body.report, undefined);
    assert.throws(() => composeReport241(answers), AcuteSafetyError);
  }
});
test('gas smell or a CO alarm block in every existing combination, also collective and in a complete questionnaire', () => {
  for (const extra of [{ Q42: 'gas', H01: ['gas'] }, { Q43: 'ja' }, { Q42: 'gas', H01: ['collectief'], Q02: 'appartement' }, { Q43: 'ja', H01: ['geen'] }, { Q41: 'rook', Q43: 'ja' }]) {
    const complete = walk237((q, opts) => ({ Q01: 'koper', Q02: 'open', ...extra }[q.id] ?? neutral(q, opts)));
    for (const answers of [{ ...extra }, complete, { ...complete, Q41: complete.Q41, ...extra }]) {
      assert.equal(resolveAcuteSafety(answers).blocked, true);
      const p = prepareSubmission237(answers);
      assert.deepEqual([p.ok, p.status, p.body.code], [false, 409, SAFETY_ERROR_CODE]);
      assert.throws(() => composeReport241(answers), AcuteSafetyError);
    }
  }
});
test('an incomplete or tampered 2.3.7 submission fails closed', () => {
  const a = walk237((q, opts) => ({ Q01: 'eigenaar', Q02: 'open' }[q.id] ?? neutral(q, opts)));
  const { Q30, ...missing } = a;
  assert.deepEqual([prepareSubmission237(missing).ok, prepareSubmission237(missing).status], [false, 400]);
  assert.equal(prepareSubmission237({ ...a, Q30: 'bestaat-niet' }).ok, false);
  assert.equal(prepareSubmission237(null).ok, false);
  assert.equal(isSubmission237('qs-questions-2.3.6'), false);
  assert.equal(isSubmission237(undefined), false);
});

// ---------- version transition ----------
for (const [name, legacy] of Object.entries(CASES)) test(`${name}: an open 2.3.6 session continues in 2.3.7 without invented answers`, () => {
  const up = Q237.activeAnswers(upgradeFrom236(legacy));
  assert.equal(Q237.isComplete(up), false, 'refined questions are asked again');
  const back = toLegacy(up);
  let kept = 0;
  for (const [q, v] of Object.entries(up)) {
    if (legacy[q] === undefined || back[q] === undefined) continue;
    // Whatever is carried over means exactly what the visitor answered in 2.3.6.
    for (const id of list(back[q])) assert.ok(list(legacy[q]).includes(id) || (q === 'Q04' || q === 'Q04A') && id === 'isolatie', `${q}: ${JSON.stringify(legacy[q])} → ${JSON.stringify(v)} → ${JSON.stringify(back[q])}`);
    kept++;
  }
  assert.ok(kept >= 8, `only ${kept} answers carried over`);
  if (!['voor1945', 'onbekend'].includes(legacy.Q03)) assert.equal(up.Q03, undefined, 'a period that spans two new groups is asked again');
});
test('old questionnaire and stored reports are untouched by the new version', () => {
  for (const legacy of Object.values(CASES)) {
    assert.equal(isComplete(legacy) || classifySubmission(legacy, 0).ok, true);
    assert.equal(composeReport239(legacy).reportVersion, 'qs-report-2.3.9');
  }
});

// ---------- PDF ----------
const pdfAssetFiles = { [BRAND.pdf.url]: 'test/fixtures/brand/dimac-liquid-glass-pdf.png', 'PlayfairDisplay-Regular.ttf': 'src/assets/fonts/PlayfairDisplay-Regular.ttf', 'PlayfairDisplay-SemiBold.ttf': 'src/assets/fonts/PlayfairDisplay-SemiBold.ttf', 'Inter-Regular.ttf': 'src/assets/fonts/Inter-Regular.ttf', 'Inter-SemiBold.ttf': 'src/assets/fonts/Inter-SemiBold.ttf', 'dimac-gebouw.png': 'src/assets/dimac-gebouw.png', 'dimac-woning.png': 'src/assets/dimac-woning.png' };
const deps = {
  jsPDF, categories: ['Beperkte renovatiesignalen', 'Enkele aandachtspunten', 'Verhoogde renovatiesignalen', 'Prioritaire beoordeling aanbevolen'].map((label) => ({ label })),
  assets: { logo: [BRAND.pdf.url], fonts: { serif: ['PlayfairDisplay-Regular.ttf', 'PlayfairDisplay-SemiBold.ttf'], sans: ['Inter-Regular.ttf', 'Inter-SemiBold.ttf'] }, art: { building: ['dimac-gebouw.png'], house: ['dimac-woning.png'] } },
  absoluteUrl: (p) => (/^https?:/.test(p) ? p : `https://www.dimac.be${p}`), withReportRef: (p) => p, formatEuro: (n) => `€${n}`, vatLabel: 'incl. 21% btw',
};
const load = async (name) => { if (name.startsWith('/qs5/')) return Uint8Array.from(await readFile(path.join(root, 'public'+name))).buffer; assert.ok(pdfAssetFiles[name], `unknown PDF asset ${name}`); return Uint8Array.from(await readFile(path.join(root, pdfAssetFiles[name]))).buffer; };
const META = { reportNumber: 'TESTVERSIE', name: 'Fictieve Tester', municipality: 'Diest', date: '2026-12-23T09:00:00.000Z' };
const pdfText = (bytes) => { const s = Buffer.from(bytes).toString('latin1'); return { pages: (s.match(/\/Type\s*\/Page[^s]/g) ?? []).length, size: bytes.length, head: s.slice(0, 4) }; };
test('PDF 2.4.1 renders with strict assets for a house and an apartment (fictitious data) and 2.4.0 output is unchanged', async () => {
  const house = composeReport241(randomWalk(11, { Q02: 'halfopen', Q01: 'koper', B01: 'ja', B02: 'beide', ST01: 'twijfel' }));
  const apartment = composeReport241(randomWalk(12, { Q02: 'appartement', Q01: 'koper' }));
  for (const r of [house, apartment]) {
    const pdf = pdfText(new Uint8Array(await render241(r, META, deps, { arrayBuffer: true, strictAssets: true, load })));
    assert.equal(pdf.head, '%PDF');
    assert.ok(pdf.pages >= 6 && pdf.pages <= 16, `${pdf.pages} pages`);
    assert.ok(pdf.size < 1_000_000, `${pdf.size} bytes`);
  }
  await assert.rejects(() => render241({ ...house, reportVersion: 'qs-report-2.4.0' }, META, deps, { arrayBuffer: true, load }), /Unsupported/);
  // The optional context blocks are the only addition: a 2.4.0 snapshot renders byte-for-byte as with no context.
  const r240 = composeReport240(CASES.TC01);
  const plain = Buffer.from(await render240(r240, META, deps, { arrayBuffer: true, strictAssets: true, load }));
  const empty = Buffer.from(await render240(r240, META, deps, { arrayBuffer: true, strictAssets: true, load, context: { topics: [], details: [] } }));
  const strip = (b) => b.toString('latin1').replace(/\/(CreationDate|ID)[^\n]*/g, '');
  assert.equal(strip(plain), strip(empty));
});

// ---------- active versioned submission handler ----------
test('one handler validates both questionnaires, composes the matching report and saves every active answer', async () => {
  const source = (f) => readFileSync(path.join(root, 'supabase/functions', f), 'utf8');
  assert.match(source('_shared/quickscan/send-report.ts'), /"qs-report-2\.4\.1" \? render241/);
  // More than twelve values are supported only for 2.3.7.
  const all = Q237.map.Q46.options.filter((o) => !o.exclusive).map((o) => o.id);
  const person = { firstName: 'Fictief', lastName: 'Persoon', email: 'fictief@example.com', municipality: 'Diest', marketingConsent: false, startedAt: Date.now() - 60_000 };
  const applicant = { firstName: 'Fictief', email: 'fictief@example.com', municipality: '3290', marketingConsent: false, startedAt: person.startedAt };
  assert.equal(validateQuickscan({ ...applicant, questionVersion: QUESTION_VERSION_237, answers: { Q46: all } }).success, true);
  assert.equal(validateQuickscan({ ...person, questionVersion: 'qs-questions-2.3.6', answers: { Q46: all } }).success, false);
  assert.equal(validateQuickscan({ ...applicant, questionVersion: QUESTION_VERSION_237, answers: { Q46: Array(41).fill('x') } }).success, false);

  const compiled = transpileTypescript(source('quickscan-submit/index.ts'), 'quickscan-submit.ts').outputText.replace(/^import .*;\s*$/gm, '');
  let handler; const registered = []; let dbCalls = 0, mails = 0;
  const db = { from: () => { dbCalls++; return { select() { return this; }, eq() { return this; }, maybeSingle: async () => ({ data: null }), single: async () => ({ data: null }), upsert: async () => ({}), update: () => ({ eq: async () => ({}) }), insert: async () => ({}) }; } };
  const ports = {
    Deno: { serve: (h) => { handler = h; }, env: { get: () => 'synthetic' } }, corsHeaders: {}, createClient: () => db,
    validateQuickscan, classifySubmission, responsesFor, resolveAcuteSafety, SAFETY_ERROR_CODE, composeReport: composeReport239,
    isSubmission237, prepareSubmission237, sameAnswers237,
    MAIL_MODE: 'test', mayReceiveReportMail: () => false, resolveRecipients: () => [], MAIL_SENDER: 'Dimac <info@dimac.be>',
    sendReportMail: async () => { mails++; return { status: 'accepted' }; }, sendMail: async () => { mails++; return { status: 'accepted' }; },
    CONFLICT_ERROR, sameSubmission, findExisting: async () => null, reportNumberFor: async () => 'QS-20261223-FICTIEF1',
    persistQuickscan: async (_store, input) => { registered.push(input); return { ok: true, duplicate: false, snapshot: input.snapshot }; },
  };
  new Function(...Object.keys(ports), compiled)(...Object.values(ports));
  const post = (answers, questionVersion, overrides = {}) => handler(new Request('https://example.invalid/quickscan-submit', { method: 'POST', body: JSON.stringify({ ...(questionVersion === QUESTION_VERSION_237 ? applicant : person), questionVersion, answers, ...overrides }) }));
  const complete = walk237((q, opts) => ({ Q01: 'koper', Q02: 'halfopen', Q46: all, B01: 'ja', B02: 'beoordelen', B03: ['garage'], B08: '1974', B09: '6,5', B10: '3', Q34: 'c', Q35: '2019' }[q.id] ?? neutral(q, opts)));

  // No malformed contact, hidden extra option or bot can submit to storage or the provider.
  for (const [field, invalid] of [
    ['firstName', '   '], ['email', 'invalid'], ['municipality', 'Diest'], ['municipality', '329'],
    ['municipality', '0000'], ['municipality', '12345'], ['municipality', 3290], ['municipality', undefined],
    ['website', 'spam'], ['marketingConsent', 'false'], ['questionVersion', 'unknown'],
  ]) {
    const bad = await post(complete, QUESTION_VERSION_237, { [field]: invalid });
    assert.equal(bad.status, 400, field);
    assert.ok((await bad.json()).fields[field]);
  }
  assert.equal((await post(complete, QUESTION_VERSION_237, { startedAt: Date.now() - 10_000 })).status, 400);
  assert.equal((await post(CASES.TC01, 'qs-questions-2.3.6', { lastName: '' })).status, 400);
  assert.equal((await post({ ...complete, Q46: [all[0], 'unknown'] }, QUESTION_VERSION_237)).status, 400);
  assert.equal((await post({ ...complete, toString: 'property' }, QUESTION_VERSION_237)).status, 400);
  // Acute signal: refused before any database access, storage or mail.
  const acute = await post({ ...complete, Q41: 'rook' }, QUESTION_VERSION_237);
  assert.equal(acute.status, 409);
  const acuteBody = await acute.json();
  assert.equal(acuteBody.code, SAFETY_ERROR_CODE);
  assert.equal(acuteBody.report, undefined);
  const { Q30, ...incomplete } = complete;
  assert.equal((await post(incomplete, QUESTION_VERSION_237)).status, 400);
  assert.deepEqual([dbCalls, registered.length, mails], [0, 0, 0]);

  // Complete 2.3.7 submission: report 2.4.1, original answers stored under their own question version.
  const ok = await post(complete, QUESTION_VERSION_237);
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.report.reportVersion, REPORT_VERSION_241);
  assert.equal(body.report.questionVersion, QUESTION_VERSION_237);
  assert.equal(registered.length, 1);
  assert.equal(registered[0].report.report_version, REPORT_VERSION_241);
  assert.equal(registered[0].report.rule_version, 'qs-rules-2.3.5');
  assert.equal(registered[0].lead.first_name, applicant.firstName);
  assert.equal(registered[0].lead.last_name, '');
  assert.equal(registered[0].lead.postal_code, '3290');
  assert.equal(registered[0].lead.municipality, '3290');
  assert.equal(body.report.meta.name, applicant.firstName);
  assert.equal(body.report.meta.municipality, '3290');
  assert.deepEqual(body.report.v241.answers, complete);
  assert.equal(body.deliveryStatus, 'niet_geconfigureerd');
  assert.equal(registered[0].responses.every((r) => r.question_version === QUESTION_VERSION_237), true);
  assert.equal(registered[0].responses.find((r) => r.question_id === 'Q46').answer_value.length, 33);
  assert.equal(registered[0].responses.some((r) => r.question_id === 'B02'), true, 'new context answers are stored too');
  // Free fields are stored exactly as typed: year, lengths in metres and the EPC year.
  assert.deepEqual(['B08', 'B09', 'B10', 'Q35'].map((id) => registered[0].responses.find((r) => r.question_id === id)?.answer_value), ['1974', '6,5', '3', '2019']);
  assert.equal((await post({ ...complete, Q35: String(currentYear() + 1) }, QUESTION_VERSION_237)).status, 400, 'a future EPC year is refused by the server path');
  assert.equal(sameAnswers237(body.report, complete), true);
  assert.equal(sameAnswers237(body.report, { ...complete, B02: 'nee' }), false);
  assert.equal(mails, 0);

  // Older visitors still receive 2.3.9 without any loss of name or municipality.
  const legacy = await post(CASES.TC01, 'qs-questions-2.3.6');
  assert.equal(legacy.status, 200);
  const legacyBody = await legacy.json();
  assert.equal(legacyBody.report.reportVersion, 'qs-report-2.3.9');
  assert.equal(JSON.stringify(legacyBody.report.v23.recommendation), JSON.stringify(composeReport239(CASES.TC01).v23.recommendation));
  assert.equal(registered[1].responses.every((r) => r.question_version === 'qs-questions-2.3.6'), true);
  assert.equal(registered[1].lead.last_name, 'Persoon');
  assert.equal(registered[1].lead.municipality, 'Diest');
  assert.equal(registered[1].lead.postal_code, null);
  assert.equal(legacyBody.report.meta.name, 'Fictief Persoon');
  const { meta, ...legacyReport } = legacyBody.report;
  assert.deepEqual(legacyReport, JSON.parse(JSON.stringify(composeReport239(CASES.TC01))));
});

// ---------- package page copy and test route ----------
test('the Quickscan card copy is presentation only: price, id, availability and button come from the catalogue', () => {
  const source = PRODUCTS.find((p) => p.id === 'quickscan'), shown = presentProduct(source);
  for (const key of ['id', 'price', 'vatRate', 'availability', 'cta', 'ctaTo', 'delivery', 'droneAllowed']) assert.deepEqual(shown[key], source[key], key);
  const copy = readFileSync(path.join(root, 'src/data/quickscanCopy.ts'), 'utf8');
  assert.equal(/€|\d+[,.]\d{2}|price\s*:/.test(copy), false, 'no price lives in the copy layer');
  assert.equal(/[Aa]daptieve|vragenroutes/.test(shown.items.join(' ') + shown.description), false);
  assert.ok(shown.excludes.some((e) => /renovatiebudget/.test(e)) && shown.excludes.some((e) => /Plaatsbezoek/.test(e)));
  assert.match(shown.note, /naam, e-mailadres en gemeente/, 'honest about contact details on the real route');
  for (const p of PRODUCTS.filter((x) => x.id !== 'quickscan')) assert.equal(presentProduct(p), p);
  assert.equal(PRODUCTS.length, 4, 'no new product');
});
test('the test version is local only: separate session, no submit call, no personal data', () => {
  const wizard = readFileSync(path.join(root, 'src/frontend/v14/quickscan.js'), 'utf8');
  const mode = readFileSync(path.join(root, 'src/frontend/v14/quickscan-mode.js'), 'utf8');
  assert.match(mode, /submits: id !== "test"/);
  assert.match(mode, /test: "dimac-quickscan-v14-test"/, 'separate session');
  assert.match(wizard, /if\(!mode14\.submits\|\|isIsolated\(\)\)\{server14=null;state\.opened=true;outcomeRender13\(true,false\);return\}/, 'the test version returns before the submit module is even loaded');
  assert.ok(wizard.indexOf('if(!mode14.submits||isIsolated())') < wizard.indexOf("import('../../lib/quickscanSubmit')"));
  assert.match(wizard, /questionVersion:mode14\.questionVersion/, 'the normal route keeps sending the live question version');
  assert.match(wizard, /<strong>Testversie<\/strong>/);
  assert.match(wizard, /const track14=\(\.\.\.args\)=>\{if\(!testing14\)track\(\.\.\.args\)\}/, 'the test version measures nothing');
});

// =====================================================================================================
// Second round (23-12-2026): remaining points of the 17 themes
// =====================================================================================================
const fill = (force) => walk237((q, opts) => (force[q.id] ?? neutral(q, opts)));
const prose = (r) => JSON.stringify({ ...r, answers: undefined, answerLabels: undefined, v241: { ...r.v241, answers: undefined } });

test('EPC year: optional, never a future year, shown in the report; estimates and "unknown" stay available', () => {
  const q = Q237.map.Q35;
  assert.equal(q.text, 'Uit welk jaar dateert het EPC?');
  assert.deepEqual([q.input, q.optional], ['year', true]);
  assert.deepEqual(Q237.questionOptions(q, {}).map((o) => o.id), ['lt5', '5-10', 'ouder', 'onbekend']);
  const base = { Q01: 'koper', Q02: 'open', Q34: 'c' };
  const now = currentYear();
  assert.equal(Q237.activeAnswers({ ...base, Q35: String(now) }).Q35, String(now));
  assert.equal(Q237.activeAnswers({ ...base, Q35: String(now + 1) }).Q35, undefined, 'future year refused');
  assert.equal(Q237.activeAnswers({ ...base, Q35: '1890' }).Q35, undefined);
  assert.equal(Q237.activeAnswers({ ...base, Q35: SKIP }).Q35, SKIP, 'really optional');
  // The frozen model only gets the existing estimate; "older than 10 years" only when that is certain.
  assert.deepEqual([0, 4, 5, 10, 11, 30].map((age) => legacyEpcAge(2026 - age, 2026)), ['lt5', 'lt5', '5-10', '5-10', 'ouder', 'ouder']);
  const year = String(now - 3);
  const withYear = composeReport241(fill({ ...base, Q35: year })), estimate = composeReport241(fill({ ...base, Q35: 'lt5' })), unknown = composeReport241(fill({ ...base, Q35: 'onbekend' }));
  assert.equal(withYear.v241.answers.Q35, year, 'the year itself is stored');
  assert.equal(withYear.v23.facts.find((f) => f.label === 'EPC-label').value, `EPC C (${year})`);
  assert.deepEqual(withYear.v241.details.find((d) => d.id === 'Q35'), { id: 'Q35', label: 'Uit welk jaar dateert het EPC?', value: year });
  assert.equal(decisions(withYear), decisions(estimate), 'a year in the same age range changes no decision');
  assert.equal(estimate.v23.facts.find((f) => f.label === 'EPC-label').value, 'EPC C', 'no year is invented for an estimate');
  assert.equal(/\(\d{4}\)/.test(unknown.v23.facts.find((f) => f.label === 'EPC-label').value), false);
});
test('build year and outbuilding year stop at the current year', () => {
  const now = currentYear();
  const a = { Q01: 'eigenaar', Q02: 'open', Q03: 'vanaf2021' };
  assert.deepEqual(Q237.map.BJ00.yearRange(a), [2021, now]);
  assert.equal(Q237.activeAnswers({ ...a, BJ00: String(now) }).BJ00, String(now));
  assert.equal(Q237.activeAnswers({ ...a, BJ00: String(now + 1) }).BJ00, undefined);
  assert.equal(Q237.activeAnswers({ ...a, BJ00: '2100' }).BJ00, undefined);
  const out = { ...a, B01: 'ja', B02: 'uitbreiden' };
  assert.deepEqual(Q237.map.B08.yearRange(out), [1500, now]);
  assert.equal(Q237.activeAnswers({ ...out, B08: String(now + 1) }).B08, undefined);
  assert.equal(Q237.activeAnswers({ ...out, B08: '1968' }).B08, '1968');
});
test('outbuilding: optional loose dimensions in metres (comma or point), shown in the report without any verdict', () => {
  const base = { Q01: 'eigenaar', Q02: 'open', B01: 'ja', B02: 'uitbreiden', B03: ['garage'], B04: 'later', B07: '10-24', B08: '1974' };
  for (const id of ['B09', 'B10']) assert.deepEqual([Q237.map[id].input, Q237.map[id].optional, Q237.map[id].options.map((o) => o.id)], ['decimal', true, ['onbekend']], id);
  assert.match(Q237.questionText(Q237.map.B09, base), /lang of diep is de garage ongeveer, in meter/);
  assert.match(Q237.questionText(Q237.map.B10, { ...base, B03: ['garage', 'tuinhuis'] }), /breed is het bijgebouw dat u het belangrijkst vindt/);
  for (const ok of ['6', '6,5', '6.5', '12,75', '0,5', '200']) assert.equal(Q237.activeAnswers({ ...base, B09: ok }).B09, ok, ok);
  for (const bad of ['0', '-3', '6,555', 'zes', '6 m', '201', '1e2', '']) assert.equal(Q237.activeAnswers({ ...base, B09: bad }).B09, undefined, bad);
  assert.equal(isLength('6,5'), true);
  for (const v of [SKIP, 'onbekend']) assert.equal(Q237.activeAnswers({ ...base, B09: v }).B09, v);
  assert.equal(Q237.visibleQuestions({ Q01: 'eigenaar', Q02: 'open', B01: 'ja', B02: 'nee' }).some((q) => q.id === 'B09'), false, 'only for the outbuilding the visitor wants assessed or extended');
  const r = composeReport241(fill({ ...base, B09: '6,5', B10: '3.2' }));
  const t = r.v241.topics.find((x) => x.id === 'CTX-BIJGEBOUW').text;
  assert.match(t, /dateert volgens u van ongeveer 1974/);
  assert.match(t, /ongeveer 6,5 m lang of diep en 3,2 m breed/);
  assert.match(t, /Geschatte oppervlakte samen: 10–24 m²/);
  assert.equal(/vergunningsplichtig|vrijgesteld|afbreken|afbraak|illegaal|te groot|m² (is|zijn) toegelaten/i.test(t), false, 'no automatic verdict on permit or demolition');
  assert.equal(r.answerLabels.B09.a, '6,5 m');
  assert.equal(decisions(r), decisions(composeReport241(fill({ Q01: 'eigenaar', Q02: 'open' }))), 'dimensions never change a decision');
});
test('planning doubts: concrete options after "yes" or "doubt"; no verdict in the report', () => {
  assert.deepEqual(Q237.map.ST02.options.map((o) => o.id), ['veranda', 'bouwdiepte', 'afstand', 'andere', 'onbekend']);
  const vis = (ST01) => Q237.visibleQuestions({ Q01: 'koper', Q02: 'open', ST01 }).some((q) => q.id === 'ST02');
  assert.deepEqual(['ja', 'twijfel', 'nietnagegaan', 'geen'].map(vis), [true, true, false, false]);
  const r = composeReport241(fill({ Q01: 'koper', Q02: 'open', ST01: 'twijfel', ST02: ['veranda', 'afstand'] }));
  const t = r.v241.topics.find((x) => x.id === 'CTX-STEDENBOUW').text;
  assert.match(t, /Het gaat volgens u om: een veranda of aanbouw en de afstand tot de perceelsgrens\./);
  assert.equal(/afbraak|afbreken|3 ?m|drie meter|illegaal|overtreding/i.test(t), false);
});
test('wall opening or support beam is asked as an observable fact, never as a diagnosis', () => {
  const q = Q237.map.SI01;
  assert.match(q.text, /binnenmuur weggenomen of geopend, of een steunbalk geplaatst/);
  assert.equal(/dragende/.test(q.text), false, 'the visitor does not have to judge whether a wall is load-bearing');
  const t = composeReport241(fill({ Q01: 'eigenaar', Q02: 'open', SI01: 'ja' })).v241.topics.find((x) => x.id === 'CTX-DRAAGSTRUCTUUR').text;
  assert.match(t, /Of de muur dragend is, volgt niet uit uw antwoord/);
  assert.equal(/instortingsgevaar|onstabiel|gevaarlijk/i.test(t), false);
});
test('missing flood report: the clickable Waterinfo source is shown in the questionnaire itself', () => {
  assert.equal(Q237.map.FL00.source({}).url, FLOOD_REPORT.source.url);
  assert.match(FLOOD_REPORT.source.url, /^https:\/\/www\.waterinfo\.be\//);
  for (const id of ['FL01', 'FL02']) {
    assert.equal(Q237.map[id].source({ FL00: 'nee' }).url, FLOOD_REPORT.source.url, id);
    assert.equal(Q237.map[id].source({ FL00: 'onbekend' }).url, FLOOD_REPORT.source.url, id);
    assert.equal(Q237.map[id].source({ FL00: 'ja' }), undefined, id);
  }
  const wizard = readFileSync(path.join(root, 'src/frontend/v14/quickscan.js'), 'utf8');
  assert.match(wizard, /\$\{source\?`<a class="source12" href="\$\{esc12\(source\.url\)\}" target="_blank" rel="noopener noreferrer">/, 'a source is rendered as a link, also without help text');
});
test('renovation: first whether, then when; separate works stay reachable', () => {
  const order = QUESTIONS_237.map((q) => q.id);
  assert.ok(order.indexOf('R00') < order.indexOf('R01') && order.indexOf('R01') < order.indexOf('Q04'));
  const vis = (R00, id) => Q237.visibleQuestions({ Q01: 'eigenaar', Q02: 'open', R00 }).some((q) => q.id === id);
  assert.deepEqual(['grondig', 'los', 'nee', 'onbekend'].map((v) => vis(v, 'R01')), [true, false, false, false]);
  for (const v of ['grondig', 'los', 'nee', 'onbekend']) assert.equal(vis(v, 'Q04'), true, `separate works reachable after "${v}"`);
  assert.equal(Q237.map.R01.options.some((o) => o.id === 'nooit'), false, '"never" is answered by the first question');
  assert.equal(toLegacy({ R00: 'los' }).R01, 'nooit');
  assert.equal(toLegacy({ R00: 'nee' }).R01, 'nooit');
  assert.equal(toLegacy({ R00: 'onbekend' }).R01, 'onbekend');
  assert.equal(toLegacy({ R00: 'grondig' }).R01, undefined, 'no period is assumed');
  assert.equal(toLegacy({ R00: 'grondig', R01: '6-10' }).R01, '6-10');
  const r = composeReport241(fill({ Q01: 'eigenaar', Q02: 'open', R00: 'los', Q04: ['dak'] }));
  assert.deepEqual(r.profile.find((p) => p.label === 'Renovatie sinds de bouw'), { label: 'Renovatie sinds de bouw', value: 'Ja, alleen afzonderlijke werken' });
  assert.equal(JSON.stringify(r.profile).includes('Niet ingevuld'), false);
  assert.deepEqual(upgradeFrom236({ R01: '6-10' }), { R00: 'grondig', R01: '6-10' });
  assert.deepEqual(upgradeFrom236({ R01: 'nooit' }), {}, 'asked again: the old answer does not say whether separate works were done');
});
test('editorial wording of the managing director', () => {
  assert.equal(Q237.map.Q05.text, "Hebt u documenten of foto's die tonen welke renovatiewerken zijn uitgevoerd?");
  assert.match(Q237.map.Q05.options[0].label, /facturen, aankoopbewijzen of foto's/);
  const di = Q237.map.DI01.options;
  assert.equal(di.find((o) => o.id === 'recent').label, 'Ja, recent');
  assert.ok(di.some((o) => o.id === 'gekend'), 'known insulation is a separate answer');
  assert.equal(/aantoonbaar|degelijk/i.test(di.map((o) => o.label).join(' ')), false);
  assert.equal(Q237.map.G01.options.find((o) => o.id === 'gemengd').label, 'Deels dubbel, deels enkel glas');
  for (const [id, ctx] of [['Q25', { Q02: 'open' }], ['Q25A', { Q02: 'appartement' }]]) assert.equal(Q237.questionOptions(Q237.map[id], ctx).find((o) => o.id === 'ramen').label, 'Ramen', id);
  const v = Q237.map.V01.options;
  assert.equal(v.find((o) => o.id === 'verluchten').label, 'Ik verlucht alleen door ramen of deuren te openen');
  assert.equal(v.find((o) => o.id === 'geen').label, 'Geen ventilatievoorzieningen');
  assert.equal(toLegacy({ V01: 'verluchten' }).V01, 'geen');
  const q49 = (Q01) => Q237.questionText(Q237.map.Q49, { Q01 });
  assert.equal(q49('koper'), 'Wanneer verwacht u te beslissen over de aankoop?');
  assert.equal(q49('eigenaar'), 'Wanneer wilt u met de renovatiewerken starten?');
  assert.equal(q49('interesse'), 'Wanneer verwacht u verdere stappen te zetten?');
  assert.ok(Q237.map.Q49.options.some((o) => o.label === 'Binnen twee maanden'));
});
test('a recent or known roof insulation is never written as proven quality', () => {
  for (const DI01 of ['recent', 'gekend']) {
    const r = composeReport241(fill({ Q01: 'eigenaar', Q02: 'open', DI01 }));
    assert.equal(r.answers.DI01, 'degelijk', 'same score as before');
    assert.equal(/aantoonbaar degelijk/.test(prose(r)), false, DI01);
    assert.match(prose(r), DI01 === 'recent' ? /Het dak is volgens u recent geïsoleerd\./ : /Het dak is volgens u geïsoleerd, met gekende isolatie\./);
  }
});
test('pellet stove and central pellet boiler are separate; the solid-fuel rule is shown for the central appliance only', () => {
  const ids = Q237.map.H01.options.map((o) => o.id);
  assert.ok(ids.includes('pelletkachel') && ids.includes('pelletketel') && !ids.includes('pellets'));
  assert.equal(Q237.map.H01.options.find((o) => o.id === 'pelletketel').label, 'Centrale pelletketel');
  const help = (H01) => Q237.questionHelp(Q237.map.Q44, { H01 }) ?? '';
  assert.match(help(['pelletketel']), /vaste brandstof.*jaarlijks/);
  assert.match(help(['pelletketel']), /niet voor afzonderlijke kachels/);
  for (const stove of ['pelletkachel', 'hout', 'speksteen']) { assert.equal(help([stove]), '', stove); assert.equal(Q237.map.Q44.source({ H01: [stove] }), undefined, stove); }
  assert.equal(toLegacy({ H01: ['pelletkachel'] }).H01[0], 'hout');
  assert.equal(toLegacy({ H01: ['pelletketel'] }).H01[0], 'hout');
  const topic = (H01) => composeReport241(fill({ Q01: 'eigenaar', Q02: 'open', H01, H02: '6-10', Q44: '13-24' })).v241.topics.find((t) => t.id === 'CTX-ONDERHOUD');
  assert.match(topic(['pelletketel']).text, /centraal stooktoestel op vaste brandstof/);
  assert.equal(/verplicht/.test(topic(['pelletkachel'])?.text ?? ''), false, 'no legal rule for a stove');
});
test('report 2.4.1: an active sanitary leak is named specifically everywhere, online and PDF read the same snapshot', () => {
  const r = composeReport241(fill({ Q01: 'eigenaar', Q02: 'open', Q03: 'voor1962', BJ00: 'voor1945', Q45: 'actief' }));
  assert.equal(r.answers.Q45, 'actief');
  const f = r.v23.findings.find((x) => x.id === 'AP-SANITAIR');
  assert.equal(f.short, 'U meldt een actieve lekkage aan het sanitair of de afvoer.');
  assert.equal(/terugkerende problemen met sanitair/.test(prose(r)), false);
  assert.match(r.v233.conclusion, /actieve lekkage aan sanitair of afvoer/);
  assert.ok(r.safety.some((s) => s.id === 'SAFE-04'), 'safety priority kept');
  // Recurring drain problems keep their own wording, and the historical composition is untouched.
  const recurring = composeReport241(fill({ Q01: 'eigenaar', Q02: 'open', Q03: 'voor1962', BJ00: 'voor1945', Q45: 'terugkerend' }));
  assert.match(recurring.v23.findings.find((x) => x.id === 'AP-SANITAIR').short, /terugkerende problemen met sanitair of afvoer/);
  assert.match(composeReport240(r.answers).v23.findings.find((x) => x.id === 'AP-SANITAIR').short, /terugkerende problemen/, '2.4.0 output unchanged');
});
test('water that also comes in without rain keeps its priority but is not written as running now', () => {
  const base = { Q01: 'eigenaar', Q02: 'open', Q24: ['insijpeling'] };
  const without = composeReport241(fill({ ...base, M01: 'zonderregen' })), active = composeReport241(fill({ ...base, M01: 'actief' }));
  assert.equal(decisions(without), decisions(active), 'same score, safety id and recommendation');
  assert.ok(without.safety.some((s) => s.id === 'SAFE-04'));
  assert.equal(without.safety.find((s) => s.id === 'SAFE-04').title, 'Waterinfiltratie, ook zonder regen');
  assert.equal(/Er komt actief water binnen|actieve waterinfiltratie tijdig|nu water binnenkomt/.test(prose(without)), false);
  assert.match(prose(without), /Dat bewijst niet dat er op dit moment water binnenloopt/);
  assert.equal(active.safety.find((s) => s.id === 'SAFE-04').title, 'Actieve waterinfiltratie');
  assert.match(prose(active), /U meldt dat er nu water binnenkomt\./);
  // Another answer that reports water coming in now keeps the active wording of the warning.
  const roof = composeReport241(fill({ ...base, Q14: 'lek' }));
  assert.equal(roof.safety.find((s) => s.id === 'SAFE-04')?.title ?? 'Actieve waterinfiltratie', 'Actieve waterinfiltratie');
});
test('report 2.4.1: skilled electrician for repairs, recognised inspection body for the inspection, plural walls', () => {
  const owner = composeReport241(fill({ Q01: 'eigenaar', Q02: 'open', Q40: 'nietconform', Q40B: 'inbreuken', MI01: 'ja' }));
  const buyer = composeReport241(fill({ Q01: 'koper', Q02: 'open', Q40: 'nietconform', Q40B: 'inbreuken', Q41: 'beschadigd', MI01: 'ja' }));
  for (const r of [owner, buyer]) {
    assert.equal(/erkende? elektricien/.test(prose(r)), false);
    assert.equal(/buitenmuren is\b/.test(prose(r)), false);
    assert.match(prose(r), /De buitenmuren zijn geïsoleerd\./);
  }
  assert.match(owner.v233.documents.find((d) => d.id === 'DOC-KEURING').note, /vakbekwaam elektricien.*opnieuw keuren door een erkend controleorganisme/);
  assert.match(prose(buyer), /vakbekwaam elektricien/);
  assert.equal(decisions(buyer), decisions(composeReport240(buyer.answers)), 'prose only');
  assert.match(JSON.stringify(composeReport240(buyer.answers)), /erkend elektricien/, 'historical 2.4.0 wording is not rewritten');
});
test('TC01 and TC04: the dynamic place list (Q25) keeps equivalent input and identical decisions', () => {
  for (const name of ['TC01', 'TC04']) {
    const legacy = CASES[name], a = equivalent237(legacy);
    const offered = Q237.questionOptions(Q237.map.Q25, a).map((o) => o.id);
    assert.equal(offered.includes('buurmuur'), ['halfopen', 'gesloten'].includes(legacy.Q02), name);
    assert.ok(list(a.Q25).every((id) => offered.includes(id)), name);
    assert.deepEqual(toLegacy(a).Q25, legacy.Q25, name);
    assert.equal(decisions(composeReport241(a)), decisions(composeReport240(legacy)), name);
  }
  // The extra place for a semi-detached house is context only.
  const a = equivalent237(CASES.TC01);
  const withWall = Q237.activeAnswers({ ...a, Q25: [...list(a.Q25), 'buurmuur'], BM01: 'onbekend' });
  assert.equal(composeReport241(fill(withWall)).scoreInternal, composeReport240(toLegacy(fill(withWall))).scoreInternal);
});
test('synthetic cases with free fields: accepted by the prepared server path and rendered as PDF', async () => {
  const cases = [
    fill({ Q01: 'koper', Q02: 'halfopen', Q03: '1962-1978', BJ00: '1968', B01: 'ja', B02: 'beide', B03: ['garage', 'andere'], B05: ['golfplaten'], B08: '1971', B09: '7,25', B10: '3.5', ST01: 'ja', ST02: ['bouwdiepte'], FL00: 'nee', Q34: 'e', Q35: '2012', R00: 'grondig', R01: '11-20', Q45: 'actief' }),
    fill({ Q01: 'eigenaar', Q02: 'appartement', Q03: '1979-2000', BJ00: '1996', Q34: 'b', Q35: 'onbekend', R00: 'los', V01: 'verluchten' }),
    fill({ Q01: 'interesse', Q02: 'open', Q03: 'vanaf2021', BJ00: String(currentYear()), Q34: 'aplus', Q35: String(currentYear()), H01: ['pelletkachel', 'pelletketel'], H01B: 'pelletketel' }),
  ];
  for (const a of cases) {
    const p = prepareSubmission237(a);
    assert.equal(p.ok, true);
    assert.deepEqual(p.answers, a, 'every typed value is kept as entered');
    const { status } = coverage237(a, p.report.answers);
    for (const q of Object.keys(a)) assert.ok(status[q], q);
    const pdf = pdfText(new Uint8Array(await render241(p.report, META, deps, { arrayBuffer: true, strictAssets: true, load })));
    assert.equal(pdf.head, '%PDF');
    assert.ok(pdf.pages === 5 && pdf.size < 1_000_000, `${pdf.pages} pages, ${pdf.size} bytes`);
  }
  assert.equal(cases[0].B09, '7,25');
  assert.equal(composeReport241(cases[0]).v23.facts.find((f) => f.label === 'Bouwjaar').value, '1968');
});

// ---------- "Andere documenten" on the paid Woningscan request ----------
test('other documents: only for Woningscan and Woningscan Plus, inside the existing message, never cut off', () => {
  assert.equal(offersOtherDocuments('woningscan', 'woningscan'), true);
  assert.equal(offersOtherDocuments('woningscan', 'woningscan-plus'), true);
  for (const [type, pkg] of [['woningscan', undefined], ['woningscan', 'quickscan'], ['contact', 'woningscan'], ['renovation', 'woningscan-plus'], ['contact', undefined]]) assert.equal(offersOtherDocuments(type, pkg), false, `${type}/${pkg}`);
  assert.deepEqual(composeRequestMessage('  Rijwoning uit 1960.  ', ''), { ok: true, message: 'Rijwoning uit 1960.' });
  assert.deepEqual(composeRequestMessage(undefined, undefined), { ok: true, message: '' });
  const both = composeRequestMessage('Rijwoning uit 1960.', ' Bouwplannen en een oud keuringsverslag ');
  assert.equal(both.message, `Rijwoning uit 1960.\n\n${OTHER_DOCUMENTS_LABEL}\nBouwplannen en een oud keuringsverslag`);
  assert.equal(composeRequestMessage('', 'Bouwplannen').message, `${OTHER_DOCUMENTS_LABEL}\nBouwplannen`);
  // Exactly at the limit is accepted in full; one character more is refused, not shortened.
  const room = MESSAGE_LIMIT - (`\n\n${OTHER_DOCUMENTS_LABEL}\n`.length + 10);
  const fits = composeRequestMessage('a'.repeat(room), 'b'.repeat(10));
  assert.equal(fits.ok && fits.message.length, MESSAGE_LIMIT);
  assert.ok(fits.message.endsWith('b'.repeat(10)) && fits.message.startsWith('a'.repeat(room)));
  const over = composeRequestMessage('a'.repeat(room + 1), 'b'.repeat(10));
  assert.equal(over.ok, false);
  assert.match(over.error, /samen te lang.*niets verzonden/);
  assert.equal(composeRequestMessage('', 'b'.repeat(1001)).ok, false);
  // The existing server contract accepts the composed message and still refuses an unknown field.
  const request = { id: '11111111-2222-3333-4444-555555555555', type: 'woningscan', name: 'Fictief Persoon', email: 'fictief@example.com', address: 'Diest', packageId: 'woningscan-plus', drone: false, website: '', startedAt: 1 };
  const accepted = validateContact({ ...request, message: both.message });
  assert.equal(accepted.success, true);
  assert.equal(accepted.data.message, both.message);
  assert.equal(validateContact({ ...request, message: fits.message }).data.message.length, MESSAGE_LIMIT);
  assert.equal(validateContact({ ...request, otherDocuments: 'Bouwplannen' }).success, false, 'a separate field would be refused: no new server field or table');
});
test('other documents: the form sends no separate field and nothing of its content to analytics', () => {
  const form = readFileSync(path.join(root, 'src/frontend/v14/quickscan.js'), 'utf8');
  assert.match(form, /const composed=composeRequestMessage\(lines,book13\.documenten\)/, 'listed documents travel inside the existing explanation');
  assert.match(form, /name="documenten"/);
  assert.doesNotMatch(form, /otherDocuments:|documenten:/, 'no separate field is sent');
  for (const call of form.match(/track14\([^)]*\)/g)) assert.equal(/documenten|bericht|book13\.(?!pakket|drone)|profile13/.test(call), false, call);
  assert.equal(/type="file"/.test(form), false, 'no upload');
  assert.equal(PRODUCTS.length, 4, 'no new paid product');
});
test('the Woningscan request carries its type, package and start time', () => {
  const form = readFileSync(path.join(root, 'src/frontend/v14/quickscan.js'), 'utf8');
  assert.match(form, /const request=\{type:'woningscan',/);
  assert.match(form, /packageId:book13\.pakket,drone:!!book13\.drone/);
  assert.match(form, /await sendRequest14\('woningscan',request,startedAt\)/);
});

// ---------- report 2.4.1: document cards, conclusion and action plan from the real answers ----------
import { inspectionDoc241, epcDoc241, plannedSentence241, futurePhases241 } from '../supabase/functions/_shared/quickscan/v237/personal241.ts';

/** Renders the real PDF and records every string it draws, with its position, so text and overflow can be checked. */
async function pdfWithText(report) {
  const drawn = [];
  function Recording(options) {
    const doc = new jsPDF(options); const text = doc.text.bind(doc);
    doc.text = (t, x, y, o) => { for (const s of Array.isArray(t) ? t : [t]) drawn.push({ s: String(s), x, width: doc.getTextWidth(String(s)), align: o?.align }); return text(t, x, y, o); };
    return doc;
  }
  const bytes = new Uint8Array(await render241(report, META, { ...deps, jsPDF: Recording }, { arrayBuffer: true, strictAssets: true, load }));
  return { ...pdfText(bytes), drawn, text: drawn.map((d) => d.s).join(' ').replace(/\s+/g, ' ') };
}
const squash = (s) => s.replace(/\s+/g, ' ').trim();
/** No drawn line runs past the right margin of the A4 page (210 mm wide, 18 mm margin). */
const assertNoOverflow = (pdf) => { for (const d of pdf.drawn) if (!d.align) assert.ok(d.x + d.width <= 193, `tekst loopt buiten de pagina: "${d.s}" (${(d.x + d.width).toFixed(1)} mm)`); };
const NEW_HOME = { Q01: 'eigenaar', Q02: 'halfopen', Q03: 'vanaf2021', BJ00: '2023', O01: '150-199', Q34: 'b', B01: 'ja', B02: 'beoordelen', B03: ['garage', 'duiventil'], DI01: 'recent', MI01: 'ja', G01: 'hr-dubbel',
  H01: ['warmtepomp'], H02: '0-5', Q40: 'conform', Q41: 'geen', Q30: 'haar', V01: 'C', Q39: 'normaal', Q46: ['asbest', 'zonnepanelen', 'schilder', 'zolder'], Q48: 'ja' };
const doc = (r, id, from = 'v233') => r[from].documents.find((d) => d.id === id);
const future = (r) => r.v240.plan.future.flatMap((p) => p.items).join(' ');
const AMBIGUOUS = /undefined|\bnull\b|\[object|NaN|\{\{|TODO|placeholder/;
/** Every text a visitor can read in the snapshot (stored answers and ids excluded). */
const visible = (r) => { const out = []; const walk = (v, k) => { if (typeof v === 'string') { if (!['id', 'icon', 'status', 'content', 'domain', 'code'].includes(k)) out.push(v); } else if (Array.isArray(v)) v.forEach((x) => walk(x, k)); else if (v && typeof v === 'object') for (const [key, x] of Object.entries(v)) if (!['answers', 'answerLabels', 'context'].includes(key)) walk(x, key); }; walk(r, ''); return out.join(' \n '); };

test('report 2.4.1, owner with a conforming inspection report and four planned works: card, conclusion and plan agree', async () => {
  const a = fill(NEW_HOME);
  assert.deepEqual([a.Q40, a.Q41, a.V01, a.Q39, a.Q30, a.Q48], ['conform', 'geen', 'C', 'normaal', 'haar', 'ja']);
  assert.equal(toLegacy(a).Q40, 'conform');
  const r = composeReport241(a), old = composeReport240(toLegacy(a));
  assert.equal(old.answers.Q40, undefined, 'the old model drops the report nobody asked about there');

  // Decisions, priorities, advice, budget indication and drone are exactly those of the frozen composition.
  assert.equal(decisions(r), decisions(old));
  assert.deepEqual(r.v240.plan.priorities.map((p) => p.title), old.v240.plan.priorities.map((p) => p.title));
  assert.deepEqual([r.v23.recommendation.productId, r.v23.recommendation.reasonCode, r.v23.recommendation.price, r.v23.recommendation.secondary, r.drone], [old.v23.recommendation.productId, old.v23.recommendation.reasonCode, old.v23.recommendation.price, old.v23.recommendation.secondary, old.drone]);
  assert.deepEqual(r.v23.recommendation, old.v23.recommendation, 'the advice is stored unchanged');
  assert.deepEqual([r.v23.recommendation.productId, r.v23.recommendation.availability, r.v23.recommendation.ctaLabel, r.v23.recommendation.price], ['online-budgetindicator', 'coming_soon', 'Binnenkort beschikbaar', 39.99]);
  assert.deepEqual(r.safety, old.safety);

  // 1) Document card from the real Q40 answer, the same in every stored document list.
  const card = doc(r, 'DOC-KEURING');
  assert.deepEqual([card.status, card.statusLabel, card.contentLabel], ['beschikbaar', 'Beschikbaar', 'Conform volgens uw antwoord']);
  assert.equal(card.note, 'U meldt een recent keuringsverslag met een conform resultaat. DIMAC heeft dit verslag niet ingezien.');
  for (const from of ['v23', 'v232']) assert.deepEqual([doc(r, 'DOC-KEURING', from).statusLabel, doc(r, 'DOC-KEURING', from).note], ['Beschikbaar', card.note]);
  assert.doesNotMatch(JSON.stringify([r.v23.documents, r.v232.documents, r.v233.documents].map((ds) => ds.find((d) => d.id === 'DOC-KEURING'))), /ontbrekend|verifiëren|Onbekend/);
  // 2.4.1 correction (E1–E3): an existing report always reaches the model, so the separate context block is no longer needed.
  assert.equal(r.answers.Q40, 'conform');
  assert.equal(r.v241.topics.find((t) => t.id === 'CTX-KEURING'), undefined);
  assert.equal(r.v240.parts.find((p) => p.id === 'elektriciteit').text, 'Er zijn geen gekende problemen met de elektriciteit en u meldt een recent, conform keuringsverslag. Het verslag bevestigt de toestand op het moment van de keuring; lees het na op opmerkingen en geldigheidsduur.');
  // A known label is not a known report.
  const epc = doc(r, 'DOC-EPC');
  assert.deepEqual([epc.statusLabel, epc.contentLabel], ['Nog te verifiëren', 'Alleen het label is gekend']);
  assert.match(epc.note, /^U kent het label \(B\)\. Of u ook over het volledige verslag beschikt, is niet bevestigd\./);
  assert.doesNotMatch(JSON.stringify(r.v233.documents), /Inhoud gekend/);

  // 2) Conclusion and action plan name the four works really chosen, in a sensible order.
  assert.match(r.v233.conclusion, /U overweegt asbestverwijdering, zonnepanelen en thuisbatterij, zolderinrichting en schilder- en behangwerken\./);
  assert.doesNotMatch(r.v233.conclusion, /interieur/);
  assert.match(r.v233.conclusion, /U wilt inzicht krijgen in de mogelijke kosten\./);
  assert.deepEqual(r.v240.plan.future.map((p) => p.title), ['Onderzoek en voorbereiding', 'Technische installaties', 'Indeling en binnenafwerking']);
  assert.deepEqual(r.v240.plan.future.map((p) => p.items), [
    ['Laat vóór de geplande asbestverwijdering door een bevoegde deskundige nagaan welke materialen onderzocht moeten worden en hoe ze veilig verwijderd kunnen worden. Of en waar er asbest aanwezig is, volgt niet uit uw antwoorden.'],
    ['Bereid de zonnepanelen en thuisbatterij voor: laat nagaan of het dak en de elektrische installatie daarvoor geschikt zijn.'],
    ['Plan de zolderinrichting na de werken aan dak, isolatie en technieken die daarvoor nodig zijn, zodat de afwerking niet opnieuw geopend moet worden.', 'Voer de schilder- en behangwerken uit als laatste afwerking.'],
  ]);
  assert.deepEqual(r.v232.phases.map((p) => p.items), r.v240.plan.future.map((p) => p.items), 'both stored plans agree');
  assert.doesNotMatch(future(r), /interieurafwerking|zelf verwijder|verwijder(t)? u/i);
  const plans = r.v241.topics.find((t) => t.id === 'CTX-PLANNEN').text;
  assert.equal(plans, 'U overweegt: asbestverwijdering, zonnepanelen en thuisbatterij, zolderinrichting en schilder- en behangwerken. Een zinvolle volgorde voor deze werken vindt u in uw praktische actieplan.');
  assert.doesNotMatch(prose(r), /Het aantal gekozen werken|bepaalt de aanbeveling/);

  // Ventilation system C is named as system C; nothing about filters, no diagnosis by the visitor.
  const vent = r.v240.parts.find((p) => p.id === 'ventilatie').text;
  assert.equal(vent, 'U meldt geen gekende problemen met de werking van het ventilatiesysteem (systeem C). Regelmatig onderhoud volgens de voorschriften van de fabrikant helpt om dat zo te houden.');
  assert.match(r.v241.topics.find((t) => t.id === 'CTX-VENTILATIE').text, /systeem C: verse lucht via roosters/);
  assert.doesNotMatch(prose(r), /filters|mechanische ventilatie|werkt volgens u zonder problemen/);
  // New title; the stable hairline cracks stay a limited signal.
  assert.equal(r.v240.parts.find((p) => p.id === 'constructie').title, 'Scheuren en verzakkingen');
  assert.doesNotMatch(JSON.stringify([r.v240.parts.map((p) => p.title), r.v23.domains.map((d) => d.title)]), /vervormingen/);
  assert.doesNotMatch(visible(r), AMBIGUOUS);

  // The PDF is drawn from the same snapshot: the extracted text holds the same card, conclusion and plan.
  const pdf = await pdfWithText(r);
  assert.equal(pdf.head, '%PDF');
  assert.ok(pdf.pages >= 6 && pdf.pages <= 16 && pdf.size < 1_000_000, `${pdf.pages} pages, ${pdf.size} bytes`);
  for (const expected of [r.v233.conclusion, card.note, card.contentLabel, epc.contentLabel, ...r.v240.plan.future.flatMap((p) => [p.title, ...p.items]), plans, vent, 'Scheuren en verzakkingen'])
    assert.ok(pdf.text.includes(squash(expected)), `ontbreekt in de PDF: ${expected}`);
  assert.doesNotMatch(pdf.text, /Een ontbrekend verslag bewijst geen|Inhoud gekend|interieurafwerking|Het aantal gekozen werken|Scheuren en vervormingen|filters/);
  assert.doesNotMatch(pdf.text, AMBIGUOUS);
  assertNoOverflow(pdf);
  // The two short labels on a document card fit inside the card (two cards per row).
  for (const d of pdf.drawn.filter((x) => [card.contentLabel, epc.contentLabel, card.statusLabel, epc.statusLabel].includes(x.s))) assert.ok(d.width <= 74, `${d.s}: ${d.width.toFixed(1)} mm`);
});

test('report 2.4.1, inspection report: available conform, not conform with severity, result unknown, missing and unknown stay distinct', () => {
  const card = (over) => { const r = composeReport241(fill({ ...NEW_HOME, ...over })); return { r, d: doc(r, 'DOC-KEURING') }; };
  for (const Q01 of ['eigenaar', 'koper', 'interesse']) {
    const seen = new Set();
    for (const [over, status, content, note] of [
      [{ Q40: 'conform' }, 'Beschikbaar', 'Conform volgens uw antwoord', /conform resultaat\. DIMAC heeft dit verslag niet ingezien\./],
      [{ Q40: 'nietconform', Q40B: 'inbreuken' }, 'Beschikbaar', 'Niet conform: belangrijke inbreuken', /niet conform is, met belangrijke inbreuken\. .*vakbekwaam elektricien.*erkend controleorganisme/],
      [{ Q40: 'nietconform', Q40B: 'beperkt' }, 'Beschikbaar', 'Niet conform: beperkte opmerkingen', /niet conform is, met beperkte opmerkingen\./],
      [{ Q40: 'nietconform', Q40B: 'onbekend' }, 'Beschikbaar', 'Niet conform, ernst niet gekend', /hoe ernstig de opmerkingen zijn, is niet gekend/],
      [{ Q40: 'resultaatonbekend' }, 'Beschikbaar', 'Resultaat nog na te lezen', /u kent het resultaat niet/],
      [{ Q40: 'nee' }, 'Niet beschikbaar', null, /^Er is volgens u geen recent keuringsverslag\. Een ontbrekend verslag bewijst geen technisch defect\.$/],
      [{ Q40: 'onbekend' }, 'Onbekend', null, /^U weet niet of er een recent keuringsverslag is\./],
    ]) {
      const { r, d } = card({ Q01, ...over });
      const where = `${Q01} ${JSON.stringify(over)}`;
      assert.deepEqual([d.statusLabel, d.contentLabel], [status, content], where);
      assert.match(d.note, note, where);
      seen.add(`${d.statusLabel}|${d.contentLabel}`);
      // Same card in every stored list, and the frozen decisions are untouched.
      for (const from of ['v23', 'v232']) assert.deepEqual([doc(r, 'DOC-KEURING', from).statusLabel, doc(r, 'DOC-KEURING', from).note], [d.statusLabel, d.note], where);
      // The frozen decisions are untouched, except that a non-conforming report now counts with its existing weight
      // (4 or 8) on every route (2.4.1 correction E1–E3); that case is checked in quickscan-241-corrections.test.js.
      const weighted = over.Q40 === 'nietconform' && over.Q40B !== 'onbekend' && Q01 !== 'koper';
      if (!weighted) assert.equal(decisions(r), decisions(composeReport240(toLegacy(r.v241.answers))), where);
      else assert.equal(r.domainScores.T, over.Q40B === 'inbreuken' ? 8 : 4, where);
      assert.equal(r.safety.length, 0, where);
      const all = prose(r);
      // Never a suggestion of conformity when the result is not known or not conform, and never a claim that DIMAC checked it.
      if (over.Q40 !== 'conform') assert.doesNotMatch(JSON.stringify([d, r.v240.parts.find((p) => p.id === 'elektriciteit')]), /conform resultaat|gunstig|, conform keuringsverslag/, where);
      assert.doesNotMatch(all, /DIMAC heeft (dit|het) verslag (gecontroleerd|nagekeken|geverifieerd)/, where);
      // A report that exists is never asked for as if it were missing.
      if (['nietconform', 'resultaatonbekend'].includes(over.Q40)) assert.doesNotMatch(all, /Vraag het elektrische keuringsverslag op|Vraag de elektrische documenten op|of er een recent keuringsverslag van de elektrische installatie is|Een ontbrekend verslag bewijst geen/, where);
      if (over.Q40 === 'conform') assert.doesNotMatch(all, /Een ontbrekend verslag bewijst geen|geen recent keuringsverslag/, where);
    }
    assert.equal(seen.size, 7, 'seven distinct cards');
  }
  // The building part no longer contradicts the card for an owner without reported problems.
  assert.equal(card({ Q40: 'nietconform', Q40B: 'inbreuken' }).r.v240.parts.find((p) => p.id === 'elektriciteit').text, 'U meldt zelf geen problemen met de elektriciteit. Het keuringsverslag vermeldt volgens u belangrijke inbreuken.');
  assert.equal(card({ Q40: 'nee' }).r.v240.parts.find((p) => p.id === 'elektriciteit').text, 'Er zijn geen gekende problemen met de elektriciteit.');
  // A buyer who has the report but not its result is told to read it, not to ask for it.
  const buyer = card({ Q01: 'koper', Q40: 'resultaatonbekend', Q46: ['elektriciteit'] }).r;
  assert.ok(buyer.v240.plan.documents.some((x) => x.title === 'Lees het elektrische keuringsverslag na'));
  assert.match(buyer.v240.parts.find((p) => p.id === 'elektriciteit').text, /Nog te verduidelijken is het resultaat van het keuringsverslag van de elektrische installatie\./);
  // Pure helpers: unanswered stays untouched, a keuring listed among the documents without a recent report is only "to verify".
  assert.equal(inspectionDoc241({}), null);
  assert.deepEqual([inspectionDoc241({ Q40: 'nee', Q06: ['keuring'] }).status, inspectionDoc241({ Q40: 'nee', Q06: ['keuring'] }).contentLabel], ['verifieren', null]);
});

test('report 2.4.1, EPC card: label only, listed report, old EPC without label and no EPC', () => {
  assert.deepEqual([epcDoc241({ Q34: 'b' }).status, epcDoc241({ Q34: 'b' }).contentLabel], ['verifieren', 'Alleen het label is gekend']);
  const listed = epcDoc241({ Q34: 'a', Q35: '2021', Q06: ['epc'] });
  assert.deepEqual([listed.status, listed.contentLabel], ['beschikbaar', 'Label gekend']);
  assert.match(listed.note, /^U kent het label \(A, uit 2021\) en duidt het EPC aan bij de beschikbare documenten\./);
  assert.deepEqual([epcDoc241({ Q34: 'geenlabel' }).status, epcDoc241({ Q34: 'geenlabel' }).contentLabel], ['verifieren', 'Ouder EPC zonder label']);
  assert.equal(epcDoc241({ Q34: 'geen' }).status, 'niet-beschikbaar');
  assert.equal(epcDoc241({ Q34: 'onbekend' }), null);
  for (const over of [{}, { Q01: 'koper', Q06: ['epc'], Q35: '2021' }, { Q01: 'interesse', Q34: 'geenlabel' }, { Q34: 'geen' }]) {
    const r = composeReport241(fill({ ...NEW_HOME, ...over }));
    assert.doesNotMatch(JSON.stringify(r.v233.documents), /Inhoud gekend/, JSON.stringify(over));
    assert.equal(doc(r, 'DOC-EPC').statusLabel, doc(r, 'DOC-EPC', 'v232').statusLabel);
  }
});

test('report 2.4.1, planned works without an old equivalent, apartments and long lists: named once, grouped, never "no plans"', async () => {
  const report = (over) => composeReport241(fill({ ...NEW_HOME, ...over }));
  // A single work the old model does not know: the conclusion and the plan still name it.
  const solar = report({ Q46: ['zonnepanelen'] });
  assert.deepEqual(toLegacy(solar.v241.answers).Q46, ['geen']);
  assert.match(solar.v233.conclusion, /U overweegt zonnepanelen en thuisbatterij\./);
  assert.deepEqual(solar.v240.plan.future.map((p) => p.title), ['Technische installaties']);
  assert.equal(solar.profile.find((p) => p.label === 'Geplande werken').value, 'Zonnepanelen en thuisbatterij');
  assert.doesNotMatch(prose(solar), /geen concrete renovatieplannen|geen plannen/i);
  // Still to decide, or no plans: no invented works and no plan.
  for (const Q46 of [['nogtebepalen'], ['geen']]) { const r = report({ Q46 }); assert.doesNotMatch(r.v233.conclusion, /U overweegt/); assert.deepEqual(r.v240.plan.future, []); }
  assert.doesNotMatch(prose(report({ Q46: ['nogtebepalen'] })), /geen concrete renovatieplannen|geen plannen/i);
  assert.equal(plannedSentence241({ Q02: 'open', Q46: ['geen'] }), null);
  // A bathroom is named as a bathroom, a kitchen as a kitchen; a buyer keeps the purchase sentence.
  const buyer = report({ Q01: 'koper', Q46: ['badkamer', 'keuken'] });
  assert.match(buyer.v233.conclusion, /mogelijke aankoop voor[^.]*\. U overweegt badkamerrenovatie en keukenrenovatie\./);
  assert.match(future(buyer), /Plan de badkamerrenovatie vóór de afwerking/);
  assert.match(future(buyer), /Voer de keukenrenovatie uit na de technische voorbereiding\./);
  assert.doesNotMatch(future(buyer), /sanitair|interieurafwerking/);
  // Apartment: only private works (Q46A), the VME advice is untouched.
  const apt = report({ Q02: 'appartement', Q46A: ['asbest', 'airco', 'schilder'] });
  assert.match(apt.v233.conclusion, /U overweegt asbestverwijdering, airconditioning en schilder- en behangwerken\./);
  assert.match(future(apt), /geplande asbestverwijdering.*de airconditioning.*schilder- en behangwerken uit als laatste afwerking/);
  assert.equal(decisions(apt), decisions(composeReport240(toLegacy(apt.v241.answers))));
  assert.deepEqual(apt.v23.coOwnership, composeReport240(toLegacy(apt.v241.answers)).v23.coOwnership);

  // All 33 concrete works: grouped by theme, each named exactly once, nothing counted, nothing cut off.
  const all = Q237.map.Q46.options.map((o) => o.id).filter((id) => !['geen', 'nogtebepalen'].includes(id));
  assert.equal(all.length, 33);
  const big = report({ Q46: all });
  assert.equal(decisions(big), decisions(composeReport240(toLegacy(big.v241.answers))));
  assert.match(big.v233.conclusion, /U overweegt een volledige totaalrenovatie, met werken in verschillende domeinen: structuur en uitbreiding, buitenschil, technieken, binnenafwerking en buitenaanleg\./);
  assert.ok(big.v233.conclusion.length < 520, `${big.v233.conclusion.length} tekens`);
  const topic = big.v241.topics.find((t) => t.id === 'CTX-PLANNEN').text;
  assert.match(topic, /^U overweegt werken in verschillende domeinen\. Structuur en uitbreiding: /);
  for (const o of Q237.map.Q46.options.filter((x) => all.includes(x.id))) assert.equal(topic.split(o.label.charAt(0).toLowerCase() + o.label.slice(1)).length - 1, 1, `${o.label} één keer`);
  assert.deepEqual(big.v240.plan.future.map((p) => p.title), ['Onderzoek en voorbereiding', 'Vocht, buitenschil en isolatie', 'Technische installaties', 'Indeling en binnenafwerking', 'Buitenaanleg']);
  const items = big.v240.plan.future.flatMap((p) => p.items);
  assert.equal(new Set(items).size, items.length, 'no action twice');
  assert.ok(items.length <= 22, `${items.length} acties`);
  for (const once of ['zonnepanelen', 'schilder- en behangwerken', 'asbestverwijdering', 'zolderinrichting', 'tuin- en omgevingswerken', 'keukenrenovatie']) assert.equal(items.join(' ').split(once).length - 1, 1, once);
  assert.doesNotMatch(prose(big), /Het aantal gekozen werken|\b33\b werken|interieurafwerking/);
  assert.equal(futurePhases241({ Q02: 'open', Q46: ['geen'] }, []).length, 0);
  const pdf = await pdfWithText(big);
  assert.ok(pdf.pages >= 6 && pdf.pages <= 16 && pdf.size < 1_000_000, `${pdf.pages} pages, ${pdf.size} bytes`);
  for (const expected of [big.v233.conclusion, topic, ...items]) assert.ok(pdf.text.includes(squash(expected)), `ontbreekt in de PDF: ${expected}`);
  assertNoOverflow(pdf);
  assert.doesNotMatch(pdf.text, AMBIGUOUS);
});

test('report 2.4.1, ordinary cases keep their decisions, priorities and advice; other ventilation systems keep their wording', () => {
  for (const [name, legacy] of Object.entries(CASES)) {
    const a = equivalent237(legacy), r = composeReport241(a), old = composeReport240(toLegacy(a));
    assert.equal(decisions(r), decisions(old), name);
    assert.deepEqual(r.v240.plan.priorities.map((p) => p.title), old.v240.plan.priorities.map((p) => p.title), name);
    assert.deepEqual(r.v240.plan.order, old.v240.plan.order, name);
    assert.deepEqual([r.v23.recommendation.price, r.v23.recommendation.ctaPath, r.v23.recommendation.secondary?.productId ?? null, r.drone], [old.v23.recommendation.price, old.v23.recommendation.ctaPath, old.v23.recommendation.secondary?.productId ?? null, old.drone], name);
    assert.deepEqual(r.v23.documents.map((d) => d.id), old.v23.documents.map((d) => d.id), name);
    assert.deepEqual(r.v233.documents.map((d) => d.id), old.v233.documents.map((d) => d.id), name);
    assert.doesNotMatch(JSON.stringify([r.v240.parts.map((p) => p.title), r.v23.domains.map((d) => d.title)]), /vervormingen/, name);
    assert.doesNotMatch(visible(r), AMBIGUOUS, name);
  }
  const vent = (V01, Q39) => composeReport241(fill({ ...NEW_HOME, V01, Q39 })).v240.parts.find((p) => p.id === 'ventilatie').text;
  assert.match(vent('D', 'defect'), /^U meldt een gekend probleem of defect aan het ventilatiesysteem \(systeem D\)\./);
  assert.match(vent('Cplus', 'beperkt'), /^De werking van het ventilatiesysteem \(systeem C\+\) lijkt beperkt of onduidelijk\./);
  const limited = prose(composeReport241(fill({ ...NEW_HOME, V01: 'Cplus', Q39: 'beperkt' })));
  assert.match(limited, /Laat het luchtdebiet, de afzuigpunten en de onderhoudstoestand controleren\./);
  assert.doesNotMatch(limited, /filters|mechanische (ventilatie|systeem)/);
  assert.match(vent('roosters', 'normaal'), /^De natuurlijke ventilatie werkt volgens u zonder problemen\./);
  // Stored reports of earlier versions keep their title and wording.
  assert.equal(composeReport240(CASES.TC01).v240.parts.find((p) => p.id === 'constructie')?.title ?? 'Scheuren en vervormingen', 'Scheuren en vervormingen');
});
