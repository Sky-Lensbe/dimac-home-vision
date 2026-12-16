import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { composeReport239 } from '../supabase/functions/_shared/quickscan/report239.ts';
import { resolveAcuteSafety, SAFETY_ERROR_CODE } from '../supabase/functions/_shared/quickscan/safety239.ts';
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
    corsHeaders: {}, createClient: () => db, validateQuickscan, classifySubmission, resolveAcuteSafety, SAFETY_ERROR_CODE,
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
