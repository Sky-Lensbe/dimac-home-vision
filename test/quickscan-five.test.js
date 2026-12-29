import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { jsPDF } from 'jspdf';
import { PDF_BUDGETS } from '../scripts/resource-budgets.js';
import { pdfDependencies } from '../src/lib/quickscanPdf23.ts';
import { renderSnapshotPdf } from '../supabase/functions/_shared/quickscan/pdf/render241.ts';
import { SAFETY_ERROR_CODE } from '../supabase/functions/_shared/quickscan/safety239.ts';
import { addContext141, serialize141 } from '../supabase/functions/_shared/quickscan/v237/extras141.ts';
import { composeReport241 } from '../supabase/functions/_shared/quickscan/v237/report241.ts';
import { prepareSubmission237, sameAnswers237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';

const { cases } = JSON.parse(await readFile(new URL('./fixtures/quickscan-241-cases.json', import.meta.url), 'utf8'));
const answersFor = id => cases.find(c => c.id === id).answers;
const acute = ['TC05', 'TC06', 'TC07', 'TC07B'];
const meta = { reportNumber: 'QS-20261229-TEST0042', name: 'Fictieve Tester', municipality: '3290', date: '2026-12-29T13:00:00Z' };

// Keep the real browser dependencies and the same strict asset handling as the mail attachment.
async function load(url) {
  const file = url === pdfDependencies.assets.logo[0] ? 'test/fixtures/brand/dimac-liquid-glass-pdf.png'
    : url.startsWith('/qs5/') ? 'public' + url : 'src' + url;
  return Uint8Array.from(await readFile(new URL('../' + file, import.meta.url))).buffer;
}

async function render(report, arrayBuffer = true) {
  const lines = [];
  function Recording(options) {
    const doc = new jsPDF(options);
    const text = doc.text.bind(doc);
    doc.text = (value, ...args) => {
      lines.push(...[value].flat());
      return text(value, ...args);
    };
    return doc;
  }
  // Render from a storage round trip, without retaining any references to the original answers.
  const stored = JSON.parse(JSON.stringify(report));
  const before = structuredClone(stored);
  const pdf = await renderSnapshotPdf(stored, meta, { ...pdfDependencies, jsPDF: Recording }, { load, strictAssets: true, arrayBuffer });
  assert.deepEqual(stored, before, 'rendering must leave the stored snapshot intact');
  if (!arrayBuffer) assert.ok(pdf instanceof Blob);
  const raw = Buffer.from(arrayBuffer ? pdf : await pdf.arrayBuffer()).toString('latin1');
  assert.match(raw, /^%PDF-/);
  assert.ok(raw.length <= PDF_BUDGETS.outputBytes, `PDF size ${raw.length} bytes`);
  const text = lines.join(' ').replace(/\s+/g, ' ');
  assert.doesNotMatch(text, /undefined|\bnull\b|\[object Object\]|\bNaN\b|X14_|__skip/);
  return { raw, text, pages: raw.match(/\/Type\s*\/Page\b/g)?.length ?? 0 };
}

test('only new submissions receive the PDF version, with all 21 reference decisions preserved', () => {
  assert.equal(cases.length, 21);
  for (const { id, answers, waargenomen } of cases) {
    const result = prepareSubmission237(answers);
    if (acute.includes(id)) {
      assert.deepEqual([result.ok, result.status, result.body.code], [false, 409, SAFETY_ERROR_CODE], id);
      assert.deepEqual(result.body.safety.ids, waargenomen.signalen, id);
      assert.equal(result.report, undefined, id);
      assert.equal(result.body.report, undefined, id);
      continue;
    }
    assert.equal(result.ok, true, id);
    const original = composeReport241(answers);
    assert.equal(original.pdfVersion, undefined, id);
    assert.deepEqual(result.report, { ...original, pdfVersion: 'dimac-5.1' }, id);
    assert.ok(sameAnswers237(original, result.answers), id);
    assert.ok(sameAnswers237(result.report, result.answers), id);
  }
});

const motives = { TC01: 'verkoop', TC04: 'koop', TC03: 'renovatie', M1: 'probleem', W23: 'energie', TC02: 'inzicht' };
test('each of the six motives adds context after composition and never enters the scored answers', () => {
  for (const [id, motive] of Object.entries(motives)) {
    const answers = answersFor(id);
    const wire = serialize141(answers, { motive });
    const result = prepareSubmission237(wire);
    assert.equal(result.ok, true, motive);
    const original = composeReport241(answers);
    for (const key of ['answers', 'scoreInternal', 'domainScores', 'category', 'safety', 'drone']) {
      assert.deepEqual(result.report[key], original[key], `${motive} · ${key}`);
    }
    assert.deepEqual(result.report.v23.recommendation, original.v23.recommendation, motive);
    assert.deepEqual(result.report.v241.answers, answers, motive);
    assert.equal(result.report.v241.extraAnswers.X14_motive, motive);
    assert.ok(addContext141(original, { X14_motive: motive }));
    assert.deepEqual(result.report, { ...original, pdfVersion: 'dimac-5.1' }, motive);
    assert.ok(sameAnswers237(result.report, wire));
    assert.ok(!sameAnswers237(result.report, answers));
  }
  for (const extra of [{ X14_motive: 'koop' }, { X14_pdfVersion: 'dimac-5.1' }, { pdfVersion: 'dimac-5.1' }]) {
    const rejected = prepareSubmission237({ ...answersFor('TC01'), ...extra });
    assert.deepEqual([rejected.status, rejected.report], [400, undefined]);
  }
});

test('a saved 2.4.1 report with motive but no PDF version keeps its original pagination', async () => {
  const report = composeReport241(answersFor('TC01'));
  assert.ok(addContext141(report, { X14_motive: 'verkoop' }));
  const pdf = await render(report);
  assert.equal(pdf.pages, 8);
  assert.doesNotMatch(pdf.raw, /\/FT\s*\/Btn\b/);
});

test('a mail attachment cannot silently omit unavailable assets', async () => {
  const { report } = prepareSubmission237(answersFor('TC01'));
  let requests = 0;
  await assert.rejects(() => renderSnapshotPdf(report, meta, pdfDependencies, {
    strictAssets: true,
    load: async () => { requests++; throw new Error('offline'); },
  }));
  assert.ok(requests > 0);
});

for (const { id, answers } of cases.filter(c => !acute.includes(c.id))) {
  test(`${id} renders five pages with independent checkboxes and the stored advice`, async () => {
    const wire = motives[id] ? serialize141(answers, { motive: motives[id] }) : answers;
    const result = prepareSubmission237(wire);
    assert.equal(result.ok, true);
    const { report } = result;
    const rec = report.v23.recommendation;
    const { raw, text, pages } = await render(report, id !== 'TC01');
    assert.equal(pages, 5);
    assert.match(raw, /\/AcroForm\b/);
    const fields = raw.match(/\/FT\s*\/Btn\b/g) ?? [];
    assert.ok(fields.length > 0, 'at least one interactive checkbox');
    assert.equal(raw.match(/\/Subtype\s*\/Widget\b/g)?.length, fields.length);
    const names = [...raw.matchAll(/^\/T\s+\(([^)]+)\)/gm)].map(m => m[1]);
    assert.equal(new Set(names).size, fields.length, 'each checkbox needs a unique field name');
    if (id === 'TC04') {
      assert.equal(report.category.id, 'onvoldoende');
      assert.match(text, /Onvoldoende informatie/i);
      assert.ok(text.toLowerCase().includes(rec.title.toLowerCase()), rec.title);
    }
    if (!rec.productId || rec.availability === 'coming_soon') {
      assert.doesNotMatch(raw, /\/woningscan\?pakket=/);
      assert.doesNotMatch(text, /Vraag mijn Woningscan/i);
    }
    if (!rec.productId) assert.ok(!text.toLowerCase().includes(rec.ctaLabel.toLowerCase()), id);
    if (id === 'W23') {
      assert.equal(rec.productId, 'online-budgetindicator');
      assert.match(text, /budgetindicator/i);
    }
  });
}
