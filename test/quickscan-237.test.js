import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { jsPDF } from 'jspdf';
import { BRAND } from '../supabase/functions/_shared/brand/assets.js';
import { QUESTIONS, SKIP, isComplete } from '../supabase/functions/_shared/quickscan/engine.ts';
import { composeReport239 } from '../supabase/functions/_shared/quickscan/report239.ts';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
import { AcuteSafetyError, resolveAcuteSafety, SAFETY_ERROR_CODE } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { PRODUCTS } from '../supabase/functions/_shared/quickscan/catalog.ts';
import { Q237, QUESTIONS_237, QUESTION_VERSION_237, YEAR_RANGES } from '../supabase/functions/_shared/quickscan/v237/questions237.ts';
import { toLegacy, upgradeFrom236, legacyBuildPeriod, NEW_ONLY_237 } from '../supabase/functions/_shared/quickscan/v237/normalize237.ts';
import { composeReport241, REPORT_VERSION_241 } from '../supabase/functions/_shared/quickscan/v237/report241.ts';
import { coverage237 } from '../supabase/functions/_shared/quickscan/v237/context237.ts';
import { prepareSubmission237, validateAnswers237, sameAnswers237, isSubmission237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';
import { HEATING_MAINTENANCE, LEGAL_237_VERIFIED_AT } from '../supabase/functions/_shared/quickscan/v237/legal237.ts';
import { renderSnapshotPdf as render241 } from '../supabase/functions/_shared/quickscan/pdf/render241.ts';
import { renderSnapshotPdf as render240 } from '../supabase/functions/_shared/quickscan/pdf/render240.ts';
import { validateQuickscan } from '../supabase/functions/quickscan-submit/validation.ts';
import { classifySubmission, responsesFor } from '../supabase/functions/quickscan-submit/responses.ts';
import { CONFLICT_ERROR, sameSubmission } from '../supabase/functions/_shared/quickscan/persist.ts';
import { presentProduct } from '../src/data/quickscanCopy.ts';
import { transpileTypescript } from '../scripts/transpile-typescript.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const fx = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
const tc06 = JSON.parse(await readFile(new URL('./fixtures/quickscan-tc06.json', import.meta.url), 'utf8'));
const CASES = { TC01: fx.TC01.answers, TC02: fx.TC02.answers, TC03: fx.TC03.answers, TC04: fx.TC04.answers, TC06: tc06.answers };
const list = (v) => (v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]);
const decisions = (r) => JSON.stringify([r.scoreInternal, r.category.id, r.level, r.domainScores, r.coverage, r.safety.map((s) => [s.id, s.collective]), r.v23.recommendation.productId, r.v23.recommendation.reasonCode, r.v23.recommendation.price, r.v23.recommendation.ctaPath, r.drone, r.v23.findings.map((f) => f.id), r.v23.connections.map((c) => c.id), r.unknown.level, r.ruleVersion]);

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
    if (q.input === 'year' && r() < 0.5) { const [min, max] = q.yearRange ? q.yearRange(active) : [1900, 2020]; return String(Math.min(Math.min(max, 2026), Math.max(min, 1900 + Math.floor(r() * 125)))); }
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
test('the deployed functions import nothing of questionnaire 2.3.7 or report 2.4.x, and their files are untouched', async () => {
  const recorded = JSON.parse(await readFile(new URL('./fixtures/quickscan-active-chain-hashes.json', import.meta.url), 'utf8')).files;
  const chain = [...new Set([...importClosure('supabase/functions/quickscan-submit/index.ts'), ...importClosure('supabase/functions/contact-submit/index.ts')])].sort();
  assert.deepEqual(chain, Object.keys(recorded).sort(), 'the import chain of a deployed function changed: Lovable would deploy it');
  for (const file of chain) {
    assert.equal(/v237|24[01]|content240|library240/.test(file), false, `${file} must stay outside the active chain`);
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
  assert.match(r.v241.topics.find((t) => t.id === 'CTX-ASBEST').text, /asbesthoudende toepassingen/);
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
  for (const v of ['roosters', 'A', 'B', 'C', 'Cplus', 'D', 'lokaal', 'geen', 'andere']) assert.equal(vis(v), true, v);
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
    for (const [q, v] of Object.entries(toLegacy(a))) if (v !== SKIP) assert.deepEqual(r.answers[q] === undefined ? undefined : list(r.answers[q]).filter((id) => !list(v).includes(id)), r.answers[q] === undefined ? undefined : [], `${q} (seed ${seed})`);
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
const load = async (name) => { assert.ok(pdfAssetFiles[name], `unknown PDF asset ${name}`); return Uint8Array.from(await readFile(path.join(root, pdfAssetFiles[name]))).buffer; };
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

// ---------- prepared server activation ----------
test('the activation patch applies cleanly to the current server files and the patched handler works end to end', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'qs237-'));
  try {
    await cp(path.join(root, 'supabase/functions'), path.join(dir, 'supabase/functions'), { recursive: true });
    execFileSync('patch', ['-p1', '--forward', '--fuzz=0', '-i', path.join(root, 'docs/quickscan-2.3.7-activering.patch')], { cwd: dir, stdio: 'pipe' });
    const patched = (f) => readFileSync(path.join(dir, 'supabase/functions', f), 'utf8');
    assert.match(patched('_shared/quickscan/send-report.ts'), /"qs-report-2\.4\.1" \? render241/);
    // Patched request validation: more than twelve values only for 2.3.7.
    const validation = await import(`${pathToFileURL(path.join(dir, 'supabase/functions/quickscan-submit/validation.ts')).href}?patched`);
    const all = Q237.map.Q46.options.filter((o) => !o.exclusive).map((o) => o.id);
    const person = { firstName: 'Fictief', lastName: 'Persoon', email: 'fictief@example.com', municipality: 'Diest', marketingConsent: false, startedAt: Date.now() - 60_000 };
    assert.equal(validation.validateQuickscan({ ...person, questionVersion: QUESTION_VERSION_237, answers: { Q46: all } }).success, true);
    assert.equal(validation.validateQuickscan({ ...person, questionVersion: 'qs-questions-2.3.6', answers: { Q46: all } }).success, false);
    assert.equal(validateQuickscan({ ...person, questionVersion: QUESTION_VERSION_237, answers: { Q46: all } }).success, false, 'the live (unpatched) server still refuses it: the normal route must stay on 2.3.6');

    const compiled = transpileTypescript(patched('quickscan-submit/index.ts'), 'quickscan-submit.ts').outputText.replace(/^import .*;\s*$/gm, '');
    let handler; const registered = []; let dbCalls = 0, mails = 0;
    const db = { from: () => { dbCalls++; return { select() { return this; }, eq() { return this; }, maybeSingle: async () => ({ data: null }), single: async () => ({ data: null }), upsert: async () => ({}), update: () => ({ eq: async () => ({}) }), insert: async () => ({}) }; } };
    const ports = {
      Deno: { serve: (h) => { handler = h; }, env: { get: () => 'synthetic' } }, corsHeaders: {}, createClient: () => db,
      validateQuickscan: validation.validateQuickscan, classifySubmission, responsesFor, resolveAcuteSafety, SAFETY_ERROR_CODE, composeReport: composeReport239,
      isSubmission237, prepareSubmission237, sameAnswers237,
      MAIL_MODE: 'test', mayReceiveReportMail: () => false, resolveRecipients: () => [], MAIL_SENDER: 'Dimac <info@dimac.be>',
      sendReportMail: async () => { mails++; return { status: 'accepted' }; }, sendMail: async () => { mails++; return { status: 'accepted' }; },
      CONFLICT_ERROR, sameSubmission, findExisting: async () => null, reportNumberFor: async () => 'QS-20261223-FICTIEF1',
      persistQuickscan: async (_store, input) => { registered.push(input); return { ok: true, duplicate: false, snapshot: input.snapshot }; },
    };
    new Function(...Object.keys(ports), compiled)(...Object.values(ports));
    const post = (answers, questionVersion) => handler(new Request('https://example.invalid/quickscan-submit', { method: 'POST', body: JSON.stringify({ ...person, questionVersion, answers }) }));
    const complete = walk237((q, opts) => ({ Q01: 'koper', Q02: 'halfopen', Q46: all, B01: 'ja', B02: 'beoordelen' }[q.id] ?? neutral(q, opts)));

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
    assert.equal(registered[0].responses.every((r) => r.question_version === QUESTION_VERSION_237), true);
    assert.equal(registered[0].responses.find((r) => r.question_id === 'Q46').answer_value.length, 33);
    assert.equal(registered[0].responses.some((r) => r.question_id === 'B02'), true, 'new context answers are stored too');
    assert.equal(sameAnswers237(body.report, complete), true);
    assert.equal(sameAnswers237(body.report, { ...complete, B02: 'nee' }), false);
    assert.equal(mails, 0);

    // The same patched handler still serves the live 2.3.6 questionnaire exactly as before.
    const legacy = await post(CASES.TC01, 'qs-questions-2.3.6');
    assert.equal(legacy.status, 200);
    const legacyBody = await legacy.json();
    assert.equal(legacyBody.report.reportVersion, 'qs-report-2.3.9');
    assert.equal(JSON.stringify(legacyBody.report.v23.recommendation), JSON.stringify(composeReport239(CASES.TC01).v23.recommendation));
    assert.equal(registered[1].responses.every((r) => r.question_version === 'qs-questions-2.3.6'), true);
  } finally { await rm(dir, { recursive: true, force: true }); }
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
  const wizard = readFileSync(path.join(root, 'src/frontend/elements/quickscan.ts'), 'utf8');
  const preview = readFileSync(path.join(root, 'src/lib/quickscanTest237.ts'), 'utf8');
  assert.equal(/integrations\/supabase|fetch\(|functions\.invoke|sessionStorage|localStorage/.test(preview), false);
  assert.match(wizard, /async submitLead\(event: SubmitEvent\) \{\s*event\.preventDefault\(\);\s*if \(this\.testVersion\) return;/);
  assert.match(wizard, /questionVersion: QUESTION_VERSION/, 'the normal route keeps sending the live question version');
  assert.match(wizard, /get sessionKey\(\) \{ return this\.testVersion \? TEST_SESSION_KEY : SESSION_KEY; \}/);
  assert.match(wizard, /<strong>Testversie<\/strong>/);
});
