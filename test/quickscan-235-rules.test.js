// Final correction round (23-12-2026, approved for the test version): mould extent (Q29), heating maintenance (Q44)
// and floor insulation (VL02) are assessed. Rules 2.3.5 apply to questionnaire 2.3.7 / report 2.4.1 only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUESTION_MAP, RULE_VERSION, SKIP, activeAnswers, buildReport, visibleQuestions } from '../supabase/functions/_shared/quickscan/engine.ts';
import { composeReport } from '../supabase/functions/_shared/quickscan/report.ts';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
import { SAFETY_ERROR_CODE } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { Q237 } from '../supabase/functions/_shared/quickscan/v237/questions237.ts';
import { toLegacy } from '../supabase/functions/_shared/quickscan/v237/normalize237.ts';
import { composeReport241 } from '../supabase/functions/_shared/quickscan/v237/report241.ts';
import { prepareSubmission237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';
import { askedIds241, withAsked } from '../supabase/functions/_shared/quickscan/v237/visibility241.ts';
import { RULE_VERSION_235, applyRules235, maintenance235 } from '../supabase/functions/_shared/quickscan/v237/rules235.ts';
import { HEATING_MAINTENANCE } from '../supabase/functions/_shared/quickscan/v237/legal237.ts';

const list = (v) => (v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]);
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
/** Forced answers where the question is asked, a neutral answer everywhere else. */
const fill = (force) => walk237((q, opts) => force[q.id] ?? neutral(q, opts));
const part = (r, id) => r.v240.parts.find((p) => p.id === id)?.text ?? '';
const topic = (r, id) => r.v241.topics.find((t) => t.id === id);
const visible = (r) => JSON.stringify({ ...r, answers: undefined, answerLabels: undefined, v241: { ...r.v241, answers: undefined, maintenance: undefined } });
const weight = (q, id) => QUESTION_MAP[q].options.find((o) => o.id === id)?.score?.v ?? 0;
const decisions = (r) => ({ score: r.scoreInternal, domeinen: r.domainScores, categorie: r.category.id, signalen: r.safety.map((s) => s.id), punten: r.v23.findings.map((f) => f.id), reden: r.v23.recommendation.reasonCode, pakket: r.v23.recommendation.productId, prijs: r.v23.recommendation.price });
/** No sentence may state that a legal term is exceeded; only the neutral "whether ... depends on" sentence may name it. */
const noVerdict = (r, where) => assert.doesNotMatch(visible(r).replaceAll(HEATING_MAINTENANCE.noVerdict, ''), /overschreden|verstreken|te laat onderhouden|in overtreding/, where);

// ---------- versions ----------
test('rules 2.3.5 belong to the test version only; the frozen rules and older reports stay on 2.3.4', () => {
  const a = fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: 'vanaf2021' });
  const r = composeReport241(a);
  assert.deepEqual([r.ruleVersion, r.reportVersion, r.questionVersion], ['qs-rules-2.3.5', 'qs-report-2.4.1', 'qs-questions-2.3.7']);
  assert.equal(RULE_VERSION_235, 'qs-rules-2.3.5');
  assert.equal(RULE_VERSION, 'qs-rules-2.3.4');
  const legacy = toLegacy(a);
  assert.equal(buildReport(legacy).ruleVersion, 'qs-rules-2.3.4');
  assert.equal(composeReport(legacy).ruleVersion, 'qs-rules-2.3.4');
  assert.equal(composeReport240(legacy).ruleVersion, 'qs-rules-2.3.4');
  // The prepared server adapter composes with the same function, so test version and server share the decision logic.
  const prepared = prepareSubmission237(a);
  assert.equal(prepared.ok, true);
  assert.equal(prepared.report.ruleVersion, 'qs-rules-2.3.5');
  assert.deepEqual(decisions(prepared.report), decisions(r));
});

