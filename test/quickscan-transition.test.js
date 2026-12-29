import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isSubmittable, visibleQuestions } from '../supabase/functions/_shared/quickscan/engine.ts';
import { composeReport, composeReport237 } from '../supabase/functions/_shared/quickscan/report.ts';
import { classifySubmission, responsesFor, QUESTIONS_236_CUTOVER } from '../supabase/functions/quickscan-submit/responses.ts';
const BEFORE = QUESTIONS_236_CUTOVER - 60_000, AFTER = QUESTIONS_236_CUTOVER + 60_000;
const questionVersionFor = (a, startedAt = BEFORE, v) => classifySubmission(a, startedAt, v).questionVersion;
const fixtures = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));

// TC02 werd onder vragen 2.3.5 zonder V01 ingevuld: precies een openstaande oude sessie.
const oldSession = fixtures.TC02.answers;
const newSession = { ...fixtures.TC02.answers, V01: 'natuurlijk', Q39: 'beperkt' };

test('overgang: oude 2.3.5-sessie zonder V01 is inzendbaar, wordt als 2.3.5 geregistreerd en krijgt geen fictief antwoord', () => {
  assert.equal(oldSession.V01, undefined);
  assert.ok(visibleQuestions(oldSession).some((q) => q.id === 'V01'));
  assert.equal(isSubmittable(oldSession), true);
  assert.equal(questionVersionFor(oldSession), 'qs-questions-2.3.5');
  for (const compose of [composeReport237, composeReport]) {
    const r = compose(oldSession);
    assert.equal(r.answers.V01, undefined);
    assert.ok(!responsesFor(r.answers, 'x').some((x) => x.question_id === 'V01' || x.question_id === 'Q39'));
    assert.equal(r.scoreInternal, 8);
  }
});
test('overgang: nieuwe 2.3.6-sessie — ventilatie-antwoorden worden verwerkt in score en opgeslagen, met 2.3.7- én 2.3.8-compositie', () => {
  assert.equal(isSubmittable(newSession), true);
  assert.equal(questionVersionFor(newSession, AFTER, 'qs-questions-2.3.6'), 'qs-questions-2.3.6');
  assert.equal(questionVersionFor(newSession, AFTER), 'qs-questions-2.3.6');
  for (const compose of [composeReport237, composeReport]) {
    const r = compose(newSession);
    assert.equal(r.answers.V01, 'natuurlijk'); assert.equal(r.answers.Q39, 'beperkt');
    assert.equal(r.domainScores.T, 3); assert.equal(r.scoreInternal, 12);
    const rows = responsesFor(r.answers, questionVersionFor(newSession, AFTER, 'qs-questions-2.3.6'));
    assert.deepEqual(rows.find((x) => x.question_id === 'V01'), { question_id: 'V01', answer_value: 'natuurlijk', question_version: 'qs-questions-2.3.6' });
    assert.ok(rows.some((x) => x.question_id === 'Q39'));
  }
});
test('overgang: huis waarvoor V01 onder 2.3.5 niet gevraagd werd, verliest V01 niet meer', () => {
  const a = { ...fixtures.TC01.answers, V01: 'mechanisch', Q39: 'normaal' };
  const r = composeReport237(a);
  assert.equal(r.answers.V01, 'mechanisch');
});
test('overgang: een onvolledige sessie blijft geweigerd; alleen V01 mag ontbreken', () => {
  const { Q01, ...rest } = oldSession;
  assert.equal(isSubmittable(rest), false);
});

test('overgang: een nieuwe sessie zonder V01 wordt nooit als oude sessie aanvaard', () => {
  assert.deepEqual(classifySubmission(oldSession, AFTER, 'qs-questions-2.3.6'), { ok: false, questionVersion: 'qs-questions-2.3.6' });
  assert.equal(classifySubmission(oldSession, AFTER).ok, false);
  assert.equal(classifySubmission(oldSession, BEFORE, 'qs-questions-2.3.6').ok, false);
  assert.deepEqual(classifySubmission(oldSession, BEFORE), { ok: true, questionVersion: 'qs-questions-2.3.5' });
});
test('overgang: een werkelijk onvolledige nieuwe sessie wordt geweigerd', () => {
  const { Q46A, ...rest } = newSession;
  assert.equal(classifySubmission(rest, AFTER, 'qs-questions-2.3.6').ok, false);
  const { Q39, ...noQ39 } = newSession;
  assert.equal(classifySubmission(noQ39, AFTER, 'qs-questions-2.3.6').ok, false);
});
test('overgang: de frontend stuurt zijn vragenversie mee bij inzending', async () => {
  const wizard = await readFile(new URL('../src/frontend/v14/quickscan.js', import.meta.url), 'utf8');
  assert.match(wizard, /questionVersion:mode14\.questionVersion/);
  const mode = await readFile(new URL('../src/frontend/v14/quickscan-mode.js', import.meta.url), 'utf8');
  assert.match(mode, /questionVersion: engine\.QUESTION_VERSION/, 'de gewone route stuurt de versie van de live vragenlijst');
});
