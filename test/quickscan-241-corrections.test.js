// Correctieronde rapport 2.4.1 (acceptatie van 23-12-2026): de 21 aangeleverde synthetische gevallen en de
// regressies voor lekkage (L), keuringsinbreuken (E), documenten (K, P, A), schimmel (M), hervatten en PDF-overgangen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';
import { BRAND } from '../supabase/functions/_shared/brand/assets.js';
import { QUESTION_MAP, SKIP, activeAnswers, buildReport } from '../supabase/functions/_shared/quickscan/engine.ts';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
import { SAFETY_ERROR_CODE } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { Q237 } from '../supabase/functions/_shared/quickscan/v237/questions237.ts';
import { toLegacy } from '../supabase/functions/_shared/quickscan/v237/normalize237.ts';
import { composeReport241 } from '../supabase/functions/_shared/quickscan/v237/report241.ts';
import { prepareSubmission237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';
import { askedIds241, withAsked } from '../supabase/functions/_shared/quickscan/v237/visibility241.ts';
import { asbestosDoc241, combinedMoisture241, epcDoc241, inspectionDoc241 } from '../supabase/functions/_shared/quickscan/v237/personal241.ts';
import { renderSnapshotPdf as render241 } from '../supabase/functions/_shared/quickscan/pdf/render241.ts';
import { resumesCatchUp } from '../src/lib/quickscanSession.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const FX = JSON.parse(await readFile(new URL('./fixtures/quickscan-241-cases.json', import.meta.url), 'utf8'));
const CASE = Object.fromEntries(FX.cases.map((c) => [c.id, c]));
const run = (id) => prepareSubmission237(CASE[id].answers);
const report = (id) => { const r = run(id); assert.equal(r.ok, true, id); return r.report; };
const out = (r) => ({ score: r.scoreInternal, domeinen: r.domainScores, categorie: r.category.id, signalen: r.safety.map((s) => s.id), aandachtspunten: r.v23.findings.map((f) => f.id), reden: r.v23.recommendation.reasonCode, pakket: r.v23.recommendation.productId, prijs: r.v23.recommendation.price });
const doc = (r, id, from = 'v233') => r[from].documents.find((d) => d.id === id);
const part = (r, id) => r.v240.parts.find((p) => p.id === id);
const prose = (r) => JSON.stringify({ ...r, answers: undefined, answerLabels: undefined, v241: { ...r.v241, answers: undefined } });
const REASSURING = /geen duidelijke bouwtechnische problemen/;

const neutral = (q, opts) => (q.optional && !q.safety ? SKIP : (() => { const o = opts.find((x) => ['nee', 'geen', 'normaal'].includes(x.id)) ?? opts.find((x) => x.id === 'onbekend') ?? opts[opts.length - 1]; return q.multi ? [o.id] : o.id; })());
function walk237(choose) {
  let a = {};
  for (let i = 0; i < 400; i++) {
    const active = Q237.activeAnswers(a);
    const q = Q237.visibleQuestions(active).find((item) => active[item.id] === undefined);
    if (!q) return active;
    a = { ...active, [q.id]: choose(q, Q237.questionOptions(q, active), active) };
    assert.notEqual(Q237.activeAnswers(a)[q.id], undefined, `antwoord geweigerd voor ${q.id}`);
  }
  throw new Error('vragenlijst eindigt niet');
}
const fill = (force) => walk237((q, opts) => force[q.id] ?? neutral(q, opts));

// ---------- the 21 delivered cases ----------
test('the reference cases and the cases that already passed keep exactly the observed outcome', () => {
  for (const id of ['TC01', 'TC02', 'TC02B', 'TC03', 'TC04', 'VME45', 'W23', 'L3', 'E3', 'K1', 'P1', 'A1', 'M1']) {
    const { droneToeslag, conclusie, kaart, antwoordQ45, Q45inRekenmodel, ...expected } = CASE[id].waargenomen;
    assert.deepEqual(out(report(id)), expected, id);
  }
  assert.equal(report('TC03').v23.recommendation.drone.price, 125);
  assert.equal(report('TC04').v23.recommendation.drone.price, 125);
  assert.equal(report('TC01').v23.recommendation.drone, null);
  for (const id of ['TC05', 'TC06', 'TC07', 'TC07B']) {
    const r = run(id);
    assert.deepEqual([r.ok, r.status, r.body.code, r.body.safety.ids ?? r.body.safety.flags], [false, 409, SAFETY_ERROR_CODE, CASE[id].waargenomen.signalen], id);
  }
});

test('L1–L3: an active leak counts on every route that shows the question', () => {
  for (const id of ['L1', 'L2', 'L3']) {
    const r = report(id);
    assert.equal(r.answers.Q45, 'actief', `${id}: het antwoord bereikt het rekenmodel`);
    assert.deepEqual(out(r), { score: 22, domeinen: { B: 0, V: 0, E: 1, T: 9, S: 2 }, categorie: 'verhoogd', signalen: ['SAFE-04'], aandachtspunten: ['AP-SANITAIR'], reden: 'WS-TECH-OWNER', pakket: 'woningscan', prijs: 299 }, id);
    assert.doesNotMatch(r.v233.conclusion, REASSURING, id);
    assert.match(r.v233.conclusion, /actieve lekkage aan sanitair of afvoer/, id);
    assert.deepEqual(r.v240.plan.priorities.map((p) => p.title), ['Volg eerst het veiligheidsadvies', 'Laat de lekkage aan sanitair of afvoer herstellen'], id);
    assert.match(part(r, 'sanitair').text, /actieve lekkage aan sanitair of afvoer/, id);
    assert.equal(r.v23.recommendation.safetyFirst, true, id);
    assert.doesNotMatch(prose(r), /terugkerende problemen met sanitair/, id);
  }
  // The two routes that were lost give the same assessment as the route that already worked.
  assert.deepEqual(out(report('L1')), out(report('L3')));
});

test('an active leak: every role, house and apartment, every combination of plans that shows the question', () => {
  let shown = 0;
  for (const Q01 of ['eigenaar', 'koper', 'interesse']) for (const [Q02, planQ] of [['halfopen', 'Q46'], ['appartement', 'Q46A']]) {
    const plans = planQ === 'Q46' ? [['geen'], ['sanitair'], ['riolering'], ['regenwater'], ['badkamer'], ['riolering', 'regenwater'], ['sanitair', 'riolering'], ['volledig'], ['keuken', 'vloeren']] : [['geen'], ['sanitair'], ['badkamer'], ['volledig'], ['keuken', 'vloeren']];
    for (const works of plans) for (const base of [{ Q03: 'vanaf2021' }, { Q03: 'voor1962', BJ00: 'voor1945' }]) {
      const a = fill({ Q01, Q02, ...base, [planQ]: works, RI01: 'andere', SL01: 'gt25', Q45: 'actief', Q34: 'b' });
      const r = composeReport241(a);
      const where = `${Q01} ${Q02} ${works} ${base.Q03}`;
      if (a.Q45 === undefined) { assert.equal(r.safety.some((s) => s.id === 'SAFE-04'), false, `${where}: niet gevraagd, dus geen melding`); continue; }
      shown++;
      assert.equal(r.answers.Q45, 'actief', where);
      assert.equal(r.domainScores.T, 9, where);
      assert.ok(r.safety.some((s) => s.id === 'SAFE-04' && !s.collective), where);
      assert.ok(r.v23.findings.some((f) => f.id === 'AP-SANITAIR'), where);
      assert.doesNotMatch(r.v233.conclusion, REASSURING, where);
    }
  }
  assert.ok(shown >= 40, `${shown} routes toonden de vraag`);
});

test('a leak answer that no longer applies after a changed choice gives no warning; acute signals keep priority', () => {
  const withLeak = CASE.L1.answers;
  const changed = Q237.activeAnswers({ ...withLeak, Q46: ['geen'] });
  assert.equal(changed.Q45, undefined, 'de vraag is niet meer van toepassing');
  assert.equal(changed.RI01, undefined);
  const r = composeReport241(fill(changed));
  assert.deepEqual(r.safety, []);
  assert.equal(r.domainScores.T, 0);
  assert.equal(r.v23.findings.some((f) => f.id === 'AP-SANITAIR'), false);
  for (const acute of [{ Q41: 'rook' }, { Q43: 'ja' }, { Q41: 'rook', Q43: 'ja' }]) {
    const blocked = prepareSubmission237({ ...withLeak, ...acute });
    assert.deepEqual([blocked.ok, blocked.status, blocked.body.code], [false, 409, SAFETY_ERROR_CODE]);
    assert.equal('report' in blocked, false);
  }
});

test('E1–E3: important infringements in the inspection report are assessed for every role', () => {
  for (const id of ['E1', 'E2', 'E3']) {
    const r = report(id);
    assert.equal(r.answers.Q40, 'inbreuken', id);
    assert.deepEqual([r.scoreInternal, r.domainScores.T, r.category.id], [20, 8, 'enkele'], id);
    assert.deepEqual(r.v23.findings.map((f) => f.id), ['AP-ELEK'], id);
    assert.equal(r.v23.recommendation.productId, 'woningscan', id);
    assert.doesNotMatch(r.v233.conclusion, REASSURING, id);
    assert.match(r.v233.conclusion, /belangrijke inbreuken in het elektrische keuringsverslag/, id);
    assert.deepEqual(r.v240.plan.priorities.map((p) => p.title), ['Laat de gemelde inbreuken beoordelen'], id);
    // Own observation and the findings of the report are kept apart; no acute block and no safety warning.
    assert.equal(part(r, 'elektriciteit').text, 'U meldt zelf geen problemen met de elektriciteit. Het keuringsverslag vermeldt volgens u belangrijke inbreuken.', id);
    assert.equal(doc(r, 'DOC-KEURING').contentLabel, 'Niet conform: belangrijke inbreuken', id);
    assert.deepEqual(r.safety, [], id);
    assert.doesNotMatch(prose(r), /weegt dit verslag niet mee|erkende? elektricien/, id);
  }
  assert.equal(report('E1').v23.recommendation.reasonCode, 'WS-TECH-OWNER');
  assert.equal(report('E3').v23.recommendation.reasonCode, 'WS-TECH-BUYER');
});

test('inspection report: seven outcomes × three roles × every answer about own observations', () => {
  const WEIGHT = { inbreuken: 8, beperkt: 4 };
  const OWN = { geen: 0, gedateerd: 3, zekeringen: 6, beschadigd: 9, onbekend: 0 };
  let n = 0;
  for (const Q01 of ['eigenaar', 'koper', 'interesse']) for (const [Q40, Q40B] of [['conform'], ['nietconform', 'inbreuken'], ['nietconform', 'beperkt'], ['nietconform', 'onbekend'], ['resultaatonbekend'], ['nee'], ['onbekend']]) {
    for (const Q41 of Object.keys(OWN)) {
      const a = fill({ Q01, Q02: 'halfopen', Q03: 'vanaf2021', Q34: 'b', Q40, Q40B, Q41 });
      const r = composeReport241(a); n++;
      const where = `${Q01} ${Q40} ${Q40B ?? ''} ${Q41}`;
      // Existing weights only: the highest of the visitor's own observation and the report.
      assert.equal(r.domainScores.T, Math.max(OWN[Q41], WEIGHT[Q40B] ?? 0), where);
      assert.equal(r.safety.some((s) => s.id === 'SAFE-02'), false, `${where}: geen acute melding door het verslag`);
      if (Q40 === 'nietconform') {
        assert.equal(doc(r, 'DOC-KEURING').content, 'aandachtspunt', where);
        if (WEIGHT[Q40B]) assert.ok(r.v23.findings.some((f) => f.id === 'AP-ELEK'), where);
        if (Q40B === 'inbreuken') assert.doesNotMatch(r.v233.conclusion, REASSURING, where);
        assert.doesNotMatch(part(r, 'elektriciteit').text, /^Er zijn geen gekende problemen met de elektriciteit\./, where);
      }
      // No report or an unknown one on a route where the old model did not ask it: context only, never missing information.
      if (['nee', 'onbekend'].includes(Q40) && Q01 !== 'koper' && ['geen'].includes(Q41)) assert.equal(r.answers.Q40, undefined, where);
    }
    const blocked = prepareSubmission237(fill({ Q01, Q02: 'halfopen', Q03: 'vanaf2021', Q34: 'b', Q40, Q40B, Q41: 'geen' }) && { ...fill({ Q01, Q02: 'halfopen', Q03: 'vanaf2021', Q34: 'b', Q40, Q40B, Q41: 'geen' }), Q41: 'rook' });
    assert.deepEqual([blocked.ok, blocked.status], [false, 409], `${Q01} ${Q40}: rook blokkeert altijd`);
  }
  assert.equal(n, 105);
});

test('the frozen question bank is only widened during one composition and restored afterwards, also after an error', () => {
  const before = Object.fromEntries(['Q40', 'Q45', 'RI01', 'AS01', 'AS02'].map((id) => [id, QUESTION_MAP[id].showIf]));
  const legacy = toLegacy(Q237.activeAnswers(CASE.E1.answers));
  const live = JSON.stringify(buildReport(legacy));
  // Since the final correction round the maintenance answer of a young installation is kept visible as well.
  assert.deepEqual(askedIds241(Q237.activeAnswers(CASE.E1.answers), legacy), ['Q40', 'Q44']);
  assert.deepEqual(askedIds241(Q237.activeAnswers(CASE.L1.answers), toLegacy(Q237.activeAnswers(CASE.L1.answers))), ['Q40', 'Q45', 'RI01', 'Q44']);
  assert.equal(withAsked(['Q40'], () => activeAnswers(legacy).Q40), 'inbreuken');
  assert.throws(() => withAsked(['Q40', 'Q45'], () => { throw new Error('boom'); }), /boom/);
  assert.throws(() => withAsked(['Q21'], () => 1), /cannot be kept visible/, 'questions under a follow-up budget are never widened');
  composeReport241(CASE.E1.answers);
  for (const [id, showIf] of Object.entries(before)) assert.equal(QUESTION_MAP[id].showIf, showIf, id);
  // The live rules are untouched: the same legacy answers still give the old result outside the 2.4.1 composition.
  assert.equal(activeAnswers(legacy).Q40, undefined);
  assert.equal(JSON.stringify(buildReport(legacy)), live);
  assert.equal(composeReport240(legacy).domainScores.T, 0);
});

// ---------- documents ----------
test('K1: an available inspection report with an unknown result is read, never requested again', () => {
  const r = report('K1');
  const card = doc(r, 'DOC-KEURING');
  assert.deepEqual([card.statusLabel, card.contentLabel], ['Beschikbaar', 'Resultaat nog na te lezen']);
  assert.equal(card.note, 'Er is volgens u een keuringsverslag, maar u kent het resultaat niet. Lees het resultaat en de opmerkingen na of laat het verslag beoordelen. DIMAC heeft dit verslag niet ingezien.');
  assert.doesNotMatch(prose(r), /Vraag het verslag op|Vraag het elektrische keuringsverslag op|Vraag de elektrische documenten op/);
  assert.match(r.v233.conclusion, /Het resultaat van het elektrische keuringsverslag is nog niet nagelezen\./);
  for (const from of ['v23', 'v232']) assert.equal(doc(r, 'DOC-KEURING', from).note, card.note);
});

test('P1: contradicting EPC answers are shown as "to verify", neither answer as a fact', () => {
  const r = report('P1');
  const card = doc(r, 'DOC-EPC');
  assert.deepEqual([card.status, card.statusLabel, card.content, card.contentLabel], ['verifieren', 'Nog te verifiëren', null, 'Tegenstrijdige antwoorden']);
  assert.equal(card.note, 'U duidt het EPC aan bij de beschikbare documenten, maar antwoordt bij het EPC-label dat er geen EPC beschikbaar is. Ga na of er een geldig EPC is en noteer het label.');
  for (const from of ['v23', 'v232']) assert.equal(doc(r, 'DOC-EPC', from).statusLabel, 'Nog te verifiëren');
  assert.equal(epcDoc241({ Q34: 'geen' }).status, 'niet-beschikbaar');
  assert.equal(epcDoc241({ Q34: 'onbekend', Q06: ['epc'] }).contentLabel, 'Label nog na te lezen');
  assert.equal(inspectionDoc241({ Q40: 'nee', Q06: ['keuring'] }).status, 'verifieren');
});

test('A1: asbestos certificate for 1990, 1991, 1995, 2000 and 2001 — availability, stated content and no verification by DIMAC', () => {
  const home = (year, over) => ({ ...CASE.A1.answers, Q03: year >= 2001 ? '2001-2020' : '1979-2000', BJ00: String(year), ...over });
  for (const year of [1990, 1991, 1995, 2000]) {
    for (const [AS01, status, content] of [['attest_toepassingen', 'Beschikbaar', 'Asbestmaterialen vermeld volgens uw antwoord'], ['attest_geen', 'Beschikbaar', 'Geen asbestmaterialen vermeld volgens uw antwoord'], ['gekend', 'Niet beschikbaar', 'Asbestmaterialen gekend volgens uw antwoord'], ['geen_attest', 'Niet beschikbaar', null], ['onbekend', 'Onbekend', null]]) {
      const a = Q237.activeAnswers(home(year, { AS01, ...(AS01 === 'attest_geen' || AS01 === 'geen_attest' || AS01 === 'onbekend' ? { AS02: undefined } : {}) }));
      const r = composeReport241(fill(a));
      const card = doc(r, 'DOC-ASBEST');
      const where = `${year} ${AS01}`;
      assert.equal(r.answers.AS01, AS01, `${where}: het antwoord bereikt het model`);
      assert.deepEqual([card.statusLabel, card.contentLabel], [status, content], where);
      if (AS01.startsWith('attest')) assert.match(card.note, /DIMAC heeft dit attest niet ingezien\.$/, where);
      assert.doesNotMatch(prose(r), /DIMAC heeft (dit|het) attest (gecontroleerd|nagekeken|geverifieerd)/, where);
      for (const from of ['v23', 'v232']) assert.equal(doc(r, 'DOC-ASBEST', from).statusLabel, status, where);
      assert.equal(r.v241.topics.some((t) => t.id === 'CTX-ASBEST'), false, `${where}: niet dubbel`);
    }
  }
  // The delivered case itself: card and explanation describe the certificate the same way.
  const a1 = report('A1');
  assert.deepEqual([doc(a1, 'DOC-ASBEST').statusLabel, doc(a1, 'DOC-ASBEST').contentLabel], ['Beschikbaar', 'Asbestmaterialen vermeld volgens uw antwoord']);
  // From 2001 on the question is not asked to an owner, and no card is invented.
  const later = fill(Q237.activeAnswers(home(2001, {})));
  assert.equal(later.AS01, undefined);
  assert.equal(doc(composeReport241(later), 'DOC-ASBEST'), undefined);
  assert.equal(asbestosDoc241({ AS01: 'geen_attest', Q06: ['asbest'] }).contentLabel, 'Tegenstrijdige antwoorden');
  assert.equal(asbestosDoc241({}), null);
});

// ---------- combined moisture ----------
test('M1: mould reported next to damp patches keeps its advice, once, without changing the assessment', () => {
  const r = report('M1');
  const text = part(r, 'vocht').text;
  assert.match(text, /U meldt daarnaast schimmel in meerdere ruimtes\. Schimmel wijst op een ondergrond die langere tijd vochtig blijft/);
  assert.match(text, /vochtplekken aan de plafonds/);
  assert.equal(text.match(/Schimmel wijst op/g).length, 1);
  assert.match(r.v240.plan.priorities.find((p) => /vocht/i.test(p.title)).text, /Neem de gemelde schimmel en de ventilatie mee in dat onderzoek\.$/);
  assert.deepEqual(r.v23.findings.map((f) => f.id), ['AP-VOCHT-REGEN'], 'geen tweede vochtpunt');
  const combos = [
    [['schimmel'], false], [['condens'], false], [['vochtplekken'], false], [['schimmel', 'vochtplekken'], true], [['condens', 'vochtplekken'], true],
    [['schimmel', 'condens', 'vochtplekken'], true], [['schimmel', 'insijpeling'], true], [['condens', 'schimmel'], false],
  ];
  for (const [Q24, added] of combos) for (const extra of [{}, { Q27: ['regen'], Q29: 'ruimtes', V01: 'geen' }, { Q25: ['buurmuur', 'meerdere'], Q26: 'voortdurend' }]) {
    const a = fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: '1979-2000', BJ00: 'voor1991', Q34: 'c', Q24, Q29: 'plaatselijk', ...extra });
    const rr = composeReport241(a);
    const t = part(rr, 'vocht')?.text ?? '';
    const where = `${Q24} ${JSON.stringify(extra)}`;
    assert.equal(/U meldt daarnaast /.test(t), added, where);
    assert.ok((t.match(/Schimmel wijst op/g) ?? []).length <= 1, `${where}: geen herhaling`);
    assert.ok(rr.v23.findings.filter((f) => ['AP-VOCHT-REGEN', 'AP-VOCHTPLEKKEN', 'AP-SCHIMMEL'].includes(f.id)).length <= 1, `${where}: één vochtpunt`);
    // Report-only: the frozen decisions for these answers are identical with and without the added sentence.
    assert.equal(rr.domainScores.V, composeReport240(toLegacy(a)).domainScores.V, where);
  }
  assert.doesNotMatch(combinedMoisture241({ Q24: ['schimmel', 'vochtplekken'], Q29: 'geen' }).text, /schimmel/i, 'alleen condens zonder zichtbare schimmel wordt geen schimmel genoemd');
});

