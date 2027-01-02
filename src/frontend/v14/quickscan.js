// @ts-nocheck
/**
 * De Quickscan van het V14.1-ontwerp: interactieve woning met sleepbaar paneel, vragen met illustraties, antwoordenoverzicht,
 * resultaat, persoonlijke prioriteiten, documentenmap, rapport en aanvraag van een plaatsbezoek.
 * Schermen en gedrag volgen het ontwerp; de vragen, regels, veiligheidsblokkade, sessie en verzending zijn de echte:
 *  - de vragenlijst en het rapport komen uit quickscan-mode.js (huidige live vragenlijst, of de volgende versie na activering);
 *  - het rapport wordt aangevraagd bij de bestaande serverfunctie; het scherm toont de status die de server teruggeeft;
 *  - de voorbeelddossiers en gesimuleerde bevestigingen van het bronbestand zijn niet overgenomen;
 *  - 2.3.7 neemt aanvullende antwoorden mee in de gevalideerde aanvraag en in het rapport.
 */
import { $, all, arrow, body, brand, detail, drag12, esc12, field12, gate, go12, icon, label, left, life14, link, nav, nodes, note12, notice12, pcode13, pick12, pics, policy12, pricing12, primary12, putValues13, qs12 as shop12, readValues13, reduced, rise, saved14, failText14, scanImage14, scanOptions12, scanPage10, data, sendRequest14, siteMenu13, two8, viewer, U, meta13 } from "./site.js";
import { track } from "../../lib/analytics";
import { COMPANY } from "../../lib/constants";
import { isIsolated } from "../../lib/environment";
import { composeRequestMessage, OTHER_DOCUMENTS_LIMIT } from "../../lib/requestMessage";
import { loadMode14, modeId, STORE_NAMES } from "./quickscan-mode.js";
import { cpu11, interior11, makeSite11 } from "./house.js";

