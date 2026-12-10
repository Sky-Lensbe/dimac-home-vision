import { readFile, writeFile } from 'node:fs/promises';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
const fx = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url)));
const tc06 = JSON.parse(await readFile(new URL('./fixtures/quickscan-tc06.json', import.meta.url)));
for (const [n,a] of [['TC01',fx.TC01.answers],['TC02',fx.TC02.answers],['TC03',fx.TC03.answers],['TC04',fx.TC04.answers],['TC06',tc06.answers]]) {
  const r = composeReport240(a); r.meta = { reportNumber: `QS-20261210-${n}SYNTH`, name: 'Synthetische test', municipality: '3290 Diest', date: '2026-12-10' };
  await writeFile(`/tmp/qs240/${n}.json`, JSON.stringify(r)); }
