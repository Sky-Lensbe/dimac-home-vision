import { readFile } from 'node:fs/promises';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
const fx = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url)));
const tc06 = JSON.parse(await readFile(new URL('./fixtures/quickscan-tc06.json', import.meta.url)));
for (const [n,a] of [['TC03',fx.TC03.answers],['TC06',tc06.answers]]) { const r=composeReport240(a); console.log('=====',n);
 for (const p of r.v240.parts) console.log(`[${p.title}|${p.statusLabel}] (${p.text.split(/\s+/).length}w) ${p.text}\n   NEXT: ${p.next}`);
 console.log('[plan]', JSON.stringify(r.v240.plan).slice(0,500)); console.log('[motiv]', r.v23.recommendation.motivation);}
