import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csvCell, csvRows } from '../src/lib/csv.ts';

test('CSV-export: formuletekens worden als tekst geëxporteerd, gewone waarden blijven ongewijzigd', () => {
  for (const v of ['=HYPERLINK("http://x","klik")', '+32470000000', '-1+1', '@SUM(A1)', '  =1+1', '\t=1+1', '\r=1']) {
    assert.ok(csvCell(v).startsWith(`"'`), v);
  }
  assert.equal(csvCell('Jan'), '"Jan"');
  assert.equal(csvCell('info@dimac.be'), '"info@dimac.be"');
  assert.equal(csvCell('0470 12 34 56'), '"0470 12 34 56"');
  assert.equal(csvCell('a "b"'), '"a ""b"""');
  assert.equal(csvRows([['a', '=b'], ['c', 1]]), `"a";"'=b"\n"c";"1"`);
});