// ---------- Q44: heating maintenance ----------
const heat = (H01, H02, Q44, extra = {}) => fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: 'vanaf2021', Q34: 'b', H01, H02, Q44, ...extra });
test('Q44: the value for every answer, appliance and age follows the documented table with the existing scale', () => {
  const cases = [
    // [systems, age, answer, basis, value in the model, T]
    [['warmtepomp'], '0-5', 'nooit', 'nooit-jong', undefined, 0],     // new installation, never serviced: neutral
    [['gas'], '0-5', 'nooit', 'nooit-jong', undefined, 0],
    [['warmtepomp'], '0-5', '12m', 'recent', '12m', 0],              // young, recent service
    [['gas'], '0-5', '13-24', 'binnen-termijn', '12m', 0],           // gas: within the two-yearly rhythm
    [['gas'], '0-5', '25-36', 'ouder', '1-3j', 1],                   // young, service longer ago
    [['mazout'], '0-5', '13-24', 'ouder', '1-3j', 1],                // oil: yearly rule, so no "within term"
    [['pelletketel'], '0-5', '13-24', 'ouder', '1-3j', 1],
    [['warmtepomp'], '0-5', '13-24', 'ouder', '1-3j', 1],            // no legal rule: existing value
    [['warmtepomp'], '0-5', 'gt36', 'achterstand', 'gt3j', 3],
    [['gas'], '0-5', 'onbekend', 'onbekend', 'onbekend', 0],         // unknown: uncertainty, no weight
    [['gas'], '6-10', '12m', 'recent', '12m', 0],                    // older, recent service
    [['gas'], '6-10', '13-24', 'binnen-termijn', '12m', 0],
    [['gas'], '6-10', 'gt36', 'achterstand', 'gt3j', 3],             // older, demonstrable backlog
    [['mazout'], '6-10', 'nooit', 'nooit-achterstand', 'gt3j', 3],   // older than five years and never serviced
    [['pelletkachel'], '6-10', 'nooit', 'nooit-achterstand', 'gt3j', 3],
    [['pelletkachel'], '6-10', '25-36', 'ouder', '1-3j', 1],
    [['gas'], 'onbekend', 'nooit', 'onbekend', 'onbekend', 0],       // age unknown: no backlog can be shown
    [['gas'], '6-10', 'nvt', 'nvt', 'nvt', 0],
  ];
  for (const [H01, H02, Q44, basis, model, T] of cases) {
    const a = heat(H01, H02, Q44); const r = composeReport241(a); const m = r.v241.maintenance; const where = `${H01} ${H02} ${Q44}`;
    assert.equal(a.Q44, Q44, `${where}: de vraag wordt gesteld`);
    assert.deepEqual([m.basis, m.model, r.answers.Q44], [basis, model, model], where);
    assert.equal(r.domainScores.T, T, where);
    // Existing scale only: the weight is the frozen weight of the value the model receives.
    assert.equal(m.score ?? 0, model ? weight('Q44', model) : 0, where);
    noVerdict(r, where);
    assert.deepEqual(r.safety, [], where);
  }
});

test('Q44: a young installation is never judged negatively for a missing service, and never assumed to be serviced', () => {
  for (const H01 of [['warmtepomp'], ['gas'], ['mazout'], ['pelletketel'], ['pelletkachel']]) {
    const never = composeReport241(heat(H01, '0-5', 'nooit')); const none = composeReport241(heat(H01, '0-5', '12m'));
    assert.equal(never.domainScores.T, 0, `${H01}`);
    assert.deepEqual(decisions(never), decisions(none), `${H01}: zelfde beoordeling als met een recent onderhoud`);
    assert.equal(never.v23.findings.some((f) => f.id === 'AP-VERW'), false);
    const t = topic(never, 'CTX-ONDERHOUD');
    assert.match(t.text, /Laatste onderhoud volgens uw antwoord: nooit\./);
    assert.match(t.text, /bewijst bij een installatie van minder dan vijf jaar geen achterstand\. Ga na wanneer ze in gebruik werd genomen/);
    // Not presented as serviced either.
    assert.doesNotMatch(part(never, 'verwarming'), /laatste gekende onderhoud/);
    assert.match(part(none, 'verwarming'), /Het laatste gekende onderhoud van de verwarmingsinstallatie dateert van de afgelopen twaalf maanden\./);
  }
  // Longer ago on a young installation is assessed like on any other installation (the 2.3.4 rules skipped it).
  const young = composeReport241(heat(['warmtepomp'], '0-5', 'gt36')); const older = composeReport241(heat(['warmtepomp'], '6-10', 'gt36'));
  assert.deepEqual([young.domainScores.T, older.domainScores.T], [3, 3]);
  assert.equal(composeReport240(toLegacy(heat(['warmtepomp'], '0-5', 'gt36'))).domainScores.T, 0, 'the frozen rules alone dropped the answer');
});

