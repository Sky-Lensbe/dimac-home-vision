import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { jsPDF } from 'jspdf';
import { composeReport235 as composeReport } from '../supabase/functions/_shared/quickscan/report.ts';
import { safetyFlags } from '../supabase/functions/_shared/quickscan/engine.ts';
import { presentReport235, isAcute235 } from '../supabase/functions/_shared/quickscan/presentation235.ts';
import { renderSnapshotPdf as render235 } from '../supabase/functions/_shared/quickscan/pdf/render235.ts';
import { renderSnapshotPdf as render234 } from '../supabase/functions/_shared/quickscan/pdf/render234.ts';

const fixtures = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
const deps = {
  jsPDF,
  categories: ['Beperkte renovatiesignalen', 'Enkele aandachtspunten', 'Verhoogde renovatiesignalen', 'Prioritaire beoordeling aanbevolen'].map((label) => ({ label })),
  assets: { logo: ['x'], fonts: { serif: ['x', 'x'], sans: ['x', 'x'] } },
  absoluteUrl: (p) => /^https?:/.test(p) ? p : `https://www.dimac.be${p}`,
  withReportRef: (p, n) => `${p}${p.includes('?') ? '&' : '?'}rapport=${n}`,
  formatEuro: (n) => `€${n}`,
  vatLabel: 'incl. 21% btw',
};
const meta = { reportNumber: 'QS-20261207-SYNTH001', name: 'Synthetisch', municipality: 'Diest', date: '2026-12-07' };
const noAssets = { arrayBuffer: true, load: async () => { throw new Error('geen assets in test'); } };
async function pdfUris(render, report) {
  const text = new TextDecoder('latin1').decode(await render(report, meta, deps, noAssets));
  return [...text.matchAll(/\/URI \(([^)]*)\)/g)].map((m) => m[1]);
}
const commercial = (uri) => uri.startsWith('https://www.dimac.be/');

// Expected values from the approved acceptance criteria (scores, categories, product IDs, reason codes).
const REFERENCE = {
  TC01: [41, 'verhoogd', 'woningscan'], TC02: [8, 'beperkt', null], TC03: [51, 'verhoogd', 'woningscan-plus'],
  TC04: [80, 'onvoldoende', 'woningscan'], TC05: [22, 'prioritair', 'woningscan'],
};
for (const [id, [score, category, product]] of Object.entries(REFERENCE)) {
  test(`2.3.5 behoudt de interne uitkomst van ${id}`, () => {
    const fresh = composeReport(fixtures[id].answers);
    assert.equal(fresh.reportVersion, 'qs-report-2.3.5');
    assert.equal(fresh.questionVersion, 'qs-questions-2.3.6');
    assert.equal(fresh.ruleVersion, 'qs-rules-2.3.4');
    assert.equal(fresh.scoreInternal, score);
    assert.equal(fresh.category.id, category);
    assert.equal(fresh.v23.recommendation.productId, product);
    assert.deepEqual(fresh.domainScores, fixtures[id].domainScores);
    assert.equal(fresh.v23.recommendation.reasonCode, fixtures[id].v23.recommendation.reasonCode);
  });
}

for (const [id, expected] of [['TC05', ['SAFE-01']], ['safe02', ['SAFE-02']], ['safe_beide', ['SAFE-01', 'SAFE-02']]]) {
  test(`${expected.join(' + ')}: veiligheid eerst, geen commercieel blok en geen productlinks in de PDF`, async () => {
    const report = composeReport(fixtures[id].answers);
    assert.deepEqual(report.v235.acute, expected);
    assert.equal(isAcute235(report), true);
    // Internal routing stays stored for DIMAC; only the presentation is suppressed.
    assert.ok(report.v23.recommendation.reasonCode);
    const shown = presentReport235(report);
    assert.match(shown.v23.conclusion, /acuut veiligheidsrisico/);
    assert.doesNotMatch(shown.v233.conclusion, /ter plaatse is de logische volgende stap/);
    assert.equal(shown.v232.actions.technical[0].title, 'Breng uzelf eerst in veiligheid');
    assert.deepEqual(shown.scoreInternal, report.scoreInternal);
    const uris = await pdfUris(render235, { ...report, meta });
    assert.deepEqual(uris.filter(commercial), []);
  });
}

test('gas/CO toont zowel de Fluvius- als de 112-instructie', () => {
  const i = composeReport(fixtures.TC05.answers).v235.instructions[0];
  const text = JSON.stringify(i);
  assert.match(text, /0800 65 065/);
  assert.match(text, /CO-alarm/);
  assert.match(text, /112/);
  assert.match(text, /Wacht niet op/);
});

test('collectieve gasmelding (appartement) is ook acuut en onderdrukt het commerciële blok', () => {
  const answers = { ...fixtures.TC05.answers, H01: ['collectief'] };
  const report = composeReport(answers);
  assert.ok(report.safety.some((s) => s.id === 'SAFE-01' && s.collective), 'collectieve SAFE-01 verwacht');
  assert.deepEqual(report.v235.acute, ['SAFE-01']);
  assert.equal(presentReport235(report).v232.actions.technical[0].title, 'Breng uzelf eerst in veiligheid');
});

test('acute veiligheid bij onvoldoende informatie blijft acuut', () => {
  const answers = { ...fixtures.TC04.answers, Q41: 'rook' };
  const report = composeReport(answers);
  assert.ok(report.v235.acute.includes('SAFE-02'));
  assert.equal(isAcute235(report), true);
});

test('risicovol naar niet-risicovol antwoord: melding en onderdrukking verdwijnen', async () => {
  const risky = { ...fixtures.TC01.answers, Q41: 'rook' };
  assert.ok(safetyFlags(risky).includes('SAFE-02'));
  const safe = { ...risky, Q41: 'geen' };
  assert.equal(safetyFlags(safe).includes('SAFE-02'), false);
  const report = composeReport(safe);
  assert.deepEqual(report.v235.acute, []);
  assert.equal(report.scoreInternal, 41);
  const uris = await pdfUris(render235, { ...report, meta });
  assert.ok(uris.some((u) => u.includes('/woningscan')), 'gewone rapporten behouden hun aanvraaglink');
});

test('historische 2.3.4-snapshot blijft via de bevroren renderer ongewijzigd (incl. links)', async () => {
  const stored = fixtures.TC05;
  assert.equal(stored.reportVersion, 'qs-report-2.3.4');
  assert.equal(presentReport235(stored), stored, '2.3.5-presentatie raakt oudere snapshots niet aan');
  const uris = await pdfUris(render234, { ...stored, meta });
  assert.ok(uris.some(commercial), 'de bevroren 2.3.4-weergave blijft zoals ze was opgeslagen');
});
