import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { composeReport239 } from '../supabase/functions/_shared/quickscan/report239.ts';
import { resolveAcuteSafety, SAFETY_ERROR_CODE } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { isSubmission237, prepareSubmission237, sameAnswers237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';
import { validateQuickscan } from '../supabase/functions/quickscan-submit/validation.ts';
import { classifySubmission, responsesFor } from '../supabase/functions/quickscan-submit/responses.ts';
import { CONFLICT_ERROR, sameSubmission } from '../supabase/functions/_shared/quickscan/persist.ts';
import { mayReceiveReportMail } from '../supabase/functions/_shared/quickscan/mail-policy.ts';
import { transpileTypescript } from '../scripts/transpile-typescript.js';

test('een exact duplicaat herstelt een wachtende rapportmail maximaal één keer zonder nieuwe registratie', async () => {
  const fixtures = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
  const snapshot = { ...composeReport239(fixtures.TC01.answers), meta: { ...fixtures.TC01.meta, reportNumber: 'QS-SYNTHETISCH' } };
  const source = await readFile(new URL('../supabase/functions/quickscan-submit/index.ts', import.meta.url), 'utf8');
  const compiled = transpileTypescript(source, 'quickscan-submit.ts').outputText.replace(/^import .*;\s*$/gm, '');
  let handler;
  let deliveryStatus = 'pending';
  let ownerEmail = 'synthetic@example.com';
  let storedSnapshot = snapshot;
  let sends = 0;
  let registrations = 0;
  let updates = 0;
  const db = {
    from(table) {
      assert.equal(table, 'quickscan_reports');
      return {
        select() { return this; },
        eq() { return this; },
        maybeSingle: async () => ({ data: { delivery_status: deliveryStatus, quickscan_leads: { email: ownerEmail } } }),
        update(value) {
          updates++;
          deliveryStatus = value.delivery_status;
          return { eq: async () => ({ error: null }) };
        },
      };
    },
  };
  const ports = {
    Deno: { serve: h => { handler = h; }, env: { get: () => 'synthetic' } },
    corsHeaders: {}, createClient: () => db, validateQuickscan, classifySubmission, isSubmission237, prepareSubmission237, sameAnswers237, resolveAcuteSafety, SAFETY_ERROR_CODE,
    composeReport: composeReport239, MAIL_MODE: 'production', mayReceiveReportMail, resolveRecipients: () => [], MAIL_SENDER: 'Dimac <info@dimac.be>',
    sendReportMail: async (stored, meta, email) => {
      sends++;
      assert.equal(stored, snapshot);
      assert.equal(meta.reportNumber, 'QS-SYNTHETISCH');
      assert.equal(email, 'synthetic@example.com');
      return { status: 'accepted' };
    },
    sendMail: async () => { throw new Error('geen nieuwe interne melding bij herstel'); },
    CONFLICT_ERROR, sameSubmission,
    findExisting: async () => storedSnapshot,
    persistQuickscan: async () => { registrations++; throw new Error('een duplicaat mag niet opnieuw registreren'); },
    reportNumberFor: async () => 'QS-SYNTHETISCH', responsesFor,
  };
  new Function(...Object.keys(ports), compiled)(...Object.values(ports));
  const body = JSON.stringify({
    firstName: 'Synthetisch', lastName: 'Test', email: 'synthetic@example.com', municipality: 'Diest',
    marketingConsent: false, startedAt: Date.now() - 60_000, questionVersion: 'qs-questions-2.3.6', answers: fixtures.TC01.answers,
  });
  const first = await handler(new Request('https://example.invalid/quickscan-submit', { method: 'POST', body }));
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { ok: true, report: snapshot, deliveryStatus: 'accepted', duplicate: true });
  const second = await handler(new Request('https://example.invalid/quickscan-submit', { method: 'POST', body }));
  assert.equal(second.status, 200);
  assert.equal((await second.json()).deliveryStatus, 'accepted');
  assert.equal(sends, 1, 'alleen de wachtende verzending wordt één keer hersteld');
  assert.equal(registrations, 0, 'er komt geen tweede lead of rapport');
  assert.equal(updates, 1);

  // Een andere aanvrager die op hetzelfde rapportnummer uitkomt, krijgt het opgeslagen rapport nooit te zien.
  const stranger = await handler(new Request('https://example.invalid/quickscan-submit', { method: 'POST', body: body.replace('synthetic@example.com', 'ander@example.com') }));
  assert.equal(stranger.status, 409);
  const strangerBody = await stranger.json();
  assert.equal(strangerBody.report, undefined);
  assert.equal(strangerBody.error, CONFLICT_ERROR);
  // Zelfde e-mailadres maar andere antwoorden: evenmin toegang.
  ownerEmail = 'synthetic@example.com';
  storedSnapshot = { ...snapshot, answers: { ...snapshot.answers, Q01: '__andere_aanvraag__' } };
  const mismatch = await handler(new Request('https://example.invalid/quickscan-submit', { method: 'POST', body }));
  assert.equal(mismatch.status, 409);
  assert.equal((await mismatch.json()).report, undefined);
  assert.equal(sends, 1);
  assert.equal(registrations, 0);
});