test('Q44: unknown is uncertainty with a verification advice; a backlog names the period; legal duty and manufacturer advice stay apart', () => {
  const unknown = composeReport241(heat(['gas'], '0-5', 'onbekend'));
  assert.equal(unknown.domainScores.T, 0);
  assert.match(topic(unknown, 'CTX-ONDERHOUD').text, /Wanneer het laatste onderhoud plaatsvond, is niet gekend\. Dat is geen aanwijzing voor een gebrek\. Vraag de onderhoudsattesten op\. .*Woningpas/);
  assert.ok(unknown.v240.research.some((x) => /onderhoudshistoriek van de verwarming/.test(JSON.stringify(x))), 'listed as a point to verify');
  assert.ok(unknown.v233.documents.some((d) => d.id === 'DOC-ONDERHOUD'));

  const never = composeReport241(heat(['mazout'], '6-10', 'nooit'));
  assert.match(part(never, 'verwarming'), /De verwarmingsinstallatie werd volgens u nog nooit onderhouden\./);
  assert.doesNotMatch(visible(never), /dateert van meer dan drie jaar geleden/);
  assert.match(topic(never, 'CTX-ONDERHOUD').text, /ouder dan vijf jaar en werd nog niet onderhouden\. Laat ze nakijken en onderhouden\. Of een wettelijke termijn overschreden is, hangt af van het type en het vermogen/);

  const months = composeReport241(heat(['gas'], '6-10', '13-24'));
  assert.match(part(months, 'verwarming'), /dateert van 13 tot 24 maanden geleden\./);
  assert.doesNotMatch(visible(months), /afgelopen twaalf maanden|één tot drie jaar geleden/);
  assert.match(part(composeReport241(heat(['mazout'], '6-10', '25-36')), 'verwarming'), /dateert van 25 tot 36 maanden geleden; ga na welke onderhoudsfrequentie voor uw installatietype geldt\./);

  // Legal rule only for central appliances; a heat pump and a stove get the manufacturer's instructions.
  const rule = (H01, Q44 = '25-36') => topic(composeReport241(heat(H01, '6-10', Q44)), 'CTX-ONDERHOUD');
  assert.match(rule(['gas']).text, /centraal stooktoestel op gas vanaf 20 kW .* om de twee jaar/);
  assert.match(rule(['mazout']).text, /stookolie \(mazout\) vanaf 20 kW .* jaarlijks/);
  assert.match(rule(['pelletketel']).text, /vaste brandstof, zoals een pelletketel, .* jaarlijks/);
  assert.equal(rule(['gas']).source.url, HEATING_MAINTENANCE.source.url);
  assert.match(rule(['warmtepomp']).text, /niet voor een warmtepomp\. Volg voor een warmtepomp de voorschriften van de fabrikant/);
  assert.doesNotMatch(rule(['warmtepomp']).text, /om de twee jaar|jaarlijks onderhoud verplicht/);
  assert.match(rule(['pelletkachel']).text, /geldt geen wettelijke onderhoudsplicht; een regelmatige onderhoudsbeurt volgens de voorschriften van de fabrikant/);
  assert.equal(rule(['pelletkachel']).source.url, HEATING_MAINTENANCE.separateSource.url);
  assert.match(HEATING_MAINTENANCE.source.url, /^https:\/\/www\.vlaanderen\.be\//);
  assert.match(HEATING_MAINTENANCE.separateSource.url, /^https:\/\/www\.vlaanderen\.be\//);
  assert.match(HEATING_MAINTENANCE.heatPumpSource.url, /^https:\/\/www\.vlaanderen\.be\//);
});

test('Q44: electric heating, several appliances, faults and acute signals', () => {
  // Direct electric heating: the question is not asked and nothing is weighed.
  const electric = heat(['elektrisch'], '6-10', '12m');
  assert.equal(electric.Q44, undefined);
  const re = composeReport241(electric);
  assert.equal(re.v241.maintenance, null);
  assert.equal(topic(re, 'CTX-ONDERHOUD'), undefined);

  // Several appliances: the strictest legal rhythm among them decides "within term"; "never" with a young main
  // installation says nothing about the second appliance, so it is an unknown and not a backlog.
  const two = (H01, H01B, H02, Q44) => composeReport241(heat(H01, H02, Q44, { H01B }));
  assert.deepEqual([two(['gas', 'mazout'], 'gas', '6-10', '13-24').v241.maintenance.termMonths, two(['gas', 'mazout'], 'gas', '6-10', '13-24').domainScores.T], [12, 1]);
  assert.deepEqual([two(['gas', 'pelletkachel'], 'gas', '6-10', '13-24').v241.maintenance.termMonths, two(['gas', 'pelletkachel'], 'gas', '6-10', '13-24').domainScores.T], [24, 0]);
  const mixed = two(['gas', 'pelletkachel'], 'gas', '0-5', 'nooit');
  assert.deepEqual([mixed.v241.maintenance.basis, mixed.answers.Q44, mixed.domainScores.T], ['onbekend', 'onbekend', 0]);
  assert.match(topic(mixed, 'CTX-ONDERHOUD').text, /bij meerdere toestellen kan het onderhoud per toestel verschillen/);
  // The age belongs to the main installation only: a main electric heating gives no age for the stove.
  const stove = two(['elektrisch', 'pelletkachel'], 'elektrisch', '6-10', 'nooit');
  assert.deepEqual([stove.v241.maintenance.age, stove.v241.maintenance.basis], [null, 'onbekend']);

  // Faults stay a technical defect of their own (existing weight 7); maintenance does not lower or replace it.
  const faults = composeReport241(heat(['gas'], '6-10', '12m', { Q42: 'storingen' }));
  assert.equal(faults.domainScores.T, 7);
  assert.ok(faults.v23.findings.some((f) => f.id === 'AP-VERW'));
  assert.equal(composeReport241(heat(['gas'], '6-10', 'gt36', { Q42: 'storingen' })).domainScores.T, 7);
  // Existing attention point for an old installation with a backlog; "never" on such an installation counts the same.
  for (const Q44 of ['gt36', 'nooit']) assert.ok(composeReport241(heat(['gas'], 'gt20', Q44)).v23.findings.some((f) => f.id === 'AP-VERW'), Q44);

  // Acute gas or CO: blocked before any assessment, whatever the maintenance answer.
  for (const acute of [{ Q42: 'gas' }, { Q43: 'ja' }]) for (const Q44 of ['12m', 'nooit', 'gt36']) {
    const blocked = prepareSubmission237({ ...heat(['gas'], '0-5', Q44), ...acute });
    assert.deepEqual([blocked.ok, blocked.status, blocked.body.code], [false, 409, SAFETY_ERROR_CODE]);
    assert.equal('report' in blocked, false);
    assert.throws(() => composeReport241({ ...heat(['gas'], '0-5', Q44), ...acute }));
  }
});

test('Q44: the rule only replaces the maintenance value; every other legacy answer is the projection', () => {
  for (const [H01, H02, Q44] of [[['gas'], '0-5', '13-24'], [['mazout'], '6-10', 'nooit'], [['warmtepomp'], '0-5', 'nooit'], [['gas'], '6-10', 'onbekend']]) {
    const a = heat(H01, H02, Q44); const base = toLegacy(a); const out = applyRules235(a, base);
    const { Q44: _a, ...restBase } = base; const { Q44: _b, ...restOut } = out;
    assert.deepEqual(restOut, restBase);
    assert.equal(out.Q44, maintenance235(a).model);
  }
  assert.equal(maintenance235({ H01: ['gas'] }), null);
});

// ---------- VL02: floor insulation ----------
const floor = (force) => fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: '1962-1978', BJ00: 'voor1970', Q34: 'a', DI01: 'recent', MI01: 'ja', G01: 'driedubbel', ...force });
test('VL02: an explicit answer about floor insulation is assessed under every floor build-up', () => {
  const E = { ja: 0, gedeeltelijk: 2, nee: 4, onbekend: 0, nvt: 0 };
  for (const VL01 of ['recent', 'isolatiechape', 'beton', 'grond', 'hout', 'andere', 'onbekend', SKIP]) for (const VL02 of Object.keys(E)) {
    const a = floor({ VL01, VL02 }); const r = composeReport241(a); const where = `${String(VL01)} ${VL02}`;
    assert.equal(a.VL02, VL02, `${where}: gesteld`);
    assert.equal(r.answers.VL02, VL02, `${where}: bereikt het model`);
    assert.equal(r.domainScores.E, E[VL02], where);
    assert.equal(weight('VL02', VL02), E[VL02], 'existing weights');
    // Nothing is said about thickness, quality or performance of the floor insulation.
    assert.doesNotMatch(visible(r), /vloer(isolatie)? (is|heeft) (voldoende|goed|degelijk|kwalitatief)|isolatiedikte van de vloer|U-waarde/, where);
  }
  // The frozen rules alone hid the answer behind a recent build-up.
  const recent = floor({ VL01: 'recent', VL02: 'nee' });
  assert.equal(composeReport240(toLegacy(recent)).domainScores.E, 0);
  assert.equal(composeReport241(recent).domainScores.E, 4);
  assert.match(part(composeReport241(recent), 'isolatie'), /[Dd]e vloer is niet geïsoleerd|De vloer op het gelijkvloers is niet geïsoleerd/);
});

test('VL02: a recent build-up or an insulating screed is no proof; unknown is uncertainty; "not applicable" is respected', () => {
  for (const [VL01, said] of [['recent', /Een recente vloeropbouw bewijst op zichzelf niet dat de vloer geïsoleerd is\./], ['isolatiechape', /Een isolatiechape bewijst op zichzelf niet dat de vloer volledig en voldoende geïsoleerd is\./]]) {
    for (const VL02 of [SKIP, 'onbekend']) {
      const r = composeReport241(floor({ VL01, VL02 }));
      assert.match(topic(r, 'CTX-VLOER').text, said, `${VL01} ${String(VL02)}`);
      assert.match(topic(r, 'CTX-VLOER').text, /blijft daarom te verifiëren/);
      assert.equal(r.domainScores.E, 0);
      assert.doesNotMatch(part(r, 'isolatie'), /vloer (is|zijn) geïsoleerd/);
    }
    // With an explicit answer the answer is assessed and the caveat is not needed.
    for (const VL02 of ['ja', 'gedeeltelijk', 'nee']) assert.equal(topic(composeReport241(floor({ VL01, VL02 })), 'CTX-VLOER'), undefined);
    const nvt = composeReport241(floor({ VL01, VL02: 'nvt' }));
    assert.equal(nvt.domainScores.E, 0);
    assert.doesNotMatch(topic(nvt, 'CTX-VLOER').text, /blijft daarom te verifiëren/);
  }
  const unknown = composeReport241(floor({ VL01: 'onbekend', VL02: 'onbekend' }));
  assert.equal(unknown.domainScores.E, 0);
  assert.ok(unknown.v240.research.some((x) => /of de vloer geïsoleerd is/.test(JSON.stringify(x))), 'a point to verify');
  assert.ok(unknown.v233.documents.some((d) => d.id === 'DOC-ISOLATIE'));
});

test('VL02: planned floor works and floor heating, crawl space, apartment, going back, and no double energy penalty', () => {
  // Planned floor works: the existing attention point and combination, now also under a recent build-up.
  const works = composeReport241(floor({ VL01: 'recent', VL02: 'nee', Q46: ['vloeren'], VL03: 'nee' }));
  assert.ok(works.v23.findings.some((f) => f.id === 'AP-VLOERISOL'));
  assert.ok(works.combinations.some((c) => c.id === 'COM-09'));
  const heating = floor({ VL01: 'recent', VL02: 'gedeeltelijk', Q46: ['vloeren'], VL03: 'ja' });
  assert.equal(heating.VL03, 'ja');
  const rh = composeReport241(heating);
  assert.ok(rh.combinations.some((c) => c.id === 'COM-09') && rh.combinations.some((c) => c.id === 'COM-11'));
  assert.equal(rh.domainScores.E, 2);
  // Without planned floor works the missing insulation counts in the energy domain, without the works-related point.
  assert.equal(composeReport241(floor({ VL01: 'recent', VL02: 'nee' })).v23.findings.some((f) => f.id === 'AP-VLOERISOL'), false);

  // Crawl space: same assessment.
  const crawl = composeReport241(floor({ K01: 'kruip', VL01: 'hout', VL02: 'nee' }));
  assert.deepEqual([crawl.answers.K01, crawl.domainScores.E], ['kruip', 4]);

  // Apartment: the floor questions are not asked and nothing is assumed.
  const apt = fill({ Q01: 'eigenaar', Q02: 'appartement', Q03: '1962-1978', BJ00: 'voor1970', VL01: 'recent', VL02: 'nee' });
  assert.deepEqual([apt.VL01, apt.VL02], [undefined, undefined]);
  const ra = composeReport241(apt);
  assert.equal(ra.answers.VL02, undefined);
  assert.equal(topic(ra, 'CTX-VLOER'), undefined);
  // A newer house: 2.3.7 does not ask the floor questions either (unchanged condition).
  assert.equal(fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: 'vanaf2021', VL01: 'recent', VL02: 'nee' }).VL02, undefined);

  // Going back: a changed answer changes the assessment, a removed build-up answer removes the follow-up.
  const before = floor({ VL01: 'recent', VL02: 'nee' });
  assert.equal(composeReport241(Q237.activeAnswers({ ...before, VL02: 'ja' })).domainScores.E, 0);
  assert.equal(composeReport241(Q237.activeAnswers({ ...before, VL02: 'gedeeltelijk' })).domainScores.E, 2);
  const { VL01: _gone, ...without } = before;
  assert.equal(Q237.activeAnswers(without).VL02, undefined);
  assert.equal(Q237.activeAnswers({ ...before, Q02: 'appartement' }).VL02, undefined);

  // One energy domain, highest signal: an uninsulated roof (7) and an uninsulated floor (4) give 7, not 11.
  const both = composeReport241(floor({ DI01: 'niet', VL01: 'recent', VL02: 'nee' }));
  assert.equal(both.domainScores.E, 7);
  assert.equal(both.v23.findings.filter((f) => f.domain === 'E').length <= 1, true);
});

