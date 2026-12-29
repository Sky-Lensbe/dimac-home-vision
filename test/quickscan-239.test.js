import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolveAcuteSafety, assertNoAcuteSafety, AcuteSafetyError } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { composeReport239 } from '../supabase/functions/_shared/quickscan/report239.ts';
import { composeReport } from '../supabase/functions/_shared/quickscan/report.ts';
import { isSubmission237, prepareSubmission237, sameAnswers237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';
import { validateQuickscan } from '../supabase/functions/quickscan-submit/validation.ts';
import { classifySubmission } from '../supabase/functions/quickscan-submit/responses.ts';
import { transpileTypescript } from '../scripts/transpile-typescript.js';

const combinations = [
  ['none', {}, []], ['gas/CO answer', { Q42: 'gas' }, ['SAFE-01']],
  ['CO/gas confirmation', { Q43: 'ja' }, ['SAFE-01']],
  ['electricity', { Q41: 'rook' }, ['SAFE-02']],
  ['gas and CO', { Q42: 'gas', Q43: 'ja' }, ['SAFE-01']],
  ['gas and electricity', { Q42: 'gas', Q41: 'rook' }, ['SAFE-01', 'SAFE-02']],
  ['CO and electricity', { Q43: 'ja', Q41: 'rook' }, ['SAFE-01', 'SAFE-02']],
  ['all three', { Q42: 'gas', Q43: 'ja', Q41: 'rook' }, ['SAFE-01', 'SAFE-02']],
];
for (const [name, answers, ids] of combinations) test(`2.3.9 acute admission: ${name}`, () => {
  const safety = resolveAcuteSafety(answers);
  assert.deepEqual(safety.ids, ids);
  assert.equal(safety.blocked, ids.length > 0);
  if (ids.length) {
    assert.throws(() => composeReport239(answers), AcuteSafetyError);
    assert.equal(safety.steps.some(s => /Verlaat de woning/.test(s)), true);
    assert.equal(safety.steps.some(s => /hoofdschakelaar|Schakel.*uit/.test(s)), false);
    assert.equal((JSON.stringify([safety.steps, safety.emergency]).match(/112/g) ?? []).length, 1);
    assert.equal(/0800|101|100\b/.test(JSON.stringify([safety.steps, safety.emergency])), false);
  } else assert.doesNotThrow(() => assertNoAcuteSafety(answers));
});
test('correcting one danger cannot unlock another; correcting all unlocks without safety guarantee', () => {
  assert.equal(resolveAcuteSafety({ Q42: 'goed', Q43: 'nee', Q41: 'rook' }).blocked, true);
  assert.equal(resolveAcuteSafety({ Q42: 'goed', Q43: 'nee', Q41: 'goed' }).blocked, false);
});
test('regular defects and priority assessments are not acute admission risks', () => {
  for (const answers of [{ Q30: 'groot', Q31: 'groter' }, { Q30: 'verzakking' }, { Q45: 'lek' }, { Q14: 'los' }, { Q41: 'verouderd', Q42: 'problemen' }]) assert.equal(resolveAcuteSafety(answers).blocked, false);
});
test('2.3.9 preserves every nonacute reference decision and question/rule version', async () => {
  const fixtures = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url)));
  for (const [name, f] of Object.entries(fixtures)) {
    if (resolveAcuteSafety(f.answers).blocked) continue;
    const old = composeReport(f.answers), current = composeReport239(f.answers);
    assert.equal(current.reportVersion, 'qs-report-2.3.9', name);
    assert.equal(current.questionVersion, 'qs-questions-2.3.6');
    assert.equal(current.ruleVersion, 'qs-rules-2.3.4');
    assert.deepEqual({ ...current, reportVersion: old.reportVersion }, old, name);
  }
});
test('real submit handler rejects acute requests before database, reporting or mail (safe injected ports)', async () => {
  const source = await readFile(new URL('../supabase/functions/quickscan-submit/index.ts', import.meta.url), 'utf8');
  const compiled = transpileTypescript(source, 'quickscan-submit.ts').outputText.replace(/^import .*;\s*$/gm, '');
  let handler, touched = 0;
  const forbidden = () => { touched++; throw new Error('Forbidden side effect'); };
  const ports = { Deno: { serve: h => { handler = h; }, env: { get: forbidden } }, corsHeaders: {}, createClient: forbidden, validateQuickscan, classifySubmission, isSubmission237, prepareSubmission237, sameAnswers237, resolveAcuteSafety, SAFETY_ERROR_CODE: 'ACUTE_SAFETY_BLOCK', composeReport: forbidden, MAIL_MODE: 'test', mayReceiveReportMail: forbidden, resolveRecipients: forbidden, sendReportMail: forbidden, sendMail: forbidden, MAIL_SENDER: '', findExisting: forbidden, persistQuickscan: forbidden, reportNumberFor: forbidden, responsesFor: forbidden };
  new Function(...Object.keys(ports), compiled)(...Object.values(ports));
  for (const [name, answers, ids] of combinations.filter(c => c[2].length)) {
    for (const contact of [
      { questionVersion: 'qs-questions-2.3.6', lastName: 'Test', municipality: 'Diest' },
      { questionVersion: 'qs-questions-2.3.7', municipality: '3290' },
    ]) {
      const response = await handler(new Request('https://example.invalid/quickscan-submit', { method: 'POST', body: JSON.stringify({ firstName: 'Synthetic', email: 'synthetic@example.invalid', marketingConsent: false, startedAt: Date.now() - 60000, ...contact, answers }) }));
      assert.equal(response.status, 409, name);
      const body = await response.json();
      assert.equal(body.code, 'ACUTE_SAFETY_BLOCK'); assert.deepEqual(body.safety.ids, ids);
      assert.equal(body.report, undefined);
    }
  }
  assert.equal(touched, 0, 'no database, lead, report or mail call');
});