import { QUESTION_VERSION_237 } from '../supabase/functions/_shared/quickscan/v237/questions237.ts';
import { REPORT_VERSION_241 } from '../supabase/functions/_shared/quickscan/v237/report241.ts';
import { findExisting, persistQuickscan, reportNumberFor } from '../supabase/functions/_shared/quickscan/persist.ts';

async function serverFor(ports) {
  const source = await readFile(new URL('../supabase/functions/quickscan-submit/index.ts', import.meta.url), 'utf8');
  const compiled = transpileTypescript(source, 'quickscan-submit.ts').outputText.replace(/^import .*;\s*$/gm, '');
  let handler;
  const injected = { ...ports, Deno: { serve(h) { handler = h; }, env: { get: ports.env } } };
  new Function(...Object.keys(injected), compiled)(...Object.values(injected));
  return (method, body) => handler(new Request('https://example.invalid/quickscan-submit', { method, body: JSON.stringify(body) }));
}

test('OPTIONS exposes only the public Quickscan versions, preserves CORS and has zero side effects', async () => {
  const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, content-type', 'Access-Control-Allow-Methods': 'OPTIONS, POST' };
  let calls = 0;
  const forbidden = () => { calls++; throw Error('Readiness checks cannot call a service'); };
  const handle = await serverFor({
    corsHeaders, env: forbidden, createClient: forbidden, validateQuickscan: forbidden, prepareSubmission237: forbidden,
    findExisting: forbidden, persistQuickscan: forbidden, sendReportMail: forbidden, sendMail: forbidden,
  });
  const result = await handle('OPTIONS');
  assert.equal(result.status, 200);
  assert.equal(await result.text(), 'ok');
  for (const [k,v] of Object.entries(corsHeaders)) assert.equal(result.headers.get(k), v);
  assert.equal(result.headers.get('Access-Control-Expose-Headers'), 'X-Dimac-Quickscan, X-Dimac-Pdf');
  assert.equal(result.headers.get('X-Dimac-Pdf'), 'dimac-5.1');
  assert.equal(result.headers.get('X-Dimac-Quickscan'), [QUESTION_VERSION_237, REPORT_VERSION_241].join('; '));
  assert.equal((await handle('GET')).status, 405);
  assert.equal(calls, 0);
});