const mode14=await loadMode14()
const qs12={...shop12,SKIP:mode14.SKIP,resolveAcuteSafety:mode14.resolveAcuteSafety}
const testing14=mode14.id==='test'
/** Bijhouden van gebruik, nooit met antwoorden of persoonsgegevens; de testversie meet niets. */
const track14=(...args)=>{if(!testing14)track(...args)}
const bank12=mode14.bank, storeName12=mode14.storeName
// De testversie leest en corrigeert uitsluitend haar eigen tabbladsessie.
const legacyKey14='dimac-quickscan-v2.3.4'
const safetyKeys14=testing14?[storeName12]:[STORE_NAMES.live,STORE_NAMES.next,legacyKey14]
const readSession14=key=>{try{return JSON.parse(sessionStorage.getItem(key))}catch{return null}}
const record14=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const representations14=v=>[v?.a,v?.memo,v?.answers].filter(record14)
const acuteAnswers14={Q42:'gas',Q43:'ja',Q41:'rook'}
const flagged14=(a,id)=>[a[id]].flat().includes(acuteAnswers14[id])
/** Eén correctie per vraag per scan. Hetzelfde signaal in a en memo is één antwoord. */
function signals14(current){
 const signals=[]
 for(const key of safetyKeys14){
  const answers=representations14(readSession14(key))
  if(key===storeName12)answers.push(...representations14(current))
  for(const id of Object.keys(acuteAnswers14)){
   const raw=answers.find(a=>flagged14(a,id))
   if(raw)signals.push({key,id,raw})
  }
 }
 return signals
}
/** Eerst alle ruwe antwoorden controleren. Pas daarna mag een migratie gegevens vervangen. */
function read12(){
 const own=readSession14(storeName12)
 if(record14(own?.a))return own
 if(signals14().length)return record14(own)?{...own,a:{}}:{a:{}}
 if(testing14)return {a:{}}
 const sources=mode14.id==='next'?[STORE_NAMES.live,legacyKey14]:[legacyKey14]
 for(const key of sources){
  const old=readSession14(key),raw=key===legacyKey14?old?.answers:old?.a
  if(!record14(raw)||!Object.keys(raw).length||old.stage==='report')continue
  const a=mode14.id==='next'?mode14.upgrade(raw):{...raw}
  if(typeof a.H01==='string')a.H01=[a.H01]
  const restored={a,view:'question',extra:old.extra||{},startedAt:old.startedAt||Date.now()}
  if(mode14.id==='live')restored.current=old.currentId
  try{sessionStorage.setItem(storeName12,JSON.stringify(restored));sessionStorage.removeItem(key)}catch{}
  return restored
 }
 return {a:{}}
}
let Q12=read12(), result12=null, preview12=false, house12=null, area12=null, stage12='intro', pending12=null
const risk12=(signals=signals14(Q12))=>qs12.resolveAcuteSafety(Object.fromEntries(signals.map(({id})=>[id,acuteAnswers14[id]])))
const save12=()=>{try{sessionStorage.setItem(storeName12,JSON.stringify(Q12))}catch{}}
function block12(){
 if($('#lock12'))return true
 if(!risk12().blocked)return false
 safety12()
 return true
}
function safety12(){
 const affected=signals14(Q12)
 const s=risk12(affected)
 if(!s.blocked)return
 viewer.close();if(siteMenu13.open)siteMenu13.close()
 if(!body.classList.contains('qpage')){body.className='rpage deep blue qpage';gate.hidden=true;detail.hidden=false}
 document.title='Veiligheidsmelding | DIMAC'
 let z=$('#lock12')
 if(!z){z=document.createElement('div');z.id='lock12';body.append(z)}
 for(let child of body.children)if(child!==z)child.inert=true
 const caption=key=>key===storeName12?'Huidige Quickscan':key===legacyKey14?'Eerdere Quickscan':'Andere bewaarde Quickscan'
 // "Vervanging aangeraden" bestaat alleen in de nieuwe vragenlijst.
 const options=({key,id,raw})=>bank12.questionOptions(bank12.map[id],raw)
  .filter(o=>id!=='Q42'||o.id!=='vervanging'||key===STORE_NAMES.next||testing14)
 const control=item=>{
  const {key,id,raw}=item
  const name=esc12(bank12.questionText(bank12.map[id],raw))
  const choices=nodes(options(item),o=>`<option value="${o.id}" ${o.id===acuteAnswers14[id]?'selected':''}>${esc12(o.label)}</option>`)
  return `<label>${caption(key)} · ${name}<select data-correct="${id}" data-scan="${key}">${choices}</select></label>`
 }
 z.innerHTML=`<div><div role="alert"><h1 tabindex="-1">${s.title}</h1><p>${s.intro}</p><ul>${nodes(s.steps,t=>'<li>'+esc12(t)+'</li>')}</ul><strong>${s.emergency}</strong><p>${s.status}</p></div><hr><h2>Foutief ingevuld?</h2>${nodes(affected,control)}<p data-error role="status"></p></div>`
 z.querySelector('h1').focus()
 z.onchange=e=>{
  const select=e.target
  if(!select.matches('select[data-correct][data-scan]'))return
  const {correct:id,scan:key}=select.dataset,value=select.value
  const item=affected.find(i=>i.id===id&&i.key===key)
  if(!item||value===acuteAnswers14[id]||!options(item).some(o=>o.id===value))return
  const stored=readSession14(key)
  const correct=scan=>{
   for(const a of representations14(scan))if(flagged14(a,id))a[id]=value
  }
  if(representations14(stored).some(a=>flagged14(a,id))){
   correct(stored)
   try{sessionStorage.setItem(key,JSON.stringify(stored))}
   catch{
    select.value=acuteAnswers14[id]
    z.querySelector('[data-error]').textContent='Uw correctie kon niet worden bewaard. Probeer het opnieuw.'
    return
   }
  }
  if(key===storeName12){
   correct(Q12)
   Q12.a[id]=value
   if(Q12.memo)Q12.memo[id]=value
   Q12.current=id
   Q12.view='question'
   save12()
  }
  if(risk12().blocked){safety12();return}
  // Alleen na de laatste geldige correctie mag de gewone vragenroute hervatten.
  if(!Object.keys(Q12.a).length)Q12=read12()
  Q12.a=bank12.activeAnswers(Q12.a)
  result12=null
  server14=null
  z.remove()
  for(let child of body.children)child.inert=false
  pending12='question'
  if(testing14)mount12()
  else go12('quickscan')
 }
}
const pins12={dak:0,ramen:1,gevel:2,isolatie:3,vocht:5,verwarming:6,ventilatie:7,sanitair:8,elektriciteit:9,constructie:11,historiek:4}
const colors12={geen:'#8ddfba',beperkt:'#8ddfba',duidelijk:'#ffaf52',ernstig:'#ff7770',prioritair:'#ff7770'}
function mount12(){
 body.className='deep rpage blue qpage'
 if(modeId(location.search)!==mode14.id){location.reload();return}
 meta13('quickscan')
 track14('quickscan_view',{page_type:'quickscan'})
 nav.innerHTML=link('woningscan',left+' Woningscan','qHome')+'<span>Quickscan</span><button id="qIndex">Antwoorden '+icon('M4 5h16M4 12h16M4 19h16')+'</button>'
 detail.innerHTML=`<div class="qframe"><div class="qhouse"><div id="subject12"></div>${scanPage10(data.woningscan).split('<div class="model10"')[1].split('<div class="scanCtas')[0].replace(/^/,'<div class="model10"').replace('</button></div><div class="reading10"','</button><div class="reading10"')}</div><div class="qpanel"><div id="qstage"></div></div></div>`
 life14.current=new AbortController()
 house12=$('.qhouse .model10');area12=$('#qstage')
 if(testing14)$('.qframe').insertAdjacentHTML('afterbegin','<aside class="testnote14" role="note"><strong>Testversie</strong> Nieuwe vragenlijst en nieuw rapport, nog niet in gebruik. U vult geen persoonsgegevens in; er wordt niets opgeslagen of verzonden. <a href="'+U('quickscan')+'">Naar de gewone Quickscan</a></aside>')
 hydrate13()
 if(block12())return
 mountModel13();drag12($('.qpanel'))
 $('#qIndex').onclick=overview12
 const start=pending12||Q12.view;pending12=null;edit13=false
 if(start==='result')calculate12(false)
 else if(start==='question')question12(Q12.current)
 else if(start==='index')overview12()
 else intro12()
}
function panel12(type,html){
 stage12=type;Q12.view=type==='wait'||type==='report'?'result':type;save12()
 detail.dataset.phase=type
 const panel=$('.qpanel')
 panel.querySelector(':scope > .qactions')?.remove();area12.onclick=area12.onchange=area12.oninput=null
 if(type!=='question'||panel.classList.contains('dropped12')){
   panel.classList.remove('dropped12');panel.style.removeProperty('--lift')
 }
 area12.innerHTML=html;area12.scrollTop=0
 $('#qIndex').hidden=type==='start'||type==='wait'||type==='index'
 if(!reduced.matches)area12.animate([{opacity:.26,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:245})
 const title=area12.querySelector('h1'); if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
}
function intro12(){
 model13()
 let resume=Object.keys(Q12.a).length||Q12.extra?.motive
 panel12('start',`<div class="qbody">${label('Gratis online Quickscan')}<h1>Hoe staat uw<br><em>woning ervoor?</em></h1><p>Vertel ons wat u weet over de woning. U ontdekt welke onderdelen aandacht verdienen en wat u eerst kunt laten nakijken.</p><div class="qsteps">${nodes(['Uw woning','Bouwkundige toestand','Energie en installaties','Uw plannen'],(t,i)=>'<div><span>'+two8(i+1)+'</span>'+t+'</div>')}</div><div class="btns12">${primary12(resume?'Ga verder':'Start de Quickscan','begin12')}${resume?'<button id="again12" class="under12">Opnieuw beginnen</button>':''}</div><small>Uw antwoorden blijven in dit tabblad. Deze eerste indicatie vervangt geen inspectie ter plaatse.</small></div>`)
 if(matchMedia('(max-width:760px),(max-height:740px)').matches) $('.qsteps').before($('#begin12').parentElement)
 $('#begin12').onclick=()=>{if(!Q12.startedAt){Q12.startedAt=Date.now();save12();track14('quickscan_start')}question12(Q12.current)}
 if(resume)$('#again12').onclick=()=>{reset13();Q12.startedAt=Date.now();save12();track14('quickscan_start');question12()}
}
function calculate12(delay=true){
 if(block12())return
 sync13();save12()
 const missing=vis12().find(q=>!answered13(q))
 if(missing)return question12(missing.id)
 const prepared=mode14.prepare(Q12.a,Q12.extra)
 if(!prepared.ok){if(!block12())overview12();return}
 result12=prepared.report;sending14=prepared.answers
 if(!delay)return results12()
 const signal=life14.current.signal
 track14('quickscan_result_preview')
 model13();panel12('wait',`<div class="qbody" role="status"><div class="loader12">${brand.innerHTML}</div><h1>Uw woning<br><em>in beeld.</em></h1></div>`)
 setTimeout(()=>{if(!signal.aborted&&!block12()&&stage12==='wait')results12()},reduced.matches?0:680)
}

// Alleen actieve antwoorden aan de bestaande berekening doorgeven.
let profile13={},book13={},origin13='question',edit13=false,sending14=null,server14=null
const custom13={
 motive:['Waarom doet u de Quickscan?',1,{koop:'Ik wil een woning kopen',renovatie:'Ik wil renoveren',probleem:'Ik merk een probleem',energie:'Ik wil energie besparen',inzicht:'Ik wil inzicht in mijn woning',verkoop:'Ik wil mijn woning verkopen'}],
 roof:['Wat voor dak heeft de woning?',2,{hellend:'Hellend dak',plat:'Plat dak',combi:'Combinatie',onbekend:'Weet ik niet'}],
 facade:['Hoe is de gevel afgewerkt?',2,{baksteen:'Baksteen',crepi:'Crepi of pleisterwerk',hout:'Hout',platen:'Gevelplaten',steen:'Natuursteen',mix:'Meerdere materialen',onbekend:'Weet ik niet'}],
 frame:['Waaruit bestaan de raamprofielen?',2,{hout:'Hout',pvc:'Pvc',alu:'Aluminium',staal:'Staal',mix:'Verschillende materialen',onbekend:'Weet ik niet'}],
 loft:['Waarvoor gebruikt u de zolder?',2,{wonen:'Woon- of slaapruimte',berging:'Berging',leeg:'Ongebruikt',onbekend:'Weet ik niet'}],
 insulation:['Waar zit de isolatie?',2,{dak:'Tegen het dak',vloer:'Op of in de zoldervloer',beide:'Op beide plaatsen',onbekend:'Weet ik niet'}],
 asbestos:['Waar zijn de materialen gemeld?',2,{dak:'Dak',gevel:'Gevel',binnen:'Binnen in de woning',bijgebouw:'Bijgebouw',onbekend:'Locatie onbekend'}]
}
const extraQ13=id=>({id,step:custom13[id][1],text:custom13[id][0],extra:true,multi:id==='asbestos',options:Object.entries(custom13[id][2]).map(([id,label])=>({id,label,exclusive:id==='onbekend'}))})
const strQ13=(id,v)=>v===undefined?'Niet ingevuld':custom13[id]?[v].flat().map(x=>custom13[id][2][x]).join(', '):bank12.label(id,v,Q12.a)
function hydrate13(){
 Q12.extra??={};Q12.memo??=structuredClone(Q12.a);Q12.extra.notes??={}
 // Alleen bij herstel invullen. Een bewust gewist veld moet leeg blijven.
 if(!Q12.contextReady){
  const m=Q12.memo,x=Q12.extra,first=m.B03?.[0]
  if(m.Q06)x.docs=m.Q06
  for(const id of ['FL00','FL01','FL02'])if(m[id])(x.scores??={})[id]=m[id]
  if(first)for(const [id,key] of Object.entries({B08:'Jaar',B09:'Lengte (m)',B10:'Breedte (m)'})){
   if(/^\d/.test(m[id]||''))(x.notes['B03_'+first]??={})[key]??=m[id]
  }
  Q12.contextReady=true
 }
}
function reset13(){Q12={a:{}};hydrate13();result12=null;server14=null;book13={};profile13={};edit13=false;save12()}
/** Het exacte bouwjaar (BJ00) bestaat alleen in de volgende vragenlijst; de huidige vraagt enkel de bouwperiode. */
const exactYear14=!!bank12.map.BJ00
/**
 * Op de huidige live vragenlijst blijven vraag, hulptekst en keuzes letterlijk die van de vragenbank; de herschreven
 * teksten van V14.1 horen bij de volgende vragenlijst en zouden hier een andere betekenis kunnen krijgen.
 */
const strict14=mode14.id==='live'
const plain14=id=>strict14&&!['Q01','Q02'].includes(id)
const has13=(v,...keys)=>[v].flat().some(x=>keys.includes(x))
const empty13=v=>v==null||v===''||(Array.isArray(v)&&!v.length)
const combine13={Q03:['BJ00'],FL00:['FL01','FL02'],B04:['B05','B06','B07','B08','B09','B10'],Q06:['Q05'],Q04:['Q08','Q09','QG08','QI08','Q10'],Q04A:['Q09','QI08','Q10']}
const matches13=key=>['Q07','Q07A','Q30'].includes(key)
function aChanged13(m,active){
 let changed=false
 if(active.Q18?.includes('barsten')&&active.Q30==='geen'){delete m.Q30;delete Q12.extra.Q30;changed=true}
 if(active.Q24?.includes('schimmel')&&active.Q29==='geen'){delete m.Q29;changed=true}
 return changed
}
function sync13(){
 hydrate13()
 const m=Q12.memo,x=Q12.extra
 if(exactYear14&&m.Q03&&m.Q03!=='onbekend'&&!m.BJ00)m.BJ00='onbekend'
 if(m.Q06)x.docs=m.Q06
 if(risk12().blocked)return
 const active=bank12.activeAnswers(m)
 Q12.a=active
 if(aChanged13(m,active))Q12.a=bank12.activeAnswers(m)
}
function vis12(){
 const a=Q12.a,x=Q12.extra, apt=a.Q02==='appartement'
 let base=bank12.visibleQuestions(a), plain=new Set(bank12.visibleQuestions({...a,Q46:undefined,Q46A:undefined}).map(q=>q.id))
 const has=id=>base.some(q=>q.id===id)
 const out=[extraQ13('motive')], skipped=new Set(Object.entries(combine13).filter(([parent])=>bank12.map[parent]).flatMap(([,kids])=>kids))
 const late=base.filter(q=>q.step<4&&!plain.has(q.id))
 const source=base.filter(q=>!late.includes(q)&&q.id!=='Q06')
 source.splice(source.findIndex(q=>q.id==='Q46'||q.id==='Q46A')+1,0,...late.map(q=>({...q,step:4,late:true})))
 const before=(test,item)=>{if(!item)return;const at=source.findIndex(test);source.splice(at<0?source.length:at,0,item)}
 if(x.motive==='verkoop'&&!has('FL00'))before(q=>q.id==='R00',bank12.map.FL00)
 if(a.Q02)before(q=>q.id==='Q07'||q.id==='Q07A'||q.step>1,bank12.map.Q06)
 for(const q of source){
  const k=q.id
  if(k==='Q01'&&['koop','verkoop'].includes(x.motive))continue
  if(skipped.has(k))continue
  if(k==='Q14')out.push(extraQ13('roof'))
  if(k==='Q18')out.push(extraQ13('facade'))
  if(k==='G01')out.push(extraQ13('frame'))
  if(k==='AS02')out.push(extraQ13('asbestos'))
  const kids=(combine13[k]||[]).filter(has)
  out.push({...q,kids})
  if(k==='Z01'&&has13(a.Z01,'vast','luik','moeilijk'))out.push(extraQ13('loft'))
  if(k==='DI01'&&has13(a.Z01,'vast','luik','moeilijk')&&has13(a.DI01,'recent','gekend','beperkt','gedeeltelijk'))out.push(extraQ13('insulation'))
 }
 return out
}
function value13(q){
 let x=Q12.extra,id=q.id
 if(q.extra)return x[id]
 if(matches13(id))return x[id]||[Q12.a[id]].filter(Boolean)
 if(id==='Q06')return Q12.a[id]||x.docs
 if(id==='FL00')return Q12.a[id]||x.scores?.FL00
 return Q12.a[id]
}
function answered13(q){
 return !empty13(value13(q))&&(q.kids||[]).every(k=>!empty13(Q12.a[k]))
}
function clear13(...keys){
 for(const k of keys){
  delete Q12.memo[k]
  if(Q12.derived)delete Q12.derived[k]
 }
}
function derive13(id){
 const a=Q12.a,x=Q12.extra
 const derive=(key,v)=>{
  if(v!=null){
   if(Q12.memo[key]!==undefined&&!Q12.derived?.[key])return
   Q12.memo[key]=v
   ;(Q12.derived??={})[key]=true
  }else if(Q12.derived?.[key])clear13(key)
 }
 const common=values=>values[0]&&values.every(t=>t===values[0])?values[0]:undefined
 if(id==='A06'&&a.A06?.length>1){
  const state=common(a.A06.map(k=>x.notes['A06_'+k]?.[strQ13('A06',k)]))
  derive('A07',bank12.map.A07.options.find(o=>o.label===state)?.id)
 }
 if(['Q25','Q25A'].includes(id)&&a[id]?.length){
  const items=a[id].map(t=>x.notes[id+'_'+t]||{})
  const freq=common(items.map(o=>o['Hoe vaak']))
  const when=common(items.map(o=>o['Wanneer']))
  derive('Q26',({'Eenmalig':'eenmalig','Soms':'afentoe','Regelmatig':'regelmatig','Doorlopend':'voortdurend'})[freq])
  const moment=({'Bij regen':'regen','Bij koude':'koude','Na koken of douchen':'douchen','Zonder vast patroon':'geenpatroon'})[when]
  derive('Q27',moment?(bank12.map.Q27?.multi?[moment]:moment):undefined)
 }
 sync13()
 save12()
}
function note13(el){
 const k=el.dataset.note,row=el.dataset.row,v=el.value.trim(),x=Q12.extra
 if(!k||x.notes[k]?.[row]===v)return
 ;(x.notes[k]??={})[row]=v
 // Een onafgewerkte wijziging blijft ook bij het openen van het overzicht te controleren.
 if(k.startsWith('B03_')&&['Jaar','Lengte (m)','Breedte (m)'].includes(row))clear13('B08','B09','B10')
 if(k.startsWith('A06_'))clear13('A07')
 if(/^Q25A?_/.test(k)){
  if(row==='Hoe vaak')clear13('Q26')
  if(row==='Wanneer')clear13('Q27')
 }
 result12=null
 sync13()
 save12()
}
function set13(id,v){
 const m=Q12.memo,x=Q12.extra,old=m[id]
 if(Q12.derived)delete Q12.derived[id]
 if(custom13[id]){
  const previous=x[id];x[id]=v
  if(id==='motive'){
   if(previous!==v&&['koop','verkoop'].some(k=>k===previous||k===v))delete m.Q49
   if(v==='koop')m.Q01='koper'
   else if(v==='verkoop')m.Q01='eigenaar'
   else if(['koop','verkoop'].includes(previous))m.Q01=x.role
  }
  if(!strict14&&id==='facade'&&['crepi','hout','platen'].includes(v)&&has13(m.Q18,'voegen')){if(Array.isArray(m.Q18))m.Q18=m.Q18.filter(i=>i!=='voegen');else delete m.Q18}
 }else{
  if(matches13(id)){
   x[id]=v
   const order=id==='Q30'?['groot','verzakking','haar']:['vocht','dak','technieken','tocht','gemeenschappelijk','anders']
   v=order.find(k=>v?.includes(k))||v?.[0]
  }
  if(id==='Q01'){if(old!==v)delete m.Q49;x.role=v}
  if(id==='Q03'&&v!==old&&exactYear14)m.BJ00=undefined
  if(id==='Q06')x.docs=v
  if(id.startsWith('FL'))(x.scores??={})[id]=v
  if(id==='K01'&&has13(v,'geen','kruip')){if(Array.isArray(m.Q25))m.Q25=m.Q25.filter(t=>t!=='kelder');else if(m.Q25==='kelder')delete m.Q25}
  if(id==='Q18'&&has13(v,'barsten')&&m.Q30==='geen'){delete m.Q30;delete x.Q30}
  if(id==='Q02'&&old!==v&&old){
   const room=z=>z==='appartement'?'app':'huis'
   if(room(v)!==room(old)){
    x.frameByType??={};x.frameByType[room(old)]=x.frame;x.frame=x.frameByType[room(v)]
   }
  }
  if(JSON.stringify(old)!==JSON.stringify(v)){
   if(id==='A06')clear13('A07')
   if(id==='B03')clear13('B04','B05','B06','B07','B08','B09','B10')
   if(id==='Q24'){
    clear13('Q26','Q27','Q29','M01')
    // A symptom removed by the visitor cannot linger under an affected room.
    const labels=[v].flat().filter(Boolean).map(t=>strQ13('Q24',t))
    for(const [k,n] of Object.entries(x.notes))if(/^Q25A?_/.test(k)&&n.Verschijnsel&&!labels.includes(n.Verschijnsel))delete n.Verschijnsel
   }
   if(id==='Q25'||id==='Q25A'||id==='K01'&&has13(old,'kelder','beide')){
    clear13('Q26','Q27','BM01')
   }
   if(id==='Q02'&&old){
    if(!has13(v,'halfopen','gesloten')&&m.Q25?.includes('buurmuur'))m.Q25=m.Q25.filter(t=>t!=='buurmuur')
    clear13('Q26','Q27','BM01')
    if((old==='appartement')!==(v==='appartement'))clear13('Q09','QI08','Q10','Q05')
   }
   if(id==='B01'&&v==='nee'||id==='Q02'&&v==='appartement'){
    if(x.asbestos?.includes('bijgebouw'))x.asbestos=x.asbestos.filter(t=>t!=='bijgebouw')
   }
   if(id==='Q34'&&has13(v,'geen','onbekend'))clear13('Q35')
   if(id==='Q40')clear13('Q40B')
   if(id==='V01')clear13('Q39')
   if(id==='H01'||id==='H01B'){
    const main=(h,p)=>h?.length===1?h[0]:h?.includes(p)?p:undefined
    const before=main(m.H01,m.H01B)
    if(id==='H01'&&(v?.length<2||!v?.includes(m.H01B)))clear13('H01B')
    const after=main(id==='H01'?v:m.H01,id==='H01B'?v:m.H01B)
    if(before!==after)clear13('H02','Q42','Q43','Q44')
   }
  }
  // Wat bewaard wordt, past altijd bij de actieve vragenlijst: juiste vorm (één of meerdere keuzes) en alleen bestaande keuzes.
  const def=bank12.map[id]
  if(def&&!def.input&&!empty13(v)&&v!==qs12.SKIP){
   const allowed=new Set(bank12.questionOptions(def,{...m,[id]:undefined}).map(o=>o.id))
   const kept=[v].flat().filter(k=>allowed.has(k))
   v=def.multi?kept:kept[0]
  }
  if(empty13(v))delete m[id];else m[id]=v
 }
 result12=null
 sync13();save12()
 if(risk12().blocked){safety12();return false}
 return true
}
function details13(){
 const x=Q12.extra,a=Q12.a,out=[],note=x.notes||{}
 const list=vis12()
 for(let q of list)if(q.extra&&q.id!=='motive'&&x[q.id]&&!has13(x[q.id],'onbekend'))out.push([q.text,strQ13(q.id,x[q.id])])
 if(x.m2&&a[x.m2.id]&&a[x.m2.id]!==qs12.SKIP)out.push(['Bewoonbare oppervlakte',x.m2.n+' m²'])
 for(let id of ['Q07','Q07A','Q30','A06','B03','Q25','Q25A','H01','Q04','Q04A']){
  if(!a[id])continue
  const values=matches13(id)?(x[id]||[a[id]]):a[id]
  for(let code of values){
   const context=Object.entries(note[id+'_'+code]||{}).filter(([,v])=>v).map(([k,v])=>k+' · '+v).join(' / ')
   if(id==='A06')continue
   if(context||matches13(id)&&values.length>1)out.push([(id.startsWith('Q07')?'Terugkerend · ':'')+strQ13(id,code),context||'Gemeld'])
  }
 }
 if(a.ST02&&a.ST02!==qs12.SKIP&&!has13(a.ST02,'onbekend')&&x.permit)out.push(['Vergunning',x.permit])

 return out
}

const homes13={
 open:['Open bebouwing','Vrijstaand, met ruimte aan beide zijden'],
 halfopen:['Halfopen bebouwing','Aan één kant verbonden met de buurwoning'],
 gesloten:['Rijwoning','Aan beide kanten een buurwoning'],
 appartement:['Appartement','Een wooneenheid in een gedeeld gebouw'],
 ander:['Andere woning','Bijvoorbeeld een chalet of een vakantiewoning']
}
function sketch13(q,k){
 let scene=''
 const ink='#294453',accent='#d06c32',house=(x,s=1,m=false)=>`<g transform="translate(${x} ${42-34*s}) scale(${s})" opacity="${m?.34:1}"><path fill="${m?'#dfdcd2':'#fbf8ee'}" d="M0 13 14 2 28 13V34H0Z"/><path fill="${m?'#adc0c6':'#93adba'}" d="M28 13h8v21h-8Z"/><path fill="${m?'#b8c2c2':'#e39057'}" d="M14 2h8l14 11h-8Z"/><path d="M4 20h6v6H4zM17 33V20h6v13M12 11h4v4h-4z"/></g>`
 if(q==='Q02'){
  scene=k==='appartement'?'<path fill="#f3e8d6" d="M14 42V7h36v35z"/><path fill="#8ea8b1" d="M50 7l7 5v30h-7z"/><path fill="#f19958" d="M14 18h36v10H14z"/><path d="M20 11h6v4h-6zM36 11h8v4h-8zM20 21h6v4h-6zM36 21h8v4h-8zM20 32h6v5h-6zM36 42V32h8v10"/>':k==='ander'?'<path fill="#f6eee2" d="M9 42 30 5l22 37Z"/><path fill="#de8653" d="M30 5h10l23 37H52Z"/><path d="M23 41V29h12v12m-5-25v9M25 25h10"/>':(k==='gesloten'?house(-1,.72,true):'')+(k!=='open'?house(40,.78,true):'')+house(k==='open'?17:k==='gesloten'?21:11,.93)
  scene+='<path d="M3 42h62"/>'
 }else if(q==='motive'){
  scene=({
   koop:'<path fill="#f4e3ca" d="m6 22 18-15 17 15v20H6Z"/><path d="M14 32v-8h8v8z"/><circle fill="#ef9355" cx="47" cy="24" r="10"/><path d="m41 32-13 12-4-4m11-2-3-3M50 20v1"/>',
   renovatie:'<path fill="#fbf8ee" d="M6 13h37v29H6z"/><path d="M11 18h12v12H11Zm12 0h12v14m-17 5h10"/><path fill="#ed9b64" d="m25 35 3-8L51 4l6 6-23 23Z"/><path d="m29 27 5 5m12-23 6 6"/>',
   probleem:house(6,.96)+'<circle fill="#f0a168" cx="41" cy="22" r="12"/><path d="m50 31 11 10M41 15l-4 6 6 2-4 7"/>',
   energie:house(9,.93)+'<circle cx="49" cy="12" r="7" fill="#ef9750"/><path d="M49 1v2m11 9h3M57 5l2-2m-3 16 3 3M41 5l-2-2"/><path fill="#bad7c4" d="M41 40Q35 28 59 25q0 17-18 15Z"/><path d="m38 43 14-11"/>',
   inzicht:house(4,1)+'<path fill="#fcf5e9" d="M32 14h25v30H32z"/><path stroke="#b75d23" d="m36 21 3 3 4-5m-7 11 3 3 4-5"/><path d="M46 22h7m-7 9h7M36 39h17"/>',
   verkoop:house(2,.83)+'<path d="M39 44V6m-4 5h30M46 11v6m12-6v6"/><path fill="#ed995c" d="M42 17h21v14H42Z"/><path d="M47 24h11m-4-3 4 3-4 3"/>'
  })[k]
 }else if(q==='roof'&&k!=='onbekend')scene=`<path fill="#faf6ec" d="M9 24h49v18H9z"/><path fill="#e58d50" d="${k==='hellend'?'M5 24 31 5l31 19Z':k==='plat'?'M6 20h55v4H6Z':'M6 24 24 9l16 11h20v4Z'}"/><path d="M14 30h10v7H14zM31 42V30h8v12m5-12h9v7h-9z"/>`
 else if(q==='G01'&&!['onbekend','gemengd'].includes(k)){
  let n=k==='enkel'?1:['driedubbel','hr-drie'].includes(k)?3:2
  scene=Array.from({length:n},(_,i)=>`<path fill="#b9dce6" fill-opacity=".72" stroke="${k.startsWith('hr')&&i===0?accent:ink}" d="M${15+i*9} 14l21-10v29l-21 10Z"/>`).join('')
 }else if(['frame','facade'].includes(q)&&!['mix','onbekend'].includes(k)){
  let col={alu:'#536470',staal:'#24333c',hout:'#bd875a',platen:'#93a3a8',baksteen:'#ad6547',steen:'#b2a898',crepi:'#ece0ce',pvc:'#ffffff'}[k]
  scene=q==='frame'?`<path fill="${col}" d="M13 5h40v37H13Z"/><path fill="#c6d9df" d="M18 10h11v27H18zM35 10h13v27H35z"/><path stroke="#fff" d="m38 18 6-6m-6 13 7-7"/>`:`<rect x="8" y="6" width="50" height="36" rx="3" fill="${col}"/><path stroke="#fff9" d="${k==='baksteen'||k==='steen'?'M8 15h50M8 24h50M8 33h50M22 6v9m0 9v9m20-27v9m0 9v9M32 15v9m0 9v9M13 15v9m0 9v9M51 15v9m0 9v9':k==='hout'?'M15 6v36m7-36v36m7-36v36m7-36v36m7-36v36m7-36v36':k==='platen'?'M24 6v36m17-36v36':''}"/>`
 }
 return scene?`<svg class="art13" aria-hidden="true" viewBox="0 0 68 48" fill="none" stroke="${ink}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${scene}</svg>`:''
}
const topic13=q=>{
 const a=Q12.a,x=Q12.extra,id=q.id
 if(q.extra)return q.text
 if(plain14(id))return bank12.questionText(q,a)
 const h=a.H01B||a.H01?.[0],unit=h?strQ13('H01',h).split(' (')[0]:''
 let t={
 Q01:'Wat is uw band met deze woning?',Q02:'Om welk type woning gaat het?',Q03:a.Q02==='appartement'?'Wanneer werd het gebouw opgetrokken?':'Wanneer werd de woning gebouwd?',
 Q06:'Wat zit er in uw documentenmap?',FL00:'Wat weet u over de overstromingskans?',B04:'Wat weet u over de bijgebouwen?',ST01:'Is er iets aan de woning waarvan u niet weet of het vergund is?',ST02:'Over welke ingreep gaat het?',
 Q07:'Welke problemen zijn teruggekomen na een herstelling?',Q07A:'Welke problemen zijn teruggekomen na een herstelling?',Q18:'Wat merkt u aan de gevel?',Q41:'Wat merkt u zelf aan de elektriciteit?',Q34:'Welk EPC-label heeft de woning?',Q40:'Hebt u een recente elektrische keuring?',Q29:has13(a.Q24,'schimmel')?'Hoe uitgebreid is de schimmelvorming?':'Is er ook schimmel zichtbaar?',A05:'Welke documenten hebt u van de vereniging van mede-eigenaars?',Q43:'Is er momenteel een CO-alarm of vermoeden van een gaslek?',
 Q49:x.motive==='verkoop'?'Wanneer wilt u de woning verkopen?':null,
 H02:unit&&a.H01?.length>1?'Hoe oud is de hoofdverwarming?':null,Q44:a.H01?.length>1?'Wanneer is de hoofdverwarming voor het laatst onderhouden?':null,
 A07:a.A06?.length>1?'Wat is de stand van de belangrijkste werken?':null,Q39:has13(a.V01,'geen','verluchten')?'Lukt het om de ruimtes voldoende te verluchten?':null,
 V01:'Hoe komt er frisse lucht in de woning?',Q30:'Ziet u scheuren of verzakkingen?',Z01:'Hoe bereikt u de zolder?',AS01:'Wat weet u over asbest in de woning?',Q46:x.motive==='verkoop'?'Welke werken overweegt u vóór de verkoop?':null
 }[id]
 return t||bank12.questionText(q,a)
}
function opts13(q){
 const a=Q12.a,x=Q12.extra,id=q.id
 let opts=q.extra?q.options:bank12.questionOptions(q,a)
 if(plain14(id))return opts.filter(o=>!(id==='Q25'&&o.id==='kelder'&&has13(a.K01,'geen','kruip'))).map(o=>({...o,exclusive:o.exclusive||(matches13(id)&&['onbekend','nee','geen'].includes(o.id))}))
 const labels={
 Q01:{eigenaar:'Het is mijn woning',koper:'Ik overweeg deze woning te kopen',interesse:'Ik wil er meer over weten'},
 Q02:Object.fromEntries(Object.entries(homes13).map(([k,v])=>[k,v[0]])),
 Z01:{vast:'Met een vaste trap',luik:'Via een luik of ladder',moeilijk:'De zolder is moeilijk bereikbaar',nee:'Er is geen zolder'},
 ST01:{ja:'Ja, er lijkt iets niet in orde',twijfel:'Over sommige ingrepen twijfel ik',nietnagegaan:'Ik heb het nog niet nagekeken',geen:'Er zijn geen problemen bekend'},
 Q18:{afwerking:{crepi:'Barsten of loskomende pleisterlaag',hout:'Losse of aangetaste gevelplanken',platen:'Losse of beschadigde platen',baksteen:'Loskomende afwerking of verf'}[x.facade]},
 Q30:{haar:'Fijne, stabiele barstjes',groot:'Grote of groeiende scheuren',verzakking:'Verzakking of doorbuiging'},Q24:{condens:'Condens',schimmel:'Schimmel',vochtplekken:'Vochtplekken',insijpeling:'Water dat binnenkomt'},
 Q29:{geen:'Alleen condens'},Q34:{onbekend:x.docs?.includes('epc')?'EPC aanwezig, label onbekend':'Weet ik niet'},
 AS01:{onbekend:x.docs?.includes('asbest')?'Attest aanwezig, inhoud nog onbekend':'Weet ik niet'},
 V01:{roosters:'Alleen roosters in ramen of muren',A:'Natuurlijke aan- en afvoer · A',B:'Mechanische toevoer en natuurlijke afvoer · B',C:'Roosters en mechanische afvoer · C',Cplus:'Vraaggestuurde afvoer met sensoren · C+',D:'Mechanische aan- en afvoer · D',lokaal:'Een ventilator in één ruimte'},
 Q39:has13(a.V01,'geen','verluchten')?{normaal:'Ja, voor zover ik weet',beperkt:'Nee, of slechts gedeeltelijk'}:{},
 Q46:{volledig:'Totaalrenovatie'}
 }[id]||{}
 return opts.filter(o=>!(id==='Q25'&&o.id==='kelder'&&has13(a.K01,'geen','kruip')||id==='Q39'&&o.id==='defect'&&has13(a.V01,'geen','verluchten')||id==='Q18'&&o.id==='voegen'&&has13(x.facade,'crepi','platen','hout')||id==='asbestos'&&o.id==='bijgebouw'&&(a.Q02==='appartement'||a.B01==='nee')||id==='Q29'&&o.id==='geen'&&has13(a.Q24,'schimmel')||id==='Q30'&&o.id==='geen'&&has13(a.Q18,'barsten'))).map(o=>({...o,label:labels[o.id]||o.label,exclusive:o.exclusive||(matches13(id)&&['onbekend','nee','geen'].includes(o.id))}))
}
const isMany13=q=>q.multi||matches13(q.id)
function hint13(q){
 const a=Q12.a,x=Q12.extra,id=q.id
 if(plain14(id))return (bank12.questionHelp(q,a)||'').replace(/Meerdere antwoorden mogelijk\.?/gi,'').trim()
 let t=({
  motive:'We stemmen de vragen en uw volgende stappen af op uw doel.',
  Q02:x.motive==='koop'?'Kies de woning die u op het oog hebt.':'', Q03:'Vul het bouwjaar in of kies een periode.',Q06:'Duid aan wat u al hebt. U hoeft niets op te laden.',FL00:'Vul alleen de scores in die u kent. U vindt ze op het overstromingsrapport.',B04:'De kenmerken die u kent, kunt u hieronder per bijgebouw aanvullen.',
  Q07:'Duid alle problemen aan die opnieuw opdoken.',Q07A:'Duid alle problemen aan die opnieuw opdoken.',Q18:x.facade==='hout'?'Kijk naar de planken, de voegen en de aansluitingen.':'',Q30:has13(a.Q18,'barsten')?'De barsten in de gevel zijn al genoteerd. Hoe zien ze eruit?':'',Q29:'',Q34:x.docs?.includes('epc')?'U duidde het EPC aan in uw documentenmap. Welk label staat erop?':'Het label staat op het EPC of in de vastgoedadvertentie.',Q40:x.docs?.includes('keuring')?'U duidde een keuring aan. Het verslag kan ook ouder zijn.':'',
  Q26:'Denk aan de plek waar het probleem het vaakst voorkomt.',Q27:'Duid alle momenten aan waarop u dit merkt.',Q41:a.Q40==='nietconform'?'De opmerkingen uit het verslag zijn al genoteerd. Hier gaat het om wat u zelf opmerkt.':'',
  Q46A:'Werken aan het gemeenschappelijke dak of de gevel bespreekt u met de mede-eigenaars.',Q46:'Open een groep om uw werken te kiezen.',
  VL01:has13(a.K01,'kelder','kruip','beide')?'Denk ook aan de vloer boven de '+(a.K01==='kruip'?'kruipkelder':a.K01==='beide'?'kelder en kruipkelder':'kelder')+'.':'',Q25:a.K01==='geen'?'':'Duid elke betrokken plek aan.', A01:'Vanaf hier gaat het over het gebouw en de gemeenschappelijke delen.',Q48:has13(a.Q46||a.Q46A,'geen')?'Ook zonder concrete plannen kunt u aangeven of een kostenraming u zou helpen.':'',
  Q38:'Selecteer de ruimtes waar u het verschil het meest voelt.'
 })[id]??(q.extra?'':bank12.questionHelp(q,a)||'')
 if(['H02','Q42','Q44'].includes(id)&&a.H01?.length>1)t='Hoofdverwarming · '+strQ13('H01',a.H01B)+'. '+t
 return t.replace(/Meerdere antwoorden mogelijk\.?/gi,'').trim()
}
function choice13(q,o){
 const k=q.id,id=o.id,note=k==='Q02'?homes13[id][1]:'',art=sketch13(k,id)
 const detail=(k==='Q30'||k==='Q24')&&pics[id+'13']?`<img loading="lazy" decoding="async" class="qpic13" src="${pics[id+'13']}" alt="">`:''
 return `<button type="button" class="qo ${isMany13(q)?'multi':''} ${art?'withArt13':''}" data-answer="${id}" aria-pressed="${has13(value13(q),id)}">${art||detail}<div>${esc12(o.label)}${note?'<em>'+note+'</em>':''}</div><span></span></button>`
}
const input13=(k,v,kind='decimal')=>`<input id="typed12" inputmode="${kind==='decimal'?'decimal':'numeric'}" autocomplete="off" maxlength="${kind==='decimal'?6:4}" value="${esc12(v)}" placeholder="${kind==='year'?'Bijv. 1974':kind==='m2'?'Bijv. 140':'Bijv. 4,25'}" aria-label="${kind==='year'?'Jaar':kind==='m2'?'Bewoonbare oppervlakte in vierkante meter':'Maat in meter'}">`
function fields13(q){
 const a=Q12.a,id=q.id,x=Q12.extra,opts=opts13(q),option=o=>choice13(q,o)
 let first='',sel=value13(q)
 const year03=id==='Q03'&&exactYear14
 if(year03||q.input||id==='O01'||id==='O02'){
  const kind=year03?'year':q.input||'m2'
  let n=year03?a.BJ00:kind==='m2'?(x.m2?.id===id?x.m2.n:''):sel
  first=`<label class="typed13">${kind==='year'?'Jaartal':kind==='m2'?'Oppervlakte in m²':'Lengte in meter'}${input13(id,/^\d/.test(n??'')?n:'',kind)}</label>`
 }
 if(year03){
  const cuts=opts.flatMap(o=>bank12.questionOptions(bank12.map.BJ00,{Q03:o.id}).filter(v=>v.id!=='onbekend').map(v=>[o.id+'|'+v.id,v.label]))
  return first+'<div class="qstack13"><label>Of kies een bouwperiode<select id="period13">'+selectOpts13(cuts,a.Q03+'|'+a.BJ00,'Kies een periode')+'</select></label></div>'+nodes(opts.filter(o=>['vanaf2021','onbekend'].includes(o.id)),option)+'<details class="fold13"><summary>Ik ken alleen een ruwe schatting</summary>'+nodes(opts.slice(0,4),option)+'</details>'
 }
 if(id==='FL00')return '<div class="qstack13">'+[['FL00','Rapport beschikbaar?'],['FL01','P-score · perceel'],['FL02','G-score · gebouw']].map(([key,title])=>selectChild13(key,title)).join('')+'</div>'
 if(id==='B04')return buildNotes13()
 if(q.groups){
  return '<div class="pickeds13" aria-live="polite"></div>'+nodes(q.groups,g=>g.ids.length===1?option(opts.find(o=>o.id===g.ids[0])):`<details class="fold13" ${g.ids.some(t=>has13(sel,t))?'open':''}><summary>${esc12(g.title)} <b></b></summary>${nodes(opts.filter(o=>g.ids.includes(o.id)),option)}</details>`)
 }
 if(id==='H01'){
  const sets=[['Ketel en warmtenet',['gas','mazout','pelletketel','collectief']],['Warmtepomp en elektrisch',['warmtepomp','luchtlucht','luchtverwarming','elektrisch','accumulatie']],['Kachel of haard',['hout','speksteen','pelletkachel']]]
  return '<div class="pickeds13" aria-live="polite"></div>'+sets.map(([title,ids])=>`<details class="fold13" ${ids.some(t=>has13(sel,t))?'open':''}><summary>${title}<b></b></summary>${nodes(opts.filter(o=>ids.includes(o.id)),option)}</details>`).join('')+nodes(opts.filter(o=>!sets.some(g=>g[1].includes(o.id))),option)
 }
 return first+nodes(opts,option)
}
const selectOpts13=(pairs,v,placeholder='Maak uw keuze')=>`<option value="">${placeholder}</option>`+nodes(pairs,([k,t])=>`<option value="${esc12(k)}" ${k===v?'selected':''}>${esc12(t)}</option>`)
function selectChild13(key,title,attr=''){
 const q=bank12.map[key],v=Q12.a[key]??(key.startsWith('FL')?Q12.extra.scores?.[key]:undefined)
 return `<label>${esc12(title)}<select data-child="${key}" ${attr}>${selectOpts13(opts13(q).map(o=>[o.id,o.label]),v,q.optional?'Niet ingevuld':'Maak uw keuze')}</select></label>`
}
function noteInput13(id,key,opts,txt){
 const v=Q12.extra.notes[id]?.[key]||''
 return `<label>${key}${opts?`<select data-note="${id}" data-row="${key}">${selectOpts13(opts.map(t=>[t,t]),v,'Niet ingevuld')}</select>`:`<input data-note="${id}" data-row="${key}" value="${esc12(v)}" maxlength="${key==='Jaar'?4:6}" inputmode="${key==='Jaar'?'numeric':'decimal'}" placeholder="${txt}">`}</label>`
}
function buildNotes13(){
 const items=Q12.a.B03||[]
 return `<div class="qstack13">${selectChild13('B04','Bouwperiode ten opzichte van de woning')}<div><strong>Materialen van de bijgebouwen</strong><div class="bmat13">${nodes(bank12.map.B05.options,o=>`<button type="button" data-mat="${o.id}" aria-pressed="${has13(Q12.a.B05,o.id)}">${o.label}</button>`)}</div></div>${selectChild13('B06','Is er ergens asbest gekend?')}${selectChild13('B07','Totale oppervlakte (optioneel)')}${items.map((code,i)=>{
 let id='B03_'+code
 return `<details class="fold13" ${!i?'open':''}><summary>${esc12(strQ13('B03',code))} · optioneel</summary><div class="inline13">${noteInput13(id,'Jaar',null,'Jaar')+noteInput13(id,'Lengte (m)',null,'6,50')+noteInput13(id,'Breedte (m)',null,'3,20')}</div>${items.length>1?noteInput13(id,'Materiaal',['Metselwerk of beton','Hout','Golfplaten','Gemengd','Ander','Onbekend'])+noteInput13(id,'Asbest',['Ja, gekend','Niet gekend','Onbekend']):''}</details>`
 }).join('')}</div>`
}
function follow13(q){
 const a=Q12.a,x=Q12.extra,id=q.id,v=value13(q)
 const selected=Array.isArray(v)?v.filter(k=>!['onbekend','geen','nee','heel','meerdere','wisselend'].includes(k)):[]
 const addon=(code,content,isOpen=false)=>`<details class="fold13" ${isOpen?'open':''}><summary>${esc12(strQ13(id,code))}</summary>${content}</details>`
 let html=''
 if(['Q04','Q04A'].includes(id)){
  let kids=(combine13[id]||[]).filter(k=>bank12.visibleQuestions(a).some(z=>z.id===k))
  if(kids.length)html='<strong>Wanneer werden deze onderdelen vernieuwd?</strong>'+(kids.length>1?'<button class="under12" type="button" data-copy-age>Pas de eerste periode op alle onderdelen toe</button>':'')+kids.map(key=>selectChild13(key,{Q08:'Dak',Q09:v?.includes('beglazing')?'Beglazing':'Ramen',QG08:'Gevel',QI08:'Isolatie',Q10:'Elektriciteit'}[key])).join('')
  const items=selected.filter(k=>['afdichting','verwarming','sanitair'].includes(k))
  if(items.length)html+=items.map(k=>noteInput13(id+'_'+k,'Vernieuwd · '+strQ13(id,k),bank12.map.Q10.options.map(o=>o.label))).join('')
 }
 if(id==='Q06'&&q.kids.includes('Q05'))html=selectChild13('Q05',bank12.questionText(bank12.map.Q05,a))
 if(id==='ST02'&&selected.length)html=`<label>Wat weet u over de vergunning?<select data-permit>${selectOpts13(['Vergunning aanwezig','In aanvraag','Onzeker of ze nodig is','Geen vergunning bekend','Nog niet nagegaan'].map(t=>[t,t]),x.permit,'Nog niet ingevuld')}</select></label>`
 if(['Q07','Q07A'].includes(id))html=selected.map(t=>addon(t,noteInput13(id+'_'+t,'Opnieuw opgemerkt',['Eén keer','Af en toe','Regelmatig','Voortdurend','Onbekend'])+noteInput13(id+'_'+t,'Al nagekeken',['Ja','Nee','Deels','Onbekend']))).join('')
 if(['Q25','Q25A'].includes(id)&&selected.length)html=selected.map(t=>addon(t,noteInput13(id+'_'+t,'Verschijnsel',[a.Q24].flat().filter(Boolean).map(k=>strQ13('Q24',k)).concat('Combinatie'))+noteInput13(id+'_'+t,'Wanneer',['Bij regen','Bij koude','Na koken of douchen','Zonder vast patroon'])+noteInput13(id+'_'+t,'Hoe vaak',['Eenmalig','Soms','Regelmatig','Doorlopend'])+noteInput13(id+'_'+t,'Herstelling',['Eerder hersteld','Geen herstelling','Onbekend']))).join('')
 if(id==='Q30')html=selected.map(t=>addon(t,noteInput13(id+'_'+t,'Locatie',['Gevel','Binnenmuur','Vloer','Plafond','Gemeenschappelijk deel','Andere'])+noteInput13(id+'_'+t,'Evolutie',['Stabiel','Toegenomen','Nog niet duidelijk']))).join('')
 if(id==='A06'&&selected.length>1)html='<strong>Stand van zaken per onderdeel</strong>'+selected.map(t=>noteInput13(id+'_'+t,strQ13(id,t),bank12.map.A07.options.map(o=>o.label))).join('')
 
 if(id==='Q44'&&a.H01?.length>1)html=a.H01.filter(t=>t!==a.H01B).map(t=>`<details class="fold13"><summary>${esc12(strQ13('H01',t))}</summary>${noteInput13('H01_'+t,'Leeftijd',bank12.map.H02.options.map(o=>o.label))+noteInput13('H01_'+t,'Onderhoud',bank12.map.Q44.options.map(o=>o.label))}</details>`).join('')
 if(['Q07','Q07A','Q30'].includes(id)&&selected.length>1)html+='<small>De barometer gebruikt één hoofdsignaal uit deze groep. De aanvullende informatie is zichtbaar in uw online overzicht.</small>'
 if(!html)return ''
 return `<div class="qstack13">${(['Q25','Q25A','Q30','Q07','Q07A','Q44'].includes(id))?'<strong>Per onderdeel aanvullen · optioneel</strong>':''}${html}</div>`
}
function summary13(q){
 const x=Q12.extra,a=Q12.a,id=q.id, v=value13(q)
 let text=empty13(v)?'Niet ingevuld':strQ13(id,v)
 if(id==='Q03'&&a.BJ00&&a.BJ00!=='onbekend')text=strQ13('BJ00',a.BJ00)
 if(id===x.m2?.id&&v!==qs12.SKIP)text=x.m2.n+' m²'
 if(id==='FL00')text+=['FL01','FL02'].map(k=>{const val=a[k]||x.scores?.[k];return val&&val!==qs12.SKIP?' · '+(k==='FL01'?'P':'G')+' '+strQ13(k,val):''}).join('')
 if(id==='B04'&&a.B05)text+=' · '+strQ13('B05',a.B05)
 if(id==='Q06'&&a.Q05)text+=' · '+strQ13('Q05',a.Q05)
 return text
}
function toggle13(old,id,opts){
 const prev=Array.isArray(old)?old:[]
 const exclusive=k=>opts.find(o=>o.id===k)?.exclusive
 return prev.includes(id)?prev.filter(t=>t!==id):exclusive(id)?[id]:[...prev.filter(t=>!exclusive(t)),id]
}
function question12(id){
 if(block12())return
 hydrate13();sync13()
 let list=vis12(),q=list.find(q=>q.id===id)||list.find(q=>q.kids?.includes(id))||list.find(q=>!answered13(q))||list[0],ix=list.indexOf(q)
 id=q.id
 Q12.current=id
 const help=hint13(q),source=q.source?.(Q12.a),opts=opts13(q),many=isMany13(q),auto=!many&&!['B04','FL00'].includes(id)&&!(id==='Q44'&&Q12.a.H01?.length>1),card=['motive','Q02','roof','frame','facade','G01','Q24','Q30'].includes(id)
 const heading=mode14.stepTitle(q.step,Q12.a)
 track14('quickscan_step_view',{value:q.step})
 const intro=`<div class="qprogress"><span>${two8(q.step)}　${heading}</span><span>${q.late?'Bij uw keuze':['FL00','B04'].includes(id)?'Overzicht':many?'Meerdere keuzes':'Eén keuze'}</span></div><div class="stepLine13" aria-label="Stap ${q.step} van 4">${[1,2,3,4].map(n=>'<i class="'+(n<q.step?'done':n===q.step?'now':'')+'"></i>').join('')}</div>`
 panel12('question',`<div class="qbody qmain13" data-q="${id}">${intro}<h1>${esc12(topic13(q))}</h1>${help?'<p class="help12">'+esc12(help)+'</p>':''}${source?`<a class="source12" href="${esc12(source.url)}" target="_blank" rel="noopener noreferrer">${esc12(source.label)} ↗</a>`:''}<div class="qoptions ${card?'cards13':''} ${id==='Q34'?'epc13':''}">${fields13(q)}</div><div id="follow13">${follow13(q)}</div>${q.optional&&!q.safety?'<button class="under12" data-skip>Vraag overslaan</button>':''}<p id="qerr" role="alert"></p></div><div class="qactions"><button id="back12">${left} ${edit13?'Overzicht':'Vorige'}</button>${primary12('Verder','next12')}</div>`)
 model13(q.id)
 const stage=area12,next=$('#next12'),input=$('#typed12'),error=$('#qerr'),follow=$('#follow13')
 const actions=$('.qactions',stage)
 $('.qpanel').append(actions)
 const labelNext=()=>{
  const ready=vis12().every(answered13)
  next.innerHTML=(ready?'Bekijk resultaat':edit13?'Opslaan':'Verder')+arrow
  next.hidden=auto&&!input&&empty13(value13(q))&&!edit13
  if($('[data-skip]'))$('[data-skip]').textContent=value13(q)===qs12.SKIP?'Overgeslagen ✓':'Vraag overslaan'
  all('[data-answer]',stage).forEach(b=>b.setAttribute('aria-pressed',has13(value13(q),b.dataset.answer)))
  all('.fold13 b',stage).forEach(b=>{let num=all('[data-answer][aria-pressed="true"]',b.closest('details')).length;b.textContent=num||''})
  if($('.pickeds13'))$('.pickeds13').textContent=empty13(value13(q))?'':summary13(q)
 }
 function fail(msg){error.textContent=msg;error.scrollIntoView({block:'nearest'});return false}
 function write(k,v){
  if(!set13(k,v))return false
  error.textContent='';labelNext();model13(k);return true
 }
 function forward(){
  if(!stage.isConnected||stage12!=='question'||Q12.current!==id||block12())return
  const a=Q12.a,x=Q12.extra
  if(['A06','Q25','Q25A'].includes(id))derive13(id)
  if(id==='B04'){
   let first=a.B03?.[0]
   for(const [index,el] of all('[data-note]',stage).entries()){
    const s=el.value.trim(),year=el.dataset.row==='Jaar'
    if(s&&(year?!/^\d{4}$/.test(s)||+s<1500||+s>new Date().getFullYear():el.tagName==='INPUT'&&(!/^\d{1,3}([.,]\d{1,2})?$/.test(s)||+s.replace(',','.')<=0||+s.replace(',','.')>200))){
      el.closest('details').open=true;el.focus();return fail(year?'Vul een geldig jaartal in.':'Vul een maat van maximaal 200 meter in, met hoogstens twee decimalen.')
    }
   }
   for(const [key,item] of Object.entries({B08:'Jaar',B09:'Lengte (m)',B10:'Breedte (m)'}))set13(key,x.notes['B03_'+first]?.[item]||qs12.SKIP)
   if(!a.B07)set13('B07',qs12.SKIP)
  }
  if(id==='FL00')for(const k of ['FL01','FL02'])if(!Q12.memo[k])set13(k,qs12.SKIP)
  const now=vis12(), row=now.find(z=>z.id===id),missing=now.find(z=>!answered13(z))
  if(row&&!answered13(row)){
    const selector=row.kids?.find(k=>Q12.a[k]===undefined)
    if(selector)$('[data-child="'+selector+'"]')?.focus()
    return fail(id==='Q03'||q.input==='year'?'Geef een geldig jaar op of kies een van de opties.':id==='B04'?'Kies een bouwperiode, minstens één materiaal en wat u weet over asbest.':id==='O01'||id==='O02'?'Vul een oppervlakte in of kies een schatting.':'Vul de openstaande keuze in om verder te gaan.')
  }
  if(!missing){edit13=false;return calculate12()}
  if(edit13){edit13=false;return question12(missing.id)}
  const i=now.findIndex(z=>z.id===id),target=now.slice(i+1).find(z=>!answered13(z))
  question12((target||missing).id)
 }
 labelNext()
 all('[data-answer]',stage).forEach(b=>b.onclick=()=>{
  const k=b.dataset.answer
  if(!b.isConnected||block12())return
  if(input)input.value=''
  if(id==='O01'||id==='O02')delete Q12.extra.m2
  if(id==='Q03'&&exactYear14)delete Q12.memo.BJ00
  let v=many?toggle13(value13(q),k,opts):k
  if(['Q04','Q04A'].includes(id)&&has13(k,'ramen','beglazing'))v=v.filter(t=>t!==(k==='ramen'?'beglazing':'ramen'))
  if(!write(id,v))return
  follow.innerHTML=follow13(q)
  if(auto)forward()
 })
 all('[data-mat]',stage).forEach(b=>b.onclick=()=>{
  write('B05',toggle13(Q12.a.B05,b.dataset.mat,bank12.map.B05.options))
  all('[data-mat]',stage).forEach(el=>el.setAttribute('aria-pressed',has13(Q12.a.B05,el.dataset.mat)))
 })
 stage.onchange=e=>{
  const el=e.target,k=el.dataset.child
  if(el.id==='period13'&&el.value){const [band,bj]=el.value.split('|');set13('Q03',band);write('BJ00',bj);forward();return}
  if(k)write(k,el.value||undefined)
  if(el.dataset.note){note13(el);labelNext()}
  if(el.hasAttribute('data-permit')){Q12.extra.permit=el.value;save12()}
 }
 stage.oninput=e=>{
  const el=e.target,k=el.dataset.note
  if(k){note13(el);labelNext()}
 }
 stage.onclick=e=>{
  if(e.target.closest('[data-copy-age]')){
    const fields=all('[data-child]',follow),v=fields[0]?.value
    if(!v)return fail('Kies eerst de periode van het bovenste onderdeel.')
    fields.forEach(el=>{el.value=v;write(el.dataset.child,v)})
  }
 }
 if(input){
  input.oninput=()=>{
   const v=input.value.trim(),n=Number(v)
   if(id==='Q03'&&exactYear14){
    $('#period13').value='';const band=/^\d{4}$/.test(v)&&n>=1500&&n<=new Date().getFullYear()?(n<1962?'voor1962':n<1979?'1962-1978':n<2001?'1979-2000':n<2021?'2001-2020':'vanaf2021'):undefined
    set13(id,band);write('BJ00',band?v:undefined)
   }else if(id==='O01'||id==='O02'){
    const ok=/^\d{1,4}$/.test(v)&&n>0
    Q12.extra.m2=ok?{id,n}:undefined
    write(id,!ok?undefined:id==='O01'?n<100?'lt100':n<150?'100-149':n<200?'150-199':n<300?'200-299':'gte300':n<75?'lt75':n<100?'75-99':n<150?'100-149':'gte150')
   }else write(id,v)
  }
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();forward()}}
 }
 if($('[data-skip]'))$('[data-skip]').onclick=()=>{write(id,qs12.SKIP);forward()}
 $('#back12').onclick=()=>{if(edit13){overview12()}else if(ix)question12(list[ix-1].id);else intro12()}
 next.onclick=forward
}
function overview12(){
 if(block12())return
 if(stage12!=='index'&&!edit13)origin13=stage12
 edit13=false
 model13()
 const list=vis12(),complete=list.every(answered13)
 panel12('index',`<div class="qbody">${label('Uw Quickscan')}<h1>Uw <em>antwoorden.</em></h1><p>Pas een antwoord aan. Alleen de vragen die bij uw woning passen, tellen mee.</p>${nodes([1,2,3,4],n=>`<details class="index13" ${n===1?'open':''}><summary>${two8(n)}　${mode14.stepTitle(n,Q12.a)}</summary>${nodes(list.filter(q=>q.step===n),q=>`<button class="answerRow" data-question="${q.id}">${esc12(topic13(q))}<span>${esc12(summary13(q))} ↗</span></button>`)}</details>`)}<button class="under12" id="restart13">Opnieuw beginnen</button></div><div class="qactions"><button id="toCurrent">${left} Terug</button>${primary12(complete?'Bekijk resultaat':'Ga verder','more12')}</div>`)
 $('.qpanel').append($('.qactions',area12))
 all('[data-question]').forEach(b=>b.onclick=()=>{edit13=true;question12(b.dataset.question)})
 $('#toCurrent').onclick=()=>{if(['result','report'].includes(origin13)&&complete)return calculate12(false);question12(Q12.current)}
 $('#more12').onclick=()=>calculate12()
 $('#restart13').onclick=()=>{reset13();Q12.startedAt=Date.now();save12();track14('quickscan_start');question12()}
}

