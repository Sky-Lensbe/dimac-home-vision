import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { jsPDF } from 'jspdf';
import { BRAND } from '../supabase/functions/_shared/brand/assets.js';
import { SKIP } from '../supabase/functions/_shared/quickscan/engine.ts';
import { Q237 } from '../supabase/functions/_shared/quickscan/v237/questions237.ts';
import { serialize141 } from '../supabase/functions/_shared/quickscan/v237/extras141.ts';
import { prepareSubmission237, sameAnswers237 } from '../supabase/functions/_shared/quickscan/v237/submit237.ts';
import { renderSnapshotPdf } from '../supabase/functions/_shared/quickscan/pdf/render241.ts';

function fill(force = {}) {
  const given = { Q01:'eigenaar', Q02:'open', ...force };
  let a = {};
  for (let i=0;i<200;i++) {
    a = Q237.activeAnswers(a);
    const q = Q237.visibleQuestions(a).find(row => !a[row.id]);
    if (!q) return a;
    const options = Q237.questionOptions(q,a);
    const o = options.find(row => ['nee','geen','normaal'].includes(row.id)) ?? options.find(row => row.id === 'onbekend') ?? options.at(-1);
    a[q.id] = given[q.id] ?? (q.optional && !q.safety ? SKIP : q.multi ? [o.id] : o.id);
    assert.ok(Q237.activeAnswers(a)[q.id], 'Testantwoord voor ' + q.id);
  }
  assert.fail('Geen einde aan route');
}
const house = fill({ R00:'los', Q04:['dak','verwarming'], Q05:'facturen', Q07:'vocht',
  Q24:['schimmel','vochtplekken'], Q25:['ramen','buitenmuur'], Q29:'plaatselijk', Q30:'groot',
  B01:'ja', B02:'beide', B03:['tuinhuis','garage'], B05:['hout'], O01:'100-149', Q34:'b' });
