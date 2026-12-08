import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { composeReport235 as composeReport } from '../supabase/functions/_shared/quickscan/report.ts';
import { isComplete, isSubmittable } from '../supabase/functions/_shared/quickscan/engine.ts';

const fixtures = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));

for (const id of ['TC01', 'TC02', 'TC03', 'TC04', 'TC05', 'budget', 'neutraal', 'safe02', 'ws_alternatief_plus', 'ws_alternatief_budget', 'safe_beide']) {
  test(`online presentatie bewaart het functionele contract van ${id}`, () => {
    const stored = fixtures[id];
    // 2.3.6 (vragen): oudere inzendingen zonder de nu standaard ventilatievraag blijven geldig via de overgangsregel.
    assert.equal(isSubmittable(stored.answers), true);
    const fresh = composeReport(stored.answers);
    for (const key of ['scoreInternal', 'domainScores', 'level', 'category', 'safety']) assert.deepEqual(fresh[key], stored[key]);
    assert.deepEqual(fresh.v23.recommendation, stored.v23.recommendation);
  });
}

test('de vastgelegde prijzen en beschikbaarheid blijven ongewijzigd', () => {
  assert.equal(fixtures.TC01.v23.recommendation.price, 299);
  assert.equal(fixtures.TC03.v23.recommendation.price, 449);
  assert.equal(fixtures.budget.v23.recommendation.price, 39.99);
  assert.equal(fixtures.budget.v23.recommendation.availability, 'coming_soon');
  assert.equal(fixtures.budget.v23.recommendation.ctaPath, null);
  assert.equal(fixtures.TC03.v23.recommendation.drone.price, 125);
});

test('de twee acute veiligheidsmeldingen blijven afzonderlijk behouden', () => {
  assert.deepEqual(fixtures.safe_beide.safety.map((item) => item.id), ['SAFE-01', 'SAFE-02']);
  assert.equal(fixtures.TC01.scoreInternal, 41);
  assert.equal(fixtures.TC03.scoreInternal, 51);
});

// Explicitly opt in: ordinary CI does not silently install browsers or call production.
test('online browserregressies: 15 varianten × 4 breedtes, SVG, contrast en invariantie', {
  skip: process.env.DIMAC_BROWSER_TESTS !== '1', timeout: 600000,
}, async () => {
  const { stdout } = await promisify(execFile)('python3', ['test/browser/quickscan-presentation.py'], {
    cwd: new URL('..', import.meta.url), timeout: 580000, maxBuffer: 1024 * 1024,
  });
  assert.match(stdout, /60 report views passed/);
  assert.match(stdout, /15 icon contracts passed/);
  console.log(stdout);
});