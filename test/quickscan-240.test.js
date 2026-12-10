import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { composeReport239 } from '../supabase/functions/_shared/quickscan/report239.ts';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
import { AcuteSafetyError } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { CENTRALIZED_SENTENCES } from '../supabase/functions/_shared/quickscan/knowledge/library240.ts';

const fx = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
const tc06 = JSON.parse(await readFile(new URL('./fixtures/quickscan-tc06.json', import.meta.url), 'utf8'));
const cases = { TC01: fx.TC01.answers, TC02: fx.TC02.answers, TC03: fx.TC03.answers, TC04: fx.TC04.answers, TC06: tc06.answers };
const decisions = (r) => JSON.stringify([r.scoreInternal, r.category.id, r.domainScores, r.coverage, r.safety, r.v23.recommendation.productId, r.v23.recommendation.reasonCode, r.v23.recommendation.price, r.drone, r.v23.findings.map((f) => f.id), r.v23.connections.map((c) => c.id), r.v23.actions.map((a) => a.id), r.questionVersion, r.ruleVersion]);
const prose = (r) => JSON.stringify({ ...r, answers: undefined, answerLabels: undefined, limits: undefined });

for (const [name, answers] of Object.entries(cases)) test(`2.4.0 ${name}: identical decisions, only prose changes`, () => {
  const old = composeReport239(answers), neu = composeReport240(answers);
  assert.equal(neu.reportVersion, 'qs-report-2.4.0');
  assert.equal(decisions(neu), decisions(old));
  for (const d of neu.v23.domains) assert.equal(/U vermeldt/.test(d.analysis), false, d.analysis);
  for (const s of CENTRALIZED_SENTENCES) assert.equal(prose(neu).includes(s), false, s);
});

test('TC06 permanent fixture keeps stored decisions (45, verhoogd, Woningscan, no drone)', () => {
  const r = composeReport240(tc06.answers);
  assert.deepEqual([r.scoreInternal, r.category.id, r.v23.recommendation.productId, r.drone], [tc06.stored.score, tc06.stored.category, tc06.stored.package, tc06.stored.drone]);
});

test('TC06: unknown answers become research points instead of "geen bijkomende onzekerheden"', () => {
  const r = composeReport240(tc06.answers);
  assert.equal(/geen bijkomende onzekerheden/.test(prose(r)), false);
  assert.match(r.v23.domains.find((d) => d.code === 'V').analysis, /hoe vaak de vochtplekken optreden/);
});

test('VME: discussed works are never called announced or approved', () => {
  const r = composeReport240(tc06.answers);
  const vme = r.v23.connections.find((c) => c.id === 'LINK-VME-KOSTEN');
  assert.match(vme.text, /besproken, maar nog niet goedgekeurd/);
  assert.equal(/aangekondigd/i.test(vme.text + vme.nodes.map((n) => n.caption).join(' ')), false);
});

test('common-part cracks stay visible at the co-ownership section', () => {
  const r = composeReport240(tc06.answers);
  assert.equal(r.apartment.signals.some((s) => /kleine scheuren in de gemeenschappelijke delen/.test(s)), true);
});

test('recurring problem with mold is not described as established condensation and mold', () => {
  const r = composeReport240({ ...fx.TC01.answers, Q24: 'terugkerend', Q29: 'plaatselijk' });
  const v = r.v23.domains.find((d) => d.code === 'V').analysis;
  assert.equal(/condens en/.test(v), false);
  assert.match(v, /terugkerend vochtprobleem/);
});

test('hairline cracks are not reassured as "geen ernstig signaal"', () => {
  const r = composeReport240({ ...fx.TC01.answers, Q30: 'haar' });
  const s = r.v23.domains.find((d) => d.code === 'S').analysis;
  assert.equal(/geen ernstig/.test(s), false);
  assert.match(s, /evolutie/);
});

test('a good EPC label is never presented as proof of good technical condition', () => {
  const r = composeReport240({ ...fx.TC01.answers, Q34: 'b' });
  assert.match(prose(r), /niets over de bouwtechnische toestand|bevestigt geen goede bouwtechnische toestand/);
  assert.equal(/geen ernstig renovatieprobleem/.test(prose(r)), false);
});

test('acute safety still blocks 2.4.0 composition', () => {
  assert.throws(() => composeReport240({ ...fx.TC01.answers, Q42: 'gas' }), AcuteSafetyError);
  assert.throws(() => composeReport240({ ...fx.TC01.answers, Q41: 'rook' }), AcuteSafetyError);
});

test('closing section is the single central disclaimer and adapts to apartments', () => {
  const apt = composeReport240(tc06.answers), house = composeReport240(fx.TC01.answers);
  assert.match(apt.limits, /^De DIMAC Quickscan biedt een eerste, richtinggevende analyse/);
  assert.match(apt.limits, /basisakte/);
  assert.equal(/basisakte/.test(house.limits), house.answers.Q02 === 'appartement');
});

// ---------- Correctieronde 2.4.0 ----------
import { QUESTIONS } from '../supabase/functions/_shared/quickscan/engine.ts';
import { LIB, RESEARCH, HANDLING, DISCLAIMER_PATTERNS, vmeStatus } from '../supabase/functions/_shared/quickscan/knowledge/library240.ts';
import { heating240, sentences, Writer } from '../supabase/functions/_shared/quickscan/content240.ts';
const base = fx.TC01.answers;
const dom = (r, c) => r.v23.domains.find((d) => d.code === c).analysis;