function booking12(id){
 hydrate13()
 const a=Q12.a,x=Q12.extra
 // Het rapportnummer in het adres is alleen een verwijzing in de aanvraag, nooit een toegang tot een rapport.
 const linked=new URLSearchParams(location.search).get('rapport'),reportRef=server14?.report?.meta?.reportNumber||(linked&&/^QS-\d{8}-[A-Z0-9]{8}$/.test(linked)?linked:'')
 window.scrollTo(0,0);gate.hidden=true;detail.hidden=false
 body.className='deep rpage blue qpage booking13'
 nav.innerHTML=link('pakketten',left+' Vergelijk scans','qHome')+link('quickscan',result12?'Mijn resultaat':'Quickscan','under12')
 const model=scanPage10(data.woningscan).split('<div class="model10"')[1].split('<button class="read11"')[0].replace(/^/,'<div class="model10"')
 detail.dataset.phase='booking'
 detail.innerHTML=`<div class="qframe" id="aanvraag"><div class="qhouse"><div id="subject12"></div>${model}</div><div class="qpanel"><div id="qstage"><div class="qbody">${label('Betalende Woningscan')}<h1>Uw <em>plaatsbezoek.</em></h1>
 <form id="book12" class="form12" novalidate><div class="bookStep12"></div>
 <fieldset>${scanOptions12()}<small>U betaalt niets online. We nemen eerst contact op om uw aanvraag te bespreken.</small></fieldset>
 <fieldset hidden>${pick12('Woningtype','type',[['','Kies een woningtype'],...Object.entries(homes13).map(([k,v])=>[k,v[0]])])}
 ${pick12('Situatie','sit',[['','Kies een situatie'],['eigen','Eigen woning'],['koop','Mogelijke aankoop'],['verkoop','Verkoop'],['anders','Andere situatie']])}
 ${field12('Straat en huisnummer','straat')+pcode13()+field12('Gemeente','plaats')+note12()}<label>Andere documenten (optioneel)<textarea rows="2" maxlength="${OTHER_DOCUMENTS_LIMIT}" name="documenten" placeholder="Bijvoorbeeld plannen, attesten of verslagen. U hoeft niets op te laden."></textarea></label></fieldset>
 <fieldset hidden>${field12('Voornaam','voornaam')+field12('Familienaam','familienaam')+field12('E-mailadres','mail','email')+field12('Telefoonnummer','tel','tel')}<div class="reviewBook13"></div>${policy12()}</fieldset>
 <div class="status14" role="alert"></div>
 <div class="btns12"><button class="under12" type="button" data-prev></button>${primary12('Verder','bookNext12')}</div></form></div></div></div></div>`
 life14.current=new AbortController();house12=$('.qhouse .model10');area12=$('#qstage')
 mountModel13();drag12($('.qpanel'))
 const f=$('#book12'),steps=all('fieldset',f),btn=$('#bookNext12'),prev=$('[data-prev]')
 const dataHint={type:a.Q02,sit:x.motive==='verkoop'?'verkoop':a.Q01==='koper'?'koop':a.Q01==='eigenaar'?'eigen':''}
 putValues13(f,{...dataHint,...profile13,...book13,pakket:id})
 pricing12(f)
 let step=0
 function keep(){
  readValues13(f,book13)
  for(const key of ['voornaam','mail','postcode'])if(book13[key])profile13[key]=book13[key]
 }
 function showHome(){
  const before=Q12
  try{
   if(book13.type&&book13.type!==a.Q02)Q12={a:{Q02:book13.type},extra:{}}
   model13(book13.drone?'Q14':'')
  }finally{Q12=before}
 }
 function review(){
  const p=qs12.getPackage(book13.pakket)
  return `<b>${p.name}${book13.drone?' met drone-dakscreening':''}</b><br>${esc12(book13.straat)}, ${esc12(book13.postcode)} ${esc12(book13.plaats)}<br>${qs12.formatEuro(qs12.scanTotal(p.id,book13.drone))} incl. btw`
 }
 function draw(){
  steps.forEach((s,j)=>{s.hidden=j!==step;s.disabled=j!==step})
  $('.bookStep12').textContent='0'+(step+1)+' / 03　'+['Uw pakket','Uw woning','Uw gegevens'][step]
  prev.textContent=step?'Vorige':'Annuleren'
  btn.innerHTML=(step===2?'Aanvraag bevestigen':'Verder')+arrow
  if(step===2)$('.reviewBook13').innerHTML=review()
  area12.scrollTop=0;showHome()
 }
 keep();draw()
 f.oninput=keep
 f.onchange=ev=>{
  keep()
  if(ev.target.name==='pakket'){history.replaceState(null,'',U('pakket-'+book13.pakket)+(reportRef?'&rapport='+reportRef:''));meta13('pakket-'+book13.pakket);track14('woningscan_package_select',{page_type:'woningscan',item_id:book13.pakket})}
  if(ev.target.name==='drone')track14('woningscan_drone_toggle',{page_type:'woningscan',enabled:!!book13.drone})
  if(['type','drone','pakket'].includes(ev.target.name))showHome()
 }
 prev.onclick=()=>{keep();if(step){step--;draw()}else go12('pakketten')}
 const startedAt=Date.now()
 let started=false
 f.onsubmit=async ev=>{
  ev.preventDefault();keep()
  const status=f.querySelector('.status14');status.textContent=''
  if(!f.reportValidity())return
  if(!started){started=true;track14('woningscan_request_start',{page_type:'woningscan'})}
  if(step<2){step++;draw();return}
  // Woningtype en situatie reizen mee in de toelichting; de server kent alleen "kopen" of "renoveren" als vaste situatie.
  const type=homes13[book13.type]?.[0],sit=({eigen:'Eigen woning',koop:'Mogelijke aankoop',verkoop:'Verkoop',anders:'Andere situatie'})[book13.sit]
  const lines=[String(book13.bericht||'').trim(),[type&&'Woningtype: '+type,sit&&'Situatie: '+sit].filter(Boolean).join('\n')].filter(Boolean).join('\n\n')
  const composed=composeRequestMessage(lines,book13.documenten)
  if(composed.ok===false){status.textContent=composed.error;step=1;draw();return}
  const request={type:'woningscan',name:(String(book13.voornaam||'').trim()+' '+String(book13.familienaam||'').trim()).trim(),email:String(book13.mail||'').trim(),phone:String(book13.tel||'').trim(),
   address:[String(book13.straat||'').trim(),(String(book13.postcode||'').trim()+' '+String(book13.plaats||'').trim()).trim()].filter(Boolean).join(', '),
   message:composed.message,packageId:book13.pakket,drone:!!book13.drone,situation:book13.sit==='koop'?'kopen':undefined,reportRef:reportRef||undefined,website:String(book13.website||'')}
  const idle=btn.innerHTML
  btn.disabled=true;btn.textContent='Bezig met verzenden…'
  try{
   const result=await sendRequest14('woningscan',request,startedAt)
   if(!f.isConnected)return
   track14('woningscan_request_saved',{page_type:'woningscan'})
   f.innerHTML=saved14('Uw aanvraag voor een Woningscan is geregistreerd.',result)+'<div class="reviewBook13">'+review()+'</div>'+link('woningscan','Terug naar de woning '+rise,'under12')+(result12?link('quickscan','Mijn resultaat','under12'):'')
   area12.scrollTop=0;$('.success12').focus({preventScroll:true})
  }catch(error){
   if(f.isConnected){status.textContent=failText14(error);btn.disabled=false;btn.innerHTML=idle}
  }
 }
}
/* Quickscan. One model with a separate, local selection state. */
function surfaceMaps13(atlas){
 const c=atlas.getContext('2d',{willReadFrequently:true})
 let seed=454
 function rand(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
 for(let k=0;k<8;k++){
  const ox=900+260*(k%4),oy=1490+260*Math.floor(k/4)
  c.save();c.translate(ox,oy)
  c.fillStyle=['#b9ad9a','#926442','#756b62','#52616a','#d2ba92','#b28b5d','#bab5aa','#e1b572'][k];c.fillRect(0,0,260,260)
  const pixels=c.getImageData(ox,oy,260,260),d=pixels.data
  for(let y=0;y<260;y++)for(let x=0;x<260;x++){
   const j=4*(y*260+x)
   const v=(rand()-.5)*(k===7?68:k===0?36:20)+7*Math.sin((x+y)/48)+6*Math.cos((y-x)/30)+(k===1||k===5?9*Math.sin(x*1.72+Math.sin(y/38)):0)
   for(let p=0;p<3;p++)d[j+p]+=v
  }
  c.putImageData(pixels,ox,oy)
  if([1,3,5].includes(k)){
   const size=k===3?64:k===5?32:16
   for(let i=2;i<258;i+=size){
    c.fillStyle='rgba(15,9,5,'+(k===1?.54:.29)+')';c.fillRect(i,0,1.9,260)
    c.fillStyle='#ffefd337';c.fillRect(i+2,0,1,260)
    c.fillStyle='rgba(31,20,7,'+(rand()*.16)+')';c.fillRect(i+3,0,size-3,260)
   }
  }
  if(k===2||k===4){
   let h=k===2?32:11.64,l=k===2?64:38
   for(let y=2;y<257;y+=h)for(let i=-1;i<=7;i++){
    let x=i*l+2+(Math.floor((y+1)/h)%2)*l*.5
    c.fillStyle='rgba(0,0,0,'+(.085+rand()*.11)+')';c.fillRect(x,y,l,h)
    c.strokeStyle=k===2?'#2b2c2d99':'#f5e9d26a';c.lineWidth=k===2?1.6:1.2;c.strokeRect(x,y,l-1,h-1)
   }
  }
  if(k===6){
   c.fillStyle='#181b2044'
   for(let k=0;k<100;k++){c.beginPath();c.arc(rand()*260,rand()*260,rand()*1.7,0,2*Math.PI);c.fill()}
  }
  c.restore()
 }
}
function tileMap13(api,k){return api.square(904+(k%4)*260,1494+260*Math.floor(k/4),252,252)}
function shell13(api,o,p,m){
 let uv=tileMap13(api,o.skin-1)
 if(p.length===5){const [a,b,c,d]=uv;uv=[a,b,[b[0],b[1]-113],[(b[0]+a[0])/2,c[1]],[a[0],b[1]-113]]}
 if(p.length===3){const [a,b,c]=uv;uv=[a,b,[(b[0]+a[0])/2,c[1]]]}
 api.poly(p,uv,[m,m*.99,m*.97])
}
function flat13(api,o,x,y,z,w,d){
 const {box,shade,plane,poly}=api
 box(x,y,z,w,d,.19,'#303a3e');box(x,y,z+.089,w-.1,d-.1,.073,o.green?'#638051':'#576063')
 for(const t of [-1,1]){
  box(x+t*(w-.083)/2,y,z+.167,.102,d,.24,'#30363b')
  box(x,y+t*(d-.085)/2,z+.167,w,.113,.24,'#30373b')
  box(x+t*(w-.075)/2,y,z+.31,.117,d,.036,'#878588')
  box(x,y+t*(d-.075)/2,z+.31,w,.12,.036,'#888380')
 }
 if(w>5){box(x,y+.67,z+.199,1.87,1.19,.176,'#dad3bf');box(x,y+.67,z+.3,1.74,1.075,.055,'#41575d')
  for(let j=0;j<3;j++)box(x+(j-1)*.86,y+.67,z+.331,.055,1.1,.048,'#9b9686')
 }
}
function loft13(api,o){
 const {box,face,poly,glow,mark,plane}=api
 mark('zolder')
 const c=o.inks.zolder||'#bd8454'
 mark('')
 const x=1.7,y=-3.6,z=4.47
 box(x,.02,z,5.62,7.2,.13,'#c7ad88')
 box(x,y,z,5.62,.08,.115,c)
 poly([[-.95,-.65,z],[4.35,-.65,z],[1.7,-.65,8.35]],[[904,1746],[1155,1746],[1030,1495]],[.95,.89,.82])
 for(let i=0;i<5;i++){
  const yy=y+i*.735
  for(const s of [-1,1])face([[x+s*2.83,yy,z],[x+s*2.69,yy,z],[x,yy,8.27],[x,yy,8.48]],i?'#92644c':'#d6a874')
  box(x,yy,6.99,1.97,.115,.129,'#a67b60')
 }
 if(o.storage)for(let i=0;i<6;i++)box(.22+.625*i,-1.207,z+.354,.57,.45,.56,i%2?'#a56f48':'#ae8764')
 if(o.furnished){
  box(x,-2.208,z+.327,2.4,1.55,.402,'#795739');box(x,-2.208,z+.625,2.43,1.58,.27,'#ede7d7');box(x,-2.11,z+.792,2.455,1.2,.14,'#5d7c83')
  box(x,-1.75,z+.897,1.96,.471,.205,'#fef5de')
 }
 if(o.roofInsulation||o.focus==='isolatie'){
  for(const s of [-1,1])face([[x+s*2.76,y-.04,z],[x+s*2.57,y-.04,z],[x,y-.04,8.14],[x,y-.04,8.423]],o.inks.isolatie||'#e4b770')
 }
 if(o.loftFloor)box(x,y-.05,z+.053,5.4,.035,.118,o.inks.isolatie||'#ffba65')
 glow(plane(x,-2.9,z+.125,4.2,3.8),.64)
 mark('')
}
function tower13(api,o){
 const {box,face,poly,plane,mark,overlay,pic,shade,glow,plant}=api
 const rail='#44505a',slab='#b8aa96'
 box(0,0,4.06,9.5,6.48,8.12,'#756957')
 for(let j=0;j<3;j++){
  const floor=.08+j*2.7
  mark('gevel')
  for(const k of [-1,1]){
   const y=k*3.266
   for(let i=0;i<4;i++){
    const x=(i-1.5)*2.39
    shell13(api,{skin:o.skin||5},[[x-1.2,y,floor],[x+1.2,y,floor],[x+1.2,y,floor+2.7],[x-1.2,y,floor+2.7]],j===1?.99:.67)
    mark('ramen')
    const door=i===1&&!j&&k<0
    const h=door?2.23:1.96
    box(x,y+.068*k,floor+1.235,1.712,.137,h+.135,rail)
    const v=y+.147*k
    poly([[x-.786,v,floor+1.22-h/2],[x+.786,v,floor+1.22-h/2],[x+.786,v,floor+1.22+h/2],[x-.786,v,floor+1.22+h/2]],door?pic(284,460,66,125):pic(389,314,93,85),j===1?[1.24,1.26,1.23]:[.67,.75,.86])
    for(const s of [-1,1])box(x+s*.837,v,floor+1.24,.083,.061,h+.109,o.frame)
    mark('gevel')
   }
   for(let i=0;i<3;i++){
    const xx=k*4.761,yy=(i-1)*2.18
    shell13(api,{skin:o.skin||5},[[xx,yy-1.1,floor],[xx,yy+1.1,floor],[xx,yy+1.1,floor+2.7],[xx,yy-1.1,floor+2.7]],j===1?.8:.52)
    if(i===1)continue
    box(xx+.058*k,yy,floor+1.41,.096,1.236,1.51,rail)
    poly([[xx+.119*k,yy-.549,floor+.71],[xx+.119*k,yy+.549,floor+.71],[xx+.119*k,yy+.549,floor+2.12],[xx+.119*k,yy-.549,floor+2.12]],pic(111,358,53,60),j===1?[1.22,1.19,1.08]:[.65,.73,.77])
   }
   if(j)for(const x of [-2.397,2.397]){
    const v=y+k*1.304
    box(x,y+.64*k,floor,4.64,1.46,.125,j===1?'#e6c19a':slab)
    box(x,v,floor+.95,4.62,.055,.06,rail)
    for(const s of [-1,1])box(x+2.294*s,y+.65*k,floor+.95,.048,1.32,.06,rail)
    for(let i=0;i<25;i++)box(x-2.27+i*.189,v,floor+.50,.022,.025,.948,rail)
    const xx=x+1.65*(x<0?-1:1)
    box(xx,y+.72*k,floor+.26,.74,.49,.42,'#815c45');plant(xx,y+.72*k,floor+.43,.4,.73,1)
   }
   if(j===1&&o.focus==='woning')box(0,y+k*1.333,floor-.011,9.45,.071,.091,'#ffb367')
  }
  box(0,0,floor,9.63,6.61,.14,j===1?'#d8b284':slab)
 }
 mark('dak');flat13(api,o,0,0,8.204,9.83,6.83);mark('')
}
function cellar13(api,o){
 const {box,mark,shade,face,glow,plane,cylinder}=api
 const lit=o.inks.kelder||o.inks.vloer||'#f69b54', slab='#908b80',sep='#31424b',concrete='#a99884'
 const h=o.basement==='kruip'?1.32:2.55
 box(0,0,-.071,10.16,7.33,.183,'#b1aa9c')
 box(0,0,-.181,10.19,7.343,.064,o.floorIso?lit:'#80786a')
 if(o.basement==='geen'||!o.basement||o.basement==='onbekend'){
  box(0,0,-.352,10.12,7.32,.27,'#6b5843');return
 }
 box(0,0,-h,10.24,7.34,.265,slab)
 box(0,3.43,-h/2,10.12,.43,h,'#8e7962')
 box(0,-1.86,-h/2,9.88,.18,h-.12,'#645f59')
 for(const sign of [-1,1])box(sign*4.95,0,-h/2,.27,7.21,h,concrete)
 box(.116,.08,-h/2,.23,7,h,sep)
 box(0,-3.674,-h,10.19,.035,.063,lit)
 for(const x of [-4.94,.11,4.93])box(x,-3.63,-h*.5,.135,.04,h-.25,lit)
 for(let i=0;i<2;i++){
  const x=i===0?-2.4:2.4,crawl=o.basement==='kruip'||(o.basement==='beide'&&i===1)
  if(crawl&&h>2)box(x,-.1,-.5*(h+1.196),4.63,7.052,h-1.194,'#766251')
  box(x,-2.87,-.21,.71,.18,.065,'#fff6b8')
  glow([[x-1.91,-2,-1.97],[x+1.91,-2,-1.97],[x+1.91,-2,.21],[x-1.91,-2,.21]],1)
  if(!crawl){
    for(let j=0;j<4;j++)box(x-.85,-2.67,-h+.24+j*.46,1.64,.63,.055,slab)
    for(let j of [-1,1])box(x-.85+j*.77,-2.712,-h+1.02,.051,.069,1.83,'#4e4c49')
    for(let j=0;j<3;j++)box(x-.68,-2.764,-h+.524+j*.46,.74,.48,.394,j%2?'#96775e':'#c49370')
    cylinder(x+.895,-2.788,-h+.96,.385,1.62,'#999793',18)
    cylinder(x+.895,-2.788,-h+1.74,.345,.072,'#434744',18)
  }
  for(const s of [-1,1])box(x,-2.37+s*.154,-.404,4.451,.124,.091,s>0?'#874929':'#536a76')
 }
}
function shed13(api,o,item){
 const {box,poly,plant,pic,shade,mark,plane,overlay}=api
 const {x,y,id}=item,tall=/stal|schuur|atelier|loods/.test(id),car=/garage|carport/.test(id),open=id==='carport'
 const w=3.1,h=tall?2.87:car?2.26:2.04,d=car?3:2.36
 const frame='#2b343a',roof='#4f5354'
 const wood=/Hout|hout/.test(item.material),steel=/olfplaten/.test(item.material)
 const brick=!wood&&!steel&&(car||/etselwerk/.test(item.material))
 const finish=brick?pic(280,349,87,83):tileMap13(api,steel?3:1)
 shade(x,y,.021,5.45,5.23,.92);box(x,y,.058,3.28,d+.31,.116,'#92887a')
 if(!open){
  box(x,y,h/2,w,d,h,car?'#a58a72':'#866443')
  for(const k of [-1,1]){
   const v=y+k*(d/2+.011),u=x+k*(w/2+.01)
   poly([[x-w/2,v,.053],[x+w/2,v,.053],[x+w/2,v,h],[x-w/2,v,h]],finish,[.965,.934,.851])
   poly([[u,y-d/2,.053],[u,y+d/2,.053],[u,y+d/2,h],[u,y-d/2,h]],finish,[.7,.71,.682])
  }
  const front=y-d/2-.075
  box(x,front,h/2,car?2.59:1.64,.141,h-.14,frame)
  if(car)for(let i=0;i<12;i++)box(x,front-.08,.224+i*.159,2.436,.043,.144,'#4d5152')
  else {
   for(const k of [-1,1]){
    box(x+k*.37,front-.08,h*.51,.69,.041,h-.22,'#815936')
    box(x+k*.37,front-.107,h*.73,.579,.041,.488,'#f0ab67')
   }
   box(x+.144,front-.139,h*.412,.061,.071,.25,'#ddd9c3')
  }
 }
 for(const s of [-1,1])for(const t of [-1,1])box(x+s*1.51,y+t*(d/2-.044),h/2,.145,.16,h,frame)
 box(x,y,h,3.41,d+.37,.185,roof)
 const light=o.inks.bijgebouw
 for(const k of [-1,1]){
  box(x,y+k*(d/2+.18),h+.043,3.419,.08,.131,light?'#ffad5c':frame)
  box(x+1.695*k,y,h+.043,.055,d+.33,.12,light?'#ffad5c':frame)
 }
 if(id==='duiventil'){
  for(let i=0;i<4;i++){const xx=x-.958+i*.64;box(xx,y-d/2-.186,h*.78,.41,.098,.53,'#26282b');box(xx,y-d/2-.28,h*.68,.526,.32,.052,'#9b7958')}
 }
 if(!car){
  for(const k of [-1,1])poly([[x+1.71*k,y-d/2-.20,h+.112],[x+1.71*k,y+d/2+.2,h+.112],[x,y+d/2+.2,h+.79],[x,y-d/2-.2,h+.79]],pic(136,267,123,74),[1.3,1.26,1.37])
  for(const k of [-1,1])api.face([[x-1.71,y+k*(d/2+.18),h+.08],[x+1.71,y+k*(d/2+.18),h+.08],[x,y+k*(d/2+.18),h+.78]],'#795439')
 }
 plant(x-1.245,y-d/2-.294,.122,.355,.78)
 if(light)for(const k of [-1,1])box(x+k*1.624,y-d/2-.169,h*.49,.071,.071,h*.99,'#ffaf61')
}
function context13(api,o){
 const {box,face,plane,overlay,tint,cylinder}=api
 if(o.cellar)cellar13(api,o)
 if(o.shed){
  overlay(plane(-2.2,0,-.027,18.5,13),api.square(1152,602,846,856),[1.23,1.41,1.24],1)
  shed13(api,o,o.shed)
 }
 function outline(cx,cy,w,d,z,c){
  for(const k of [-1,1]){
   box(cx+k*w/2,cy,z,.068,d,.055,c)
   box(cx,cy+k*d/2,z,w,.068,.055,c)
  }
  overlay(plane(cx,cy,z-.015,w,d),null,tint(c),.13)
 }
 if(o.inks.perceel)outline(0,0,11.81,14.4,.11,o.inks.perceel)
 if(o.inks.woning){
  outline(0,0,10.63,8.29,.194,o.inks.woning)
  const c=o.inks.woning
  for(const k of [-1,1])for(const j of [-1,1]){
   const x=o.apartment?k*4.82:k*5.06,y=o.apartment?j*3.34:j<0&&k<0?-2.86:j*3.65
   const h=o.apartment?8.21:k<0?4.44:o.flat?5.67:3.58
   box(x,y,h/2,.055,.055,h,c)
  }
 }
 if(o.inks.goot)for(const k of [-1,1]){
  const y=k*(o.apartment?3.5:3.72)
  cylinder(o.apartment?4.7:5.07,y,o.apartment?4.12:o.flat?2.89:1.75,.084,o.apartment?8.21:o.flat?5.8:3.56,o.inks.goot)
 }
 if(o.drain){
  const c=o.inks.afvoer||'#d99762',z=-.63
  box(2.84,-4.47,z,.167,2.52,.164,c);box(2.84,-3.23,z+.34,.162,.188,.84,c)
  box(.1,-5.75,z,5.64,.166,.165,c)
  for(let i=0;i<6;i++)box(2.81-i,-5.75,z,.17,.23,.22,'#674b31')
  if(o.rain){box(5.07,-4.92,-.235,.17,2.54,.173,'#83bdce');box(5.07,-3.71,0,.178,.178,.64,'#83bdce');box(1.28,-6.18,-.226,7.72,.175,.176,'#83bdce')}
 }
}
function interiorLights13(api,o){
 const {box,plane,overlay,tint,glow}=api
 const zone=(id,x,y,w,d,z=.145)=>{
  if(!o.inks[id])return
  const c=o.inks[id]
  overlay(plane(x,y,z,w,d),null,tint(c),.32)
  for(const k of [-1,1]){
   box(x+w/2*k,y,z,.063,d,.041,c)
   box(x,y+d/2*k,z,w,.062,.041,c)
  }
 }
 zone('vloer',0,.39,9.87,6.21,.161)
 zone('vloer',1.68,-3.14,6.43,.694,.161)
 zone('badkamer',3.19,-1.79,3.21,3.10,.17)
 if(o.inks.badkamer){
  zone('badkamer',3.07,-2.61,1.75,.816,.707)
  zone('badkamer',3.53,-.51,1.93,.62,1.012)
  zone('badkamer',1.98,-.754,.89,1.09,.237)
 }
 if(o.inks.plafond&&o.focus==='plafond'){
  const c=o.inks.plafond
  const p=[[-5,-2.8,2.1],[-1.60,-2.8,2.1],[-1.6,-3.6,2.1],[5,-3.6,2.1],[5,3.6,2.1],[-5,3.6,2.1]]
  for(let i=0;i<p.length;i++){
   const [x,y,z]=p[i],[xx,yy]=p[(i+1)%p.length]
   box((x+xx)/2,(y+yy)/2,z,Math.abs(xx-x)||.052,Math.abs(yy-y)||.052,.083,c)
  }
  overlay(plane(0,.40,2.09,10,6.4),null,tint(c),.13)
  overlay(plane(1.7,-3.20,2.09,6.6,.8),null,tint(c),.13)
 }
 zone('leef',-3.18,-1.14,3.62,2.73,.178)
 zone('keuken',-2.67,1.98,4.35,2.84,.169)
 zone('keuken',-2.69,3.035,4.15,.728,1.076)
 zone('keuken',-2.407,1.093,2.603,1.027,1.086)
 zone('trap',.82,.24,1.05,1.91,1.378)
 const c=o.inks.constructie||o.inks.binnenmuur
 if(c){
  box(1.48,.145,1.37,.19,3,.064,c)
  box(3.14,-.14,1.37,3.25,.18,.064,c)
  box(-.77,-1.92,1.37,.182,2.88,.064,c)
 }
 if(o.inks.elektriciteit){
  const c=o.inks.elektriciteit
  box(-.585,-1.99,1.353,.25,.995,.071,c)
  for(const k of [-1,1])box(-.551,-1.99+k*.472,.944,.176,.065,.832,c)
  glow(plane(-.44,-1.96,1.388,1.74,2.18),.64)
 }
 if(o.inks.sanitair){
  zone('sanitair',3.53,-.51,1.93,.62,.986)
  zone('sanitair',-2.42,3.04,.945,.574,1.082)
  zone('sanitair',3,-2.68,1.72,.721,.664)
 }
 if(o.inks.buurmuur)box(4.898,0,1.38,.205,7.1,.063,o.inks.buurmuur)
 if(o.inks.verwarming){
  const c=o.inks.verwarming
  if(o.heated)for(let i=0;i<10;i++)box(-2.39,-2.49+i*.513,.17,4.06,.051,.035,c)
  else {
   box(-4.632,1.799,.577,.17,1.22,.714,'#b7b2aa')
   for(let j=0;j<12;j++)box(-4.54,1.224+.105*j,.602,.16,.081,.765,c)
   box(-4.53,1.79,.991,.216,1.262,.055,c)
   glow(plane(-4.21,1.74,1.03,2,2.4),.65)
  }
 }
 if(o.inks.ventilatie){
  const c=o.inks.ventilatie
  for(let j=0;j<6;j++)box(3.85+.149*j,-.145,1.41,.091,.168,.093,c)
  glow(plane(4.24,-.145,1.5,2.4,1.85),.5)
 }
}
function sectionDetail13(api,o){
 const {box,plane,poly,overlay,shade,tint,pic}=api
 const mat=['#baae9b','#765339','#74685c','#454f53','#ae977c','#976c45','#a9a69c','#d49b50']
 const frame=o.frame,c=o.inks.isolatie||'#ffc17b'
 function slab(x,y,z,w,d,h,k){
  box(x,y,z,w,d,h,mat[k]||'#914d39')
  const map=k===8?pic(280,349,87,83):tileMap13(api,k)
  for(let s of [-1,1]){
   const yy=y+s*(d/2+.009),xx=x+s*(w/2+.009)
   poly([[x-w/2,yy,z-h/2],[x+w/2,yy,z-h/2],[x+w/2,yy,z+h/2],[x-w/2,yy,z+h/2]],map,[1,.984,.959])
   poly([[xx,y-d/2,z-h/2],[xx,y+d/2,z-h/2],[xx,y+d/2,z+h/2],[xx,y-d/2,z+h/2]],map,[.76,.75,.73])
  }
  poly(plane(x,y,z+h/2+.006,w,d),map,[1.09,1.09,1.1])
 }
 shade(0,0,-.52,16,14,.94)
 if(o.section==='glas'){
  for(let s of [-1,1]){
   box(3.2*s,0,3.05,.57,1.4,6.18,frame)
   box(0,0,3.05+s*2.85,6.4,1.43,.539,frame)
   box(2.944*s,-.732,3.05,.067,.072,5.502,'#98a398')
   box(0,-.73,3.05+s*2.603,5.94,.075,.08,'#98a398')
  }
  poly([[-2.89,.52,.496],[2.89,.52,.496],[2.89,.52,5.594],[-2.89,.52,5.594]],pic(389,314,93,85),[.77,.91,.93])
  for(let i=0;i<o.panes;i++){
   const y=-.904-i*1.35
   overlay([[-2.81,y,.547],[2.81,y,.547],[2.81,y,5.54],[-2.81,y,5.54]],null,tint('#8ac3df'),.23)
   for(let k of [-1,1]){
    box(k*2.81,y,3.04,.05,.07,5.05,'#c7e4eb')
    box(0,y,3.04+k*2.512,5.69,.06,.05,k===-1?c:'#c7e4eb')
   }
   overlay([[-2.77,y-.03,.65],[-2.28,y-.03,.65],[.87,y-.03,5.482],[.36,y-.03,5.482]],null,tint('#ffffff'),.125)
  }
 }else if(o.section==='muur'){
  const sheets=[[o.skin?o.skin-1:8,.54],[6,1.12],[0,.21]]
  if(!o.bareWall)sheets.splice(o.wallIns==='binnen'?2:1,0,[7,.76])
  for(let i=0;i<sheets.length;i++){
   const y=(i-(sheets.length-1)/2)*1.95,[k,d]=sheets[i]
   slab(0,y,3,5.41,d,6,k)
   if(k===7){
    for(const s of [-1,1])box(2.714*s,y,3,.041,d,6,c)
    if(o.wallIns==='skelet')for(let j=0;j<4;j++)box(-2.64+j*1.76,y,3,.129,d+.07,6,'#a76937')
   }
   shade(0,y,0,6.85,2.5,.75)
  }
 }else{
  const layers=[[o.wood?5:6,1.1],[6,.39],[5,.14]]
  if(!o.bareFloor)layers.splice(1,0,[7,.545])
  let z=0
  for(const [k,h] of layers){
   if(k===5&&h>1)for(let j=0;j<6;j++)slab(-3.2+1.28*j,0,z+h/2,.38,5.67,h,k)
   else slab(0,0,z+h/2,6.99,5.67,h,k)
   if(k===7)box(0,-2.881,z+h,.015+6.99,.062,.077,c)
   if(o.heated&&k===6&&h<1)for(let i=0;i<9;i++)box(0,-2.44+i*.61,z+h+.11,6.71,.094,.093,'#f5a360')
   z+=h+.81
  }
 }
}
function profileModel13(qid,parts,selectedId,spotId=''){
 const a=Q12.a||{},e=Q12.extra||{},arr=x=>Array.isArray(x)?x:x?[x]:[],has=(v,...keys)=>arr(v).some(k=>keys.includes(k))
 // De bouwvorm bepaalt de vragen. Toon één losstaande illustratie zonder
 // aangeplakte buurpanden. Een appartement heeft zijn eigen vaste gebouw.
 const apt=a.Q02==='appartement'
 const flat=e.roof==='plat'||apt, mixed=e.roof==='combi'&&!apt
 const old=a.Q03==='voor1962',modern=has(a.Q03,'2001-2020','vanaf2021')
 const ink='#ffa557',natural={hout:'#935932',pvc:'#eee8d7',alu:'#444c53',staal:'#1e2326',mix:'#898d85'}
 const o={qid,apartment:apt,flat,mixed,style:old?1:0,basement:a.K01,cellar:false,
  frame:natural[e.frame]||(old?'#e4d7b6':modern?'#242c30':'#191f25'),
  skin:({crepi:1,hout:2,steen:3,platen:4,mix:5,baksteen:0})[e.facade]??0,
  brick:old?[1.08,.87,.8]:a.Q03==='1962-1978'?[1.22,1.035,.85]:modern?[1.02,1.13,1.16]:[1,1,1],
  roofTone:old?[2.19,1.25,1.03]:a.Q03==='1962-1978'?[1.75,1.18,1.05]:modern?[.91,1.02,1.13]:[1.11,1.17,1.26],
  storage:e.loft==='berging',furnished:e.loft==='wonen',loftFloor:has(e.insulation,'vloer','beide'),roofInsulation:has(e.insulation,'dak','beide'),floorIso:has(a.VL02,'ja','gedeeltelijk'),
  unit:!apt&&a.Q02!=='gesloten'&&has(a.H01,'warmtepomp','luchtlucht'),heated:has(a.H03,'vloerverwarming')||a.VL03==='aanwezig',
  panes:has(a.G01,'driedubbel','hr-drie')?3:a.G01==='enkel'?1:2,wallIns:arr(a.MI02)[0],bareWall:a.MI01==='nee',bareFloor:a.VL02==='nee',wood:a.VL01==='hout',
  mode:0,angle:-16,label:'Illustratieve woning',focus:'',inks:{},points:[],shed:null
 }
 const heatSpot=o.unit?'unit':'verwarming'
 const water=arr(apt?a.Q25A:a.Q25)
 const spot=v=>({plafond:'plafond',kelder:'kelder',gemkelder:'kelder',buitenmuur:'gevel',ramen:'ramen',buurmuur:'buurmuur',binnenmuur:'binnenmuur',badkamer:'badkamer',zolder:'zolder'})[v]
 const wet=water.map(spot).filter(Boolean).filter(k=>!(k==='zolder'&&flat||k==='kelder'&&!apt&&!has(a.K01,'kelder','beide')))
 const map={
  O01:'vloer',O02:'vloer',K01:'kelder',B01:'bijgebouw',FL01:'perceel',FL02:'woning',
  Q08:'dak',Q09:'ramen',Q11:'gevel',QG08:'gevel',Q10:'elektriciteit',
  Q14:'dak',Q15:'dak',Q16:flat?'dak':'zolder',Q17:'dak',Q19:'goot',roof:'dak',Z01:'zolder',loft:'zolder',
  DI01:flat?'dak':'zolder',insulation:flat?'dak':'zolder',facade:'gevel',Q18:'gevel',MI01:'muur',MI02:'muur',MI03:'muur',
  G01:'glas',frame:'ramen',Q20:'ramen',Q21:'glas',Q22:'ramen',VL01:'vloerdetail',VL02:'vloerdetail',
  BM01:'buurmuur',Q23:'ramen',Q28:'kelder',KV01:'kelder',SI01:'constructie',SC01:'constructie',Q32:'vloer',Q33:'ramen',
  Q40:'elektriciteit',Q40B:'elektriciteit',Q41:'elektriciteit',V01:'ventilatie',Q39:'ventilatie',
  SL01:'sanitair',CL01:'sanitair',RI01:'afvoer',RW01:'afvoer',Q45:'sanitair',AK01:'keuken',AB01:'badkamer',AB02:'badkamer',VL03:'vloerdetail',Q50:'dak'
 }
 const labels={plafond:'Plafond in doorsnede',vloer:'Vloeroppervlakte',bijgebouw:'Bijgebouwen',perceel:'P-score · Perceel',woning:'G-score · Gebouw',dak:'Dak',ramen:'Ramen en deuren',gevel:'Gevel',
  goot:'Regenafvoer',elektriciteit:'Verdeelbord',zolder:'Zolder in doorsnede',muur:'Voorbeeld van een muuropbouw',glas:'Voorbeeld van de beglazing',vloerdetail:'Voorbeeld van een vloeropbouw',constructie:'Binnenwanden',
  verwarming:'Verwarming',unit:'Buitenunit',ventilatie:'Ventilatie',sanitair:'Sanitair',afvoer:'Afvoer in doorsnede',keuken:'Keuken',badkamer:'Badkamer',leef:'Leefruimte',binnenmuur:'Binnenmuur',buurmuur:'Gemeenschappelijke muur',trap:'Trap'}
 const set=(k,color=ink)=>{
  if(k==='unit')k='verwarming'
  if(k)o.inks[k]=color
 }
 let k=map[qid]||'',accent=[]
 // Alleen het besproken bijgebouw staat tijdelijk naast de woning. Alle
 // aangevinkte types en hun eigen gegevens blijven in de vragenlijst.
 if(/^B\d\d$/.test(qid)){
  const ids=arr(a.B03).filter(id=>id&&id!=='onbekend')
  const id=ids.includes(spotId)?spotId:qid==='B03'?ids.at(-1):ids[0]
  if(!apt&&a.B01==='ja'&&id){
   k='bijgebouw'
   o.shed={x:-7.68,y:-1.55,id,material:e.notes?.['B03_'+id]?.Materiaal||arr(a.B05)[0]}
  }else k=''
 }
 if(qid==='K01'&&(!a.K01||a.K01==='onbekend'))k=''
 if(/^H0|^Q4[234]/.test(qid)&&a.H01!=='geen'&&!has(a.H01,'geen'))k=heatSpot
 if(['Q24','Q25','Q25A','Q26','Q27','Q29','M01','Q12'].includes(qid)){
  k=(spotId?spot(spotId):wet.at(-1))||'';accent=spotId?[k]:wet
  if(!k&&['Q24','Q25','Q25A'].includes(qid))o.mode=1
 }
 if(['Q30','Q31'].includes(qid)){
  if(has(e.Q30||a.Q30,'verzakking'))k='vloer'
  else if(has(e.Q30||a.Q30,'haar','groot')&&has(a.SC01,'binnen','beide'))k='constructie'
  else o.mode=1
 }
 if(qid==='Q38'){
  const places={leef:'leef',badkamer:'badkamer',dak:'dak',gelijkvloers:'vloer',slaap:o.furnished?'zolder':''}
  k=places[arr(a.Q38).at(-1)]||''
 }
 if(['Q04','Q04A','Q13','Q13A','Q46','Q46A','A06','asbestos','AS02'].includes(qid)){
  const vals=arr(qid==='asbestos'||qid==='AS02'?e.asbestos:a[qid])
  const choices={ramen:'ramen',beglazing:'ramen',gevel:'gevel',dak:'dak',zoldervloer:'zolder',zolder:'zolder',binnenmuren:'binnenmuur',elektriciteit:'elektriciteit',sanitair:'sanitair',verwarming:heatSpot,ventilatie:'ventilatie',keuken:'keuken',badkamer:'badkamer',vloer:'vloer',vloeren:'vloer',kelder:'kelder',trap:'trap',bijgebouw:'bijgebouw',vocht:wet[0]}
  accent=vals.map(v=>choices[v]).filter(Boolean);k=accent.at(-1)||''
 }
 if(parts){
  const anchors={
   dak:[0,...(apt?[.33,1.4,8.35]:flat?[1.81,-.99,5.97]:mixed?[3.5,-1.47,6.12]:[-3.42,-1.47,5.37]),flat?null:mixed?49:0],
   ramen:[0,...(apt?[1.2,-3.45,4.14]:[2.9,-3.74,1.58]),0],
   gevel:[0,...(apt?[0,-3.40,6.56]:[.02,-3.625,4.35]),0],elektriciteit:[1,-.38,-2,.94],
   verwarming:o.unit?[0,-5.76,1.49,.77,-90]:[1,-4.55,1.79,.991],
   ventilatie:[1,4.23,-.145,1.42],sanitair:[1,3.47,-.59,1.12],constructie:[1,1.48,1.08,1.41],
   isolatie:[2,0,-.96,3.36],plafond:[1,1.44,-3.6,2.10],kelder:[0,-2.36,-3.58,-1.16,0],badkamer:[1,3,-2.68,.7],binnenmuur:[1,-.77,-.93,1.35],buurmuur:[1,4.89,-1.33,1.35],zolder:[0,1.7,-3.16,5.61,0]
  }
  k=selectedId||''
  if(k==='vocht')k=wet[0]||''
  if(k==='verwarming')k=heatSpot
  if(k==='isolatie')k='muur'
  if(k==='historiek')k=''
  for(const [i,p] of parts.entries()){
   const key=p.id==='vocht'?wet[0]:p.id,pt=anchors[key]
   if(!pt)continue
   const color=colors12[p.status]||'#bbc9d4',active=selectedId===p.id
   if(active||pt[0]===1||!selectedId&&['dak','gevel','ramen'].includes(key))set(key,color)
   if(['kelder','zolder','plafond'].includes(key)&&k!==key)continue
   o.points.push({i,id:p.id,pt,color,active,label:p.title+(p.statusLabel?' · '+p.statusLabel:'')})
  }
 }else{
  accent.forEach(v=>set(v))
  set(k)
 }
 o.focus=k
 if(k==='kelder'){
  o.cellar=true;o.angle=-6
  if(apt)o.basement='kelder'
  o.label=({kelder:'Kelder',kruip:'Kruipkelder',beide:'Kelder en kruipkelder',geen:'Vloer op volle grond'})[o.basement]||'Onderbouw'
 }else if(k==='afvoer'){o.angle=-16;o.drain=true;o.rain=qid==='RW01'}
 else if(k==='zolder'&&!flat&&a.Z01!=='nee'){
  o.loft=true;o.angle=-5
  if(['DI01','insulation'].includes(qid))o.inks.isolatie=ink
 }else if(k==='glas'||k==='muur'||k==='vloerdetail'){
  o.section=k;o.mode=2;o.angle=k==='glas'?41:k==='muur'?48:-26
  if(k==='vloerdetail'&&has(o.basement,'kruip','kelder','beide'))o.cellar=true
 }else if(['vloer','plafond','constructie','elektriciteit','sanitair','ventilatie','verwarming','keuken','badkamer','leef','buurmuur','binnenmuur','trap'].includes(k)){
  o.mode=1;o.angle=({elektriciteit:31,badkamer:16,sanitair:16,verwarming:13})[k]||-17
 }else if(k==='dak')o.angle=mixed?32:-28
 else if(k==='bijgebouw')o.angle=-20
 else if(k==='perceel')o.angle=-14
 else if(k==='unit')o.angle=-71
 else if(k==='ramen'||k==='gevel')o.angle=-9
 else if(k==='goot')o.angle=32
 if(labels[k])o.label=labels[k]
 if(k==='vloer'&&!['O01','O02'].includes(qid))o.label='Vloer'
 if(!o.loft&&k==='zolder')o.label='Dak'
 if(k==='vloerdetail'&&o.cellar)o.label+=' · Bekijk ook de onderbouw via Buiten'
 if(o.shed)o.label=({garage:'Garage',tuinhuis:'Tuinhuis',duiventil:'Duiventil',andere:'Ander bijgebouw'})[o.shed.id]||'Bijgebouw'
 if(parts)o.label=parts.find(p=>p.id===selectedId)?.title||'Bouwdelen van de voorbeeldwoning'
 return o
}
function framing13(o,mode,angle){
 const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
 let cx=0,cy=0,w=14.55,z=o.apartment?3.92:o.flat?2.9:3.74,tilt=o.apartment||o.flat?18:12.5
 if(mode===1){w=15.48;z=.735;tilt=54;cx=cy=0}
 else if(mode===2){
  cx=cy=0;z=2.93;w=11.9;tilt=17
  if(o.section==='glas'){cy=-1;w=11.82}
  if(o.section==='vloerdetail'){tilt=26;w=13.32;z=2.1}
 }else if(o.cellar){
  z-=o.basement==='kruip'?.58:o.basement==='geen'?.27:1.027
  w=Math.max(w,16.56);tilt=5.1
 }else if(o.drain){tilt=13;z-=.9;w=Math.max(w,16.85)}
 else if(o.focus==='perceel'||o.focus==='woning'){
  tilt=30;w=20.3;z=2.76
 }else if(o.shed){
  cx=-2.2;w=19.3;tilt=21;z=2.82
 }
 if(!mode&&o.focus==='dak'&&(o.flat||o.apartment)){tilt=29;w=Math.max(16.2,w)}
 const h=w*684/816,C=Math.cos(tilt*Math.PI/180),S=Math.sin(tilt*Math.PI/180)
 return [u/w,v/w,0,-(u*cx+v*cy)/w,-v*S/h,u*S/h,C/h,(-z*C+v*S*cx-u*S*cy)/h,v*C,-u*C,S,0]
}
let currentModel13=null
function model13(qid='',parts=null,selectedId=null){
 currentModel13?.(qid,parts,selectedId)
}
function shape13(mode,o) {
 let solid=[],blend=[],cut=[],layer=solid,seed=23598
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {sin,cos,PI:pi}=Math
 const white=[2024,2014],scale=1122/680
 const uv=(x,y)=>[x*scale,y*scale]
 const square=(x,y,w,h)=>[[x,y+h],[x+w,y+h],[x+w,y],[x,y]]
 const pic=(x,y,w,h)=>square(x*scale,y*scale,w*scale,h*scale)
 function tint(color,b=1){
  const v=parseInt(color.slice(1),16)
  return [v>>16,(v>>8)&255,v&255].map(t=>t*b/255)
 }
 let marker='', tone=1
 function poly(p,tex,col=[1,1,1],alpha=1){
  if(tone!==1)col=col.map(v=>v*tone)
  if(marker&&o.inks[marker]){
    const c=tint(o.inks[marker])
    col=col.map((v,k)=>v*(.76+c[k]*.95))
  }
  const put=i=>layer.push(...p[i],...(tex?tex[i]:white),...col,alpha)
  for(let i=2;i<p.length;i++){put(0);put(i-1);put(i)}
 }
 const face=(p,col)=>poly(p,null,tint(col))
 function box(x,y,z,w,d,h,col){
  let X=x+w/2,Y=y+d/2,Z=z+h/2;x-=w/2;y-=d/2;z-=h/2
  const p=[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]]
  const side=(a,b,c,f,l)=>poly([p[a],p[b],p[c],p[f]],null,tint(col,l))
  side(4,5,6,7,1);side(0,1,5,4,.9);side(1,2,6,5,.81);side(2,3,7,6,.86);side(3,0,4,7,.77);side(0,1,2,3,.54)
 }
 function cylinder(x,y,z,r,h,col,n=12){
  let top=[],a=z-h/2,b=z+h/2
  for(let i=0;i<=n;i++){
   let t=i*pi*2/n,u=x+cos(t)*r,v=y+sin(t)*r
   top.push([u,v,b])
   if(i){let [xx,yy]=top[i-1];poly([[xx,yy,a],[u,v,a],[u,v,b],[xx,yy,b]],null,tint(col,.71+.2*cos(t+1.6)))}
  }
  top.pop();face(top,col)
 }
 function plane(x,y,z,w,d){
  return [[x-w/2,y-d/2,z],[x+w/2,y-d/2,z],[x+w/2,y+d/2,z],[x-w/2,y+d/2,z]]
 }
 function overlay(p,tex,col,alpha){let parent=layer;layer=blend;poly(p,tex,col,alpha);layer=parent}
 function shade(x,y,z,w,d,opacity){overlay(plane(x,y,z+.004,w,d),square(1155,3,250,250),[1,1,1],opacity)}
 const glow=(q,a=1)=>overlay(q,square(1428,6,244,244),[1,.51,.15],a)
 function plant(x,y,z,r,h,kind=Math.floor(rand()*2)){
  shade(x,y,z+.012,r*3.2,r*2.9,.86)
  const angle=rand()*.9
  layer=cut
  for(let j=0;j<3;j++){
   let t=j*pi/3+angle,dx=cos(t)*r*1.14,dy=sin(t)*r*1.14
   const l=(mode?1.23:.82)+rand()*.22
   poly([[x-dx,y-dy,z],[x+dx,y+dy,z],[x+dx,y+dy,z+h],[x-dx,y-dy,z+h]],square(1152+290*kind,274,256,256),[l,l,l])
  }
  layer=solid
 }
 function ground(){
  // Het vlak loopt zacht uit in de achtergrond
  overlay(plane(0,0,-.013,15.04,15.04),square(1152,602,846,856),mode?[1.65,1.73,1.51]:[.8,.89,.83],1)
  shade(0,0,-.006,16,14,.85)
  poly([[-2.06,-6.36,.0],[.96,-6.36,.0],[.82,-3.50,.0],[-1.53,-3.50,.0]],square(18,1508,861,394),[.79,.766,.74])
  for(let k=0;k<4;k++)box(-.1,-3.92-.66*k,.042-.011*k,1.52,.605,.057,mode?'#aba18d':'#746c64')
  for(let i=0;i<17;i++)box(.28,3.66+.118*i,.039,8.14,.111,.073,i%3?'#685345':'#705844')
  for(let i=0;i<11;i++)plant(-5.09+i*.28,-3.44+rand()*.32,0,.26+rand()*.13,.48+rand()*.24)
  for(let i=0;i<14;i++)plant(1.63+i*.27,-3.92-rand()*.23,0,.34+rand()*.18,.49+rand()*.29)
  for(const s of [-1,1]){
   for(let i=0;i<10;i++)if(!(s<0&&i>=4&&i<=8))plant(s*(5.32+rand()*.22),-3.42+i*.73,0,.25+rand()*.28,.43+rand()*.39,i%3?0:2)
   for(let i=0;i<5;i++)plant(s*(4.79+rand()*.21),3.23+i*.35,0,.38+rand()*.18,.55+rand()*.43)
  }
  for(const [x,y] of [[-1.6,-4.41],[1.24,-4.55],[3.16,-4.81],[3.55,-4.52],[4.67,-4.7],[-4.82,-3.84],[-3.09,-3.93],[-3.5,4.7],[4.2,5.1]])plant(x,y,0,.41,.69+rand()*.55,2)
  for(const [x,y] of [[-1.16,-4.6],[1.27,-5.24],[-4.99,-4.1],[4.8,-4.88],[3.46,5.35],[-3.22,5.7]]){
   cylinder(x,y,.23,.038,.46,'#282521',6);cylinder(x,y,.47,.035,.038,'#fff9bf',6)
   glow(plane(x,y,.117,2.52,2.52),.49)
   for(const a of [0,1.57]){
    const i=.56*cos(a),j=.56*sin(a)
    glow([[x-i,y-j,-.09],[x+i,y+j,-.09],[x+i,y+j,1.03],[x-i,y-j,1.03]],.93)
   }
  }
 }
 const api={poly,box,cylinder,plant,face,plane,glow,pic,square,overlay,shade,tint,mark:k=>marker=k,darken:k=>tone=k}
 function exterior(){
  ground()
  if(o.apartment){tower13(api,o);return}
  const trim='#222129',black='#12131a',edge='#383336',metal='#45434a'
  // Twee snijdende zadeldaken, eigen volume en diepte per gevel
  const left=-1.60,right=5,mid=1.70,bottom=3.76,ridge=8.51,front=-3.6,rear=3.6
  const slope=(ridge-bottom)/3.3
  const frontX=x=>left+(x-235)/354*6.6,frontZ=y=>(593-y)/54.15
  const frontRect=(x,y)=>[frontX(x),front,frontZ(y)]
  marker='gevel'
  if(o.flat||o.loft){
   // Een rechte gevel krijgt uitsluitend metselwerk of de gekozen bekleding.
   // De foto van de puntgevel bevat ook dakpannen en lucht buiten de driehoek.
   const wall=[1.09,1.065,1.08]
   brickPanel(left,front,0,6.6,o.flat?5.68:bottom,[1,0],wall)
   if(o.loft){
    const inset=(4.48-bottom)/slope
    const cap=[[left,front,bottom],[right,front,bottom],[right-inset,front,4.48],[left+inset,front,4.48]]
    if(o.skin)shell13(api,o,cap,.97)
    else poly(cap,pic(282,360,87,38),wall.map((v,i)=>v*o.brick[i]))
    glass([2.22,front,2.99],1.6,1.225,[387,314,97,87],[1,0])
   }
  }else{
   const verts=[[235,593],[589,593],[589,390],[412,132],[235,390]]
   const shape=verts.map(v=>frontRect(...v))
   if(o.skin)shell13(api,o,shape,1)
   else poly(shape,verts.map(v=>uv(...v)),[1.09,1.065,1.08].map((v,i)=>v*o.brick[i]))
  }
  // De terugliggende gevel blijft vrij van de dakrand van het hoofdgebouw.
  const wing=-2.8
  brickPanel(-5,wing,0,3.4,4.48,[1,0],[1.13,1.10,1.12])
  // De dagkanten, staalprofielen en dorpels liggen vóór het metselwerk
  function glass(pt,w,h,tex,dir,depth=.075){
   const [x,y,z]=pt,[u,v]=dir,nx=v,ny=-u, frame=o.frame
   let prior=marker;marker='ramen'
   function point(r,k,a){return [x+r*u+nx*k,y+r*v+ny*k,z+a]}
   function component(r,k,a,W,D,H,col){box(...point(r,k,a),u?W:D,u?D:W,H,col)}
   component(0,depth*.49,h/2,w+.078,depth,h+.085,frame)
   poly([point(-w/2,depth+.003,0),point(w/2,depth+.003,0),point(w/2,depth+.003,h),point(-w/2,depth+.003,h)],pic(...tex),[1.1,1.08,1.055])
   component(0,depth,-.058,w+.19,.219,.069,'#8e8279')
   component(0,depth,h+.036,w+.117,.14,.038,'#432d26')
   for(const sign of [-1,1])component(w*.495*sign,depth+.012,h*.5,.034,.057,h+.064,black)
   const frameCol=o.inks.ramen||frame
   for(const t of [-1,1]){
    component(t*(w-.036)/2,depth+.037,h/2,.055,.061,h+.018,frameCol)
    component(0,depth+.037,t>0?h:.012,w,.061,.055,frameCol)
   }
   if(o.style===1&&w>1.3){component(0,depth+.042,h*.46,w,.045,.042,frame);for(let t of [-1,1])component(w*.25*t,depth+.046,h*.5,.034,.039,h,frame)}
   marker=prior
  }
  // Contactschaduw aan de dagkanten.
  function eave(x,y,z,X,Y,Z,H){
   const qq=[[x,y,z-H],[X,Y,Z-H],[X,Y,Z],[x,y,z]]
   overlay(qq,square(1265,125,30,123),[1,1,1],.54)
  }
  eave(-5,wing-.013,4.47,-1.6,wing-.013,4.47,.43)
  eave(-5,3.611,4.47,-1.6,3.611,4.47,.48)
  eave(5.013,-3.6,o.flat?5.67:3.76,5.013,3.6,o.flat?5.67:3.76,.70)
  if(!o.flat&&!o.loft)for(const y of [-3.612,3.612])for(const s of [-1,1])eave(mid,y,ridge,mid+s*3.3,y,bottom,.58)
  const mainWindows=[[409,455,133,104],[282,459,68,127]]
  if(!o.loft)mainWindows.push([386,312,99,90])
  if(!o.flat&&!o.loft)mainWindows.push([404,211,24,53])
  mainWindows.forEach(([x,y,w,h])=>glass([frontX(x+w/2),front,frontZ(y+h)],w/53.64,h/54.15,[x,y,w,h],[1,0]))
  glass([-3.32,wing,.52],2.45,1.74,[85,467,135,94],[1,0])
  glass([-3.42,wing,2.90],1.41,1.20,[387,314,97,87],[1,0])
  box(-.07,-3.73,.049,1.56,.489,.109,'#958b7e')
  function brickPanel(x,y,z,w,h,side,col){
   const xyz=(a,b)=>[x+side[0]*a,y+side[1]*a,z+b]
   if(o.skin&&z<5){shell13(api,o,[xyz(0,0),xyz(w,0),xyz(w,h),xyz(0,h)],col[0]*.89);return}
   col=col.map((v,i)=>v*o.brick[i])
   const nx=Math.ceil(w/1.76),ny=Math.ceil(h/1.82)
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const X=w*i/nx,Y=h*j/ny,X2=w*(i+1)/nx,Y2=h*(j+1)/ny
    const tex=pic(280+(i*3+j*5)%9,349+(i*2+j*3)%6,87,83)
    poly([xyz(X,Y),xyz(X2,Y),xyz(X2,Y2),xyz(X,Y2)],tex,col)
   }
  }
  const sideA=[.91,.91,.98],sideB=[.78,.79,.84]
  brickPanel(5,-3.6,0,7.2,3.76,[0,1],sideA)
  brickPanel(-1.6,-3.6,0,.8,3.76,[0,1],sideB)
  brickPanel(-5,-2.8,0,6.4,4.48,[0,1],sideB)
  brickPanel(-5,3.6,0,3.4,4.48,[1,0],sideB)
  brickPanel(-1.6,3.6,0,6.6,3.76,[1,0],sideA)
  for(const y of [2.16,-1.63])glass([5,y,.48],1.61,2.09,[387,314,97,87],[0,1])
  glass([-5,-1.56,.89],1.31,1.53,[111,359,51,59],[0,-1])
  glass([-5,1.92,2.82],.95,1.17,[403,211,25,53],[0,-1])
  glass([-5,-1.37,2.91],.84,1.04,[112,359,51,59],[0,-1])
  if(o.flat){
   brickPanel(5,-3.6,3.76,7.2,1.92,[0,1],sideA)
   brickPanel(left,-3.6,3.76,7.2,1.92,[0,1],sideB)
   brickPanel(left,rear,3.76,6.6,1.92,[1,0],sideB)
   glass([5,1.8,3.72],1.61,1.33,[387,314,97,87],[0,1])
   glass([5,-1.7,3.72],1.61,1.33,[387,314,97,87],[0,1])
  }else if(o.skin)shell13(api,o,[[left,rear,bottom-.012],[right,rear,bottom-.012],[mid,rear,ridge]],.81)
  else poly([[left,rear,bottom-.012],[right,rear,bottom-.012],[mid,rear,ridge]], [uv(235,390),uv(589,390),uv(412,132)],sideA)
  glass([1.98,rear,.305],3.72,2.34,[409,455,132,104],[-1,0])
  glass([-3.37,rear,.33],2.42,2.16,[87,470,129,84],[-1,0])
  glass([-3.33,rear,3.04],1.35,1.18,[112,359,51,59],[-1,0])
  glass([frontX(435.5),rear,frontZ(402)],99/53.64,90/54.15,[386,312,99,90],[-1,0])
  if(!o.flat)glass([frontX(416),rear,frontZ(264)],24/53.64,53/54.15,[404,211,24,53],[-1,0])
  // Pannendak, windveren, nok en het kilvlak van de zijvleugel
  if(o.loft)loft13(api,o)
  marker='dak'
  const roofCol=o.roofTone
  const line=(x,y,z,X,Y,Z,w,col)=>{
   const p=[x,y,z],q=[X,Y,Z],len=Math.hypot(X-x,Y-y),dx=(Y-y)*w/2/len,dy=(x-X)*w/2/len
   const strip=(a,b)=>[ [x+dx*a,y+dy*a,z+b],[X+dx*a,Y+dy*a,Z+b] ]
   let [a,b]=strip(1,0),[c,d]=strip(-1,0),[e,f]=strip(1,-w),[g,h]=strip(-1,-w)
   face([a,b,d,c],col);face([a,b,f,e],trim);face([c,d,h,g],trim);face([e,f,h,g],black)
  }
  const bY=.4,hY=6.49,wingSlope=(hY-4.48)/3.20
  for(const s of [-1,1]){
   if(!o.flat){
   const f=(dist,y)=>[mid+dist*s,y,ridge-dist*slope+.027]
   for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    const a=j*1.156,b=a+1.156,u=-3.78+k*2.52,v=u+2.52
    poly([f(b,u),f(b,v),f(a,v),f(a,u)],pic(136,267,123,74),roofCol)
   }
   for(let j=1;j<=18;j++)line(...f(j*.190,-3.78),...f(j*.19,3.78),.019,'#3b3b40')
   for(const y of [-3.775,3.775]){
    line(...f(0,y),...f(3.49,y),.122,metal)
    line(...f(.015,y),...f(3.49,y),.038,'#6f6259')
   }
   box(mid+s*3.49,0,3.52,.139,7.65,.147,trim)
   box(mid+s*3.5,0,3.599,.157,7.66,.018,metal)
   for(const y of [-3.51,3.46])cylinder(mid+s*3.366,y,1.806,.058,3.61,trim)
   }
   if(!o.flat&&!o.mixed){
   // Beide dakvlakken stoppen op de gemeenschappelijke snijlijn. Zo kan
   // er geen stuk van de zijvleugel door de zolderdoorsnede steken.
   const wingPt=(x,t)=>{
    const z=hY-t*wingSlope
    const seam=mid-(ridge+.027-z)/slope
    return [Math.min(x,seam),bY+s*t*(s>0?.954:1),z]
   }
   for(let j=0;j<2;j++)for(let k=0;k<3;k++){
    const a=j*1.7,b=a+1.7,u=-5.18+k*1.8,v=k<2?u+1.8:mid
    poly([wingPt(u,b),wingPt(v,b),wingPt(v,a),wingPt(u,a)],pic(136,267,123,74),roofCol)
   }
   line(...wingPt(-5.18,0),...wingPt(-5.18,3.4),.115,metal)
   line(...wingPt(-5.18,3.4),...wingPt(-1.32,3.4),.119,trim)
   const gable=[[-5,bY,4.46],[-5,bY+s*3.22,4.46],[-5,bY,hY]]
   if(o.skin)shell13(api,o,gable,.76)
   else poly(gable,[uv(282,430),uv(367,430),uv(282,349)],sideB)
   cylinder(-4.9,bY+3.26*s,2.15,.049,4.3,trim)
  }
  }
  if(o.flat)flat13(api,o,mid,0,5.67,6.78,7.43)
  else box(mid,0,ridge+.041,.14,7.64,.13,metal)
  if(o.flat||o.mixed){
   flat13(api,o,-3.31,.4,4.49,3.57,6.63)
   if(o.mixed)for(const y of [wing,rear])poly([[-1.61,y,4.45],[-1.14,y,4.45],[-1.61,y,3.7]],[uv(268,348),uv(296,348),uv(268,389)],sideB)
  }else{
  const end=mid-(ridge+.027-hY)/slope
  box((end-5.2)/2,bY,hY+.004,end+5.2,.165,.135,metal)
  // Metselwerk achter beide dakschilden, zoals zichtbaar langs de kopgevel.
  for(const y of [wing,rear]){
   poly([[-1.61,y,4.45],[-1.14,y,4.45],[-1.61,y,3.70]], [uv(268,348),uv(296,348),uv(268,389)],sideB)
  }
  const cx=-4.05,cy=.97
  for(const s of [-1,1]){
   brickPanel(cx-.28,cy+.28*s,5.72,.56,1.29,[1,0],sideA)
   brickPanel(cx+.28*s,cy-.28,5.72,.56,1.29,[0,1],sideB)
  }
  box(cx,cy,7.03,.674,.674,.086,trim);box(cx,cy,7.1,.55,.55,.07,metal)
  for(const x of [cx-.161,cx+.144])cylinder(x,cy,7.199,.091,.224,black,12)
  }
  marker='goot'
  if(o.flat)for(const y of [-3.68,3.68])cylinder(4.91,y,2.84,.063,5.68,trim)
  marker=''
  if(o.inks.goot)cylinder(-4.93,-2.86,2.24,.086,4.48,o.inks.goot)
  for(const [x,y,s] of [[frontX(270),-3.66,-1],[4.37,3.67,1],[-.56,3.67,1],[-4.79,-2.86,-1]]){
   box(x,y,1.935,.134,.15,.289,trim)
   for(const dz of [-1,1]){
    cylinder(x,y,1.935+.15*dz,.065,.028,'#ffd895',8)
    const v=y+.083*s
    glow([[x-.55,v,1.935+.18*dz],[x+.55,v,1.935+.18*dz],[x+.55,v,1.935+1.28*dz],[x-.55,v,1.935+1.28*dz]],.56)
   }
  }
  // Achterterras
  for(let j=0;j<6;j++)box(.55,4.38+j*.128,.826,2.71,.122,.093,j%2?'#805944':'#997358')
  cylinder(.54,4.72,.993,.144,.24,'#716052')
  plant(.54,4.72,1.09,.255,.352,1)
  for(const x of [-.32,1.42]){
    cylinder(x,4.67,.976,.065,.185,'#dca460',10)
    cylinder(x,4.67,1.09,.029,.064,'#fff78f',8)
    glow([[x-.4,4.69,.67],[x+.4,4.69,.67],[x+.4,4.69,1.47],[x-.4,4.69,1.47]],.81)
  }
  for(const s of [-1,1]){
   for(const t of [-1,1])box(.55+s*1.12,4.7+t*.284,.448,.068,.071,.73,black)
   for(const x of [-.32,.53,1.38]){
    box(x,4.7+s*.626,.51,.56,.513,.061,'#745440')
    for(let j=0;j<5;j++)box(x+(j-2)*.103,4.7+s*.865,.746,.086,.051,.52,'#785440')
    box(x,4.7+s*.865,1.028,.56,.063,.056,'#a37f64')
    box(x,4.7+s*.625,.564,.492,.423,.059,'#b8a188')
    for(const a of [-1,1])box(x+a*.216,4.7+s*.62,.308,.038,.38,.422,trim)
   }
  }
  shade(.54,4.7,.12,4.3,2.5,.75)
  // Buitenunit en rooster
  if(o.unit){
  marker='verwarming'
  box(-5.39,1.68,.74,.66,1.64,1.18,'#78787a')
  box(-5.39,1.68,1.35,.69,1.666,.05,'#85858a')
  for(let j=0;j<20;j++)box(-5.39,.853,.25+j*.049,.49,.024,.024,'#37363b')
  box(-5.74,2.273,1.09,.035,.224,.11,'#3c434b')
  box(-5.39,1.68,.13,.52,1.26,.18,'#2d3237')
  function fan(r,x,col){
   for(let j=0;j<24;j++){
    let p=t=>[x,1.48+cos(t)*r,.74+sin(t)*r]
    face([[x,1.48,.74],p(pi*j/12),p(pi*(j+1)/12)],col)
   }
  }
  fan(.5,-5.73,trim);fan(.446,-5.736,black);fan(.115,-5.743,metal)
  for(let j=-9;j<=9;j++)box(-5.749,1.48,.74+j*.05,.01,2*Math.sqrt(.472*.472-(j*.05)**2),.012,'#65686c')
  shade(-5.37,1.72,.004,1.62,2.85,.78)
  }
  marker='ventilatie'
  box(5.04,.26,2.56,.111,.56,.43,black)
  for(let j=0;j<6;j++)box(5.106,.26,2.39+j*.063,.072,.59,.033,metal)
  marker=''
 }
 if(mode===1){
  interior11({box,face,cylinder,shade,ground,plant})
  interiorLights13(api,o)
 }else if(mode===2)sectionDetail13(api,o)
 else{
  exterior()
  context13(api,o)
 }
 return [solid,cut,blend].map(rows=>new Float32Array(rows))
}

