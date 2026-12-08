import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { jsPDF } from 'jspdf';
import { composeReport236 as composeReport, composeReport235 } from '../supabase/functions/_shared/quickscan/report.ts';
import { moisture236, heating236, electrical236 } from '../supabase/functions/_shared/quickscan/content236.ts';
import { presentReport236, isAcute236 } from '../supabase/functions/_shared/quickscan/presentation236.ts';
import { presentReport235 } from '../supabase/functions/_shared/quickscan/presentation235.ts';
import { renderSnapshotPdf as render236 } from '../supabase/functions/_shared/quickscan/pdf/render236.ts';
const fixtures = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url), 'utf8'));
export const contract = r => ({score:r.scoreInternal,domains:r.domainScores,coverage:r.unknown,displayCoverage:r.v233.coverage,category:r.category,level:r.level,safety:r.safety.map(s=>[s.id,s.collective??false]),product:r.v23.recommendation.productId,reason:r.v23.recommendation.reasonCode,drone:!!r.v23.recommendation.drone,dronePrice:r.v23.recommendation.drone?.price??null,price:r.v23.recommendation.price,alternative:r.v23.recommendation.secondary&&{id:r.v23.recommendation.secondary.productId,price:r.v23.recommendation.secondary.price,path:r.v23.recommendation.secondary.path},availability:r.v23.recommendation.availability,cta:r.v23.recommendation.ctaPath,info:r.v23.recommendation.infoPath,compare:r.v23.recommendation.comparePath});
const expected={TC01:[41,'verhoogd','woningscan',299],TC02:[8,'beperkt',null,null],TC03:[51,'verhoogd','woningscan-plus',449],TC04:[80,'onvoldoende','woningscan',299],TC05:[22,'prioritair','woningscan',299]};
test('releasegate 2.3.8: quickscan-submit componeert 2.3.8 na live frontendverificatie en valideert via classifySubmission',async()=>{
 const entry=await readFile(new URL('../supabase/functions/quickscan-submit/index.ts',import.meta.url),'utf8');
 assert.match(entry,/import \{ composeReport \} from "\.\.\/_shared\/quickscan\/report\.ts"/);
 assert.match(entry,/classifySubmission\(answers, d\.startedAt, d\.questionVersion\)/);
 const m=await import('../supabase/functions/_shared/quickscan/report.ts');
 assert.equal(m.composeReport237(fixtures.TC01.answers).reportVersion,'qs-report-2.3.7');
 assert.equal(m.composeReport(fixtures.TC01.answers).reportVersion,'qs-report-2.3.8');
 assert.equal(composeReport(fixtures.TC01.answers).reportVersion,'qs-report-2.3.6');
});
for (const [id,f] of Object.entries(fixtures)) test(`2.3.6: volledig besliscontract onveranderd voor ${id}`,()=>{
 const old=composeReport235(f.answers),r=composeReport(f.answers);
 assert.deepEqual(contract(r),contract(old));
 assert.equal(r.reportVersion,'qs-report-2.3.6');assert.equal(r.questionVersion,'qs-questions-2.3.6');assert.equal(r.ruleVersion,'qs-rules-2.3.4');
 if(expected[id])assert.deepEqual([r.scoreInternal,r.category.id,r.v23.recommendation.productId,r.v23.recommendation.price],expected[id]);
});
const variants={
 condens_zonder:{...fixtures.TC01.answers},condens_met:{...fixtures.TC01.answers,Q29:'plaatselijk'},schimmel_onbekend:{...fixtures.TC01.answers,Q29:'onbekend'},
 kelder_regen:{...fixtures.TC04.answers},meerdere_vochtlocaties:{...fixtures.TC04.answers,Q25:['kelder','buitenmuur','zolder']},vocht_onbekende_oorzaak:{...fixtures.TC04.answers,Q25:['onbekend'],Q27:'onbekend',Q28:'nee',M01:'onbekend'},
 oude_normale_verwarming:{...fixtures.TC03.answers,Q42:'normaal'},recente_storingen:{...fixtures.TC03.answers,H02:'0-5',Q42:'storingen'},onderhoud_onbekend:{...fixtures.TC03.answers,Q44:'onbekend'},onderhoud_gt3:{...fixtures.TC03.answers,Q44:'gt3j'},
 elektrische_inbreuken:{...fixtures.TC03.answers},SAFE01:{...fixtures.TC05.answers},SAFE02:{...fixtures.safe02.answers},beide:{...fixtures.safe_beide.answers},collectief:{...fixtures.TC02.answers,H01:['collectief'],Q42:'gas'},acuut_onvoldoende:{...fixtures.TC04.answers,Q41:'rook'},vme_koper:{...fixtures.TC02.answers,Q01:'koper'},
 drone_schade:{...fixtures.TC03.answers,Q14:'beschadigd',Q17:'ja',Q50:'nee'},drone_zicht:{...fixtures.TC03.answers,Q17:'nauwelijks',Q50:'twijfel'},drone_interesse:{...fixtures.TC03.answers,Q17:'ja',Q50:'ja'},drone_twijfel_onbekend:{...fixtures.TC03.answers,Q14:'onbekend',Q17:'ja',Q50:'twijfel'},drone_nvt:{...fixtures.TC03.answers,Q50:'nvt'},drone_nee:{...fixtures.TC03.answers,Q17:'ja',Q50:'nee'},
};
for(const [id,a]of Object.entries(variants))test(`2.3.6: contextvariant ${id} verandert geen beslisregel`,()=>assert.deepEqual(contract(composeReport(a)),contract(composeReport235(a))));
// Semantics of generated advice are explicitly requested by the acceptance brief.
test('condens: expliciet geen schimmel wordt nooit een gemeld schimmelprobleem',()=>{
 const r=presentReport236(composeReport(fixtures.TC01.answers));const prose=JSON.stringify([r.v23,r.v232,r.v233]);
 assert.doesNotMatch(prose,/condens of schimmel|condens- of schimmelvorming|Tocht en sluitproblemen kunnen leiden tot koudebruggen/);
 assert.match(moisture236(fixtures.TC01.answers).reported,/zonder zichtbare schimmel/);
 assert.equal(r.v234.premiums.relevant.includes('warmtepompinstallaties'),false);
});
test('schimmel: melding, ontkenning en onbekend blijven onderscheiden',()=>{
 assert.match(moisture236(variants.condens_met).reported,/door u gemelde zichtbare schimmel/);
 assert.match(moisture236(variants.schimmel_onbekend).reported,/aanwezigheid van schimmel is niet gekend/);
 assert.doesNotMatch(moisture236(variants.schimmel_onbekend).advice,/U meldt zichtbare schimmel/);
});
test('kelder en buitenmuur: geen verlies van locatie of definitieve diagnose',()=>{
 const m=moisture236(fixtures.TC04.answers);assert.match(m.advice,/kelderwanden/);assert.match(m.advice,/buitenmuur/);assert.match(m.advice,/vooral na regen/);assert.match(m.advice,/geen opstijgend vocht vast/);
 assert.match(moisture236(variants.meerdere_vochtlocaties).advice,/dakbedekking/);
 assert.match(moisture236(variants.vocht_onbekende_oorzaak).advice,/locatie of oorzaak is nog niet duidelijk/);
});
test('onvoldoende informatie: vier domeinen onbekend, geen actieve algemene score',()=>{
 const r=composeReport(fixtures.TC04.answers);assert.equal(r.scoreInternal,80);assert.equal(r.level,null);
 const unknown=r.v23.domains.filter(d=>d.status==='onvoldoende');assert.deepEqual(unknown.map(d=>d.code),['B','E','T','S']);
 for(const d of unknown){assert.match(d.analysis,/onvoldoende informatie/);assert.doesNotMatch(d.analysis,/geen concrete problemen/);assert.ok(d.missingItems.length);}
 assert.equal(r.v23.domains.find(d=>d.code==='V').status,'duidelijk');
 assert.match(r.notices.find(n=>n.id==='NOT-RIOLERING').text,/betekent niet dat aansluiting ontbreekt/);
});
test('verwarming: leeftijd, storingen en onderhoud worden niet verzonnen',()=>{
 assert.match(heating236(variants.oude_normale_verwarming),/functioneert normaal/);
 assert.doesNotMatch(heating236(variants.oude_normale_verwarming),/U meldt regelmatige storingen/);
 assert.match(heating236(variants.recente_storingen),/regelmatige storingen/);assert.doesNotMatch(heating236(variants.recente_storingen),/volgens uw antwoorden ouder|meer dan 20 jaar oud/);
 assert.match(heating236(variants.onderhoud_onbekend),/onderhoudshistoriek is niet gekend/);assert.doesNotMatch(heating236(variants.onderhoud_onbekend),/achterstallig/);
 assert.match(heating236(variants.onderhoud_gt3),/Laat nagaan of onderhoud nodig of achterstallig is/);
 // The actual option 'Nooit of niet bekend' cannot establish confirmed overdue maintenance.
 assert.match(heating236(variants.onderhoud_gt3),/installatietype, vermogen/);
});
test('elektrische inbreuken: expliciet in analyse en acties, niet automatisch SAFE02',()=>{
 const r=composeReport(fixtures.TC03.answers);assert.equal(r.safety.some(s=>s.id==='SAFE-02'),false);
 assert.match(electrical236(r.answers),/belangrijke inbreuken/);
 assert.match(r.v23.domains.find(d=>d.code==='T').analysis,/belangrijke inbreuken/);
 assert.match(r.v232.actions.technical.find(a=>a.id==='ACT-AP-ELEK').text,/belangrijke inbreuken/);
 assert.doesNotMatch(electrical236(r.answers),/binnen \d+ maanden|verplicht.*erkend/);
});
test('VME: eigenaar, aparte bevraagde onderwerpen, specifieke problemen niet geneutraliseerd',()=>{
 const r=composeReport(fixtures.TC02.answers),co=r.v23.coOwnership;assert.equal(r.v236.checklistTitle,'VME-documentenchecklist');assert.equal(r.v236.questionsTitle,'Vragen voor uw syndicus');
 assert.match(co.cards.find(c=>c.id==='VME-SHELL').text,/specifieke signaal blijft van belang/);
 assert.equal(co.cards.find(c=>c.id==='VME-PIPES').title,'Vernieuwing gemeenschappelijke leidingen');
 assert.equal(r.v236.adviceLabel,'Waarom dit advies?');assert.equal(r.v23.recommendation.reasonCode,'NONE-VME');assert.equal(r.v23.recommendation.ctaPath,null);
 const buy=composeReport(variants.vme_koper);assert.equal(buy.v236.checklistTitle,'Aankoopchecklist');assert.ok(buy.v23.coOwnership.checklist.every(x=>x.includes('vóór aankoop')));
});
test('drone: motivatie volgt schade, zichtbaarheid, interesse of twijfel, prijs en activering gelijk',()=>{
 assert.match(composeReport(variants.drone_schade).v23.recommendation.drone.text,/concrete aandachtspunten/);
 assert.doesNotMatch(composeReport(variants.drone_schade).v23.recommendation.drone.text,/slechts gedeeltelijk/);
 assert.match(composeReport(variants.drone_zicht).v23.recommendation.drone.text,/moeilijk zichtbaar/);
 assert.match(composeReport(variants.drone_interesse).v23.recommendation.drone.text,/U geeft aan moeilijk zichtbare delen/);
 assert.match(composeReport(variants.drone_twijfel_onbekend).v23.recommendation.drone.text,/U twijfelt/);
 assert.equal(composeReport(fixtures.TC03.answers).v23.recommendation.drone.price,125);
});
test('riolering: bevestigd, septisch, niet aangesloten en onbekend blijven onderscheiden',()=>{
 for(const [ri,pattern]of [['niet',/niet aangesloten te zijn/],['septisch',/septische put.*niet gekend/],['onbekend',/betekent niet dat aansluiting ontbreekt/]])assert.match(composeReport({...fixtures.TC04.answers,RI01:ri}).notices.find(n=>n.id==='NOT-RIOLERING').text,pattern);
 assert.equal(composeReport({...fixtures.TC04.answers,RI01:'riolering'}).notices.some(n=>n.id==='NOT-RIOLERING'),false);
});
test('historische 2.3.4 en 2.3.5: nieuwe presentatie laat opgeslagen snapshots ongemoeid',()=>{
 for(const old of [fixtures.TC05,composeReport235(fixtures.TC05.answers)])assert.equal(presentReport236(old),old);
 const old=composeReport235(fixtures.TC05.answers);const before=JSON.stringify(old);presentReport235(old);assert.equal(JSON.stringify(old),before);
});
const deps={jsPDF,categories:['Beperkte renovatiesignalen','Enkele aandachtspunten','Verhoogde renovatiesignalen','Prioritaire beoordeling aanbevolen'].map(label=>({label})),assets:{logo:['x'],fonts:{serif:['x','x'],sans:['x','x']}},absoluteUrl:p=>/^https?:/.test(p)?p:`https://www.dimac.be${p}`,withReportRef:p=>p,formatEuro:n=>`€${n}`,vatLabel:'incl. 21% btw'};
for(const id of ['SAFE01','SAFE02','beide','collectief','acuut_onvoldoende'])test(`PDF ${id}: gratis rapport, officiële bronnen, geen commerciële linkannotaties`,async()=>{
 const r=composeReport(variants[id]),before=JSON.stringify(r),shown=presentReport236(r);assert.ok(isAcute236(shown));assert.ok(shown.v236.safetyTransition);assert.match(shown.v233.conclusion,/acuut veiligheidsrisico/);
 const pdf=new TextDecoder('latin1').decode(await render236(r,fixtures.TC05.meta,deps,{arrayBuffer:true,load:async()=>{throw Error('synthetische assettest');}}));
 const uris=[...pdf.matchAll(/\/URI \(([^)]*)\)/g)].map(m=>m[1]);assert.equal(uris.some(u=>u.startsWith('https://www.dimac.be/')),false);
 if(r.v235.acute.includes('SAFE-01')){assert.ok(uris.includes('https://www.antigifcentrum.be/Toxinfos/co-vergiftiging/'));assert.ok(uris.some(u=>u.startsWith('https://www.fluvius.be/')));}
 assert.equal(JSON.stringify(r),before);
});

test('bewaarde onafhankelijke synthetische 2.3.5-snapshots blijven inhoudelijk exact gelijk', async()=>{
 const previous=JSON.parse(await readFile(new URL('./fixtures/quickscan-235-historical.json',import.meta.url),'utf8'));
 // 2.3.8 release: only the question-version stamp of a fresh composition differs (qs-questions-2.3.6); stored snapshots stay byte-identical.
 const stamp=(x)=>({...x,questionVersion:'*',context:{...x.context,version:'*'}});
 for(const snapshot of Object.values(previous)){const {meta,...stored}=snapshot;assert.deepEqual(stamp(composeReport235(snapshot.answers)),stamp(stored));assert.equal(presentReport236(snapshot),snapshot);}
});
