import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { jsPDF } from 'jspdf';
import { composeReport, composeReport237 } from '../supabase/functions/_shared/quickscan/report.ts';
import { presentReport238, isAcute238, paragraphs238 } from '../supabase/functions/_shared/quickscan/presentation238.ts';
import { renderSnapshotPdf as render238 } from '../supabase/functions/_shared/quickscan/pdf/render238.ts';
import { contract } from './quickscan-236.test.js';
const fixtures = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
const expected = { TC01: [41, 'verhoogd', 'woningscan'], TC02: [8, 'beperkt', null], TC03: [51, 'verhoogd', 'woningscan-plus'], TC04: [80, 'onvoldoende', 'woningscan'], TC05: [22, 'prioritair', 'woningscan'] };
const prose = (r) => JSON.stringify([r.v23.highlights, r.v23.domains, r.v232.actions, r.v233.conclusion, r.v233.documents, r.v232.energy, r.v23.recommendation.motivation]);
const deps = { jsPDF, categories: ['Beperkte renovatiesignalen', 'Enkele aandachtspunten', 'Verhoogde renovatiesignalen', 'Prioritaire beoordeling aanbevolen'].map((label) => ({ label })), assets: { logo: ['x'], fonts: { serif: ['x', 'x'], sans: ['x', 'x'] } }, absoluteUrl: (p) => (/^https?:/.test(p) ? p : `https://www.dimac.be${p}`), withReportRef: (p) => p, formatEuro: (n) => `€${n}`, vatLabel: 'incl. 21% btw' };
const pdfText = async (r) => new TextDecoder('latin1').decode(await render238(r, fixtures.TC01.meta, deps, { arrayBuffer: true, load: async () => { throw Error('synthetisch'); } }));

for (const [id, f] of Object.entries(fixtures)) test(`2.3.8: identieke invoer behoudt het volledige besliscontract: ${id}`, () => {
  const r = composeReport(f.answers), old = composeReport237(f.answers);
  assert.deepEqual(contract(r), contract(old));
  assert.deepEqual(r.answers, old.answers);
  assert.equal(r.reportVersion, 'qs-report-2.3.8'); assert.equal(r.ruleVersion, 'qs-rules-2.3.4'); assert.equal(r.questionVersion, 'qs-questions-2.3.6');
  if (expected[id]) assert.deepEqual([r.scoreInternal, r.category.id, r.v23.recommendation.productId], expected[id]);
  assert.doesNotMatch(prose(r), /U vermeldt (?!het volgende over)[a-zë ]+: [a-z]/, 'geen label: antwoord in lopende proza');
  assert.doesNotMatch(prose(r), /U beschrijft de frequentie als|treedt het probleem vooral op:|Sanitaire leidingen: |Ventilatiewerking: /);
});
test('TC02 met ventilatie: verschil verklaard door het nieuwe antwoord, originele TC02 blijft referentie', () => {
  const base = composeReport(fixtures.TC02.answers);
  const vent = composeReport({ ...fixtures.TC02.answers, V01: 'natuurlijk', Q39: 'beperkt' });
  assert.equal(base.scoreInternal, 8);
  assert.equal(vent.domainScores.T, 3); assert.equal(base.domainScores.T, 1);
  assert.equal(vent.v23.recommendation.reasonCode, 'NONE-VME');
  assert.match(vent.v23.domains.find((d) => d.code === 'T').analysis, /natuurlijk ventilatiesysteem met een beperkte of onduidelijke werking/);
});
test('TC03: exacte isolatie, belangrijke inbreuken en verstoppingsactie', () => {
  const r = composeReport(fixtures.TC03.answers), p = prose(r);
  assert.doesNotMatch(p, /beperkt of onvolledig|niet of beperkt geïsoleerd/);
  assert.match(p, /het dak niet geïsoleerd/);
  assert.match(r.v23.domains.find((d) => d.code === 'T').analysis, /U vermeldt een verouderde elektrische installatie en een keuringsverslag met belangrijke inbreuken\./);
  assert.equal(r.v233.documents.find((d) => d.id === 'DOC-KEURING').contentLabel, 'Belangrijke inbreuken gemeld');
  const clog = r.v232.actions.technical.find((a) => a.id === 'ACT-VERSTOPPING');
  assert.equal(clog.title, 'Laat terugkerende verstoppingen onderzoeken');
  assert.match(clog.text, /oorzaak van de terugkerende verstoppingen/);
  assert.doesNotMatch(clog.text, /beschadigd|verzakt|aan vervanging toe/);
  assert.match(r.v233.conclusion, /U wilt inzicht krijgen in de mogelijke kosten/);
  assert.match(r.v23.domains.find((d) => d.code === 'B').analysis, /U vermeldt het volgende over de buitenschil: een ouder dak zonder gekende problemen, plaatselijke verwering van de gevel en verouderde ramen\./);
});
test('TC01: condens zonder schimmel en "tocht of" blijven exact', () => {
  const r = composeReport(fixtures.TC01.answers);
  assert.match(r.v23.domains.find((d) => d.code === 'V').analysis, /^U vermeldt terugkerende condens rond de ramen, zonder zichtbare schimmel\. Dit komt regelmatig voor, voornamelijk tijdens koude periodes\./);
  assert.match(r.v23.domains.find((d) => d.code === 'B').analysis, /tocht of sluitproblemen/);
  assert.doesNotMatch(prose(r), /tocht en sluitproblemen aan|schimmelprobleem vastgesteld/);
});
test('TC02: privatieve afbakening in de conclusie en geen herhaalde syndicusvraag', () => {
  const r = composeReport(fixtures.TC02.answers);
  assert.match(r.v233.conclusion, /^U vermeldt geen duidelijke bouwtechnische problemen binnen uw appartement\. Er zijn wel aandachtspunten aan de gemeenschappelijke delen\./);
  const q = r.v23.coOwnership.questions;
  for (const a of r.v232.actions.documents) assert.ok(!q.includes(a.text));
  assert.equal(r.v23.recommendation.reasonCode, 'NONE-VME');
});
test('aandachtspunten kort; acute veiligheid nooit ingekort', () => {
  for (const id of ['TC01', 'TC03', 'TC04']) for (const h of composeReport(fixtures[id].answers).v23.highlights) assert.ok(h.short.split(/(?<=\.)\s/).length <= 2, h.short);
  const before = composeReport237(fixtures.safe02.answers), r = composeReport(fixtures.safe02.answers);
  assert.equal(r.v23.highlights[0].short, before.v23.highlights[0].short);
  assert.deepEqual(r.v235, before.v235);
});
for (const id of ['TC05', 'safe02', 'safe_beide']) test(`2.3.8 acute ${id}: geen commerciële PDF-links, officiële bronnen blijven`, async () => {
  const r = composeReport(fixtures[id].answers);
  assert.ok(isAcute238(presentReport238(r)));
  const pdf = await pdfText(r);
  const uris = [...pdf.matchAll(/\/URI \(([^)]*)\)/g)].map((m) => m[1]);
  assert.equal(uris.some((u) => u.startsWith('https://www.dimac.be/')), false);
});
test('paragraphs238 verliest geen tekst', () => {
  const t = 'U vermeldt X. Voor de verwarming vermeldt u Y. Het laatste onderhoud is 1.2 jaar. Voor de ventilatie vermeldt u Z.';
  assert.equal(paragraphs238(t).join(' '), t);
});