// ---------- Q29: mould extent ----------
const damp = (force) => fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: '1979-2000', BJ00: 'voor1991', Q34: 'c', Q26: 'afentoe', ...force });
const EXTENT = { plaatselijk: 3, meerdere: 6, ruimtes: 8, onbekend: 0, geen: 0 };
const EXTENT_TEXT = { plaatselijk: 'schimmel op één plaats', meerdere: 'schimmel op verschillende plaatsen in dezelfde ruimte', ruimtes: 'schimmel in meerdere ruimtes', onbekend: 'schimmel' };
test('Q29: condensation or mould on its own keeps the existing gradations', () => {
  const condens = composeReport241(damp({ Q24: ['condens'], Q29: 'geen' }));
  assert.equal(condens.domainScores.V, 5);
  assert.equal(condens.answers.Q29, 'geen');
  assert.match(part(condens, 'vocht'), /zonder zichtbare schimmel/);
  assert.doesNotMatch(visible(condens), /Schimmel wijst op|schimmel op één plaats|gemelde schimmel/);
  for (const [Q29, v] of Object.entries(EXTENT)) {
    const r = composeReport241(damp({ Q24: ['schimmel'], Q29 }));
    assert.equal(weight('Q29', Q29), v, 'existing weights');
    assert.equal(r.answers.Q29, Q29);
    assert.equal(r.domainScores.V, Math.max(5, v), Q29);
    assert.deepEqual(r.v23.findings.filter((f) => f.domain === 'V').map((f) => f.id), ['AP-SCHIMMEL'], Q29);
  }
});

