import { readFile } from 'node:fs/promises';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
const fx = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
const tc06 = JSON.parse(await readFile(new URL('./fixtures/quickscan-tc06.json', import.meta.url), 'utf8'));
for (const [n,a] of [['TC02',fx.TC02.answers],['TC06',tc06.answers]]) { const r=composeReport240(a); console.log('=====',n);
 for (const d of r.v23.domains) console.log(`[${d.code}]`, d.analysis);
 console.log('[motiv]', r.v23.recommendation.motivation); console.log('[conn]', r.v23.connections.map(c=>c.text).join('\n'));}