// ---------- resuming ----------
test('reloading during the extra drainage questions resumes there and does not repeat the answered later questions', () => {
  // The visitor answered everything up to the last question; "riolering" then makes three earlier questions relevant.
  const a = { ...CASE.L1.answers }; delete a.RI01; delete a.RW01; delete a.Q45;
  const active = Q237.activeAnswers(a);
  const ids = Q237.visibleQuestions(active).map((q) => q.id);
  const open = ids.filter((id) => active[id] === undefined);
  assert.deepEqual(open, ['RI01', 'RW01'], 'Q45 volgt zodra de afvoer is beantwoord');
  assert.ok(ids.indexOf('RW01') < ids.indexOf('Q46'), 'de extra vragen staan vóór de renovatieplannen');
  assert.equal(Q237.visibleQuestions(Q237.activeAnswers({ ...a, RI01: 'andere', RW01: 'gedeeltelijk' })).some((q) => q.id === 'Q45'), true);
  // Flag stored: catch-up continues. Session from before the flag existed: recognised by its shape.
  assert.equal(resumesCatchUp({ catchUp: true }, ids, active, 'RI01'), true);
  assert.equal(resumesCatchUp({}, ids, active, 'RI01'), true);
  assert.equal(resumesCatchUp({}, ids, { ...active, RI01: 'andere' }, 'RW01'), true);
  // Ordinary resume in the middle of the list: no catch-up, also when the stored id no longer exists or is answered.
  const half = Q237.activeAnswers(Object.fromEntries(Object.entries(CASE.W23.answers).slice(0, 20)));
  const halfIds = Q237.visibleQuestions(half).map((q) => q.id);
  const next = halfIds.find((id) => half[id] === undefined);
  assert.equal(resumesCatchUp({}, halfIds, half, next), false);
  assert.equal(resumesCatchUp({ catchUp: true }, ids, active, 'Q46'), false, 'een beantwoorde vraag is geen inhaalvraag');
  assert.equal(resumesCatchUp({ catchUp: true }, ids, active, 'ONBEKEND'), false);
  assert.equal(resumesCatchUp({ catchUp: true }, ids, active, null), false);
  // The wizard stores the flag and derives the state on resume; a skipped optional question can be passed again.
});