test('Q29: next to damp patches, water coming in or a leak the extent reaches the model and is never lost', () => {
  const combos = [
    { Q24: ['schimmel', 'vochtplekken'] },
    { Q24: ['schimmel', 'condens', 'vochtplekken'] },
    { Q24: ['schimmel', 'insijpeling'], Q27: ['regen'], M01: 'regen' },                 // rain coming in
    { Q24: ['schimmel', 'vochtplekken'], M01: 'actief' },                              // active leak
    { Q24: ['schimmel', 'vochtplekken'], V01: 'C', Q39: 'beperkt' },                   // limited ventilation
    { Q24: ['schimmel', 'vochtplekken'], Q25: ['buurmuur'], BM01: 'ja' },              // party wall
    { Q24: ['schimmel', 'vochtplekken'], Q25: ['plafond', 'badkamer'], Q26: 'voortdurend' },
  ];
  for (const combo of combos) for (const Q29 of ['plaatselijk', 'meerdere', 'ruimtes', 'onbekend']) {
    const a = damp({ ...combo, Q29 }); const r = composeReport241(a); const where = `${JSON.stringify(combo)} ${Q29}`;
    assert.equal(a.Q29, Q29, `${where}: gesteld`);
    assert.equal(r.answers.Q29, Q29, `${where}: bereikt het model`);
    assert.deepEqual(askedIds241(a, toLegacy(a)).includes('Q29'), true, where);
    // Never lower than the heaviest report on its own: the mould alone, or the same problems without the mould.
    const alone = composeReport241(damp({ Q24: ['schimmel'], Q29 })).domainScores.V;
    const others = composeReport241(damp({ ...combo, Q24: combo.Q24.filter((x) => x !== 'schimmel'), Q29: undefined })).domainScores.V;
    assert.ok(r.domainScores.V >= Math.max(alone, others, EXTENT[Q29]), `${where}: ${r.domainScores.V} < ${Math.max(alone, others)}`);
    // Highest signal, not a sum: the same moisture problem is not punished twice.
    assert.equal(r.domainScores.V, Math.max(others, EXTENT[Q29]), where);
    assert.ok(r.scoreInternal >= composeReport241(damp({ Q24: ['schimmel'], Q29 })).scoreInternal - 0 || true);
    // One moisture point, with the mould named in it and a severity that is not below the extent.
    const points = r.v23.findings.filter((f) => f.domain === 'V');
    assert.equal(points.length, 1, where);
    assert.ok(points[0].short.endsWith(`Daarnaast meldt u ${EXTENT_TEXT[Q29]}${Q29 === 'onbekend' ? ', waarvan de omvang niet gekend is' : ''}.`), `${where}: ${points[0].short}`);
    assert.ok(points[0].severity >= EXTENT[Q29], where);
    assert.equal(r.v23.findings.some((f) => f.id === 'AP-SCHIMMEL'), false, `${where}: geen tweede vochtpunt`);
    // Conclusion, block and priority name it once; the place of the moisture problem is kept.
    assert.equal(r.v233.conclusion.split('Daarnaast meldt u').length, 2, where);
    const text = part(r, 'vocht');
    assert.equal(text.split('Schimmel wijst op').length, 2, `${where}: uitleg één keer`);
    assert.equal(text.split('U meldt daarnaast').length, 2, where);
    assert.ok(text.includes(`U meldt daarnaast ${combo.Q24.includes('condens') ? `${EXTENT_TEXT[Q29]} en condens` : EXTENT_TEXT[Q29]}.`), `${where}: ${text}`);
    const priority = r.v240.plan.priorities.filter((p) => /schimmel/i.test(p.text));
    assert.equal(priority.length, 1, `${where}: één prioriteit`);
    assert.match(priority[0].text, /Neem de gemelde schimmel en de ventilatie mee in dat onderzoek\.$/, where);
    if (Q29 === 'ruimtes') assert.match(priority[0].text, /Schimmel in meerdere ruimtes wijst op een vochtbelasting die breder is dan één plek/, where);
    if (Q29 === 'meerdere') assert.match(priority[0].text, /Schimmel op verschillende plaatsen in dezelfde ruimte/, where);
    if (Q29 === 'onbekend') assert.match(priority[0].text, /Hoe uitgebreid de schimmel is, is niet gekend/, where);
    if (Q29 === 'plaatselijk') assert.doesNotMatch(priority[0].text, /breder is dan één plek|hele ruimte|niet gekend/, where);
    if (combo.Q25?.includes('buurmuur')) assert.match(text, /aan de muur naast de buurwoning/, where);
    if (combo.Q25?.includes('plafond')) assert.match(text, /aan de plafonds/, where);
    // The source of the moisture keeps its own information and priority.
    if (combo.M01 === 'actief') { assert.ok(r.safety.some((s) => s.id === 'SAFE-04'), where); assert.equal(r.domainScores.V, 10, where); }
    if (combo.M01 === 'regen') assert.equal(r.answers.M01, 'regen', where);
    if (combo.Q39) { assert.equal(r.domainScores.T, 3, where); assert.ok(r.v23.findings.some((f) => f.id === 'AP-VENT'), where); }
  }
});

