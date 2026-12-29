import test from 'node:test';
import assert from 'node:assert/strict';
import { BRAND, brandAssetUrl } from '../supabase/functions/_shared/brand/assets.js';
import { contactConfirmation } from '../supabase/functions/_shared/customer-mail.ts';
import { reportEmail } from '../supabase/functions/_shared/quickscan/delivery.ts';

const logo = brandAssetUrl(BRAND.web);
const reference = 'QS-20261229-ABCD1234';
const name = 'Zoë <script> & "Jan"';

test('Confirmation and report email escape all HTML fields and retain the plain-text alternatives', () => {
  const title = 'Aanvraag Woningscan';
  const id = '11111111-2222-3333-4444-555555555555';
  const contact = contactConfirmation(name, title, id, logo);
  assert.equal(contact.text, `Beste ${name},\n\nUw aanvraag bij DIMAC is geregistreerd.\n\n${title}\nReferentie: ${id}\n\nDit is geen definitieve afspraak, overeenkomst of betalingsverplichting. Heeft u vragen? Antwoord op deze e-mail.\n\nMet vriendelijke groeten,\nTeam DIMAC\ninfo@dimac.be`);
  assert.ok(contact.html.includes(id) && contact.html.includes('geen definitieve afspraak'));
  const report = reportEmail(name, reference, logo);
  assert.equal(report.subject, `Uw persoonlijk DIMAC-woningrapport | ${reference}`);
  assert.ok(report.text.startsWith(`${reference}\n\nBeste ${name},`));
  assert.ok(report.html.includes(reference) && report.html.includes('vervangt geen technische inspectie'));
  for (const mail of [report, contact]) {
    assert.ok(mail.html.includes(`src="${logo}"`));
    assert.ok(mail.html.includes('Zoë &lt;script&gt; &amp; &quot;Jan&quot;'));
    assert.doesNotMatch(mail.html, /<script>/);
  }
  assert.throws(() => reportEmail(name, reference, 'http://example.test/'), /INVALID_LOGO_URL/);
  assert.throws(() => reportEmail(name, '<invalid>', logo), /INVALID_REPORT_NUMBER/);
});