function engine13(model,atlas,geometry){

 const gl=model.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 if(!gl)return cpu11(model,atlas,geometry)
 function shader(kind,src){
  const sh=gl.createShader(kind)
  gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  return sh
 }
 const vs=shader(gl.VERTEX_SHADER,`
  attribute vec3 p;
  attribute vec2 uv;
  attribute vec4 col;
  uniform vec4 mx,my,mz;
  varying vec2 tex;
  varying vec4 rgb;
  void main(){
   vec4 q=vec4(p,1.);
   gl_Position=vec4(2.*dot(mx,q),2.*dot(my,q),-.05*dot(mz,q),1.);
   tex=uv/2048.;
   rgb=col;
  }`)
 const fs=shader(gl.FRAGMENT_SHADER,`
  precision highp float;
  varying vec2 tex;
  varying vec4 rgb;
  uniform sampler2D skin;
  uniform float cut;
  void main(){
   vec4 v=texture2D(skin,tex)*rgb;
   if(cut>.5){
    if(v.a<.32)discard;
    v.a=1.;
   }
   gl_FragColor=v;
  }`)
 const pr=gl.createProgram()
 gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr)
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
 gl.useProgram(pr)
 let texture=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,texture)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.generateMipmap(gl.TEXTURE_2D)
 const buffers=geometry.map(set=>set.map(v=>{
  const b=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,b)
  gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW)
  return [b,v.length/9]
 }))
 const [x,y,z,cut]=['mx','my','mz','cut'].map(k=>gl.getUniformLocation(pr,k))
 const [p,uv,c]=['p','uv','col'].map(k=>gl.getAttribLocation(pr,k))
 for(const key of [p,uv,c])gl.enableVertexAttribArray(key)
 gl.enable(gl.DEPTH_TEST)
 gl.depthFunc(gl.LEQUAL)
 gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 gl.clearColor(0,0,0,0)
 return {
 update(next){
  for(const [j,data] of next.entries()){
   const row=buffers[0][j]
   gl.bindBuffer(gl.ARRAY_BUFFER,row[0]);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);row[1]=data.length/9
  }
 },
 draw(mode,m){
  gl.viewport(0,0,model.width,model.height)
  gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform4fv(x,m.slice(0,4));gl.uniform4fv(y,m.slice(4,8));gl.uniform4fv(z,m.slice(8))
  gl.disable(gl.BLEND)
  buffers[mode].forEach(([b,n],i)=>{
   if(i===2){gl.enable(gl.BLEND);gl.depthMask(false)}
   gl.uniform1f(cut,i===1?1:0)
   gl.bindBuffer(gl.ARRAY_BUFFER,b)
   gl.vertexAttribPointer(p,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,36,12);gl.vertexAttribPointer(c,4,gl.FLOAT,false,36,20)
   gl.drawArrays(gl.TRIANGLES,0,n)
  })
 },
 release(){
  for(const [b] of buffers.flat())gl.deleteBuffer(b)
  gl.deleteTexture(texture);gl.deleteProgram(pr);gl.deleteShader(vs);gl.deleteShader(fs)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
// Dezelfde geometrie met een dieptebuffer voor browsers zonder WebGL.

function mountModel13(){
 const signal=life14.current.signal,root=house12,orbit=$('.orbit10',root),pins=$('.pins10',root),modes=$('.modes10',root),source=scanImage14()
 const subtitle=$('#subject12')
 let canvas=$('.house10',root),renderer=null,atlas=null,geo=[],states='',mode=0,angle=-16,target=-16,drag=null,raf=0,prev=0,options=profileModel13('',null,null),buttons=[]
 pins.replaceChildren()
 const diff=(a,b)=>((a-b)%360+540)%360-180
 const labels=['Buiten','Binnen','Detail']
 const paths=['M3 11 12 3l9 8M5 10v11h14V10m-9 11v-7h4v7','M3 3h18v18H3zM3 12h6m4 0h8M9 3v6m4 6v6','M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5']
 modes.insertAdjacentHTML('beforeend','<button type="button" aria-pressed="false" data-mode="2" hidden></button>')
 function project(m){
  const shown=[],w=orbit.clientWidth,h=orbit.clientHeight
  for(const [b,p] of buttons){
   const [view,x,y,z,normal]=p.pt
   const xx=.5+m[0]*x+m[1]*y+m[3],yy=.5-m[4]*x-m[5]*y-m[6]*z-m[7]
   if(mode!==view||normal!=null&&Math.abs(diff(angle,normal))>72||shown.some(([u,v])=>Math.hypot((u-xx)*w,(v-yy)*h)<(w<420?34:45))){b.hidden=true;continue}
   shown.push([xx,yy]);b.hidden=false
   b.style.transform='translate3d('+(xx*w)+'px,'+(yy*h)+'px,0) translate(-50%,-50%)'
  }
 }
 function paint(a,moving=false){
  angle=a
  const m=framing13(options,mode,a),deg=((Math.round(a)%360)+360)%360
  orbit.setAttribute('aria-valuenow',deg)
  orbit.setAttribute('aria-valuetext',deg+' graden')
  if(!renderer)return
  renderer.draw(0,m,moving);project(m)
 }
 function tick(t){
  const dt=Math.max(1,Math.min(50,t-prev));prev=t
  const ease=reduced.matches?1:1-Math.exp(-dt/(drag?27:61))
  const a=angle+(target-angle)*ease
  raf=0
  if(Math.abs(target-a)>.16){paint(a,true);raf=requestAnimationFrame(tick)}
  else paint(target,!!drag)
 }
 function turn(a,immediate=false){
  target=angle+diff(a,angle)
  if(immediate||reduced.matches||Math.abs(target-angle)<.2){
   cancelAnimationFrame(raf);raf=0;paint(target,!!drag)
  }else if(!raf){prev=performance.now()-15;raf=requestAnimationFrame(tick)}
 }
 function update(o,desiredMode,preferred){
  const changed=mode!==desiredMode
  options=o;mode=desiredMode
  const state=JSON.stringify({...o,qid:'',label:'',points:[],angle:0,mode})
  for(const b of modes.querySelectorAll('button')){
   const id=+b.dataset.mode
   b.hidden=id===2&&!o.section
   b.setAttribute('aria-pressed',String(id===mode))
  }
  const label=mode===o.mode?o.label:mode===1?'Binnen in de voorbeeldwoning':mode===0&&o.cellar?'Onderbouw in doorsnede':'Voorbeeldwoning'
  subtitle.textContent=label
  orbit.setAttribute('aria-label',label+' draaien')
  // Ook bij een trage eerste beeldlading de juiste kijkhoek bewaren.
  if(!renderer){angle=target=preferred;return}
  if(state!==states){
   states=state
   geo[0]=shape13(mode,o)
   renderer.update?.(geo[0])
  }
  turn(preferred,changed||Math.abs(diff(angle,preferred))>91)
  project(framing13(o,mode,angle))
 }
 function listen(qid,parts,id){
  const o=profileModel13(qid,parts,id)
  if(parts&&id==='isolatie'&&!options.points.length){
   o.mode=0;o.angle=-16;o.label='Isolatie en comfort · Kies Detail voor de muuropbouw'
  }
  const same=options.qid===qid&&o.focus===options.focus&&o.mode===options.mode&&o.angle===options.angle
  buttons=o.points.map(p=>{
   const b=pins.querySelector('[data-anchor="'+p.i+'"]')||document.createElement('button')
   if(!b.isConnected){
    b.hidden=true;b.type='button';b.className='point10';b.dataset.anchor=p.i
    b.setAttribute('aria-controls','parts12')
    b.innerHTML='<span>'+icon('M5 12h14M12 5v14')+'</span>'
    b.onclick=()=>selectPart12(p.i);pins.append(b)
   }
   b.title=p.label
   b.setAttribute('aria-label',p.label);b.setAttribute('aria-pressed',String(p.active))
   b.style.setProperty('--pin',p.color)
   return [b,p]
  }).sort((a,b)=>Number(b[1].active)-Number(a[1].active))
  for(let b of [...pins.children])if(!buttons.some(([n])=>n===b))b.remove()
  update(o,o.mode,same&&!id?target:o.angle)
 }
 currentModel13=listen
 function focusNote(ev){
  const fold=ev.target.closest('.fold13')
  if(!fold||!ev.target.closest('[data-note],summary'))return
  const note=fold.querySelector('[data-note]')?.dataset.note
  if(!note||!/^(B03|Q25|Q25A)_/.test(note)||!['Q25','Q25A','B04'].includes(Q12.current))return
  const key=note.split('_')[1]
  const o=profileModel13(Q12.current,null,null,key)
  if(o.shed?.id===options.shed?.id&&o.focus===options.focus&&ev.type!=='change')return
  update(o,o.mode,o.angle)
 }
 for(const type of ['focusin','click','change'])area12.addEventListener(type,focusNote,{signal})
 for(const b of modes.querySelectorAll('button')){
  const id=+b.dataset.mode
  b.title=labels[id];b.setAttribute('aria-label',labels[id])
  b.innerHTML='<span>'+labels[id]+'</span>'+icon(paths[id])
  b.onclick=()=>update(options,id,id===options.mode?options.angle:-16)
 }
 for(const b of root.querySelectorAll('[data-turn]'))b.onclick=()=>turn(target+Number(b.dataset.turn)*38)
 orbit.onkeydown=e=>{
  if(e.key==='Home'||e.key==='End'){e.preventDefault();turn(e.key==='Home'?0:180)}
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();turn(target+(['ArrowRight','ArrowUp'].includes(e.key)?18:-18))}
 }
 root.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!e.target.closest('.orbit10,.point10'))return
  cancelAnimationFrame(raf);raf=0;target=angle
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:angle,moved:false}
 },{signal})
 root.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved){
   if(Math.max(Math.abs(dx),Math.abs(dy))<4)return
   if(Math.abs(dy)>Math.abs(dx)){drag=null;return}
   drag.moved=true;root.setPointerCapture(e.pointerId);root.classList.add('moving')
  }
  turn(drag.a-dx*213/Math.max(1,orbit.offsetWidth))
 },{signal})
 function done(e){
  if(!drag||drag.id!==e.pointerId)return
  drag=null
  if(root.hasPointerCapture(e.pointerId))root.releasePointerCapture(e.pointerId)
  root.classList.remove('moving')
  turn(target)
 }
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,done,{signal})
 root.addEventListener('lostpointercapture',e=>{if(e.target===root)done(e)},{signal})
 const resize=new ResizeObserver(()=>project(framing13(options,mode,angle)))
 resize.observe(orbit)
 signal.addEventListener('abort',()=>{
  if(currentModel13===listen)currentModel13=null
  resize.disconnect();cancelAnimationFrame(raf);renderer?.release();renderer=null;atlas=null;geo.length=0
 },{once:true})
 function software(){
  if(signal.aborted)return
  const copy=canvas.cloneNode(false)
  canvas.replaceWith(copy);canvas=copy
  renderer=cpu11(canvas,atlas,geo);paint(angle)
 }
 function start(){
  if(signal.aborted)return
  atlas=makeSite11(source);surfaceMaps13(atlas)
  geo[0]=shape13(mode,options)
  states=JSON.stringify({...options,qid:'',label:'',points:[],angle:0,mode})
  try{
   renderer=engine13(canvas,atlas,geo)
   paint(angle)
   canvas.addEventListener('webglcontextlost',software,{signal,once:true})
  }catch{software()}
 }
 if(source.complete&&source.naturalWidth)start()
 else source.addEventListener('load',start,{signal,once:true})
}