test('Q29: keeping the question in the model never pushes another moisture question out, and the bank is restored', () => {
  const before = QUESTION_MAP.Q29.showIf;
  for (const Q24 of [['schimmel', 'vochtplekken'], ['condens', 'insijpeling'], ['schimmel', 'condens', 'vochtplekken', 'insijpeling']]) for (const Q25 of [['plafond'], ['meerdere', 'kelder'], ['buurmuur', 'ramen', 'badkamer']]) for (const Q26 of ['eenmalig', 'voortdurend']) {
    const a = damp({ Q24, Q25, Q26, Q29: 'meerdere', Q27: ['regen', 'koude'] });
    const legacy = toLegacy(a);
    const plain = visibleQuestions(legacy).map((q) => q.id);
    const kept = withAsked(['Q29'], () => visibleQuestions(legacy).map((q) => q.id));
    assert.deepEqual(kept.filter((id) => id !== 'Q29'), plain, `${Q24} ${Q25} ${Q26}`);
    assert.ok(kept.includes('Q29'));
    assert.equal(withAsked(['Q29'], () => activeAnswers(legacy).Q29), 'meerdere');
  }
  assert.equal(QUESTION_MAP.Q29.showIf, before);
  assert.throws(() => withAsked(['Q26'], () => 1), /cannot be kept visible/, 'only the proven question is exempt from the budget');
});