const x = {
  motive:'verkoop', docs:['epc','plannen'], scores:{FL00:'ja', FL01:'b', FL02:'d'},
  Q07:['dak','vocht','technieken'], Q30:['verzakking','groot'], m2:{ id:'O01', n:143 },
  notes:{
    Q07_dak:{ 'Al nagekeken':'Deels' }, Q07_technieken:{ 'Opnieuw opgemerkt':'Regelmatig' },
    Q25_ramen:{ 'Verschijnsel':'Schimmel', 'Hoe vaak':'Soms', 'Wanneer':'Bij koude' },
    Q25_buitenmuur:{ 'Verschijnsel':'Vochtplekken op muren, plafonds of vloeren', 'Hoe vaak':'Doorlopend', 'Wanneer':'Bij regen' },
    Q30_verzakking:{ Locatie:'Vloer', Evolutie:'Toegenomen' },
    B03_garage:{ 'Lengte (m)':'6,25', Jaar:'1992' }, B03_tuinhuis:{ 'Breedte (m)':'2.5', Jaar:'1998' },
  },
};
const wire = serialize141(house,x);
test('V14.1 retains each selected issue, location and outbuilding without changing scores', () => {
  const result = prepareSubmission237(wire);
  assert.equal(result.ok,true);
  const { report:r, answers, responses } = result;
  assert.deepEqual(answers,wire);
  assert.deepEqual(Object.fromEntries(responses.map(d => [d.question_id,d.answer_value])),wire);
  assert.deepEqual(r.v241.answers,house);
  const e = r.v241.extraAnswers;
  assert.deepEqual(e.X14_Q07, x.Q07);
  assert.deepEqual(e.X14_Q30, x.Q30);
  assert.deepEqual([e.X14_Q07_dak_check,e.X14_Q07_technieken_freq],['deels','vaak']);
  assert.deepEqual([e.X14_Q25_ramen_freq,e.X14_Q25_buitenmuur_freq],['afentoe','voortdurend']);
  assert.deepEqual([e.X14_Q25_ramen_symptom,e.X14_Q25_buitenmuur_symptom],['schimmel','vochtplekken']);
  assert.deepEqual([e.X14_B03_garage_length,e.X14_B03_tuinhuis_year],['6,25','1998']);
  assert.deepEqual([e.X14_motive,e.X14_m2,e.X14_FL01,e.X14_FL02],['verkoop','143','b','d']);
  assert.equal(r.v233.documents.find(d => d.id === 'DOC-OVERSTROMING').status,'beschikbaar');
  assert.equal(r.v233.documents.find(d => d.id === 'DOC-EPC').status,'beschikbaar');
  const base = prepareSubmission237(house).report;
  assert.deepEqual(r.domainScores,base.domainScores);
  assert.deepEqual(r.v23.recommendation,base.v23.recommendation);
  assert.equal(r.scoreInternal,base.scoreInternal);
  assert.equal(sameAnswers237(r,wire),true);
  assert.equal(sameAnswers237(r,{...wire, X14_FL02:'a'}),false);
  assert.equal(sameAnswers237(r,house),false);
  assert.equal(sameAnswers237(base,house),true);
  for (const id of ['SAFE-03','SAFE-06']) assert.deepEqual(r.safety.filter(s=>s.id===id).map(s=>s.collective),[false]);
});
test('V14.1 safety notices distinguish private and collective origins without masking a second signal', () => {
  for (const [SC01, expected] of [['binnen',[false]],['gemeenschappelijk',[true]],['beide',[false,true]]]) {
    const apt = fill({Q02:'appartement',SC01,Q30:'groot',R00:'los',Q04A:['ramen'],Q07A:'tocht'});
    const input = serialize141(apt,{Q07A:['tocht','gemeenschappelijk'],Q30:['groot','verzakking']});
    const result = prepareSubmission237(input);
    assert.equal(result.ok,true);
    assert.deepEqual(result.report.v241.extraAnswers.X14_Q07A,['tocht','gemeenschappelijk']);
    for (const id of ['SAFE-03','SAFE-06']) assert.deepEqual(result.report.safety.filter(s=>s.id===id).map(s=>s.collective),expected);
  }
  assert.equal(prepareSubmission237({...wire,Q42:'gas',X14_bogus:'x'}).status,409);
});
test('V14.1 rejects fabricated fields, contradictory selections and inactive details', () => {
  for (const bad of [{X14_fake:'x'},{X14_Q30:['haar','verzakking']},{X14_Q30:['groot','geen']},
    {X14_Q30:['groot','groot']},{X14_Q30:'verzakking'},{X14_B03_garage_length:'999'},
    {X14_m2:'321'},{X14_motive:'koop'},{X14_FL02:'e'},{X14_docs:['geen','asbest']},
    {X14_Q25_buitenmuur_freq:'<script>'},{X14_Q25_kelder_freq:'regelmatig'},
    {X14_Q25_ramen_symptom:'condens'},{X14_Q07:['dak','technieken']},{X14_Q07:['vocht',{}]}])
      assert.equal(prepareSubmission237({...wire,...bad}).status,400, JSON.stringify(bad));
  const edited = fill({Q24:['condens'],Q25:['ramen']});
  const v = serialize141(edited,x);
  assert.equal(v.X14_Q25_ramen_symptom,undefined);
  assert.equal(v.X14_Q25_buitenmuur_freq,undefined);
  assert.equal(v.X14_B03_garage_length,undefined);
  assert.equal(v.X14_Q07_dak_check,undefined);
});
test('V14.1 contexts and both safety signals reach the same renderer as the mail PDF', async () => {
  const drawn = [];
  function Recording(options) {
    const doc = new jsPDF(options);
    const text = doc.text.bind(doc);
    doc.text = (t,...args) => { drawn.push(...[t].flat()); return text(t,...args); };
    return doc;
  }
  const load = async name => {
    const file = name.startsWith('/qs5/') ? 'public' + name : name === BRAND.pdf.url ? 'test/fixtures/brand/dimac-liquid-glass-pdf.png' : 'src/assets/' + (name.endsWith('.ttf') ? 'fonts/' : '') + name;
    return Uint8Array.from(await readFile(file)).buffer;
  };
  const assets = { logo:[BRAND.pdf.url], fonts:{ serif:['PlayfairDisplay-Regular.ttf','PlayfairDisplay-SemiBold.ttf'],sans:['Inter-Regular.ttf','Inter-SemiBold.ttf'] }, art:{building:['dimac-gebouw.png'],house:['dimac-woning.png']} };
  const deps = { jsPDF:Recording, assets, categories:['Beperkte renovatiesignalen','Enkele aandachtspunten','Verhoogde renovatiesignalen','Prioritaire beoordeling aanbevolen'].map(label=>({label})), absoluteUrl:path=>path,withReportRef:path=>path,formatEuro:n=>'€'+n,vatLabel:'incl. 21% btw' };
  const r = prepareSubmission237(wire).report;
  await renderSnapshotPdf(r,{ reportNumber:'TESTVERSIE', name:'Tester', municipality:'3290', date:'2026-12-23T09:00:00.000Z' },deps,{ arrayBuffer:true,strictAssets:true,load });
  const pdf = drawn.join(' ').replace(/\s+/g,' ');
  for (const detail of ['G-score van het gebouw','6,25','Toegenomen','Doorlopend','Een woning verkopen',...r.safety.map(s => s.title)])
    assert.ok(pdf.includes(detail),detail);
});