/* Quickscan · shared view model for the live result, request and local report. */
const reportSessions13 = new WeakMap()

function outcomeLabel13(id){
 const a=Q12.a
 return a[id] ? bank12.label(id,a[id],a) : ''
}
function outcomeFirst13(text){
 return String(text||'').split(/(?<=[.!?])\s+/)[0]
}
function outcomeMotive13(){
 const motive=Q12.extra?.motive||({koper:'koop',eigenaar:'renovatie'})[Q12.a.Q01]||'inzicht'
 return ({
  koop:['Voor uw aankoop','Neem deze punten mee naar uw volgende bezoek en stel uw vragen aan de verkoper.'],
  renovatie:['Voor uw renovatie','Gebruik dit overzicht om de volgorde van uw werken te bespreken.'],
  probleem:['Uw gemelde problemen','Houd per probleem bij waar en wanneer u het opmerkt.'],
  energie:['Uw energieverbruik',Q12.a.Q34==='geen'?'Bekijk isolatie en technieken samen met de ruimtes waar u comfortproblemen opmerkt.':'Leg uw antwoorden over isolatie en technieken naast de gegevens in uw EPC.'],
  inzicht:['Uw woning in beeld','U ziet per bouwdeel wat u invulde en welke informatie nog ontbreekt.'],
  verkoop:['Voor uw verkoop','Bundel de gekende aandachtspunten en documenten voor kandidaat-kopers.']
 })[motive] || ['Uw woning in beeld','Bekijk uw antwoorden per bouwdeel.']
}
function outcomeParts13(r){
 const a=Q12.a
 return r.v240.parts.map(part=>{
  const p={...part}
  const signal=r.v23.highlights?.find(item=>item.icon===p.icon)
  if(p.id==='isolatie'&&a.Q34==='geenlabel')p.text=p.text.replace(/Nog te verduidelijken is het EPC-label\./g,'Uw oudere EPC vermeldt een kengetal en geen letterlabel.')
  // Show explicit findings, never infer a grade from age or an unanswered question.
  if(p.id==='elektriciteit' && a.Q40==='nietconform'){
   if(!p.status||['geen','beperkt'].includes(p.status))p.status='duidelijk'
   p.statusLabel='Niet conform volgens uw verslag'
  }else if(!p.status && signal && !['historiek','documenten'].includes(p.id)){
   p.status='duidelijk'
   p.statusLabel=signal.title
  }
  return p
 })
}
function outcomeState13(){
 let state=reportSessions13.get(profile13)
 if(!result12)return null
 if(!state||state.report!==result12){
  const parts=outcomeParts13(result12)
  // An unchanged scan can be revisited after comparing packages. A new
  // visitor or demo has a separate profile and never inherits these checks.
  const snapshot=JSON.stringify([Q12.a,Q12.extra])
  const same=state?.snapshot===snapshot
  if(!same)server14=null
  state={report:result12,parts,selected:'',snapshot,done:same?state.done:new Set(),opened:same&&state.opened}
  reportSessions13.set(profile13,state)
 }
 return state
}
function outcomeElectric13(){
 const a=Q12.a, note=a.Q40==='nietconform'&&a.Q40B&&a.Q40B!=='onbekend'?' · '+outcomeLabel13('Q40B'):''
 const inspection=({nietconform:'Niet conform',conform:'Conform',resultaatonbekend:'Resultaat onbekend',nee:'Geen recent verslag'})[a.Q40]||'Geen informatie'
 const own=({gedateerd:'Verouderde installatie. U merkt zelf geen problemen op.',geen:'U merkt zelf geen problemen op.',onbekend:'Onbekend'})[a.Q41]||outcomeLabel13('Q41')||'Geen informatie'
 return [['Keuringsverslag volgens uw antwoord',inspection+note],['Wat u zelf merkt',own]]
}
function outcomeRows13(entries){
 return '<dl class="facts13">'+nodes(entries,([k,v])=>'<div><dt>'+esc12(k)+'</dt><dd>'+esc12(v)+'</dd></div>')+'</dl>'
}
function outcomeText13(t){
 return t?'<p>'+esc12(t)+'</p>':''
}
function outcomeNote13(title,body,attrs=''){
 return '<details '+attrs+'><summary><span>'+esc12(title)+'</span></summary><div class="explain13">'+body+'</div></details>'
}
function outcomePart13(p){
 const main=p.id==='elektriciteit'?outcomeRows13(outcomeElectric13()):outcomeText13(p.text)
 return main+(p.next?'<p class="step13"><b>Volgende stap</b> '+esc12(p.next)+'</p>':'')
}
function outcomePartsList13(parts){
 return `<section class="block13" id="parts12">
 <h2>Uw ${result12.apartment?'appartement':'woning'} <em>per bouwdeel.</em></h2>
 <p class="help12">Kies een bouwdeel op de woning of in de lijst. Grijs betekent dat er geen afzonderlijke beoordeling is.</p>
 ${nodes(parts,(p,i)=>`<details data-part="${i}" style="--pin:${colors12[p.status]||'#a6b1ba'}"><summary><i aria-hidden="true"></i><span>${esc12(p.title)}<small>${esc12(p.statusLabel||'Geen afzonderlijke beoordeling')}</small></span></summary><div class="explain13">${outcomePart13(p)}</div></details>`)}
 </section>`
}
function outcomePriorities13(r,parts){
 const used=new Set()
 const entries=r.v240.plan.priorities.filter(t=>t.icon!=='shield').map(t=>{
  const index=parts.findIndex(p=>p.icon===t.icon),p=parts[index]
  const finding=r.v23.highlights?.find(x=>x.icon===t.icon)
  if(finding)used.add(finding.id)
  let reason=finding?.title||outcomeFirst13(p?.text)||t.title
  if(t.icon==='bolt'&&Q12.a.Q40==='nietconform')reason='Elektriciteit · '+outcomeElectric13()[0][1]
  else if(t.icon==='drop' && finding?.id==='AP-VOCHTPLEKKEN')reason=outcomeFirst13(p?.text).split(';')[0].replace(/^Er zijn vochtplekken/,'Vochtplekken')||reason
  return {reason,action:t.text,index}
 })
 const rest=(r.v23.highlights||[]).filter(f=>!used.has(f.id)&&!f.safety).map(f=>({reason:f.title,action:f.next||f.short,index:parts.findIndex(p=>p.icon===f.icon)}))
 const allItems=[...entries,...rest]
 const actions=nodes(allItems.slice(0,3),(t,i)=>`<li><span class="rank13" aria-hidden="true">0${i+1}</span><div>
 ${t.index>=0?`<button class="focusPart13" type="button" data-focus13="${t.index}"><span>${esc12(t.reason)}</span> ${rise}</button>`:`<b>${esc12(t.reason)}</b>`}
 ${outcomeText13(outcomeFirst13(t.action))}</div></li>`)
 // Keep the full action and every lower priority accessible.
 const more=allItems.length>3||allItems.some(x=>x.action!==outcomeFirst13(x.action))
 return actions?`<section class="priorities13" id="priorities13"><h2>Uw <em>${allItems.length===1?'prioriteit.':'prioriteiten.'}</em></h2>
 <ol>${actions}</ol>
 ${more?outcomeNote13(allItems.length===1?'Volledige toelichting':'Alle aandachtspunten ('+allItems.length+')',nodes(allItems,x=>'<div class="point13"><b>'+esc12(x.reason)+'</b>'+outcomeText13(x.action)+'</div>')):''}</section>`:''
}
function outcomeUnknown13(r){
 const incomplete=r.category.id==='onvoldoende'
 const details=(r.v240.research||[]).map(t=>t.split(';')[0])
 const missing=(r.unknown?.items||[]).map(x=>x.label).filter(t=>!details.some(d=>d.includes(t)||d.replace(' en afstelling','').includes(t)))
 const lines=[...new Set([...missing,...details].filter(t=>t&&!(Q12.a.Q34==='geenlabel'&&t.includes('EPC-label'))))]
 if(!lines.length&&!incomplete)return ''
 const list=items=>'<ul class="list13">'+nodes(items,x=>'<li>'+esc12(x)+'</li>')+'</ul>'
 if(incomplete)return `<div class="missing13"><b>Wat ontbreekt nog?</b>${lines.length?list(lines.slice(0,3)):outcomeText13(r.unknown?.text||r.category.text)}${lines.length>3?outcomeNote13('Ook nog te verduidelijken ('+(lines.length-3)+')',list(lines.slice(3))):''}<button type="button" class="under12" data-review13>Antwoorden aanvullen</button></div>`
 return outcomeNote13('Nog te verduidelijken',list(lines))
}
function outcomeSafety13(r){
 return nodes(r.safety||[],x=>'<aside class="notice13"><b>'+esc12(x.title)+'</b>'+outcomeText13(x.text)+'</aside>')
}
function outcomeTitle13(r){
 const headline=r.preview.headline
 if(r.category.id==='onvoldoende')return 'Nog geen <em>totaalbeeld.</em>'
 if(headline.includes('geen uitgesproken aandachtspunten'))return 'Geen uitgesproken <em>aandachtspunten.</em>'
 return esc12(headline).replace(/(extra aandacht\.)$/,'<em>$1</em>')
}
function outcomeScale13(r){
 const rank=['beperkt','enkele','verhoogd','prioritair'].indexOf(r.category.id)
 if(rank<0)return ''
 return `<div class="meter12" role="img" aria-label="Renovatiebarometer · ${esc12(r.category.label)}">${nodes(['Beperkt','Enkele','Verhoogd','Prioritair'],(t,i)=>`<span class="${rank===i?'is12':''}" style="--mc:${['#89debf','#ebcf8d','#ffa557','#ff766e'][i]}">${t}</span>`)}</div>`
}
function outcomeDocs13(r){
 // De documentstatus komt uit hetzelfde rapport als de pdf.
 return r.v233.documents
}
function outcomeChecklist13(state){
 const docs=outcomeDocs13(state.report)
 const status=d=>({beschikbaar:'Beschikbaar','niet-beschikbaar':'Nog op te vragen',verifieren:'Nog te verifiëren'})[d.status]||'Onbekend'
 const labels=['Nog op te vragen','Onbekend','Beschikbaar','Nog te verifiëren']
 return `<section id="docs13" class="block13"><h2>Uw <em>documentenmap.</em></h2>
 <p class="help12">Vink af wat u hebt nagekeken. De status komt uit uw antwoorden en blijft behouden.</p>
 <div class="docprogress13" aria-live="polite">${state.done.size} van ${docs.length} nagekeken</div>
 ${nodes(labels,(label,k)=>{
 const group=docs.filter(d=>status(d)===label)
 return group.length?`<div class="docgroup13"><h3><span class="docdot13 d${k}"></span>${label} · ${group.length}</h3>
 ${nodes(group,d=>`<div class="doc13"><input type="checkbox" data-doc13="${esc12(d.id)}" aria-label="${esc12(d.label)} nagekeken" ${state.done.has(d.id)?'checked':''}>${outcomeNote13(d.label,outcomeText13(d.note||d.contentLabel||'U gaf nog geen informatie over dit document.'))}</div>`)}</div>`:''
 })}
 </section>`
}
function outcomeShared13(r){
 if(!r.apartment)return ''
 const a=Q12.a, works=(Array.isArray(a.A06)?a.A06:[]).map(code=>{
  const note=Object.values(Q12.extra?.notes?.['A06_'+code]||{}).filter(Boolean).join(' · ')
  return [bank12.label('A06',code,a),note||outcomeLabel13('A07')||outcomeLabel13('A02')||'Onbekend']
 })
 if(!works.length&&a.A02)works.push(['Geplande werken',outcomeLabel13('A02')])
 for(const [id,title] of [['A03','Bijzondere bijdragen'],['A04','Reservefonds'],['A05','Beschikbare documenten']]){
  if(a[id])works.push([title,outcomeLabel13(id)])
 }
 return `<section class="block13"><h2>Gemeenschappelijke <em>delen.</em></h2>
 <p class="help12">De barometer gaat over uw appartement. De volgende punten gaan over het gebouw en de vereniging van mede-eigenaars (VME).</p>
 ${nodes(r.v240.commonSignals||[],outcomeText13)}
 ${works.length?outcomeNote13('Werken, kosten en documenten van de VME',outcomeRows13(works)):''}
 </section>`
}
function outcomeContext13(r,full){
 const a=Q12.a, hasAsbestos=[...(a.Q06||[]),...(Q12.extra?.docs||[])].includes('asbest')
 const notices=(r.notices||[]).filter(n=>!(n.id==='NOT-ASBEST-ATTEST'&&hasAsbestos))
 const topics=full?(r.v241?.topics||[]):[]
 const notes=nodes([...notices,...topics],t=>outcomeNote13(t.title,outcomeText13(t.text)+(t.source?.url?.startsWith('https://')?`<a class="source12" href="${esc12(t.source.url)}" target="_blank" rel="noopener">${esc12(t.source.label)} ↗</a>`:'')))
 const extra=!full?[]:r.v241?.extraAnswers
  ?r.v241.details.filter(d=>d.id.startsWith('X14_')&&!/^X14_(A06_|FL0)/.test(d.id)).map(d=>[d.label,d.value])
  :details13()
 if(full){
  const planned=a.Q46A?'Q46A':'Q46'
  if(a[planned])extra.push(['Uw geplande werken',outcomeLabel13(planned)])
  if(a.Q49)extra.push([a.Q01==='koper'?'Termijn voor uw beslissing':Q12.extra?.motive==='verkoop'?'Uw verkoopplannen':'Uw timing',outcomeLabel13('Q49')])
 }
 const scores={...(Q12.extra?.motive==='verkoop'?Q12.extra?.scores:{}),...a}
 const water=[['FL01','P-score · perceel'],['FL02','G-score · gebouw']].filter(([id])=>scores[id]&&scores[id]!==qs12.SKIP).map(([id,t])=>[t,scores[id]==='onbekend'?'Onbekend':bank12.label(id,scores[id],scores)])
 const future=full?nodes(r.v240.plan.future||[],g=>outcomeNote13(g.title,outcomeText13(g.why)+'<ul class="list13">'+nodes(g.items,t=>'<li>'+esc12(t)+'</li>')+'</ul>')):''
 const shared=outcomeShared13(r)
 const asbestos=a.B06==='ja'?outcomeNote13('Asbest gemeld in een bijgebouw',outcomeText13('U vermeldt asbesthoudende materialen in een bijgebouw. Dit staat los van uw antwoord over de woning zelf.')):''
 const related=(extra.length?outcomeNote13('Uw antwoorden per onderdeel',outcomeRows13(extra)): '')+(water.length?outcomeNote13('Overstromingsscores',outcomeRows13(water)):'')+asbestos+notes
 return shared+(related?'<section class="block13"><h2>Bij uw <em>antwoorden.</em></h2>'+related+'</section>':'')+(future?'<section class="block13"><h2>Uw <em>volgende stappen.</em></h2>'+future+'</section>':'')
}
function outcomeRecommended13(r){
 const rec=r.v23.recommendation
 const product=qs12.PHYSICAL_PRODUCTS.find(p=>p.id===rec?.productId)
 if(!rec?.productId)return '<section class="block13 choice13"><h2>Hoe <em>verder?</em></h2><p>Uw antwoorden geven op dit moment geen aanleiding voor een specifieke betalende Woningscan.</p></section>'
 if(!product||rec.availability!=='available')return '<section class="block13 choice13"><h2>Uw <em>renovatiebudget.</em></h2><p>De online budgetindicator is nog niet beschikbaar. U vindt uw geplande werken terug in uw gratis rapport.</p></section>'
 const secondary=qs12.PHYSICAL_PRODUCTS.find(p=>p.id===rec.secondary?.productId)
 const why=outcomeFirst13(rec.motivation)
 const price=x=>esc12(qs12.formatEuro(x.price))
 const detailLink=(p,style)=>link('pakket-'+p.id,esc12(p.name)+' bekijken '+rise,style)
 return `<section class="block13 choice13" id="choice13">
 ${label('Aanbevolen voor u · betalend')}
 <h2>${esc12(product.name)} <em>${price(product)}</em></h2>
 ${outcomeText13(Q12.extra?.motive==='verkoop'?why.replace('voordat u werken laat uitvoeren','bij de voorbereiding van uw verkoop'):why)}
 ${rec.benefits?.length?'<ul class="list13">'+nodes(rec.benefits,b=>'<li>'+esc12(b)+'</li>')+'</ul>':''}
 <div class="btns12">${detailLink(product,'primary12')}${link('pakketten','Vergelijk de pakketten','under12')}</div>
 ${secondary?`<div class="alternative13"><b>${esc12(secondary.name)} · ${price(secondary)}</b>${outcomeText13(rec.secondary.text)}${detailLink(secondary,'under12')}</div>`:''}
 ${rec.drone?outcomeNote13('Optionele drone-dakscreening · +'+price(rec.drone),outcomeText13(rec.drone.text)+outcomeText13(rec.drone.condition)):''}
 <small>${esc12(rec.limitation)} Een gratis offerte voor renovatiewerken vraagt u afzonderlijk aan.</small>
 </section>`
}
function outcomeScroll13(node){
 if(!node)return
 const panel=$('.qpanel')
 panel.classList.remove('dropped12');panel.style.removeProperty('--lift')
 area12.scrollTo({top:area12.scrollTop+node.getBoundingClientRect().top-area12.getBoundingClientRect().top-15,behavior:reduced.matches?'auto':'smooth'})
}
function selectPart12(i){
 if(!result12||!['result','report'].includes(stage12))return
 const state=outcomeState13()
 if(typeof i==='string'&&!/^\d+$/.test(i))i=state.parts.findIndex(p=>p.id===i)
 const p=state.parts[i],node=$('[data-part="'+i+'"]')
 if(!p||!node)return
 state.selected=p.id
 all('[data-part]',area12).forEach(n=>n.open=n===node)
 model13('',state.parts,p.id)
 outcomeScroll13(node)
}
function results12(){
 if(!result12||block12())return
 outcomeRender13(false,false)
}
function reportForm12(){
 if(!result12||block12())return
 if(testing14){server14=null;outcomeState13().opened=true;outcomeRender13(true,false);return}
 outcomeRender13(false,true)
}
function outcomeForm13(){
 return `<div class="rform13">
 ${label('Gratis rapport · Quickscan')}
 <h1>Uw rapport <em>aanvragen.</em></h1>
 <p class="help12">${esc12(result12.category.label)} · Uw aandachtspunten per bouwdeel en uw documentenlijst in één rapport.</p>
 <form class="form12" id="reportForm12">
 <label>Voornaam<input name="voornaam" autocomplete="given-name" required pattern=".*\\S.*" maxlength="80" value="${esc12(profile13.voornaam)}"></label>
 ${mode14.shortForm?'':`<label>Familienaam<input name="familienaam" autocomplete="family-name" required pattern=".*\\S.*" maxlength="80" value="${esc12(profile13.familienaam)}"></label>`}
 <label>Postcode van de woning<input name="postcode" inputmode="numeric" autocomplete="postal-code" required pattern="[1-9][0-9]{3}" maxlength="4" title="Vul een Belgische postcode van vier cijfers in" value="${esc12(profile13.postcode)}"></label>
 <label>E-mailadres<input type="email" name="mail" autocomplete="email" required maxlength="160" value="${esc12(profile13.mail)}"></label>
 ${policy12()}<p class="small14">Wij gebruiken uw gegevens om uw rapport op te maken, te bewaren en als PDF naar uw e-mailadres te sturen. Voor deze gratis dienst gelden de <a href="${U('voorwaarden')}#quickscan" target="_blank">Quickscan-voorwaarden</a>.</p><div class="status14" role="alert"></div>${primary12('Vraag mijn gratis rapport aan','sendReport14','type="submit"')}
 <button type="button" class="under12" id="return12">Terug naar mijn resultaat</button>
 </form></div>`
}
function outcomeBindForm13(){
 const form=$('#reportForm12')
 function keep(){
  for(const key of ['voornaam','familienaam','mail','postcode'])if(form.elements[key])profile13[key]=form.elements[key].value
 }
 form.oninput=keep
 track14('quickscan_lead_form_view')
 form.onsubmit=async e=>{
  e.preventDefault()
  if(block12()||!form.reportValidity())return
  keep()
  profile13.voornaam=profile13.voornaam.trim()
  const status=form.querySelector('.status14'),send=$('#sendReport14'),state=outcomeState13()
  if(send.disabled)return
  status.textContent=''
  // De testversie en omgevingen buiten dimac.be versturen niets; het resultaat blijft dan een lokale weergave.
  if(!mode14.submits||isIsolated()){server14=null;state.opened=true;outcomeRender13(true,false);return}
  const idle=send.innerHTML
  send.disabled=true;send.textContent='Uw rapport wordt opgemaakt…'
  track14('quickscan_lead_submit_attempt')
  try{
   const {submitQuickscan}=await import('../../lib/quickscanSubmit')
   const current=()=>form.isConnected&&!risk12().blocked&&outcomeState13()===state
   if(!current())return
   const outcome=await submitQuickscan({firstName:profile13.voornaam,...(mode14.shortForm?{}:{lastName:String(profile13.familienaam||'').trim()}),email:String(profile13.mail||'').trim(),municipality:String(profile13.postcode||'').trim(),
    answers:sending14,marketingConsent:false,startedAt:Q12.startedAt||Date.now(),questionVersion:mode14.questionVersion,website:String(form.elements.website?.value||'')},undefined,current)
   if(!current())return
   if(outcome.ok===false){
    if(outcome.reason==='safety'){if(block12())return;status.textContent='Uw rapportaanvraag werd gestopt na de veiligheidscontrole. Controleer uw antwoorden.';return}
    status.textContent=outcome.message;send.disabled=false;send.innerHTML=idle
    return
   }
   server14={report:outcome.report,deliveryStatus:outcome.deliveryStatus,same:outcome.report.category?.id===result12.category.id&&(outcome.report.v23?.recommendation?.productId||'')===(result12.v23?.recommendation?.productId||'')}
   if(mode14.id==='next'){result12=outcome.report;state.report=outcome.report;state.parts=outcomeParts13(result12)}
   track14('quickscan_lead_saved');track14('quickscan_report_generated');track14('quickscan_report_view')
   track14('quickscan_recommendation_shown',{item_id:outcome.report.v23?.recommendation?.productId??'none',reason_code:outcome.report.v23?.recommendation?.reasonCode})
   state.opened=true
   outcomeRender13(true,false)
  }catch(error){
   if(!form.isConnected)return
   status.textContent=failText14(error);send.disabled=false;send.innerHTML=idle
  }
 }
}
/** Wat er werkelijk met de aanvraag gebeurd is: opgeslagen en gemaild door de server, of alleen lokaal getoond. */
function outcomeDelivery14(){
 const name=esc12(profile13.voornaam||'')
 const pdf='<div class="btns12 pdf14"><button type="button" class="under12" data-pdf14="download">Download mijn PDF ↓</button><button type="button" class="under12" data-pdf14="open">PDF openen en afdrukken ↗</button></div><p class="small14" data-pdf-status14 role="status"></p>'
 if(server14)return `<p role="status">${name?name+', uw':'Uw'} rapport ${esc12(server14.report.meta.reportNumber)} is opgeslagen. ${esc12(deliveryText14(server14.deliveryStatus))}</p>${server14.same?'':'<p class="small14">De PDF bevat het rapport zoals het is opgeslagen; de weergave hieronder is een samenvatting van uw antwoorden.</p>'}${pdf}`
 if(testing14)return `<p role="status">Dit is een testresultaat met de nieuwe vragenlijst. Het is niet opgeslagen en niet per e-mail verzonden.</p>${pdf}`
 return `<p role="status">Dit is een testomgeving. Uw rapport is niet opgeslagen en niet per e-mail verzonden; alleen op dimac.be komt een aanvraag bij DIMAC aan.</p>${pdf}`
}
const deliveryText14=status=>status==='delivered'?'E-mailaflevering is bevestigd.':status==='accepted'?'De maildienst heeft het bericht met uw PDF aanvaard; aflevering in uw mailbox is niet bevestigd. Controleer ook uw spammap.':status==='failed'?'E-mailverzending is mislukt. U kunt de PDF hier downloaden.':status==='niet_geconfigureerd'?'E-mail is niet geconfigureerd voor deze aanvraag. U kunt de PDF hier downloaden.':'E-mailaflevering kon niet worden bevestigd. U kunt de PDF hier downloaden.'
let pdfBusy14=false
/** De PDF komt uit het opgeslagen rapport van de server; zonder verzending uit de lokale weergave, duidelijk als test gemerkt. */
async function outcomePdf14(open){
 if(pdfBusy14||!result12||block12())return
 const note=$('[data-pdf-status14]')
 pdfBusy14=true;if(note)note.textContent='Uw PDF wordt opgemaakt…'
 try{
  const meta=server14?.report.meta||{reportNumber:testing14?'TESTVERSIE':'TESTOMGEVING',name:testing14?'Testversie – fictieve gegevens':(profile13.voornaam||'Testomgeving'),municipality:testing14?'Niet opgegeven':(profile13.postcode||'Niet opgegeven'),date:new Date().toISOString()}
  const report=server14?.report||{...result12,meta}
  const build=async()=>{const {buildReportPdf}=await import('../../lib/quickscanPdf');return buildReportPdf(report,meta)}
  const filename='DIMAC-Quickscan-'+meta.reportNumber+'.pdf'
  if(open){
   const {openReportPdf}=await import('../../lib/openReportPdf')
   const how=await openReportPdf(build,filename)
   if(note)note.textContent=how==='downloaded'?'Uw PDF is gedownload. Open het bestand om af te drukken.':'Uw PDF is geopend in een nieuw tabblad.'
  }else{
   const {downloadBlob}=await import('../../lib/downloadBlob')
   const blob=await build()
   if(block12()||!note?.isConnected)return
   downloadBlob(blob,filename)
   if(note)note.textContent='Uw PDF is gedownload.'
  }
  track14('quickscan_report_download')
 }catch(error){
  console.error('De PDF van de Quickscan kon niet worden gemaakt.',error)
  if(note)note.textContent='Uw PDF kon niet worden gemaakt. Uw resultaat blijft hier beschikbaar.'
 }finally{pdfBusy14=false}
}
function outcomeRender13(full,form){
 const state=outcomeState13(),r=state.report,parts=state.parts
 const [purpose,follow]=outcomeMotive13()
 const incomplete=r.category.id==='onvoldoende'
 const heading=form?'h2':'h1'
 const jump=(t,id,up=false)=>'<button type="button" class="under12" data-jump13="'+id+'">'+t+(up?' ↑':' ↓')+'</button>'
 const request=state.opened?primary12('Mijn rapport bekijken','getReport12'):primary12('Gratis rapport aanvragen','getReport12')
 const intro=full?`<div class="opened13">${label('Uw gratis rapport · '+purpose)}${outcomeDelivery14()}</div>`:label('Quickscan · '+purpose)
 const buttons=full?jump('Bouwdelen','parts12')+jump('Documentenmap','docs13')+'<button type="button" class="under12" id="return12">Terug naar mijn resultaat</button>':request+'<button type="button" class="under12" data-parts>Bouwdelen ↓</button>'+(r.v23.recommendation?.availability==='available'?jump('Pakketadvies','choice13'):'')
 const facts=outcomePriorities13(r,parts)
 panel12(full||form?'report':'result',`<div class="qbody r13 ${form?'request13':full?'report13':'result13'}">
 ${form?outcomeForm13():''}
 <div id="summary13">${intro}
 <${heading}>${outcomeTitle13(r)}</${heading}>
 ${outcomeScale13(r)}
 ${outcomeSafety13(r)}
 ${facts}
 ${incomplete?outcomeUnknown13(r):''}
 ${incomplete||facts?'':outcomeText13(r.category.text)}
 <p class="help12 purpose13">${esc12(follow)}</p>
 ${form?'<button type="button" class="under12" data-jump13="reportForm12">Terug naar het formulier ↑</button>':'<div class="btns12">'+buttons+'</div>'}
 <small>${esc12(r.preview.nuance)}</small></div>
 ${outcomePartsList13(parts)}
 ${incomplete?'':outcomeUnknown13(r)}
 ${full?outcomeChecklist13(state):''}
 ${outcomeContext13(r,full)}
 ${form?'':outcomeRecommended13(r)}
 <div class="block13">${outcomeNote13('Wat zegt de Quickscan?',outcomeText13(r.category.text)+outcomeText13(r.limits))}</div>
 <div class="btns12"><button class="under12" id="edit12" type="button">Mijn antwoorden wijzigen</button>${jump('Terug naar boven',form?'reportForm12':'summary13',true)}</div>
 </div>`)
 model13('',parts,state.selected)
 if(form)outcomeBindForm13()
 if($('#return12'))$('#return12').onclick=results12
 all('[data-pdf14]',area12).forEach(el=>el.onclick=()=>outcomePdf14(el.dataset.pdf14==='open'))
 if($('#getReport12'))$('#getReport12').onclick=()=>state.opened?outcomeRender13(true,false):reportForm12()
 if($('[data-parts]'))$('[data-parts]').onclick=()=>outcomeScroll13($('#parts12'))
 all('[data-jump13]',area12).forEach(el=>el.onclick=()=>outcomeScroll13($('#'+el.dataset.jump13)))
 all('#edit12,[data-review13]',area12).forEach(el=>el.onclick=overview12)
 all('[data-part] summary',area12).forEach((el,i)=>el.onclick=e=>{
  e.preventDefault()
  if(!el.parentNode.open)selectPart12(i)
  else{el.parentNode.open=false;state.selected='';model13('',parts,'')}
 })
 all('[data-focus13]',area12).forEach(el=>el.onclick=()=>selectPart12(+el.dataset.focus13))
 const checks=all('[data-doc13]',area12)
 checks.forEach(el=>el.onchange=()=>{
  if(el.checked)state.done.add(el.dataset.doc13)
  else state.done.delete(el.dataset.doc13)
  $('.docprogress13').textContent=state.done.size+' van '+checks.length+' nagekeken'
 })
}


/** Wat de rest van de site van de Quickscan mag weten (resultaat, voortgang, ingevulde contactgegevens). */
const peek=()=>({result:result12,Q:Q12,profile:profile13,book:book13,server:server14,mode:mode14.id})
export { block12, mount12, booking12, peek }