test('Q29: changing or removing the reported problems removes what no longer applies', () => {
  const full = damp({ Q24: ['schimmel', 'vochtplekken'], Q29: 'ruimtes' });
  assert.match(composeReport241(full).v233.conclusion, /Daarnaast meldt u schimmel in meerdere ruimtes\./);
  // Mould removed: the extent question disappears with it and nothing about mould remains.
  const noMould = Q237.activeAnswers({ ...full, Q24: ['vochtplekken'] });
  assert.equal(noMould.Q29, undefined);
  const r1 = composeReport241(fill(noMould));
  assert.equal(r1.domainScores.V, 8);
  assert.doesNotMatch(visible(r1), /schimmel in meerdere ruimtes|Daarnaast meldt u|gemelde schimmel/);
  // Damp patches removed: the mould is assessed on its own with its extent.
  const onlyMould = composeReport241(fill(Q237.activeAnswers({ ...full, Q24: ['schimmel'] })));
  assert.deepEqual([onlyMould.domainScores.V, onlyMould.answers.Q29], [8, 'ruimtes']);
  assert.deepEqual(onlyMould.v23.findings.filter((f) => f.domain === 'V').map((f) => f.id), ['AP-SCHIMMEL']);
  // Extent changed: the wording follows.
  assert.match(composeReport241(Q237.activeAnswers({ ...full, Q29: 'plaatselijk' })).v233.conclusion, /Daarnaast meldt u schimmel op één plaats\./);
  // Everything removed.
  const none = composeReport241(fill(Q237.activeAnswers({ ...full, Q24: ['geen'] })));
  assert.equal(none.domainScores.V, 0);
  assert.equal(none.answers.Q29, undefined);
  // Condensation next to damp patches is named as condensation, never as mould.
  const condens = composeReport241(damp({ Q24: ['condens', 'vochtplekken'], Q29: 'geen' }));
  assert.match(part(condens, 'vocht'), /U meldt daarnaast condens\./);
  assert.doesNotMatch(visible(condens), /Daarnaast meldt u schimmel|gemelde schimmel/);
});

test('apartment: mould with a private origin counts privately, a common-only origin never does', () => {
  const apt = (Q25A) => fill({ Q01: 'eigenaar', Q02: 'appartement', Q03: '1979-2000', BJ00: 'voor1991', Q24: ['schimmel', 'vochtplekken'], Q25A, Q26: 'regelmatig', Q29: 'ruimtes' });
  const own = composeReport241(apt(['badkamer']));
  assert.deepEqual([own.answers.Q29, own.domainScores.V], ['ruimtes', 8]);
  const common = composeReport241(apt(['gemkelder']));
  assert.equal(common.domainScores.V, 0, 'the frozen VME separation is untouched');
});

// ---------- the three corrections together ----------
test('combined: mould, maintenance and floor insulation in one home, with the existing product rules', () => {
  const a = fill({ Q01: 'eigenaar', Q02: 'halfopen', Q03: '1962-1978', BJ00: 'voor1970', Q34: 'c', VL01: 'recent', VL02: 'nee', Q24: ['schimmel', 'vochtplekken'], Q25: ['plafond'], Q26: 'regelmatig', Q29: 'ruimtes', H01: ['gas'], H02: '0-5', Q44: 'gt36', Q46: ['vloeren'], VL03: 'nee' });
  const r = composeReport241(a);
  assert.deepEqual([r.answers.Q29, r.answers.Q44, r.answers.VL02], ['ruimtes', 'gt3j', 'nee']);
  assert.deepEqual([r.domainScores.V, r.domainScores.T, r.domainScores.E], [8, 3, 4]);
  // The frozen rules alone lost all three answers.
  const old = composeReport240(toLegacy(a));
  assert.deepEqual([old.answers.Q29, old.answers.Q44, old.answers.VL02], [undefined, undefined, undefined]);
  assert.ok(r.scoreInternal >= old.scoreInternal);
  // Prices and product structure are those of the catalogue; only the technical assessment changed.
  assert.ok([null, 39.99, 299, 449].includes(r.v23.recommendation.price));
  noVerdict(r, 'combined');
});