test('2.3.7 stores and delivers the real 2.4.1 snapshot once, rejects mismatches even after a concurrent insert, and respects the rate limit', async () => {
  const { cases } = JSON.parse(await readFile(new URL('./fixtures/quickscan-241-cases.json', import.meta.url), 'utf8'));
  const person = {
    firstName: 'Fictief', email: 'fictief@example.invalid', municipality: '3290', website: '',
    marketingConsent: false, startedAt: Date.now() - 60_000, questionVersion: QUESTION_VERSION_237,
    answers: cases.find(c => c.id === 'TC01').answers,
  };
  let stored = null, owner = person.email, status, concurrent, count = 0, writes = 0;
  const reports = [], notices = [], events = [];
  const db = {
    async rpc(name, payload) {
      writes++;
      assert.equal(name, 'quickscan_register');
      assert.equal(payload.p_lead.postal_code, '3290');
      assert.equal(payload.p_lead.last_name, '');
      assert.equal(payload.p_report.report_version, REPORT_VERSION_241);
      assert.equal(payload.p_responses.length, Object.keys(person.answers).length);
      stored = concurrent ?? payload.p_report.report_snapshot;
      return { data: { duplicate: Boolean(concurrent), snapshot: stored }, error: null };
    },
    from(table) {
      assert.ok(['quickscan_reports', 'quickscan_rate_limits', 'quickscan_events'].includes(table));
      return {
        select(fields) { this.fields = fields; return this; },
        eq() { return this; },
        async maybeSingle() {
          if (table === 'quickscan_rate_limits') return { data: { count } };
          if (this.fields === 'report_snapshot') return { data: stored && { report_snapshot: stored } };
          return { data: { delivery_status: status, quickscan_leads: { email: owner } } };
        },
        async single() { return { data: { lead_id: 'mock' } }; },
        async upsert(value) { count = value.count; },
        update(value) { status = value.delivery_status; return this; },
        async insert(event) { events.push(event); },
      };
    },
  };
  const handle = await serverFor({
    env: () => 'synthetic', corsHeaders: {}, createClient: () => db,
    validateQuickscan, classifySubmission, responsesFor, isSubmission237, prepareSubmission237, sameAnswers237,
    resolveAcuteSafety, SAFETY_ERROR_CODE, composeReport: composeReport239,
    CONFLICT_ERROR, sameSubmission, findExisting, reportNumberFor, persistQuickscan,
    MAIL_MODE: 'test', mayReceiveReportMail: () => true, resolveRecipients: () => [], MAIL_SENDER: '',
    sendReportMail: async (snapshot, meta, email) => { reports.push({ snapshot, meta, email }); return { status: 'accepted' }; },
    sendMail: async (notice) => { notices.push(notice); return { status: 'accepted' }; },
  });
  const send = (change) => handle('POST', { ...person, ...change });
  const initial = await send();
  assert.equal(initial.status, 200);
  const first = await initial.json();
  assert.deepEqual([first.ok, first.duplicate, first.deliveryStatus], [true, false, 'accepted']);
  assert.equal(first.report.reportVersion, REPORT_VERSION_241);
  assert.equal(first.report.pdfVersion, 'dimac-5.1');
  assert.equal(first.report.meta.reportNumber, await reportNumberFor(person.email, person.startedAt, person.answers));
  assert.deepEqual(first.report.v241.answers, person.answers);
  assert.equal(reports[0].snapshot, stored);
  assert.equal(reports[0].meta, stored.meta);
  assert.equal(reports[0].email, owner);
  assert.match(notices[0].text, /Postcode woning: 3290/);
  const duplicate = await send();
  assert.equal(duplicate.status, 200);
  assert.deepEqual(await duplicate.json(), { ...first, duplicate: true });
  const assertConflict = async change => {
    const result = await send(change);
    assert.equal(result.status, 409);
    assert.deepEqual(await result.json(), { error: CONFLICT_ERROR });
  };
  await assertConflict({ municipality: '3500' });
  await assertConflict({ firstName: 'Anders' });
  owner = 'another@example.invalid';
  await assertConflict();
  owner = person.email;
  // Same projected answers, different original context. Cover both possible duplicate paths.
  stored = structuredClone(stored);
  stored.v241.answers.Q35 = '2015';
  await assertConflict();
  assert.deepEqual([count, writes, reports.length, notices.length, events.length], [1, 1, 1, 1, 1]);
  concurrent = stored;
  stored = null;
  await assertConflict();
  assert.equal(writes, 2);
  stored = null;
  count = 5;
  const limited = await send();
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).code, 'RATE_LIMITED');
  assert.deepEqual([count, writes, reports.length, notices.length, events.length], [5, 2, 1, 1, 1]);
});