test('the wizard returns to earlier questions that became relevant and lets a skipped optional question be passed again', async () => {
  const src = await readFile(path.join(root, 'src/frontend/v14/quickscan.js'), 'utf8');
  // After the last question the first open question is asked, wherever it sits; only without open questions the result is computed.
  assert.match(src, /const now=vis12\(\), row=now\.find\(z=>z\.id===id\),missing=now\.find\(z=>!answered13\(z\)\)/);
  assert.match(src, /if\(!missing\)\{edit13=false;return calculate12\(\)\}/);
  assert.match(src, /const missing=vis12\(\)\.find\(q=>!answered13\(q\)\)\s*if\(missing\)return question12\(missing\.id\)/, 'a reload with open questions resumes there, never with a result');
  assert.match(src, /\$\('\[data-skip\]'\)\.onclick=\(\)=>\{write\(id,qs12\.SKIP\);forward\(\)\}/);
  // A safety block is evaluated before anything is shown or resumed.
  assert.match(src, /function question12\(id\)\{\s*if\(block12\(\)\)return/);
  assert.match(src, /function calculate12\(delay=true\)\{\s*if\(block12\(\)\)return/);
});

test('the online 2.4.1 report shows the stored safety advice at the top, where the plan and the advice refer to it', async () => {
  const view = await readFile(path.join(root, 'src/frontend/quickscan-report241.ts'), 'utf8');
  assert.match(view, /class="report-safety" role="alert"/);
  assert.match(view, /snapshot\.safety\.map\(\(item\) => html`<article><strong>\$\{item\.title\}<\/strong><p>\$\{item\.text\}<\/p><\/article>`\)/);
  assert.match(view, /reportView240\(\{ \.\.\.structuredClone\(snapshot\), reportVersion: "qs-report-2\.4\.0" \}, reportNumber, extra, safety\)/);
  const base = await readFile(path.join(root, 'src/frontend/quickscan-report240.ts'), 'utf8');
  assert.match(base, /afterParts: unknown = "", top: unknown = ""/, 'the 2.4.0 view is unchanged without the slot');
});

// ---------- PDF page transitions ----------
const pdfAssetFiles = { [BRAND.pdf.url]: 'test/fixtures/brand/dimac-liquid-glass-pdf.png', 'PlayfairDisplay-Regular.ttf': 'src/assets/fonts/PlayfairDisplay-Regular.ttf', 'PlayfairDisplay-SemiBold.ttf': 'src/assets/fonts/PlayfairDisplay-SemiBold.ttf', 'Inter-Regular.ttf': 'src/assets/fonts/Inter-Regular.ttf', 'Inter-SemiBold.ttf': 'src/assets/fonts/Inter-SemiBold.ttf', 'dimac-gebouw.png': 'src/assets/dimac-gebouw.png', 'dimac-woning.png': 'src/assets/dimac-woning.png' };
const deps = {
  categories: ['Beperkte renovatiesignalen', 'Enkele aandachtspunten', 'Verhoogde renovatiesignalen', 'Prioritaire beoordeling aanbevolen'].map((label) => ({ label })),
  assets: { logo: [BRAND.pdf.url], fonts: { serif: ['PlayfairDisplay-Regular.ttf', 'PlayfairDisplay-SemiBold.ttf'], sans: ['Inter-Regular.ttf', 'Inter-SemiBold.ttf'] }, art: { building: ['dimac-gebouw.png'], house: ['dimac-woning.png'] } },
  absoluteUrl: (p) => (/^https?:/.test(p) ? p : `https://www.dimac.be${p}`), withReportRef: (p) => p, formatEuro: (n) => `€${n}`, vatLabel: 'incl. 21% btw',
};
const load = async (name) => Uint8Array.from(await readFile(path.join(root, pdfAssetFiles[name]))).buffer;
const META = { reportNumber: 'TESTVERSIE', name: 'Fictieve Tester', municipality: 'Diest', date: '2026-12-23T09:00:00.000Z' };
/** Renders the PDF and records every drawn line with its page, height and type size. */
async function layout(r) {
  const drawn = []; let ref;
  function Recording(options) {
    const d = new jsPDF(options); ref = d; const text = d.text.bind(d);
    d.text = (t, x, y, o) => { const f = d.getFont(); for (const s of Array.isArray(t) ? t : [t]) drawn.push({ s: String(s), x, y, page: d.getCurrentPageInfo().pageNumber, size: d.getFontSize(), bold: /semi|bold/i.test(f.fontName + f.fontStyle), width: d.getTextWidth(String(s)), align: o?.align }); return text(t, x, y, o); };
    return d;
  }
  const bytes = new Uint8Array(await render241(r, META, { ...deps, jsPDF: Recording }, { arrayBuffer: true, strictAssets: true, load }));
  return { drawn, pages: ref.getNumberOfPages(), size: bytes.length };
}
/** Titles: chapter, sub-title and advice title (15–22 pt), block titles (8.8 pt bold) and small-caps labels. */
const isTitle = (d) => d.size >= 14 || (d.bold && (Math.abs(d.size - 8.8) < 0.05 || d.size <= 6.9));
function transitions({ drawn, pages }) {
  const issues = [];
  for (let p = 2; p <= pages; p++) {
    const body = drawn.filter((d) => d.page === p && d.y > 30 && d.y <= 277);
    if (!body.length) { issues.push(`pagina ${p} is leeg`); continue; }
    const maxY = Math.max(...body.map((d) => d.y));
    const last = body.filter((d) => d.y > maxY - 0.5);
    if (p < pages && last.every(isTitle)) issues.push(`pagina ${p} eindigt op een titel: "${last.map((d) => d.s).join(' ')}"`);
  }
  for (const d of drawn) if (!d.align && d.x + d.width > 193) issues.push(`tekst buiten de pagina: "${d.s}"`);
  return issues;
}

test('PDF 2.4.1: no title or price at the foot of a page without its content, in the two confirmed cases and the delivered ones', async () => {
  // CLOSING: the closing chapter title stood alone at the foot of page 6 (found in the final correction round).
  const CLOSING = fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: 'vanaf2021', Q34: 'b', DI01: 'recent', MI01: 'ja', G01: 'driedubbel', H01: ['gas'], H02: '11-20', Q42: 'storingen', Q44: '25-36' });
  const cases = { THEMES: FX.layout.THEMES, LEAK: FX.layout.LEAK, CLOSING, ...Object.fromEntries(['TC01', 'TC03', 'TC04', 'VME45', 'W23', 'L1', 'L2', 'E3', 'A1', 'M1'].map((id) => [id, CASE[id].answers])) };
  const pages = {};
  for (const [id, answers] of Object.entries(cases)) {
    const r = composeReport241(answers);
    const pdf = await layout(r);
    pages[id] = pdf.pages;
    assert.deepEqual(transitions(pdf), [], id);
    assert.ok(pdf.size < 700_000, `${id}: ${pdf.size} bytes`);
    const text = pdf.drawn.map((d) => d.s).join(' ');
    // The two confirmed problems: the title is followed by its first block on the same page.
    for (const title of ['Nuttige documenten', r.v23.recommendation.title]) {
      const t = pdf.drawn.find((d) => d.s === title && d.size >= 14);
      if (!t) continue;
      assert.ok(pdf.drawn.some((d) => d.page === t.page && d.y > t.y + 1 && d.y <= 277), `${id}: "${title}" staat alleen onderaan pagina ${t.page}`);
    }
    assert.doesNotMatch(text, /undefined|\bnull\b|\[object|NaN/, id);
  }
  // Clear space between the safety advice and the product advice (leak case).
  const leak = await layout(composeReport241(FX.layout.LEAK));
  const safety = leak.drawn.filter((d) => /veiligheidsmaatregel/.test(d.s)).pop();
  const title = leak.drawn.find((d) => d.s === 'Woningscan ter plaatse' && d.size >= 20);
  assert.ok(safety && title);
  if (safety.page === title.page) assert.ok(title.y - safety.y >= 10, `witruimte ${(title.y - safety.y).toFixed(1)} mm`);
  // THEMES holds one page more since the final correction round: the maintenance block now carries the legal rules, the
  // manufacturer's advice and the verification advice. The headings correction itself still adds no page.
  assert.ok(pages.THEMES <= 12 && pages.LEAK <= 10, 'geen extra pagina door de correctie');
});