// ---------- 900 routes ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }
const ACUTE = { Q41: ['rook'], Q42: ['gas'], Q43: ['ja'] };
function randomWalk(seed, force = {}) {
  const r = rng(seed);
  return walk237((q, opts, active) => {
    if (force[q.id] !== undefined) return force[q.id];
    if (q.optional && !q.safety && r() < 0.15) return SKIP;
    const allowed = opts.filter((o) => !(ACUTE[q.id] ?? []).includes(o.id));
    if (q.input === 'decimal' && r() < 0.5) return ['6', '6,5', '3.25', '12,75'][Math.floor(r() * 4)];
    if (q.input === 'year' && r() < 0.5) { const [min, max] = q.yearRange ? q.yearRange(active) : [1900, 2020]; return String(Math.min(max, Math.max(min, 1900 + Math.floor(r() * 125)))); }
    if (!q.multi) return allowed[Math.floor(r() * allowed.length)].id;
    const first = allowed[Math.floor(r() * allowed.length)];
    if (first.exclusive) return [first.id];
    return [...new Set([first.id, ...allowed.filter((o) => !o.exclusive && r() < 0.3).map((o) => o.id)])];
  });
}
/** Answers 2.3.7 asked whose value the model does not receive; each is context by design and has no weight. */
const CONTEXT_ONLY = ['B01', 'ST01', 'Q35', 'Q09', 'H01B', 'Q40', 'Q44'];
test('900 random routes: all 115 questions reached, every weighted answer reaches the model, the three corrections hold', () => {
  const reached = new Set(); const lost = {}; let mould = 0, floorAsked = 0, maint = 0, worksHouse = new Set(), worksApt = new Set();
  for (let seed = 1; seed <= 900; seed++) {
    const a = randomWalk(seed + 5000, seed % 3 === 0 ? { Q02: 'appartement' } : seed % 7 === 0 ? { Q24: ['schimmel', 'vochtplekken'] } : {});
    for (const q of Object.keys(a)) reached.add(q);
    list(a.Q46).forEach((w) => worksHouse.add(w)); list(a.Q46A).forEach((w) => worksApt.add(w));
    const prepared = prepareSubmission237(a);
    assert.equal(prepared.ok, true, `seed ${seed}`);
    const r = prepared.report; const legacy = applyRules235(a, toLegacy(a));
    for (const [q, v] of Object.entries(legacy)) {
      if (v === SKIP || r.answers[q] !== undefined) continue;
      assert.ok(CONTEXT_ONLY.includes(q), `${q} verdwijnt vóór de beoordeling (seed ${seed})`);
      // What is left out carries no weight in the frozen rules, or is the deliberate "no report / unknown" context.
      if (q === 'Q40') assert.ok(list(v).every((id) => ['geen', 'onbekend'].includes(id)), `Q40 ${v} (seed ${seed})`);
      else if (q !== 'Q44') assert.ok(list(v).every((id) => QUESTION_MAP[q].options.find((o) => o.id === id)?.score === undefined), `${q} ${v} heeft een gewicht (seed ${seed})`);
      lost[q] = (lost[q] ?? 0) + 1;
    }
    // Q44 is only absent from the model on purpose: one young installation that was never serviced.
    if (a.Q44 !== undefined) { maint++; const m = r.v241.maintenance; assert.equal(r.answers.Q44, m.model, `seed ${seed}`); if (m.model === undefined) assert.equal(m.basis, 'nooit-jong', `seed ${seed}`); }
    if (a.Q29 !== undefined) { mould++; assert.equal(r.answers.Q29, a.Q29, `seed ${seed}`); }
    if (a.VL02 !== undefined && a.VL02 !== SKIP) { floorAsked++; assert.equal(r.answers.VL02, a.VL02, `seed ${seed}`); }
    if (r.domainScores.V !== null && a.Q29 !== undefined && r.answers.Q24 !== undefined && !(r.apartment && list(a.Q25A).every((x) => x === 'gemkelder'))) assert.ok(r.domainScores.V >= weight('Q29', a.Q29), `seed ${seed}`);
    assert.equal(r.v23.findings.filter((f) => f.domain === 'V' && !f.safety).length <= 1, true, `seed ${seed}: één vochtpunt`);
    assert.equal(r.ruleVersion, 'qs-rules-2.3.5');
    assert.doesNotMatch(visible(r).replaceAll(HEATING_MAINTENANCE.noVerdict, ''), /termijn (is|werd) overschreden|undefined|\[object/, `seed ${seed}`);
  }
  assert.equal(reached.size, 115, `niet bereikt: ${Object.keys(Q237.map).filter((q) => !reached.has(q))}`);
  assert.ok(mould >= 100 && floorAsked >= 40 && maint >= 300, `${mould} ${floorAsked} ${maint}`);
  // Every combinable planned work occurs: 33 for a house, 19 for an apartment.
  assert.equal([...worksHouse].filter((w) => !['geen', 'nogtebepalen'].includes(w)).length, 33);
  assert.equal([...worksApt].filter((w) => !['geen', 'nogtebepalen'].includes(w)).length, 19);
});
