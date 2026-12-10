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
