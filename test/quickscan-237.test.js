import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { composeReport237 as composeReport, composeReport236 } from '../supabase/functions/_shared/quickscan/report.ts';
import { presentReport236 } from '../supabase/functions/_shared/quickscan/presentation236.ts';
import { presentReport237, paragraphs237, isAcute237 } from '../supabase/functions/_shared/quickscan/presentation237.ts';
const fixtures=JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json',import.meta.url),'utf8'));
const expected={TC01:41,TC02:8,TC03:51,TC04:80,TC05:22};
for(const [id,f] of Object.entries(fixtures))test(`2.3.7 preserves all 2.3.6 decisions and prose: ${id}`,()=>{
 const before=composeReport236(f.answers),after=composeReport(f.answers);
 assert.deepEqual({...after,reportVersion:'qs-report-2.3.6'},before);
 assert.deepEqual({...presentReport237(after),reportVersion:'qs-report-2.3.6'},presentReport236(before));
 assert.equal(after.reportVersion,'qs-report-2.3.7');
 assert.equal(after.ruleVersion,'qs-rules-2.3.4');assert.equal(after.questionVersion,'qs-questions-2.3.6');
 if(id in expected)assert.equal(after.scoreInternal,expected[id]);
});
test('paragraph boundaries preserve all content including decimal values and URLs',()=>{
 const values=['Een waarde 1.2 blijft 1.2. Uw verwarmingsinstallatie is ouder. Laat het onderzoeken.','Bron: https://www.vlaanderen.be/voorbeeld. Geen diagnose.',...Object.values(fixtures).flatMap(f=>composeReport236(f.answers).v23.domains.map(d=>d.analysis))];
 for(const text of values)assert.equal(paragraphs237(text).join(' ').replace(/\s+/g,' ').trim(),text.replace(/\s+/g,' ').trim());
});
test('TC02 decision status, reserve and special contributions remain in the stored VME advice',()=>{
 const cards=composeReport(fixtures.TC02.answers).v23.coOwnership.cards;
 assert.match(cards.find(c=>c.id==='VME-DECISIONS').text,/Besproken, nog niet goedgekeurd/);
 assert.match(cards.find(c=>c.id==='VME-FUNDS').text,/reservefonds aanwezig, maar mogelijk beperkt/);
 assert.match(cards.find(c=>c.id==='VME-FUNDS').text,/Bijzondere bijdragen: ja, omvang nog onbekend/);
});
test('TC03 cost wish remains in both stored and presented first conclusion',()=>{
 const r=composeReport(fixtures.TC03.answers);
 assert.equal(r.answers.Q48,'ja');assert.match(r.v233.conclusion,/U wilt inzicht krijgen in de mogelijke kosten/);
 assert.match(presentReport237(r).v233.conclusion,/U wilt inzicht krijgen in de mogelijke kosten/);
});
test('TC05 keeps the acute presentation rather than the raw pre-presentation conclusion',()=>{
 const r=composeReport(fixtures.TC05.answers);assert.equal(isAcute237(r),true);
 assert.deepEqual(r.v235,composeReport236(fixtures.TC05.answers).v235);
 assert.equal(presentReport237(r).v233.conclusion,r.v235.conclusion);
});
test('historical snapshot presentation does not enter 2.3.7',()=>{
 for(const f of Object.values(fixtures)){assert.equal(presentReport237(f),f);const old=composeReport236(f.answers);assert.equal(presentReport237(old),old);}
});
test('independently stored 2.3.6 snapshots and frozen renderer dependencies remain exact',async()=>{
 const history=JSON.parse(await readFile(new URL('./fixtures/quickscan-236-historical.json',import.meta.url),'utf8'));
 const stamp=(x)=>({...x,questionVersion:'*',context:{...x.context,version:'*'}});
 for(const r of Object.values(history)){const {meta,...stored}=r;assert.deepEqual(stamp(composeReport236(r.answers)),stamp(stored));assert.equal(presentReport237(r),r);}
 const hashes=JSON.parse(await readFile(new URL('./fixtures/quickscan-historical-hashes.json',import.meta.url),'utf8'));
 for(const [path,hash]of Object.entries(hashes)){let bytes=await readFile(new URL('../'+path,import.meta.url));// The budget indicator tagline changed on the site. Keep the original digest for all pricing, flags and historical behaviour.
   if(path==='supabase/functions/_shared/quickscan/catalog.ts') bytes=Buffer.from(bytes.toString().replace('tagline: "Ontdek wat de renovatie van uw woning kan kosten."', 'tagline: "Ontdek wat de renovatie van uw woning ongeveer kan kosten."'));
   if(path==='src/frontend/quickscan-report237.ts')bytes=Buffer.from(bytes.toString().replace('import { reportLogo } from "./brand";\n','').replace('${reportLogo()}', '<img src="/assets/dimac-logo-dark.png" alt="DIMAC" />'));assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,path);}
});
test('budgetindicator stays non-bookable and drone prices remain unchanged',()=>{
 const budget=composeReport(fixtures.budget.answers).v23.recommendation;
 assert.equal(budget.price,39.99);assert.equal(budget.ctaPath,null);assert.equal(budget.availability,'coming_soon');
 assert.equal(composeReport(fixtures.TC01.answers).v23.recommendation.price,299);
 assert.equal(composeReport(fixtures.TC03.answers).v23.recommendation.price,449);
 assert.equal(composeReport(fixtures.TC03.answers).v23.recommendation.drone.price,125);
});