test('heating: age belongs only to the explicit main heating (H01B)', () => {
  const t = heating240({ H01: ['gas', 'hout'], H01B: 'hout', H02: 'gt20', Q42: 'normaal' });
  assert.match(t, /De hoofdverwarming is de hout- of pelletverwarming, meer dan twintig jaar oud\./);
  assert.match(t, /Daarnaast gebruikt u de aardgasverwarming; de opgegeven leeftijd geldt alleen voor de hoofdverwarming\./);
  assert.equal(/aardgasverwarming is meer dan/.test(t), false);
});
test('heating: multiple systems without main get no age and an explicit note', () => {
  const t = heating240({ H01: ['gas', 'elektrisch'], Q42: 'normaal' });
  assert.match(t, /niet gekend/); assert.equal(/jaar oud/.test(t), false);
});
test('heating: collective main with own secondary system, maintenance stays about "the installation"', () => {
  const t = heating240({ H01: ['collectief', 'elektrisch'], H01B: 'collectief', Q44: 'gt3j', Q42: 'normaal' });
  assert.match(t, /hoofdverwarming is de collectieve verwarming/); assert.match(t, /syndicus of de beheerder/);
  assert.match(t, /onderhoud van de verwarmingsinstallatie/); assert.equal(/hoofdverwarming[^.]*onderhoud/.test(t), false);
});
test('moisture: every selected location is interpreted, shared mechanisms combined', () => {
  const r = composeReport240({ ...base, Q24: 'vochtplekken', Q25: ['zolder', 'kelder', 'badkamer'] });
  const v = dom(r, 'V');
  assert.match(v, /onder het dak of op zolder/); assert.match(v, /in de kelder/); assert.match(v, /badkamer/);
});
test('moisture: M01 = nee never excludes hidden infiltration', () => {
  const v = dom(composeReport240({ ...base, Q24: 'vochtplekken', Q25: ['buitenmuur'], M01: 'nee' }), 'V');
  assert.match(v, /sluit een verborgen infiltratie niet uit/);
});
test('VME: explicit A07 status wins over A02, conflicts become an information point', () => {
  assert.deepEqual(vmeStatus('besproken', 'goedgekeurd'), { status: 'goedgekeurd', conflict: true });
  assert.deepEqual(vmeStatus('besproken', undefined), { status: 'besproken', conflict: false });
  assert.deepEqual(vmeStatus('middel', 'uitgevoerd'), { status: 'uitgevoerd', conflict: false });
  const r = composeReport240({ ...tc06.answers, A07: 'goedgekeurd' });
  const t = r.v23.connections.find((c) => c.id === 'LINK-VME-KOSTEN')?.text ?? '';
  if (t) { assert.match(t, /keurde werken/); assert.equal(/nog niet goedgekeurd/.test(t), false); }
  assert.equal(/door alle mede-eigenaars gedragen/.test(prose(r)), false);
});
test('positive answers transfer knowledge without guarantees', () => {
  const r = composeReport240({ ...base, G01: 'hr', Q20: 'geen' });
  assert.match(dom(r, 'B'), /Hoogrendementsglas isoleert duidelijk beter/);
  assert.equal(/garantie|gegarandeerd|geen enkel risico/i.test(dom(r, 'B')), false);
});
test('unknown answers become research points', () => {
  const r = composeReport240({ ...base, G01: 'onbekend' });
  assert.match(dom(r, 'B'), /Nog te verduidelijken is het type beglazing/);
});
test('shared concepts appear once and no consequence sentence repeats across the report', () => {
  for (const a of [tc06.answers, { ...base, Q20: 'tocht', Q22: 'duidelijk', DI01: 'niet', MI01: 'niet', VL02: 'nee' }]) {
    const r = composeReport240(a);
    const all = [...r.v23.domains.map((d) => d.analysis), ...r.v23.connections.map((c) => c.text), r.v23.recommendation.motivation ?? ''].flatMap(sentences).filter((s) => s.length > 40);
    const dup = all.filter((s, i) => all.indexOf(s) !== i);
    assert.deepEqual(dup, []);
  }
  const w = new Writer(); assert.equal(w.once('A. B.') + '|' + w.once('B. C.'), 'A. B.|C.');
});
test('product motivation agrees in number with one or more points', () => {
  const r6 = composeReport240(tc06.answers);
  assert.match(r6.v23.recommendation.motivation, /verdienen verdere aandacht/);
  for (const ans of Object.values(cases)) { const m = composeReport240(ans).v23.recommendation.motivation ?? '';
    assert.equal(/(verdient|verdienen) verdere aandacht/.test(m) && /\b en (verdient)\b/.test(m), false); assert.equal(/aandacht aan \./.test(m), false); }
});
test('no generic disclaimer remains outside the closing section (semantic patterns)', () => {
  for (const a of Object.values(cases)) { const r = composeReport240(a);
    const s = JSON.stringify({ d: r.v23.domains, c: r.v23.connections, f: r.v23.findings.filter((f) => !f.safety), m: r.v23.recommendation.motivation, k: r.v233?.conclusion });
    for (const re of DISCLAIMER_PATTERNS) assert.equal(re.test(s), false, String(re)); }
});
test('coverage audit: every answer option is documented', () => {
  const groups = Object.values(HANDLING).join(' ');
  const missing = [];
  for (const q of QUESTIONS) for (const o of q.options ?? []) {
    const ok = LIB[q.id]?.[o.id] || (o.id === 'onbekend' && RESEARCH[q.id]) || new RegExp(`\\b${q.id}\\b`).test(groups) || ['V01', 'Q39'].includes(q.id);
    if (!ok) missing.push(`${q.id}=${o.id}`);
  }
  assert.deepEqual(missing, []);
});
