import { readFile } from 'node:fs/promises';
import { composeReport240 } from '../supabase/functions/_shared/quickscan/report240.ts';
const fx = JSON.parse(await readFile(new URL('./fixtures/quickscan-presentation.json', import.meta.url)));
const tc06 = JSON.parse(await readFile(new URL('./fixtures/quickscan-tc06.json', import.meta.url)));
const cases = { TC01: fx.TC01.answers, TC02: fx.TC02.answers, TC03: fx.TC03.answers, TC04: fx.TC04.answers, TC06: tc06.answers };
const skip=new Set(['answers','answerLabels','v235','sources','facts','profile','label','title','statusLabel']);
for (const [n,a] of Object.entries(cases)) { const r = composeReport240(a); const all=[];
  const walk=(o,p)=>{ if(!o||typeof o!=='object')return; for(const [k,v] of Object.entries(o)){ if(skip.has(k))continue; if(typeof v==='string'&&v.length>30) for(const s of v.split(/(?<=[.!?])\s+/)) all.push([p+'.'+k,s]); else walk(v,p+'.'+k);} };
  walk(r,'');
  const seen=new Map(); const dup=[]; for(const [p,s] of all){ if(s.length<35)continue; if(seen.has(s)&&seen.get(s)!==p) dup.push(`${seen.get(s)} | ${p} | ${s}`); else seen.set(s,p);}
  console.log('=====',n,'dups',dup.length); dup.forEach(d=>console.log('  D',d));
  for(const [p,s] of all) if(/dauwpunt|ongecontroleerd weglekt|geen (officiële )?keuring|technische diagnose|indicatie|niet automatisch (onbestaand|afwezig)|geen garantie/i.test(s) && !p.includes('limits')) console.log('  K',p,'|',s);
}
