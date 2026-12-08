import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { jsPDF } from 'jspdf';
import { composeReport, composeReport237 } from '../supabase/functions/_shared/quickscan/report.ts';
import { presentReport238, isAcute238, paragraphs238 } from '../supabase/functions/_shared/quickscan/presentation238.ts';
import { renderSnapshotPdf as render238 } from '../supabase/functions/_shared/quickscan/pdf/render238.ts';
import { contract as contract236 } from './quickscan-236.test.js';
// 2.3.8 herschrijft alleen de categorietekst (proza); id, label en alle beslissingen blijven gelijk.
const contract = (r) => { const c = contract236(r); return { ...c, category: { ...c.category, text: undefined } }; };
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

test('2.3.8: categorietekst verhoogd zegt "Uw antwoorden wijzen op", categorie-id en label ongewijzigd', () => {
  const old = composeReport237(fixtures.TC03.answers), r = composeReport(fixtures.TC03.answers);
  assert.equal(r.category.id, old.category.id); assert.equal(r.category.label, old.category.label);
  assert.match(r.category.text, /^Uw antwoorden wijzen op meerdere of duidelijke renovatiesignalen\./);
  assert.doesNotMatch(JSON.stringify([r.category, r.v23, r.v232, r.v233]), /U meldt meerdere of duidelijke signalen/);
});
test('2.3.8: geplande werken grammaticaal, exact EPC-label, EPC B in één zin', () => {
  const t3 = composeReport(fixtures.TC03.answers);
  assert.match(t3.v233.conclusion, /U overweegt renovatiewerken aan het dak, de isolatie, de ramen, de elektriciteit en de verwarming\./);
  assert.match(t3.v233.conclusion, /de energieprestatie van uw woning \(EPC F\)/);
  assert.doesNotMatch(JSON.stringify(t3.v23) + t3.v233.conclusion, /EPC E of F/);
  const t1 = composeReport(fixtures.TC01.answers);
  assert.match(t1.v23.domains.find((d) => d.code === 'E').analysis, /^U vermeldt een EPC-label B, wat wijst op een goede energieprestatie\./);
});
test('2.3.8: geen schimmeltautologie en onbekende technische gegevens in één zin', () => {
  const t1 = composeReport(fixtures.TC01.answers);
  assert.doesNotMatch(JSON.stringify(t1), /geen vastgesteld schimmelprobleem/);
  const t4 = composeReport(fixtures.TC04.answers).v23.domains.find((d) => d.code === 'T').analysis;
  assert.equal((t4.match(/niet gekend/g) || []).length, 1);
  assert.match(t4, /^Nog niet gekend zijn /);
});
test('2.3.8 TC03: verwarmingsactie behoudt vervangingsbehoefte, onderhoud volgens voorschriften en documenten', () => {
  const a = composeReport(fixtures.TC03.answers).v232.actions.technical.find((x) => x.id === 'ACT-AP-VERW').text;
  assert.match(a, /toekomstige vervangingsbehoefte/); assert.match(a, /onderhoud nodig of achterstallig is, rekening houdend met installatietype, vermogen en toepasselijke voorschriften/);
  assert.match(a, /technische en onderhoudsdocumenten/); assert.doesNotMatch(a, /erkend/);
});
test('2.3.8 acuut: eerste vervolgactie zegt dat gewone controle of onderhoud het acute gevaar niet oplost', () => {
  for (const k of ['TC05', 'safe02', 'safe_beide']) {
    const r = composeReport(fixtures[k].answers);
    const first = r.v232.actions.technical.find((x) => x.text.startsWith('Bekijk de onderstaande'));
    assert.ok(first, k); assert.match(first.text, /Gewone controle of onderhoud is geen oplossing voor het acute gevaar\./);
    assert.deepEqual(r.v235, composeReport237(fixtures[k].answers).v235);
  }
});
test('2.3.8 TC02 met privatief ventilatiesignaal: motivatie benoemt het signaal en de afbakening, NONE-VME blijft', () => {
  const r = composeReport({ ...fixtures.TC02.answers, V01: 'natuurlijk', Q39: 'beperkt' });
  assert.equal(r.v23.recommendation.reasonCode, 'NONE-VME'); assert.equal(r.scoreInternal, 12);
  assert.match(r.v23.recommendation.motivation, /natuurlijk ventilatiesysteem met een beperkte of onduidelijke werking/);
  assert.match(r.v23.recommendation.motivation, /privatieve of collectieve verantwoordelijkheid/);
  assert.doesNotMatch(r.v23.recommendation.motivation + r.v233.conclusion, /geen duidelijke bouwtechnische problemen/);
});

test('2.3.8: het volledige 2.3.6-besliscontract verschilt hoogstens in de redactionele categorietekst', () => {
  for (const [id, f] of Object.entries(fixtures)) {
    const a = contract236(composeReport237(f.answers)), b = contract236(composeReport(f.answers));
    if (a.category.text !== b.category.text) assert.equal(b.category.text, a.category.text.replace('U meldt meerdere of duidelijke signalen.', 'Uw antwoorden wijzen op meerdere of duidelijke renovatiesignalen.'), id);
    assert.deepEqual({ ...b, category: { ...b.category, text: a.category.text } }, a, id);
  }
});
