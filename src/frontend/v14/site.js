// @ts-nocheck
/**
 * DIMAC V14.1 — de site zoals goedgekeurd in DIMAC-V14.1.html, omgezet naar echte adressen en echte gegevens.
 * De schermen en hun gedrag volgen het ontwerp; wat verschilt van het bronbestand:
 *  - elk scherm heeft een eigen adres (paths.js) in plaats van een anker, met eigen titel, beschrijving en deelbeeld;
 *  - prijzen en pakketten komen uit de centrale catalogus, projecten uit src/projects.json, diensten uit src/data/renovaties.json;
 *  - formulieren gaan naar de bestaande aanvraagverwerking en tonen de werkelijke status van de server;
 *  - het demonstratiemenu, de voorbeelddossiers en de gesimuleerde bevestigingen van het bronbestand zijn niet overgenomen;
 *  - de 3D-woning (house.js), de Quickscan (quickscan.js), de dienstteksten en de juridische teksten laden pas wanneer ze nodig zijn.
 */
import catalog from "../../data/renovaties.json" with { type: "json" };
import developments from "../../projects.json" with { type: "json" };
import { DRONE_OPTION, DRONE_PRICE, PHYSICAL_PRODUCTS, PRODUCTS, VAT_LABEL, formatEuro, formatPrice, getPackage, scanTotal } from "../../data/woningscan";
import { LEGAL_POLICY } from "../../data/legal";
import { COMPANY } from "../../lib/constants";
import { track } from "../../lib/analytics";
import { composeOfferRequest } from "../../lib/renovationOffer";
import { pics } from "./media.js";
import { LEGACY_FRAGMENTS, NOT_FOUND, hrefOf, keyOf, normalPath, pageMeta } from "./paths.js";

/** Prijzen, pakketten en beleidswaarden: uitsluitend uit de bestaande centrale bronnen. */
import { validateContact as validateContact14 } from '../../../supabase/functions/contact-submit/validation.ts'
import { composeRequestMessage as composeMessage14, OTHER_DOCUMENTS_LIMIT as docsLimit14 } from '../../lib/requestMessage'
import { parseScanParams as scanParams14 } from '../../data/woningscan'

const requestExtras14 = '<label aria-hidden="true" style="position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%);pointer-events:none">Website<input name="website" type="text" autocomplete="off" tabindex="-1"></label><p class="wide" role="status" aria-live="polite" tabindex="-1" data-status hidden></p>'
const bookingExtras14 = '<label>Gewenste periode (optioneel)<select name="timing"><option value="">Kies een optie</option><option>Zo snel mogelijk</option><option>Binnen 2 weken</option><option>Binnen de maand</option><option>Nog niet bepaald</option></select></label><label>Andere beschikbare documenten (optioneel)<small>Bijvoorbeeld plannen, attesten of verslagen. U hoeft niets op te laden.</small><textarea name="otherDocuments" rows="3" maxlength="'+docsLimit14+'"></textarea></label>'
const bookingTerms14 = '<small>Uw aanvraag is vrijblijvend. U betaalt nu niets. DIMAC bevestigt de opdracht afzonderlijk. Lees onze <a href="/algemene-voorwaarden" target="_blank" rel="noopener">algemene voorwaarden</a> en de informatie over het <a href="/algemene-voorwaarden#herroepingsrecht" target="_blank" rel="noopener">herroepingsrecht</a>.</small>'
const fieldValue14 = (form, key) => (form.elements.namedItem(key)?.value || '').trim()
const choice14 = (form,key) => form.elements.namedItem(key)?.selectedOptions?.[0]?.textContent?.trim() || ''
function requestStatus14(form,text='') {
  const box=form.querySelector('[data-status]')
  box.textContent=text
  box.hidden=!text
  if(text)box.focus()
}
function offerData14(form) {
  const contact=form.id==='contact12'
  const value=key=>fieldValue14(form,key)
  return composeOfferRequest({
    name:value('naam'), email:value(contact?'mail':'email'), phone:value('tel'),
    postcode:value('postcode'), town:value('gemeente'), description:value(contact?'bericht':'vraag'),
    works:contact?[value('werk')]:Array.from(form.querySelectorAll('[name="werk"]:checked'),box=>box.value),
  },new Map(work.map(service=>[service.key,service.title])))
}
function contactData14(form) {
  if(form.elements.doel?.value==='offerte')return offerData14(form)
  const value=key=>fieldValue14(form,key)
  return {ok:true,request:{type:'contact',name:value('naam'),email:value('mail'),phone:value('tel'),
    subject:choice14(form,'topic'), message:value('bericht')}}
}
// Stap twee is bij de bevestiging uitgeschakeld. Lees ook de waarden uit die stap.
function homeData14(form) {
  const value=key=>fieldValue14(form,key)
  const address=value('straat')+', '+value('postcode')+' '+value('plaats')
  if(!value('straat')||!value('plaats')||!/^[1-9]\d{3}$/.test(value('postcode'))||address.length>200)
    return {ok:false,error:'Vul de straat, huisnummer, postcode en gemeente in. Het volledige adres mag maximaal 200 tekens bevatten.'}
  if(!value('type')||!value('sit'))return {ok:false,error:'Kies het woningtype en uw situatie.'}
  const text='Woningtype: '+choice14(form,'type')+'\nSituatie: '+choice14(form,'sit')+(value('bericht')?'\n\n'+value('bericht'):'')
  const message=composeMessage14(text,value('otherDocuments'))
  if(!message.ok)return message
  if(message.message.length>4000)return {ok:false,error:'Kort uw toelichting in. Samen met het woningtype en uw situatie mag die maximaal 4000 tekens bevatten.'}
  return {ok:true,address,message:message.message}
}
function bookingData14(form) {
  const value=key=>fieldValue14(form,key)
  const home=homeData14(form)
  if(!home.ok)return home
  const pkg=qs12.getPackage(value('pakket'))
  const drone=form.elements.drone.checked
  if(!pkg||(drone&&!pkg.droneAllowed))return {ok:false,error:'Controleer uw pakket en de gekozen opties.'}
  const name=value('voornaam')+' '+value('familienaam')
  if(!value('voornaam')||!value('familienaam')||name.length>200)return {ok:false,error:'Vul uw voornaam en familienaam in. Samen mogen ze maximaal 200 tekens bevatten.'}
  const params=scanParams14(new URLSearchParams(location.search))
  const reportRef=[params.rapport,profile13.reportRef,result12?.meta?.reportNumber].find(ref=>typeof ref==='string'&&/^QS-\d{8}-[A-Z0-9]{8}$/.test(ref))
  const situation=value('sit')==='koop'?'kopen':value('sit')==='eigen'&&params.situatie==='renoveren'?'renoveren':undefined
  return {ok:true,request:{type:'woningscan',name,email:value('mail'),phone:value('tel'),packageId:pkg.id,drone,
    address:home.address,message:home.message,timing:value('timing'),...(situation?{situation}:{}),...(reportRef?{reportRef}:{})}}
}
function requestReceipt14(response,type) {
  const messages=[]
  if(response.duplicate)messages.push('Deze aanvraag was al geregistreerd. U hoeft ze niet opnieuw te versturen.')
  if(response.ownerStatus==='failed')messages.push('De e-mailmelding aan DIMAC is mislukt. U kunt ons ook bereiken via '+COMPANY.email+'.')
  if(response.confirmationStatus==='failed')messages.push('We konden u geen bevestigingsmail sturen.')
  else if(response.confirmationStatus==='accepted')messages.push('De bevestigingsmail is aangevraagd. Controleer ook uw spammap.')
  if(type==='woningscan')messages.push('Er is nog geen afspraak vastgelegd. U betaalt nu niets.')
  else if(!messages.length)messages.push('Bedankt. Uw gegevens zijn opgeslagen.')
  return {title:type==='contact'?'Uw bericht is geregistreerd.':type==='renovation'?'Uw offerteaanvraag is geregistreerd.':'Uw aanvraag voor een Woningscan is geregistreerd.',text:messages.join(' ')}
}
function requestDone14(receipt) {
  return '<div class="success12" tabindex="-1" role="status"><h2>'+esc12(receipt.title)+'</h2><p>'+esc12(receipt.text)+'</p></div>'
}
function bindRequest14(form) {
  let startedAt=Date.now(), signature='', id='', pending=false, started=false
  form.addEventListener('input',()=>{
    if(started)return
    started=true
    if(form.id==='request')track('renovation_intake_start',{page_type:'renovaties'})
    if(form.id==='book12')track('woningscan_request_start',{page_type:'woningscan'})
  })
  form.addEventListener('reset',()=>{startedAt=Date.now();signature='';id='';started=false;requestStatus14(form)})
  return async function submit(prepared) {
    if(pending||!form.isConnected)return
    if(!prepared.ok)return requestStatus14(form,prepared.error)
    if(!form.reportValidity()||!form.querySelector('input[type="checkbox"][required]:checked'))return requestStatus14(form,'Lees de privacyverklaring en vink het vakje aan.')
    const body={...prepared.request,website:form.elements.website.value,startedAt}
    if(!body.name||body.name.length>200)return requestStatus14(form,'Vul uw voor- en achternaam in.')
    if(body.phone.replace(/\D/g,'').length<7||body.phone.length>200)return requestStatus14(form,'Vul een geldig telefoonnummer in.')
    if(body.type==='contact'&&!body.message)return requestStatus14(form,'Schrijf uw vraag of toelichting.')
    if(Date.now()-startedAt<3000)return requestStatus14(form,'Wacht enkele seconden en probeer opnieuw.')
    // Alleen de publieke site kan een echte aanvraag aanmaken. Lokale tests injecteren uitsluitend een testfunctie.
    const live=['https://dimac.be','https://www.dimac.be'].includes(location.origin)
    const mock=['localhost','127.0.0.1','[::1]'].includes(location.hostname)?window.__DIMAC_MOCK_CONTACT__:undefined
    if(!live&&typeof mock!=='function')return requestStatus14(form,'Op dit voorbeeldadres is verzenden uitgeschakeld. Ga naar dimac.be om uw aanvraag te versturen.')
    const active=Array.from(form.elements).filter(el=>!el.disabled&&el.tagName!=='FIELDSET')
    try {
      const current=JSON.stringify(body)
      if(!id||signature!==current){id=crypto.randomUUID();signature=current}
      body.id=id
      if(!validateContact14(body).success)return requestStatus14(form,'Controleer uw e-mailadres en de ingevulde gegevens.')
      pending=true
      form.setAttribute('aria-busy','true')
      active.forEach(el=>{el.disabled=true})
      requestStatus14(form,'Bezig met verzenden…')
      const send=live?(await import('../../lib/requestSubmission')).submitRequest:mock
      if(!form.isConnected)return
      const result=await send(body)
      if(!form.isConnected)return
      if(result?.ok!==true||result.saved!==true)throw new Error('Geen ontvangstbevestiging')
      if(live&&!result.duplicate)try{track(body.type+'_request_saved',{page_type:body.type})}catch{}
      requestStatus14(form)
      return requestReceipt14(result,body.type)
    } catch {
      if(form.isConnected)requestStatus14(form,'Uw aanvraag kon niet worden bevestigd. Probeer opnieuw of mail '+COMPANY.email+'.')
    } finally {
      if(pending){
        active.forEach(el=>{el.disabled=false})
        form.removeAttribute('aria-busy')
        pending=false
      }
    }
  }
}

const qs12={Q237, SKIP, stepTitle237, prepareSubmission237, resolveAcuteSafety,DRONE_OPTION,DRONE_PRICE,PHYSICAL_PRODUCTS,PRODUCTS,VAT_LABEL,LEGAL_POLICY,formatEuro,formatPrice,getPackage,scanTotal}
const U=hrefOf
/** Het scherm van het huidige adres, in de vorm die het ontwerp gebruikt ("#sleutel"). */
const hashNow=()=>'#'+keyOf(location.pathname,location.search)
/** Het scherm waar een link naartoe wijst; leeg voor links buiten de site of naar een bestand. */
function hashOf(a){
 if(!a||!a.getAttribute||!a.hasAttribute('href'))return ''
 const raw=a.getAttribute('href')
 if(!raw.startsWith('/')||raw.startsWith('//'))return ''
 const url=new URL(a.href)
 if(url.origin!==location.origin||/\.[a-z0-9]+$/i.test(url.pathname))return ''
 const key=keyOf(url.pathname,url.search)
 return key===NOT_FOUND?'':'#'+key
}
const fragmentOf=a=>{const id=decodeURIComponent(new URL(a.href).hash.slice(1));return LEGACY_FRAGMENTS[id]||id}
const $ = (s,p=document)=>p.querySelector(s)
const detail=$('#detail'),gate=$('#keuze'), modal=$('#dialog')
const quick=U('quickscan')
const booking=id=>U('pakket-'+id)
const [scan12,plus12]=qs12.PHYSICAL_PRODUCTS
const data={
 woningscan:{
  img:'scan',alt:'Sfeerbeeld van een vrijstaande bakstenen woning in de avondschemering',tag:'Woningscans',
  title:'Hoe staat de <br><em>woning ervoor?</em>',intro:'Overweegt u een aankoop of wilt u uw eigen woning beter leren kennen? Ontdek wat aandacht vraagt en welke werken u het best eerst aanpakt.',
  action:'Start de gratis Quickscan',link:quick,jump:'Vergelijk scans',section:'Welke scan past bij u?',next:'Al concrete renovatieplannen?',other:'renoveren',
  list:[
   ['Online Quickscan','U beantwoordt vragen over de woning en krijgt een eerste overzicht van mogelijke aandachtspunten. U kunt een persoonlijk rapport aanvragen.','Gratis',quick,'Start de Quickscan'],
   ['Woningscan','Een deskundige bekijkt de zichtbare bouwtechnische onderdelen ter plaatse. U krijgt een digitaal rapport met de vaststellingen en renovatieprioriteiten.',qs12.formatEuro(scan12.price),booking(scan12.id),'Vraag een Woningscan aan'],
   ['Woningscan Plus','Een uitgebreider plaatsbezoek met fotodocumentatie en een gedetailleerd rapport. U krijgt meer uitleg over de samenhang en volgorde van de werken.',qs12.formatEuro(plus12.price),booking(plus12.id),'Vraag Woningscan Plus aan']
  ]
 }
}
const external=(label,url,cls='solid')=>'<a class="'+cls+'" href="'+url+'">'+label+'</a>'
function original(move=false){
 body.className=''
 window.scrollTo(0,0)
 detail.hidden=true;gate.hidden=false;detail.replaceChildren()
 meta13('')
 if(move){gate.tabIndex=-1;gate.focus({preventScroll:true})}
}
$('.close').onclick=()=>modal.close()
modal.onclick=e=>{
 const r=modal.getBoundingClientRect()
 if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
}
document.querySelectorAll('.glass').forEach(el=>el.onpointermove=e=>{
 const r=el.getBoundingClientRect()
 el.style.setProperty('--x',e.clientX-r.left+'px');el.style.setProperty('--y',e.clientY-r.top+'px')
})
const root=document.documentElement,body=document.body,brand=$('.brand')
const choices=[...gate.querySelectorAll('.half')]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let pending=null,fade=null,armed=null,touchDown=false,focusMode=false
function finish(){root.classList.remove('opening')}
let hoverReady=false
setTimeout(()=>{hoverReady=true},3020)
if(root.classList.contains('opening')){
 const last=document.querySelector('header nav')
 last.addEventListener('animationend',ev=>{if(ev.target===last)finish()},{once:true})
 setTimeout(finish,4100)
}
function select(el){
 if(pending||body.classList.contains('deep')||modal.open)return
 if(el&&el.classList.contains('active'))return
 if(el)body.dataset.side=el===choices[0]?'reno':'scan'
 else delete body.dataset.side
 choices.forEach(a=>a.classList.toggle('active',a===el))
}
function reset(){
 if(pending)return
 armed=null
 select(null)
}
function endFade(){
 clearTimeout(fade)
 if(!body.classList.contains('docking'))return
 gate.hidden=true
 gate.inert=false
 body.classList.remove('docking')
 choices.forEach(a=>a.classList.remove('active'))
}
function cancelMove(){
 clearTimeout(pending);pending=null
 brand.removeEventListener('transitionend',arrive)
}
let complete
function arrive(ev){
 if(ev&&(ev.target!==brand||ev.propertyName!=='left'))return
 if(!pending)return
 cancelMove()
 complete()
}
function navigate(){
 if(block12())return;
 finish()
 cancelMove();armed=null
 endFade()
 delete body.dataset.side
 gate.inert=false
 choices.forEach(a=>a.classList.remove('active'))
 render(true)
}
function confirmChoice(el){
 if(pending)return
 select(el)
 const next=hashOf(el)
 const commit=()=>{
  pending=null;armed=null
  if(hashNow()!==next)history.pushState(null,'',el.getAttribute('href'))
  render(true)
  delete body.dataset.side
  if(reduced.matches){
    choices.forEach(a=>a.classList.remove('active'))
    return
  }
  gate.inert=true
  gate.hidden=false
  body.classList.add('docking')
  fade=setTimeout(endFade,660)
 }
 if(reduced.matches||matchMedia('(pointer:coarse)').matches){commit();return}
 body.classList.add('taking')
 complete=commit
 brand.addEventListener('transitionend',arrive)
 pending=setTimeout(arrive,1600)
}
choices.forEach(a=>{
 a.addEventListener('pointermove',ev=>{
   if(ev.pointerType!=='mouse'||ev.buttons||pending||modal.open)return
   if(!hoverReady&&root.classList.contains('opening'))return
   if(!ev.movementX&&!ev.movementY&&a.classList.contains('active'))return
   focusMode=false;touchDown=false;armed=null
   select(a)
 })
 a.addEventListener('focus',()=>{if(focusMode){finish();select(a)}})
 a.addEventListener('click',ev=>{
   if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return
   ev.preventDefault()
   if(pending||modal.open)return
   finish()
   const touch=ev.detail!==0&&(touchDown||ev.pointerType==='touch'||ev.pointerType==='pen')
   
   confirmChoice(a)
 })
})
document.addEventListener('click',e=>{
 if(root.classList.contains('opening')&&!hoverReady&&e.detail){
   finish()
 }
},true)
document.addEventListener('pointerdown',e=>{
 focusMode=false;touchDown=e.pointerType!=='mouse'
 if(hoverReady||root.classList.contains('opening'))finish()
},true)
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&e.target.closest('header')&&!e.target.closest('.brand')&&!pending&&!modal.open)reset()
})
document.documentElement.addEventListener('pointerleave',e=>{
 if(e.pointerType==='mouse'&&!focusMode&&!modal.open)reset()
})
window.addEventListener('blur',()=>{if(!touchDown&&!focusMode)reset()})
document.addEventListener('keydown',e=>{
 if(modal.open||viewer.open)return
 finish()
 if(e.key==='Escape'){
   if(pending){cancelMove();body.classList.remove('taking')}
   reset()
   return
 }
 if(e.key==='Tab'){focusMode=true;if(pending)e.preventDefault()}
 if(!gate.hidden&&!pending&&!body.classList.contains('deep')){
   const n=['ArrowLeft','ArrowUp'].includes(e.key)?0:['ArrowRight','ArrowDown'].includes(e.key)?1:-1
   if(n>=0){e.preventDefault();focusMode=true;select(choices[n]);choices[n].focus({preventScroll:true})}
 }
})
document.addEventListener('focusin',e=>{if(focusMode&&!e.target.closest('.half')&&!modal.open)reset()})
brand.addEventListener('click',e=>{
 if(!body.classList.contains('deep')){e.preventDefault();finish();reset()}
})
window.addEventListener('popstate',()=>routeChanged())
window.addEventListener('pageshow',ev=>{if(ev.persisted)navigate()})
if('scrollRestoration' in history)history.scrollRestoration='manual'
const viewer=$('#viewer'),nav=$('#rnav')
const routes=catalog.categories.map(c=>[c.name,c.slug,c.image,c.intro,c.services.map(v=>[v.title,v.image,v.text])])
const projects=Object.fromEntries(developments.map(d=>[d.location,[d.cover,...(d.gallery||[]).map(g=>g.src)].filter(Boolean).map(src=>src.slice(src.lastIndexOf('/')+1).replace(/\.[a-z]+$/,'').slice(d.slug.length+1))]))
const photos=Object.entries(projects).flatMap(([town,names])=>names.map((part,i)=>({town,key:town.toLowerCase()+'-'+part,part,i})))
const work=catalog.categories.flatMap((category,g)=>category.services.map((service,j)=>({g,j,title:service.title,img:service.image,txt:service.text,key:service.slug})))
/** De uitgewerkte teksten per dienst laden pas op een dienstpagina. */
let servicePages13=null
function loadServicePages13(){
 return servicePages13??=import('./service-pages.json').then(m=>{work.forEach((service,i)=>{if(m.default[i])service.page=m.default[i]});linkSecondaries()})
}
function accent7(title,hero=false){
 const [plain,accent]=title.split('*')
 return plain+(hero?' <br>':' ')+'<em>'+accent.replace(/\.$/,hero?'':'.')+'</em>'+(hero?'<b>.</b>':'')
}
const group=n=>work.filter(s=>s.g===n)
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
const arrow=icon('M3 12h17m-7-7 7 7-7 7'),left=icon('M21 12H4m7-7-7 7 7 7'),rise=icon('M5 19 19 5M6 5h13v13'),down=icon('m6 9 6 6 6-6'),cross=icon('M5 5l14 14M5 19 19 5')
const all=(s,p=document)=>[...p.querySelectorAll(s)]
const label=t=>'<div class="eyebrow">'+t+'</div>'
const photo=(key,alt='',cls='')=>'<img loading="lazy" class="'+cls+'" src="'+pics[key]+'" alt="'+alt+'" draggable="false">'
const link=(key,title,cls='')=>'<a class="'+cls+'" href="'+U(key)+'">'+title+'</a>'
const action=(id,title,cls='thin')=>'<button class="'+cls+'" data-to="'+id+'">'+title+'</button>'
const quote=(txt='Gratis offerte aanvragen')=>action('offerte',txt+arrow,'cta')
const look=()=>curr&&!examplesSite13().length?action('diensten','Wat we voor u doen','thin'):projectJump13('Bekijk onze realisaties','thin')
const nodes=(a,f)=>a.map(f).join('')
let curr=null,cat=-1,activeGroup=0,closeMenu,ob,headerScroll,projectView=[],index=0
const navLinks=()=>projectJump13('Projecten','')+action('aanpak','Onze aanpak','')+'<button data-pop="over">Over DIMAC</button><button data-pop="contact">Contact</button>'+link('woningscan','Woningscan')
const serviceLinks=n=>nodes(group(n),s=>link(s.key,s.title+rise,'megaLink'))
function setupHeader(){
 nav.innerHTML=`<div class="bar"><button id="renMenu" aria-expanded="false" aria-controls="mega">Diensten ${down}</button>${navLinks()}</div>
 <div class="quick">${quote('Gratis offerte')}<button id="burger" aria-haspopup="dialog" aria-controls="siteMenu13" aria-label="Menu" aria-expanded="false">${icon('M2 7h20M2 16h20')}</button></div>
 <div id="mega" hidden><div class="megaIn">
 <div class="cats">${link('renoveren','Alle renovaties '+arrow,'smallink')}${nodes(routes,(d,i)=>'<a data-g="'+i+'" href="'+U(d[1])+'">'+d[0]+icon('m9 6 6 6-6 6')+'</a>')}</div>
 <div id="subs"></div><button data-to="realisaties" class="menuPhoto"><span id="preview"></span><strong>Bekijk onze realisaties ${rise}</strong></button></div></div>
 <div id="drawer" hidden><div>${link('renoveren','Alle renovaties '+arrow,'drawerAll')}${nodes(routes,([t,k],i)=>'<details><summary>'+t+'</summary>'+link(k,'Overzicht '+arrow)+serviceLinks(i)+'</details>')}${navLinks()}${link('keuze','Terug naar keuze')}</div><div class="bottom">${quote()}</div></div>`
 const trigger=$('#renMenu'),mega=$('#mega'),burger=$('#burger')
 const showImage=key=>{if($('#preview').dataset.k===key)return;$('#preview').dataset.k=key;$('#preview').innerHTML=photo(key)}
 const setCat=n=>{
   activeGroup=n
   all('.cats a[data-g]').forEach((el,i)=>el.classList.toggle('hot',n===i))
   $('#subs').innerHTML=link(routes[n][1],'Overzicht '+arrow,'smallink')+serviceLinks(n)
   all('#subs .megaLink').forEach((el,i)=>{el.onfocus=el.onmouseenter=()=>showImage(group(n)[i].img)})
   showImage(routes[n][2])
 }
 all('.cats a[data-g]').forEach((el,i)=>{el.onfocus=el.onmouseenter=()=>setCat(i)})
 function show(){clearTimeout(closeMenu);if(!mega.hidden)return;setCat(cat<0?0:cat);mega.hidden=false;trigger.setAttribute('aria-expanded','true')}
 trigger.onpointerenter=e=>{if(e.pointerType==='mouse')show()}
 trigger.onclick=e=>{if(!mega.hidden&&e.detail===0){hideMenu();return}if(!mega.hidden&&e.pointerType==='touch'){hideMenu();return}show();if(!e.detail)$('#mega a').focus()}
 trigger.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();show();$('#mega a').focus()}}
 trigger.onmouseleave=mega.onmouseleave=()=>{clearTimeout(closeMenu);closeMenu=setTimeout(hideMenu,230)}
 mega.onmouseenter=()=>clearTimeout(closeMenu)
 burger.onclick=()=>{if(!$('#drawer').hidden){hideMenu();return}$('#drawer').hidden=false;burger.innerHTML=cross;burger.setAttribute('aria-expanded','true');body.classList.add('drawerOpen')}
}
function hideMenu(){
 clearTimeout(closeMenu);body.classList.remove('drawerOpen')
 if(!$('#mega'))return
 $('#mega').hidden=$('#drawer').hidden=true
 $('#burger').innerHTML=icon('M2 7h20M2 16h20')
 $('#burger').setAttribute('aria-expanded','false');$('#renMenu').setAttribute('aria-expanded','false')
}
function jumpTo(id){
 if(id==='realisaties'&&!$('#realisaties'))return go12('projecten')
 const target=document.getElementById(id)
 if(!target)return
 target.tabIndex=-1;target.focus({preventScroll:true})
 target.scrollIntoView({behavior:reduced.matches?'auto':'smooth'})
}
document.addEventListener('keydown',e=>{
 if(viewer.open){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();movePic(e.key==='ArrowRight'?1:-1)}return}
 if(e.key==='Escape'&&$('#mega')){
   const button=body.classList.contains('drawerOpen')?$('#burger'):$('#renMenu')
   if($('#mega')&&(!$('#mega').hidden||!$('#drawer').hidden)){hideMenu();button.focus()}
 }
})
document.addEventListener('click',e=>{
 if(!body.classList.contains('rpage'))return
 const b=e.target.closest('[data-to]'),a=e.target.closest('a')
 if((!e.composedPath().includes(nav)||b||a)&&($('#mega')&&(!$('#mega').hidden||!$('#drawer').hidden)))hideMenu()
 if(b)jumpTo(b.dataset.to)
 if(a&&hashOf(a)&&hashOf(a)===hashNow()&&!new URL(a.href).hash){e.preventDefault();window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'})}
})
document.addEventListener('focusin',e=>{if(body.classList.contains('rpage')&&!nav.contains(e.target)&&($('#mega')&&(!$('#mega').hidden||!$('#drawer').hidden)))hideMenu()})
matchMedia('(max-width:980px)').addEventListener('change',hideMenu)
const crumbs=()=>'<div class="crumb">'+link('renoveren','Renovaties')+'<span> / </span>'+(curr?link(routes[cat][1],routes[cat][0])+'<span> / </span>'+curr.title:routes[cat][0])+'</div>'
function topSection(){
 const hero=cat===-1
 const bad=curr?.key==='badkamerrenovatie'
 const title=hero?'Uw renovatie.<br>Onze <em>verantwoordelijkheid<b>.</b></em>':bad?'Uw nieuwe<br><em>badkamer</em><b>.</b>':curr?accent7(curr.page.title,true):cat===1?'Interieur en<br><em>afwerking</em><b>.</b>':routes[cat][0]+'<b>.</b>'
 const txt=hero?'Van een nieuwe badkamer tot een volledige verbouwing. Eén aanspreekpunt voor uw plannen, de uitvoering en de laatste afwerking.':curr?curr.txt:routes[cat][3]
 const key=hero?'reno':curr?curr.img:routes[cat][2]
 return `<section class="lead ${hero?'cover':'sublead'}"><div class="leadphoto">${photo(key)}${hero||photos.some(p=>p.key===key)?'':'<span class="sfeer13">Sfeerbeeld</span>'}</div>
 <div class="leadcopy">${hero?label('Renovaties in Limburg en Vlaams-Brabant'):crumbs()}
 <h1 tabindex="-1" class="${curr||cat!==-1&&cat!==1?'serviceTitle':''}">${title}</h1>
 <p>${txt}</p><div class="ctas">${quote()}${hero||curr?look():action('diensten','Ontdek onze diensten')}</div></div>
 ${hero?action('ervaring',icon('M12 3v18m-7-7 7 7 7-7'),'circle explore') : ''}</section>`
}
const anchors=()=>`<div class="facts" id="ervaring" role="region" aria-label="DIMAC in cijfers">
 <div><strong><small>Sinds</small> 2003</strong><span>renoveren we eigen panden</span></div>
 <div><strong><small>Sinds</small> 2013</strong><span>renoveren we voor klanten</span></div>
 <div><strong aria-label="Meer dan 100" data-total>+100</strong><span>renovaties uitgevoerd</span></div>
 <div><strong>Diest</strong><span>Onze uitvalsbasis voor Limburg en Vlaams-Brabant</span></div></div>`
function services(){
 if(cat<0)return `<section class="wrap reveal5" id="diensten">${label('Onze diensten')}<h2>Wat wilt u <em>renoveren?</em></h2>
 <div class="tiles">${nodes(routes,([name,key,img],i)=>link(key,photo(img)+'<div class="tiletext"><div><small>0'+(i+1)+'</small><h3>'+name+'</h3>'+(i?'':'<p>Van één verdieping tot een volledige woning.</p>')+'</div><span class="circle">'+rise+'</span></div>','tile'))}</div></section>`
 if(!curr)return `<section class="wrap split5 reveal5" id="diensten"><div class="top5">${label('Onze diensten')}<h2>${cat===1?'Van vloer tot <em>plafond.</em>':'Waarmee kunnen we <em>helpen?</em>'}</h2><p>${cat===1?'Eén ruimte aanpakken of verschillende werken combineren? Kies waar u wilt beginnen.':'Kies een dienst en ontdek hoe we uw plannen kunnen uitvoeren.'}</p><div id="servicePicture">${photo(group(cat)[0].img)}</div></div>
 <div class="serviceList">${nodes(group(cat),(s,i)=>link(s.key,photo(s.img)+'<small>'+String(i+1).padStart(2,'0')+'</small><div><h3>'+s.title+'</h3><p>'+s.txt+'</p></div>'+rise,'serviceLine'))}</div></section>`
 if(curr.key==='badkamerrenovatie')return `<section id="diensten" class="wrap reveal5"><div class="split5"><div>${label('Wat we voor u doen')}<h2>Van de leidingen tot <em>de laatste tegel.</em></h2>${rows([
 ['Indeling en voorbereiding','We bekijken de bestaande leidingen, de afmetingen en de ruimte rond uw douche, bad en wastafel. Daarna spreken we af wat we uitbreken en wat kan blijven.'],
 ['Water, elektriciteit en ventilatie','Onze vakmensen stemmen de toevoer, afvoer, verlichting en ventilatie af op de plaats van uw toestellen.'],
 ['Dichting, vloer en wanden','We bereiden de ondergrond voor, verzorgen de waterdichting in de natte zones en plaatsen de gekozen vloer- en wandtegels.'],
 ['Plaatsing en afwerking','We plaatsen en verbinden het sanitair, monteren het badkamermeubel en controleren de aansluitingen bij de oplevering.'] ],true)}</div>
 <figure>${photo('schaffen-badkamer','Inloopdouche in de badkamer van Schaffen')}<figcaption>Badkamer in Schaffen · DIMAC</figcaption></figure></div>
 <div class="note5"><h3>U kiest het sanitair.<br><em>Wij zorgen voor de plaatsing.</em></h3><p>De douche, kranen, meubels en accessoires koopt u doorgaans zelf. Op aanvraag geven we u de namen van enkele betrouwbare sanitairleveranciers. We kijken samen met u na of de afmetingen en aansluitingen kloppen. Een ontwerp of 3D-visualisatie kan op aanvraag tegen meerprijs.</p></div></section>`
 const page=curr.page, real=photos.find(p=>p.key===page.second)
 const caption=real?real.part.split('-')[0].replace(/^./,c=>c.toUpperCase())+' in '+real.town+' · DIMAC':'Sfeerbeeld · '+curr.title
 return `<section id="diensten" class="wrap reveal5"><div class="split5"><div>${label('Wat we voor u doen')}<h2>${accent7(page.section)}</h2>${rows(page.items,true)}</div>
 <figure>${page.second==='roof13'?'<div class="techZ '+page.second+'">'+photo(page.second,caption)+'</div>':photo(page.second,caption)}<figcaption>${caption}</figcaption></figure></div>
 <div class="note5"><h3>${accent7(page.note[0])}</h3><p>${page.note[1]}</p></div></section>`
}
const rows=(items,first=false)=>nodes(items,([q,t],i)=>'<details '+(!i&&first?'open':'')+'><summary>'+q+'</summary><p>'+t+'</p></details>')
const benefits=[
 ['Eén aanspreekpunt','U hoeft geen afspraken tussen verschillende vakmensen te regelen. Eén contactpersoon volgt uw project op.'],
 ['Een duidelijke offerte','U krijgt een overzicht van de afgesproken werken en de kosten. Mogelijke meerwerken bespreken we met u.'],
 ['Eigen vakmensen','Onze vakmensen werken samen met vaste partners. Voor uw elektriciteitswerken komt onze eigen elektricien langs.'],
 ['Een afgestemde planning','We leggen vooraf vast welke werken wanneer aan bod komen en houden u persoonlijk op de hoogte.'],
 ['Hulp bij uw keuzes','Van de plaats van de stopcontacten tot de kleur van de voeg. We denken met u mee en kunnen betrouwbare leveranciers aanraden, bijvoorbeeld voor uw keuken of badkamer.'],
 ['Controle en nazorg','We lopen de werken samen na bij de oplevering. Ook daarna kunt u ons blijven bereiken.']]
const benefitIcons=['M5 18l-2 3v-5a9 9 0 1 1 5 4M8 11h8m-8 4h5','M5 2h10l4 4v16H5ZM14 2v5h5M8 11h8m-8 4h5','M2 21h20M5 21V10l7-7 7 7v11M2 12 12 2l10 10M10 21v-7h4v7','M3 5h18v16H3ZM7 2v6m10-6v6M3 11h18m-13 5 2 2 5-5','M4 20h16M6 17 20 3l2 2L8 19l-4 1zM11 8 6 3 2 7l5 5','M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM8 12l3 3 5-6']
function why(){return `<section class="wrap sand reveal5">${label('Waarom DIMAC')}<h2>Zelf kiezen. <em>De rest laten regelen.</em></h2><div class="benefits">${nodes(benefits,([h,t],i)=>'<div>'+icon(benefitIcons[i])+'<h3>'+h+'</h3><p>'+t+'</p></div>')}</div></section>`}
const steps=[['Kennismaking','We luisteren naar uw plannen en bespreken welke ruimtes of werken u wilt aanpakken.'],['Vrijblijvend plaatsbezoek','We bekijken de woning, bespreken uw budget en geven meteen een eerste technisch advies.'],['Gratis offerte','We zetten de afgesproken werken en hun kosten op een rij. Zo ziet u wat inbegrepen is en wat u zelf voorziet.'],['Voorbereiding','We controleren de maten en stemmen de materialen en planning met u af. U kiest uw leverancier zelf of vraagt ons om een aanbeveling. Ontwerp en 3D-beelden zijn beschikbaar tegen meerprijs.'],['Uitvoering','Onze vakmensen voeren de werken uit. We volgen de werf op en bespreken de voortgang met u.'],['Oplevering en nazorg','We overlopen het resultaat samen en spreken af hoe we eventuele resterende punten aanpakken. Ook nadien blijven we bereikbaar.']]
const approach=()=>story10(false)
const about=()=>`<section class="wrap split5 reveal5" id="over"><div>${label('Over DIMAC')}<h2>Vastgoed ontwikkelen.<br>Expertise delen.<br><em>Waarde creëren.</em></h2></div><div><p>Sinds 2003 kopen, renoveren en verkopen we eigen panden in en rond Diest. Voor elk eigen project moesten we beslissen wat kon blijven, wat eerst moest gebeuren en waar een investering het verschil zou maken.</p><p>Sinds 2013 renoveren we ook voor klanten. We hebben intussen meer dan 100 renovaties uitgevoerd. Vandaag werken we in Limburg en Vlaams-Brabant.</p><p>We zagen hoe vaak kopers pas na de aankoop ontdekten welke werken hen nog te wachten stonden. Daarom ontwikkelden we de Woningscan.</p>${link('verhaal','Ontdek ons verhaal '+rise,'thin')}</div></section>`
function bridge(){return `<section class="bridge reveal5"><div class="detailZ">${photo('2','Sfeerbeeld · tuinzijde van een woning met een aanbouw')}</div><div>${label('DIMAC Woningscan')}<h2>Eerst inzicht.<br><em>Dan renoveren.</em></h2><p>Nog onzeker over de staat van uw woning of de volgorde van de werken? Tijdens een afzonderlijk, betalend bezoek brengen we met de Woningscan uw aandachtspunten en prioriteiten in kaart.</p><p>Laat u de renovatie door DIMAC uitvoeren? Dan kan de scanprijs volgens de afgesproken voorwaarden verrekend worden op uw eindfactuur. Extra diensten vallen hierbuiten.</p><div class="ctas">${link('woningscan','Ontdek de Woningscan '+arrow,'cta')}${external('Gratis Quickscan '+rise,quick,'thin')}</div></div></section>`}
function faq(){
 const extra=curr?.page?curr.page.faq:curr?.key==='badkamerrenovatie'?[['Wie koopt het sanitair en het badkamermeubel?','Doorgaans koopt u die zelf bij een leverancier naar keuze. We bekijken de maten en technische fiches samen met u en verzorgen de plaatsing.'],['Kan ik de badkamer tijdens de werken gebruiken?','Tijdens het uitbreken en aansluiten is de badkamer tijdelijk niet bruikbaar. We bespreken vooraf welke voorzieningen u wanneer kunt gebruiken.']]:cat===1?[['Kan ik zelf mijn keuken kiezen?', 'Ja. U koopt de keuken bij uw leverancier. We bespreken de technische plannen en zorgen voor de voorbereiding, plaatsing en afwerking.']]:[]
 if(curr)return faqSite13(extra)
 if(cat===0)extra.unshift(['Moet alles in één keer?', 'We bekijken welke werken u kunt spreiden en welke technisch van elkaar afhangen.'])
 return `<section class="wrap split5 reveal5" id="vragen"><div>${label('Veelgestelde vragen')}<h2>Wat wilt u nog <em>weten?</em></h2><a class="thin" href="tel:+3213335335">Bel 013 33 53 35 ${rise}</a></div><div>${rows([...extra,
 ['Zijn het plaatsbezoek en de offerte gratis?','Ja. We komen vrijblijvend langs en maken een gratis, gedetailleerde offerte. Een apart ontwerp of een 3D-visualisatie is optioneel en betalend.'],
 ['Kan ik ook voor één ruimte of één werk terecht?','Ja. Denk aan een nieuwe badkamer, tegelwerken of het vernieuwen van een elektrische installatie. Grondwerken, betonwerken, chapewerken, rioleringswerken en schilderwerken nemen we enkel op binnen een groter project.'],
 ['Wat kost mijn renovatie?','De staat van uw woning, de omvang van het werk en de gekozen materialen bepalen de prijs. Na een plaatsbezoek krijgt u een offerte op maat.'],
 ['Wanneer kunnen de werken starten?','Dat hangt af van de voorbereiding, de beschikbaarheid van vakmensen en de levering van materialen. We overleggen met u en maken een planning vóór de start.'],
 ['Wat als er onverwacht extra werk opduikt?','We leggen uit wat we hebben vastgesteld en bespreken met u de gevolgen voor het budget en de planning.'],
 ['Werkt DIMAC ook in mijn gemeente?','We werken vanuit Diest in Limburg en Vlaams-Brabant. Vermeld uw gemeente bij uw aanvraag.'],
 ['Heb ik eerst een Woningscan nodig?','Nee. Voor concrete werken kunt u meteen een gratis offerte aanvragen. Een Woningscan is een afzonderlijk, betalend bezoek om de toestand van de woning te bekijken.']])}</div></section>`
}
let teardown8=()=>{}, albums8=[], currentAlbum8='', sync8=()=>{}
const mod8=(n,m)=>(n%m+m)%m, cap8=x=>Math.min(1,Math.max(0,x)), two8=x=>String(x).padStart(2,'0')
function gallery(){
 albums8=townsSite13.map(town=>{
  const list=projectList13(town)
  return {town,cover:list[0],list}
 })
 const slides=nodes(albums8,({town,cover,list},i)=>`<button class="frame8" data-slide="${i}" aria-label="Project in ${town}, ${list.length} foto’s" tabindex="-1">${photo(cover.key)}
 <span class="caption8"><span class="places8"><small>Project bekijken</small><strong>${town}</strong></span><span class="circle">${rise}</span></span><span class="side8">${town}</span></button>`)
 return `<section class="gallery" id="realisaties" aria-roledescription="carrousel" aria-label="Realisaties van DIMAC">
 <div class="wheelHead"><div>${label('Realisaties')}<h2>Onze projecten <em>in beeld.</em></h2></div>
 <button class="thin" id="seeAll">Alle ${photos.length} foto’s bekijken ${rise}</button></div>
 <div class="wheel">${slides}</div>
 <div class="wheelFoot"><button class="circle" aria-label="Vorig project" data-spin="-1">${left}</button>
 <div class="gauge8"><span class="counter8" aria-hidden="true">01</span><div class="dial8">${nodes(albums8,(a,i)=>`<button aria-label="Toon ${a.town}" title="${a.town}" data-dot="${i}"></button>`)}</div><span aria-hidden="true">${two8(albums8.length)}</span></div>
 <button class="circle" aria-label="Volgend project" data-spin="1">${arrow}</button></div>
 <div class="albumLink13"><button class="thin" id="townAlbum13"></button></div><span class="sr" id="status8"  aria-live="polite" aria-atomic="true"></span>
 </section>`
}
function setupWheel8(){
 const stage=$('.wheel'),area=$('.gallery'),frames=all('.frame8'),dots=all('[data-dot]'),N=frames.length
 const counter=$('.counter8'),announce=$('#status8')
 const controller=new AbortController(),on=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal:controller.signal})
 let width,height,distance,small,entry=1,exit=0,position=0,target=0,active=-1,drag=null,spin=0,scrollFrame=0,discard=false,lastWheel=-Infinity
 const nearest=(i,p)=>mod8(i-p+N/2,N)-N/2
 function size(){
  width=frames[0].offsetWidth;height=stage.offsetHeight
  small=matchMedia('(max-width:760px)').matches
  distance=width*(small?1.015:.992)
 }
 function selectSlide(i){
  if(i===active)return
  const keep=frames.includes(document.activeElement)
  active=i
  frames.forEach((card,j)=>{
   const main=j===i
   card.tabIndex=main?0:-1
   card.setAttribute('aria-current',main)
   card.setAttribute('aria-label',(main?'Open project in ':'Toon project in ')+albums8[j].town+', '+albums8[j].list.length+' foto’s')
   dots[j].setAttribute('aria-current',main)
  })
  counter.textContent=two8(i+1)
  chosenTown13=albums8[i].town
  $('#townAlbum13').innerHTML='Foto’s bekijken · '+chosenTown13+' '+rise
  $('#townAlbum13').onclick=()=>showAlbum8(albums8[i].town,frames[i])
  announce.textContent=albums8[i].town+', project '+(i+1)+' van '+N
  if(keep)frames[i].focus({preventScroll:true})
 }
 function draw(){
  const expand=1-entry
  frames.forEach((card,j)=>{
   const d=nearest(j,position),a=Math.abs(d),f=cap8(a),side=f*f*(3-2*f)
   const angle=d*(small?6.2:7.6)*entry
   const x=d*distance*(.23+.77*entry)
   const y=height*((small?.093:.12)*a*a*entry+expand*.085*side+exit*.055*side)
   const scale=1-side*.16+expand*(small?.08:.18)*(1-side)-.04*exit
   card.style.transform='translate3d(calc(-50% + '+x.toFixed(2)+'px),'+y.toFixed(2)+'px,0) rotate('+angle.toFixed(2)+'deg) scale('+scale.toFixed(4)+')'
   card.style.zIndex=String(100-Math.round(a*30))
   card.style.opacity=String(cap8((1.85-a)*2.1)*(1-side*expand*.76))
   card.style.setProperty('--focus8',cap8(1-1.6*a))
   card.style.setProperty('--outside8',cap8((a-.65)*3.3)*entry)
   card.style.setProperty('--shade8',(.23*side).toFixed(3))
   card.style.pointerEvents=a<1.53?'auto':'none'
   card.lastElementChild.style.textAlign=d<0?'right':'left'
  })
 }
 function go(p,instant=false){
  cancelAnimationFrame(spin)
  target=Math.round(p)
  selectSlide(mod8(target,N))
  const from=position,delta=target-from
  if(reduced.matches||instant||Math.abs(delta)<.002){position=target;draw();return}
  const start=performance.now(),duration=330+Math.min(290,Math.abs(delta)*220)
  function step(now){
   const t=cap8((now-start)/duration)
   position=from+delta*(1-Math.pow(1-t,3.55))
   draw()
   if(t<1)spin=requestAnimationFrame(step)
  }
  spin=requestAnimationFrame(step)
 }
 sync8=town=>{const i=albums8.findIndex(a=>a.town===town);if(i>=0)go(position+nearest(i,position),true)}
 function cancelDrag(){
  if(!drag)return
  if(stage.hasPointerCapture(drag.id))stage.releasePointerCapture(drag.id)
  drag=null;stage.classList.remove('drag8')
 }
 frames.forEach((card,i)=>{
  card.onclick=e=>{
   if(discard&&e.detail>0){discard=false;return}
   if(active===i){go(target,true);openProjectSite13(albums8[i].town,card)}
   else go(position+nearest(i,position))
  }
  dots[i].onclick=()=>go(position+nearest(i,position))
 })
 all('[data-spin]').forEach(b=>b.onclick=()=>go(target+Number(b.dataset.spin)))
 $('#seeAll').onclick=()=>showAlbum8('',null)
 on(area,'keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
  e.preventDefault();cancelDrag()
  if(e.key==='Home'||e.key==='End')go(position+nearest(e.key==='Home'?0:N-1,position))
  else go(target+(e.key==='ArrowRight'?1:-1))
 })
 on(stage,'pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  discard=false
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,speed:0,moved:false}
 })
 on(stage,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved){
   if(Math.max(Math.abs(dx),Math.abs(dy))<6)return
   if(Math.abs(dx)<Math.abs(dy)){cancelDrag();return}
   stage.setPointerCapture(e.pointerId)
   cancelAnimationFrame(spin);drag.origin=position;drag.moved=true
   discard=true;stage.classList.add('drag8')
  }
  const elapsed=e.timeStamp-drag.time
  if(elapsed>0){drag.speed=(e.clientX-drag.last)/elapsed;drag.time=e.timeStamp;drag.last=e.clientX}
  if(!reduced.matches){position=drag.origin-dx/distance;draw()}
 })
 function endDrag(e){
  if(!drag||drag.id!==e.pointerId)return
  const gesture=drag;cancelDrag()
  if(!gesture.moved)return
  if(e.type==='pointercancel'){go(target);return}
  const dx=e.clientX-gesture.x
  const velocity=e.timeStamp-gesture.time<95?gesture.speed:0
  const dir=Math.sign(dx||velocity)
  const pages=Math.max(1,Math.round(Math.abs(dx)/distance))
  const turn=Math.abs(dx)>Math.min(distance*.17,65)||Math.abs(velocity)>.36
  go(turn?Math.round(gesture.origin)-dir*pages:Math.round(gesture.origin))
 }
 on(window,'pointerup',endDrag)
 on(window,'pointercancel',endDrag)
 on(window,'blur',()=>{if(drag){cancelDrag();go(target)}})
 on(stage,'wheel',e=>{
  if(e.ctrlKey||drag)return
  const horizontal=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX
  if(!horizontal||(!e.shiftKey&&Math.abs(horizontal)<=Math.abs(e.deltaY)))return
  e.preventDefault()
  const gap=e.timeStamp-lastWheel;lastWheel=e.timeStamp
  if(gap>190)go(target+Math.sign(horizontal))
 },{passive:false})
 const lead=$('.leadphoto'),leadImg=$('.leadphoto img')
 const morphNodes=all('#diensten .tile:first-child,#diensten figure img,#servicePicture,.bridge>img')
 function scroll(){
  scrollFrame=0
  const vh=innerHeight,rect=stage.getBoundingClientRect(),hr=lead?.getBoundingClientRect()||rect
  const rects=morphNodes.map(el=>el.getBoundingClientRect())
  const soft=x=>{const t=cap8(x);return t*t*(3-2*t)}
  const still=reduced.matches
  const opened=still?1:soft((vh-rect.top)/Math.min(vh*.52,height*.94))
  const leaving=still?0:soft((-rect.top+vh*.14)/height)
  if(opened!==entry||leaving!==exit){entry=opened;exit=leaving;draw()}
  const pct=still?0:cap8((window.scrollY||0)/Math.max(1,hr.height))
  if(leadImg)leadImg.style.transform=pct?'translate3d(0,'+(pct*6)+'%,0) scale('+(1+pct*.125)+')':''
  morphNodes.forEach((el,i)=>{
   const r=rects[i]
   const delay=Math.min(vh*.14,r.height*.28)
   const progress=still?1:soft((vh-r.top-delay)/Math.min(vh*.57,r.height*.84||1))
   const t=1-progress
   el.style.clipPath=t?'inset('+(t*3)+'% '+(t*11)+'% round '+(t*Math.min(r.height*.24,94))+'px)':''
  })
 }
 function requestScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(scroll)}
 const resize=()=>{size();draw();requestScroll()}
 on(window,'scroll',requestScroll,{passive:true})
 on(window,'resize',resize,{passive:true})
 on(reduced,'change',()=>{go(target,true);requestScroll()})
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(requestScroll):null
 observer?.observe(detail)
 size();go(Math.max(0,albums8.findIndex(a=>a.town===chosenTown13)),true);scroll()
 teardown8=()=>{
  controller.abort();observer?.disconnect();cancelDrag();cancelAnimationFrame(spin);cancelAnimationFrame(scrollFrame)
  sync8=()=>{};teardown8=()=>{}
 }
}
function showAlbum8(town,source){
 const album=albums8.find(a=>a.town===town)
 currentAlbum8=town
 projectView=album?album.list:albums8.flatMap(a=>a.list)
 const bounds=source?.getBoundingClientRect()
 openPic(0)
 if(album)sync8(town)
 if(bounds&&!reduced.matches&&viewer.animate){
  const pos='inset('+[bounds.top,innerWidth-bounds.right,innerHeight-bounds.bottom,bounds.left].map(x=>Math.max(0,x)+'px').join(' ')+' round 18px)'
  viewer.animate([{clipPath:pos},{clipPath:'inset(0px 0px 0px 0px round 0px)'}],{duration:480,easing:'cubic-bezier(.22,.74,.18,1)'})
 }
}
function openPic(n){
 index=mod8(n,projectView.length)
 const p=projectView[index],part=p.part.split('-')[0],caption=part[0].toUpperCase()+part.slice(1)
 const initial=!viewer.open
 const focus=document.activeElement?.id
 if(initial){
  viewer.innerHTML=`<div class="lightbar"><div aria-live="polite" aria-atomic="true"></div><button class="circle" aria-label="Galerij sluiten" id="dismiss">${cross}</button></div>
  <div class="bigPhoto"></div><button id="prev" class="circle" aria-label="Vorige foto">${left}</button><button class="circle" id="next" aria-label="Volgende foto">${arrow}</button>
  <div class="towns">${nodes([{town:''},...albums8],a=>'<button class="'+(a.town?'':'all8')+'" data-town="'+a.town+'">'+(a.town||'Alle foto’s')+'</button>')}</div>`
  $('#dismiss').onclick=()=>viewer.close()
  $('#prev').onclick=()=>movePic(-1);$('#next').onclick=()=>movePic(1)
  all('[data-town]',viewer).forEach(b=>b.onclick=()=>showAlbum8(b.dataset.town,null))
 }
 $('.lightbar>div').innerHTML='<a class="pv12" href="'+U('project-'+p.town.toLowerCase())+'">Project '+p.town+' '+rise+'</a><span>'+caption+' · '+(index+1)+' / '+projectView.length+'</span>'
 $('.bigPhoto').innerHTML=photo(p.key,caption+' in '+p.town)
 all('[data-town]',viewer).forEach(b=>{
  const selected=b.dataset.town===currentAlbum8
  b.classList.toggle('chosen',selected);b.setAttribute('aria-pressed',selected)
 })
 if(initial)viewer.showModal()
}
function movePic(n){openPic(index+n)}
let touchStart=null
viewer.ontouchstart=e=>{touchStart=e.touches.length===1?e.touches[0]:null}
viewer.ontouchend=e=>{
 if(!touchStart)return
 const dx=e.changedTouches[0].clientX-touchStart.clientX,dy=e.changedTouches[0].clientY-touchStart.clientY
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))movePic(dx>0?-1:1)
 touchStart=null
}
viewer.ontouchcancel=()=>{touchStart=null}

function offer(){
 return `<section id="offerte" class="wrap sand split5"><div>${label('Gratis en vrijblijvend')}<h2>Vertel ons over <em>uw plannen.</em></h2><p>We nemen persoonlijk contact met u op om uw project te bespreken en een plaatsbezoek af te spreken.</p><div class="calls"><a href="tel:+3213335335">013 33 53 35 ${rise}</a><a href="mailto:info@dimac.be">info@dimac.be ${rise}</a></div></div>
 <form id="request">
 <label class="wide">Voor- en achternaam<input autocomplete="name" name="naam" required pattern=".*[^ ].*" maxlength="120"></label>
 <label>Telefoonnummer<input type="tel" autocomplete="tel" name="tel" required minlength="7"></label>
 <label>E-mailadres<input type="email" autocomplete="email" name="email" required></label>
 <label>Postcode<input inputmode="numeric" name="postcode" autocomplete="postal-code" pattern="[1-9][0-9]{3}" required title="Vul vier cijfers in"></label>
 <label>Gemeente<input name="gemeente" autocomplete="address-level2" required pattern=".*[^ ].*"></label>
 <div class="wide"><div class="fieldlabel">Gewenste werkzaamheden</div><div id="picked"></div>
 <details id="selectwork"><summary>Werkzaamheden kiezen</summary><div>${nodes(routes,([t],i)=>'<fieldset><legend>'+t+'</legend>'+nodes(group(i),s=>'<label><input type="checkbox" name="werk" value="'+s.key+'" '+(curr?.key===s.key?'checked':'')+'>'+s.title+'</label>')+'</fieldset>')}<label><input type="checkbox" name="werk" value="anders">Andere werkzaamheden</label></div><button type="button" class="thin" id="done">Keuze bevestigen</button></details><div role="alert" id="need"></div></div>
 <label class="wide">Korte omschrijving (optioneel)<textarea rows="3" name="vraag" maxlength="4000"></textarea></label>
 <label class="wide policy12"><input type="checkbox" required> Ik las de <a href="/privacy/" target="_blank" rel="noopener">privacyverklaring</a>.</label>
 ${requestExtras14}
 <button type="submit" class="cta wide">Offerte aanvragen ${arrow}</button>
 </form><div hidden id="thanks" role="status" tabindex="-1"><h3>Uw offerteaanvraag is geregistreerd.</h3><p></p><button class="thin" id="again">Nieuwe aanvraag ${arrow}</button></div></section>`
}
function wireForm(){
 const f=$('#request'),picker=$('#selectwork'),need=$('#need')
 function refresh(){
  const checked=all('[name=werk]:checked',f)
  $('#picked').innerHTML=nodes(checked,c=>'<button type="button" aria-label="Verwijder '+c.parentNode.textContent+'">'+c.parentNode.textContent+cross+'</button>')
  all('#picked button').forEach((b,i)=>b.onclick=()=>{checked[i].checked=false;refresh()})
  $('#selectwork summary').textContent=checked.length?'Keuze aanpassen':'Werkzaamheden kiezen'
  if(checked.length)need.textContent=''
 }
 refresh()
 picker.onchange=refresh
 $('#done').onclick=()=>{picker.open=false;picker.querySelector('summary').focus()}
 const submitOffer14=bindRequest14(f)
 f.onsubmit=async e=>{
   e.preventDefault()
   if(!f.querySelector('[name=werk]:checked')){need.textContent='Kies minstens één werk.';picker.open=true;picker.querySelector('summary').focus();return}
   const receipt=await submitOffer14(offerData14(f))
   if(!receipt||!f.isConnected)return
   $('#thanks p').textContent=receipt.text
   f.hidden=true;$('#thanks').hidden=false;$('#thanks').focus();jumpTo('offerte')
 }
 $('#again').onclick=()=>{f.reset();picker.open=false;refresh();f.hidden=false;$('#thanks').hidden=true;jumpTo('offerte')}
}
function related(){return `<section class="wrap more5 reveal5">${label('Verder kijken')}<h2>Ook interessant <em>voor u.</em></h2>${nodes((curr?.page?curr.page.related.map(i=>work[i]):curr?.key==='badkamerrenovatie'?work.filter(s=>['sanitairwerken','vloer-en-tegelwerken','ventilatiesystemen'].includes(s.key)):group(cat).filter(s=>s!==curr).slice(0,3)),s=>link(s.key,s.title+rise))}</section>`}
function legalLinks12(){return '<div class="legalLinks12">'+link('privacy','Privacy')+link('voorwaarden','Algemene voorwaarden')+link('cookies','Cookies')+'</div>'}
function footer(){return footerSite13()}
const checks10=[
 // Plaats in de maquette (x,y,z), kijkrichting, aanbevolen beeldhoek
 ['Dak en aansluitingen','We bekijken de zichtbare dakbedekking en de aansluitingen rond de schoorsteen. We letten op verschoven pannen en sporen van insijpeling.',-3.42,-1.47,5.37,0,-13],
 ['Ramen en beglazing','We kijken naar het raamprofiel, de beglazing en de aansluiting met de muur. Vochtsporen rond een raam kunnen aanleiding geven tot verder onderzoek.',2.90,-3.69,1.58,0,17],
 ['Gevel en metselwerk','We letten op scheuren, verweerde voegen en verkleuringen. Bij opvallende scheuren geven we aan of een stabiliteitsingenieur nodig is.',.02,-3.625,4.35,0,-5],
 ['Isolatie en aanbouw','We bekijken waar de aanbouw aansluit op de woning. Zichtbare details, plannen en het EPC helpen ons inschatten wat al geïsoleerd is. Verborgen lagen blijven onzeker.',-1.68,-2.94,3.02,311,320],
 ['Dakgoten en afvoer','We volgen de zichtbare weg van het regenwater langs de goot en afvoerbuis. We letten op lekkages, losse aansluitingen en vochtsporen op de gevel.',4.91,3.69,3.29,142,146],
 ['Vocht en infiltratie','Bij de overgang van terras naar woning bekijken we het niveauverschil, de dorpels en mogelijke vochtsporen. Een zichtbare plek toont niet altijd de oorzaak.',-2.74,3.7,.52,180,193],
 ['Verwarming','We bekijken de aanwezige warmtebron en de zichtbare aansluitingen. We bespreken de ouderdom, het onderhoud en de beschikbare documenten.',-5.76,1.49,.77,270,249],
 ['Ventilatie','We gaan na hoe lucht wordt aan- en afgevoerd. We bekijken de zichtbare roosters en bespreken waar u condensatie of schimmel opmerkt.',5.13,.26,2.55,90,76],
 ['Sanitair en leidingen','We bekijken de zichtbare waterleidingen, afvoeren en aansluitingen. Onder een wastafel letten we bijvoorbeeld op leksporen en verkleuring.',3.45,-.66,1.01,null,30],
 ['Elektriciteit','We bekijken het verdeelbord, de zichtbare installatie en het beschikbare keuringsverslag. Een officiële elektrische keuring gebeurt door een keuringsorganisme.',-.39,-2,.94,null,66],
 ['Vloeren en ondergrond','We letten op niveauverschillen, scheuren en verzakkingen. Aan een drempel zien we soms iets van de vloeropbouw. We breken geen vloer open.',-2.01,-1.12,.25,null,-18],
 ['Muren en indeling','Welke ruimtes wilt u verbinden? We bekijken de indeling en wijzen mogelijke draagmuren aan. Voor een constructieve ingreep kan een stabiliteitsstudie nodig zijn.',1.47,1.08,1.41,null,-34],
 ['Keuken en afvoer','We kijken naar de bereikbare aansluitingen van spoelbak en toestellen. We vragen ook naar terugkerende verstoppingen en eerdere lekken.',-2.38,2.66,1.08,null,146]
]
const exterior10=checks10.findIndex(c=>c[5]===null)
function scanPage10(c){
 const turn=icon('M7 5C3 6 1 8 1 11c0 3 4 5 10 5h4m-3-3 3 3-3 3M17 5c4 1 6 3 6 6 0 1-1 2-2 3')
 const group=(title,from,to)=>'<optgroup label="'+title+'">'+nodes(checks10.slice(from,to),(p,i)=>'<option value="'+(from+i)+'">'+p[0]+'</option>')+'</optgroup>'
 const choices=group('Buiten',0,exterior10)+group('Binnen',exterior10,checks10.length)
 return `<section class="scan10" id="woning">
  <div class="first11"><div class="scanIntro">${label('DIMAC Woningscan')}
   <h1 tabindex="-1">${c.title}</h1>
   <p><span class="introAsk11">Een woning op het oog of plannen voor uw eigen huis? </span>Draai de woning en kies een plusje om te zien wat we controleren.</p>
  </div>
  <div class="model10" role="group" aria-label="Draaibare voorbeeldwoning">
   <div class="modes10"><button aria-pressed="true" data-mode="0">Buiten</button><button aria-pressed="false" data-mode="1">Binnen</button></div>
   <div class="orbit10" tabindex="0" role="slider" aria-label="Woning draaien" aria-valuemin="0" aria-valuemax="359" aria-valuenow="347" aria-describedby="hint10">
    <canvas width="1088" height="912" class="house10" aria-hidden="true"></canvas>
   </div>
   <div class="pins10">${nodes(checks10,([name],i)=>`<button hidden class="point10" aria-label="${name}" title="${name}" aria-pressed="false" aria-controls="reading10" data-cp="${i}"><span>${icon('M5 12h14M12 5v14')}</span></button>`)}</div>
   <div class="rotate10"><button class="circle" aria-label="Woning naar links draaien" data-turn="-1">${left}</button>
   <span id="hint10">${turn} Sleep om te draaien</span><button class="circle" aria-label="Woning naar rechts draaien" data-turn="1">${arrow}</button></div>
  </div>
  <button class="read11" aria-controls="reading10">Bekijk dit controlepunt ${down}</button></div><div class="reading10" id="reading10">
   <div class="rTop"><span id="count10">Controlepunt 01 / 13</span><span class="rArrows"><button aria-label="Vorig controlepunt" data-jump="-1">${left}</button><button aria-label="Volgend controlepunt" data-jump="1">${arrow}</button></span></div>
   <div class="readSel"><h3></h3>${down}<select aria-label="Kies een controlepunt">${choices}</select></div>
   <div aria-live="polite" aria-atomic="true"><span class="sr"></span><p></p></div>
  </div>
  <div class="scanCtas ctas">${external(c.action+' '+rise,c.link,'cta')}${action('meer',c.jump+' '+down,'thin')}</div>
 </section>
 <section class="scanCompare wrap split5" id="meer"><div>${label(c.jump)}<h2>Welke scan <em>past bij u?</em></h2><p>De gratis Quickscan vertrekt van uw antwoorden. Bij een plaatsbezoek bekijken we wat zichtbaar en bereikbaar is. De voorbeeldwoning toont mogelijke controlepunten. We breken niets open.</p></div><div>
 ${nodes(c.list,([title,desc,price,url,cta],i)=>`<details ${i===0?'open':''}><summary>${title}<span>${price}</span></summary><p>${desc}</p>${external(cta+' '+rise,url,'thin')}</details>`)}
 <small>Prijzen inclusief 21% btw. Bij een plaatsbezoek in Limburg of Vlaams-Brabant kunt u voor €125 extra het dak met een drone laten bekijken.</small></div></section>
 ${story10(true)}${anchors()}
 <section class="scanExit"><div>${label('DIMAC Renovaties')}<h2>Al concrete <em>renovatieplannen?</em></h2><p>U kiest zelf wie de werken uitvoert. Wilt u uw plannen met ons bespreken? We komen vrijblijvend ter plaatse.</p>${link('renoveren','Ontdek onze renovaties '+arrow,'cta')}</div>${photo('reno')}</section>`
}
let life10=null,source10=null
const scanSteps10=[
 ['Uw vragen','Wat wilt u weten vóór u koopt of renoveert? Verzamel de plannen, het EPC en beschikbare verslagen. We bespreken waar u vooral op wilt letten.'],
 ['De rondgang','We bekijken de zichtbare delen van de woning, binnen en buiten. We wijzen de aandachtspunten aan en bespreken wat verder onderzoek vraagt.'],
 ['Het rapport','U ontvangt een digitaal overzicht van onze vaststellingen en de prioriteiten voor uw renovatie. Bij Woningscan Plus krijgt u ook fotodocumentatie.']
]
function story10(scan=false){
 const list=scan?scanSteps10:steps
 const images=scan?['24','inspect13','report13']:['stage1','tape14','stage3','stage4','stage5','6']
 const subjectsZ={stage1:'Het eerste gesprek met een koppel over hun renovatieplannen',tape14:'De breedte van een opening wordt opgemeten met een rolmeter',stage3:'Bespreking van de offerte',stage4:'Hout en tegelstalen voor de materiaalkeuze',stage5:'Vakmensen bouwen een scheidingswand op de werf',6:'De afgewerkte keuken bij de oplevering',24:'Detail van de gevel en het raam van een woning',inspect13:'Een vochtmeter tegen de muur naast het raam',report13:'Een voorbeeld van een woningrapport'}
 const title=scan?'Van plaatsbezoek <em>tot rapport.</em>':'Zo verloopt <em>uw renovatie.</em>'
 return `<section class="wrap story10 sand" id="aanpak">
 <div>${label(scan?'De Woningscan ter plaatse':'Onze aanpak')}<h2>${title}</h2></div>
 <div class="storyGrid"><div class="still10"><div class="storyImages">${nodes(images,(k,i)=>photo(k,'Sfeerbeeld · '+subjectsZ[k],'scene14 '+(/^[0-9]/.test(k)?'ruimte'+k:k)+(i===0?' here10':'')).replace('<img loading="lazy" ','<img loading="lazy" aria-hidden="'+(i!==0)+'" '))}
 <span aria-hidden="true"><i class="soortZ">Sfeerbeeld</i>　<b>01</b> / ${two8(list.length)}</span></div></div>
 <div class="storyRows">${nodes(list,([name,text],i)=>`<div class="chapter10${i===0?' now10':''}"><span>${two8(i+1)}</span><div><h3><button type="button" aria-pressed="${i===0}">${name}</button></h3><p>${text}</p></div></div>`)}
 <div class="ctas">${scan?action('meer','Vergelijk de scans '+arrow,'cta'):quote()}</div></div>
 </div></section>`
}
function foot10(scan=false){
 const content=footer()
 if(!scan)return content
 return content.replace(navLinks(),action('woning','Voorbeeldwoning')+action('meer','Vergelijk scans')+action('aanpak','Onze aanpak'))
}

function prepareFigures11(strip,signal){
 if(!strip||reduced.matches)return ()=>{}
 const waiting=new Set(strip.children)
 const total=strip.querySelector('[data-total]')
 let tick=0
 function complete(){
  cancelAnimationFrame(tick)
  waiting.clear()
  strip.classList.remove('stage11')
  if(total)total.textContent='+100'
 }
 function count(delay){
  const starts=performance.now()+delay+35
  let previous=-1
  function frame(now){
   const progress=cap8((now-starts)/900)
   const value=Math.floor(100*(1-(1-progress)**3))
   if(value!==previous)total.textContent='+'+value
   previous=value
   if(progress<1)tick=requestAnimationFrame(frame)
  }
  total.textContent='+0'
  tick=requestAnimationFrame(frame)
 }
 signal.addEventListener('abort',()=>cancelAnimationFrame(tick),{once:true})
 reduced.addEventListener('change',complete,{once:true,signal})
 strip.classList.add('stage11')
 return viewport=>{
  if(!waiting.size||window.scrollY<=0)return
  const bounds=strip.getBoundingClientRect()
  if(bounds.top>=viewport||bounds.bottom<=0)return
  const arriving=[]
  for(const item of waiting){
   const rect=item.getBoundingClientRect()
   if(rect.bottom>0&&rect.top+Math.min(24,rect.height*.25)<viewport)arriving.push(item)
  }
  arriving.forEach((item,i)=>{
   waiting.delete(item)
   const delay=110*i
   item.style.setProperty('--lag11',delay+'ms')
   item.classList.add('arrived11')
   if(total&&item.contains(total))count(delay)
  })
 }
}

function run10(scan=false){
 const life=life10=new AbortController(),signal=life.signal
 const head=$('header'),h2s=all('#detail h2'),facts=$('.facts'),end=$('#detail footer'),chapters=all('.chapter10'),images=all('.storyImages>img.scene14')
 const mark=$('.storyImages b'),transition=$('.bridge')||$('.scanExit')||end,modelArea=$('.model10')
 let raf=0,active=0
 const revealFigures=prepareFigures11(facts,signal)
 if(scan)mountHouse10(signal)
 const watch=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   const el=entry.target
   watch.unobserve(el)
   if(reduced.matches)continue
   if(el===modelArea){
    el.animate?.([{opacity:0,transform:'scale(.96) translateY(15px)'},{opacity:1,transform:'none'}],{duration:820,easing:'ease-out'})
   }else{
    el.animate?.([{opacity:0,clipPath:'inset(-10% -10% 110% -10%)',transform:'translateY(24px)'},{opacity:1,clipPath:'inset(-10% -10% -24% -10%)',transform:'translateY(0)'}],{duration:730,easing:'cubic-bezier(.24,.7,.21,1)'})
   }
  }
 },{rootMargin:'0px 0px -7% 0px',threshold:.08})
 ;[...h2s,modelArea].filter(Boolean).forEach(el=>watch.observe(el))
 const mouse=matchMedia('(hover:hover) and (pointer:fine)')
 all('.rpage .cta').forEach(el=>{
  el.addEventListener('pointermove',ev=>{
   if(reduced.matches||!mouse.matches||ev.pointerType!=='mouse')return
   const b=el.getBoundingClientRect()
   el.style.translate=Math.max(-6,Math.min(6,(ev.clientX-b.x-b.width/2)*.063))+'px '+(ev.clientY-b.y-b.height/2)*.145+'px'
  },{signal})
  ;['pointerleave','blur','pointerdown'].forEach(type=>el.addEventListener(type,()=>{el.style.translate=''},{signal}))
 })
 const fadeNodes=all('.scanExit>img')
 const showStep13=pick=>{
  active=pick
  images.forEach((im,i)=>im.classList.toggle('here10',i===pick))
  chapters.forEach((el,i)=>{
   el.classList.toggle('now10',i===pick)
   el.querySelector('button').setAttribute('aria-pressed',String(i===pick))
  })
  mark.textContent=two8(pick+1)
  images.forEach((v,j)=>v.setAttribute('aria-hidden',String(j!==pick)))
 }
 chapters.forEach((el,i)=>el.addEventListener('click',()=>showStep13(i),{signal}))
 function update(){
  raf=0
  const vh=innerHeight,small=innerWidth<=760,r=transition.getBoundingClientRect(),box=end.getBoundingClientRect()
  const current=chapters.map(el=>el.getBoundingClientRect())
  const still=reduced.matches
  const focus=small?Math.min(vh*.64,470):Math.min(440,vh*.47)
  let pick=0
  current.forEach((rect,i)=>{if(rect.top<=focus)pick=i})
  if(active!==pick)showStep13(pick)
  revealFigures(vh)
  head.classList.toggle('floats10',window.scrollY>65)
  const reveal=still?1:cap8((vh-r.top-vh*.07)/Math.min(vh*.7,r.height*.84))
  transition.style.setProperty('--tone10',reveal.toFixed(3))
  transition.classList.toggle('on10',reveal>.49)
  fadeNodes.forEach(el=>el.style.clipPath=reveal===1?'':'inset(0 '+(1-reveal)*9+'% round '+(1-reveal)*70+'px)')
  const hidden=still?0:1-cap8((vh-box.top)/Math.min(box.height,vh*.7))
  end.style.setProperty('--roll10',(hidden*Math.min(125,box.height*.38)).toFixed(2)+'px')
 }
 const schedule=()=>{if(!raf)raf=requestAnimationFrame(update)}
 window.addEventListener('scroll',schedule,{passive:true,signal})
 window.addEventListener('resize',schedule,{passive:true,signal})
 reduced.addEventListener('change',schedule,{signal})
 const resize=new ResizeObserver(schedule)
 resize.observe(detail)
 signal.addEventListener('abort',()=>{
  head.classList.remove('floats10');watch.disconnect();resize.disconnect();cancelAnimationFrame(raf)
 },{once:true})
 update()
 if(source10){
  const first=source10
  source10=null
  const dest=$(scan?'.orbit10':'.leadphoto')
  if(dest&&!reduced.matches&&hashNow()===first.hash&&performance.now()-first.when<1600){
   const b=dest.getBoundingClientRect()
   if(b.top<innerHeight&&b.width>0){
    const ghost=new Image()
    ghost.className='flight10';ghost.src=first.src;ghost.alt=''
    Object.assign(ghost.style,{width:b.width+'px',height:b.height+'px',left:b.left+'px',top:b.top+'px'})
    document.body.append(ghost)
    const a=first.rect
    const frames=[{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px) scale('+a.width/b.width+','+a.height/b.height+')',borderRadius:'16px',opacity:1},{transform:'none',opacity:1,borderRadius:scan?'60px':'0px',offset:.73},{transform:'none',opacity:0}]
    const fx=ghost.animate(frames,{duration:735,easing:'cubic-bezier(.22,.74,.18,1)'})
    fx.onfinish=fx.oncancel=()=>ghost.remove()
    signal.addEventListener('abort',()=>{fx.cancel();ghost.remove()},{once:true})
   }
  }
 }
}
document.addEventListener('click',e=>{
 source10=null
 if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||reduced.matches)return
 const a=e.target.closest('a[href^="/"]')
 if(!a||!body.classList.contains('rpage')||hashOf(a)===hashNow())return
 let img=a.querySelector('img')
 if(!img&&a.closest('.bridge,.scanExit'))img=a.closest('.bridge,.scanExit').querySelector('img')
 if(a.matches('.serviceLine')&&innerWidth>760)img=$('#servicePicture img')
 if(!img&&a.closest('#mega'))img=$('#preview img')
 if(!img||img.closest('.detailZ,.techZ,.inspZ,.meetZ,.storyImages,.plan13'))return
 const rect=img.getBoundingClientRect()
 if(rect.width>0&&rect.bottom>0&&rect.top<innerHeight)source10={rect,src:img.src,hash:hashOf(a),when:performance.now()}
},true)
function renderScan10(move){
 const cfg=data.woningscan
 body.className='deep rpage blue'
 window.scrollTo(0,0);gate.hidden=true;detail.hidden=false
 document.title='Woningscan — DIMAC'
 nav.innerHTML=`${link('renoveren','Renovaties','wideScan')}${action('aanpak','Onze aanpak','wideScan')}${action('meer','Vergelijk scans')}<button id="sContact">Contact</button>${external('Quickscan '+rise,quick,'cta wideScan')}`
 $('#sContact').onclick=()=>$('[data-dialog="contact"]').click()
 detail.innerHTML=scanPage10(cfg)+scanFAQ12()+foot10(true);$('#meer').insertAdjacentHTML('afterend','<div id="aanvraag" hidden></div>');scanNav12();compare13()
 $('.footlogo a').setAttribute('aria-label','DIMAC – terug naar keuze')
 if(move)$('#detail h1').focus({preventScroll:true})
 run10(true);drag12($('.reading10'),true)
}

function renderScreen(move=false){
 if(block12())return;
 life10?.abort(); life10=null
 teardown8()
 if(viewer.open)viewer.close()
 if(modal.open)modal.close()
 hideMenu();nav.replaceChildren();ob?.disconnect()
 let key=keyOf(location.pathname,location.search)
 $('header').classList.remove('floats10')
 if(extraRoute141(key)||route12(key))return
 if(key.startsWith('pakket-')){const id=key.slice(7);if(qs12.getPackage(id)){booking12(id);return}}
 if(key==='projecten'||key==='intake'||key==='pakketten'){let a=key;key=a==='pakketten'?'woningscan':a==='intake'?'totaalrenovaties':'renoveren';requestAnimationFrame(()=>jumpTo(a==='pakketten'?'meer':a==='intake'?'offerte':'realisaties'))}
 curr=work.find(s=>s.key===key)
 cat=curr?curr.g:routes.findIndex(r=>r[1]===key)
 if(key==='woningscan'){renderScan10(move);return}
 if(key!=='renoveren'&&cat<0){original(move);return}
 body.className='deep rpage'
 window.scrollTo(0,0)
 gate.hidden=true;detail.hidden=false
 document.title=(curr?.title||routes[cat]?.[0]||'Renovaties')+' — DIMAC'
 setupHeader()
 detail.innerHTML=renoSite13()
  if(move)$('#detail h1').focus({preventScroll:true})
 const titleEl=$('.serviceTitle')
 if(titleEl){
  const longest=Math.max(...titleEl.textContent.split(/\s+/).map(w=>w.length))
  const lengthClass=longest>=18?'longName':longest>=14?'mediumName':''
  if(lengthClass)titleEl.classList.add(lengthClass)
 }
 $('.explore')?.setAttribute('aria-label','Naar DIMAC in cijfers')
 $('.footlogo a').setAttribute('aria-label','DIMAC – terug naar keuze')
 all('.serviceLine').forEach((a,i)=>{a.onmouseenter=a.onfocus=()=>$('#servicePicture').innerHTML=photo(group(cat)[i].img)})
 setupSite13()
 if(cat===0&&!curr)total12()
 wireForm()
 run10()
 if('IntersectionObserver' in window&&!reduced.matches){
  ob=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible5');ob.unobserve(e.target)}}),{rootMargin:'100px'})
  all('.reveal5').forEach(s=>ob.observe(s))
 }
}

const esc12=t=>String(t??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
function closeMenu12(){
 $('#drop12')?.remove()
 $('#menu12')?.setAttribute('aria-expanded','false')
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('#drop12')){closeMenu12();$('#menu12')?.focus()}
})
document.addEventListener('click',e=>{
 const a=e.target.closest('a'), pop=e.target.closest('[data-pop]')
 if(pop){hideMenu();closeMenu12();$('[data-dialog="'+pop.dataset.pop+'"]').click();return}
 if(e.target.closest('#lock12'))return
 if(block12()){e.preventDefault();e.stopImmediatePropagation();return}
 if($('#drop12')&&!e.target.closest('#menu12'))closeMenu12()
},true)
function drag12(el,scan=false){
 const h=document.createElement('button');h.className='grip12';h.setAttribute('aria-label','Informatiepaneel hoger of lager plaatsen');el.prepend(h)
 let y=0,d=0,base=0
 const key=scan?'--shift':'--lift'
 const set=v=>{el.classList.toggle("dropped12",!scan&&v>innerHeight*.28);el.style.setProperty(key,Math.max(-innerHeight*(scan?.32:.21),Math.min(innerHeight*(scan?.08:.42),v))+'px')}
 h.onpointerdown=e=>{h.setPointerCapture(e.pointerId);base=parseFloat(el.style.getPropertyValue(key))||0;y=e.clientY;d=0;el.classList.add('sliding12')}
 h.onpointermove=e=>{if(!h.hasPointerCapture(e.pointerId))return;d=e.clientY-y;set(base+d)}
 h.onpointerup=h.onpointercancel=e=>{el.classList.remove('sliding12');if(Math.abs(d)<4)return
  let v=base+d;set(v<-innerHeight*.085?-innerHeight*(scan?.22:.18):v>innerHeight*.1&&!scan?innerHeight*.38:0)}
 h.onclick=e=>{if(!e.detail||Math.abs(d)<4)set((parseFloat(el.style.getPropertyValue(key))||0)!==0?0:-innerHeight*.18)}
 h.onkeydown=e=>{if(['ArrowUp','ArrowDown','Home'].includes(e.key)){e.preventDefault();set(e.key==='Home'?0:e.key==='ArrowUp'?-innerHeight*.18:innerHeight*.35)}}
}
const menuBtn12=()=>`<button id="menu12" aria-label="Menu" aria-expanded="false">${icon('M2 7h20M2 16h20')}</button>`
function menu12(inner){
 const m=$('#menu12')
 m.onclick=()=>{
  if($('#drop12')){$('#drop12').remove();m.setAttribute('aria-expanded','false');return}
  m.setAttribute('aria-expanded','true')
  nav.insertAdjacentHTML('beforeend','<div id="drop12">'+inner+'</div>')
 }
}
function scanNav12(){
 let links=link('renoveren','Renovaties')+action('aanpak','Onze aanpak','')+action('meer','Vergelijk scans','')+action('scanfaq12','Vragen','')+'<button data-pop="over">Over DIMAC</button><button data-pop="contact">Contact</button>'
 nav.innerHTML='<div class="navwide12">'+links+'</div>'+link('quickscan','Quickscan '+rise,'cta')+menuBtn12()
 menu12(links)
}
function route12(k){
 let p=Object.keys(projects).find(t=>'project-'+t.toLowerCase()===k)
 if(!p&&!['verhaal','contact','privacy','cookies','voorwaarden','quickscan'].includes(k))return false
 window.scrollTo(0,0);gate.hidden=true;detail.hidden=false
 if(k==='quickscan'){mount12();return true}
 const noct=false
 body.className='deep rpage extra12'+(noct?' blue':'')
 const links=link('renoveren','Renovaties')+link('woningscan','Woningscan')+link('projecten','Projecten')+link('verhaal','Over DIMAC')
 nav.innerHTML='<div class="navwide12">'+links+'</div>'+link('contact','Contact '+rise,'cta')+menuBtn12()
 menu12(links)
 const map={verhaal:story12,contact:contact12,privacy:()=>law12(0),cookies:()=>law12(1),voorwaarden:()=>law12(2)}
 detail.innerHTML='<div class="sub12">'+(p?project12(p):map[k]())+'</div>'+footer()
 $('.footlogo a').setAttribute('aria-label','Naar het keuzescherm')
 document.title=$('#detail h1').innerText.replace(/\s+/g,' ')+' — DIMAC'
 $('#detail h1').setAttribute('tabindex','-1');$('#detail h1').focus({preventScroll:true})
 if(k==='contact')wireContact12()
 if(p)wireProject12(p)

 return true
}
function scanFAQ12(){
 return `<section class="wrap split5" id="scanfaq12"><div>${label('Goed om te weten')}<h2>Vaak gestelde<br><em>vragen.</em></h2></div><div>${rows([['Wat is het verschil met een Quickscan?','De gratis Quickscan vertrekt van uw antwoorden. Bij een Woningscan bekijken we de zichtbare en bereikbare onderdelen ter plaatse.'],['Welke onderdelen onderzoekt DIMAC?','We bekijken de bouwschil, vochtsporen en zichtbare installaties. We breken niets open. Een plaatsbezoek vervangt geen wettelijke keuring, EPC of asbestattest.'],['Kan ik een dak laten bekijken met een drone?',qs12.DRONE_OPTION.condition+' De toeslag bedraagt '+qs12.formatEuro(qs12.DRONE_PRICE)+' inclusief btw.'],['Is een aanvraag al een afspraak?','We nemen eerst contact op om de situatie en de planning te bespreken. U betaalt niets online.'],['Wat kan ik voorbereiden?','Leg beschikbare plannen, offertes, keuringsattesten en informatie over eerdere werken klaar.']])}</div></section>`
}
const field12=(t,n,type='text')=>`<label>${t}<input name="${n}" type="${type}" required autocomplete="off" ${type==='tel'?'minlength="7"':''} maxlength="120"></label>`
const pick12=(t,n,values)=>`<label>${t}<select name="${n}" required>${nodes(values,v=>`<option value="${v[0]}">${v[1]}</option>`)}</select></label>`
const policy12=()=>`<label class="policy12"><input type="checkbox" required> Ik las de <a href="/privacy/" target="_blank" rel="noopener">privacyverklaring</a>.</label>`
const who12=()=>field12('Voor- en achternaam','naam')+field12('E-mailadres','mail','email')+field12('Telefoonnummer','tel','tel')
const building12=()=>field12('Straat en huisnummer','straat')+field12('Postcode en gemeente','plaats')+pick12('Woningtype','type',[['open','Open bebouwing'],['halfopen','Halfopen bebouwing'],['rij','Rijwoning'],['app','Appartement'],['ander','Andere']])+pick12('Situatie','sit',[['eigen','Eigen woning'],['koop','Mogelijke aankoop']])
const note12=(txt='Toelichting (optioneel)')=>`<label>${txt}<textarea rows="3" maxlength="4000" name="bericht" ${txt.includes('optioneel')?'':'required'}></textarea></label>`
const scanOptions12=()=>pick12('Kies uw pakket','pakket',qs12.PHYSICAL_PRODUCTS.map(x=>[x.id,x.name+' · '+qs12.formatEuro(x.price)]))+`<label class="policy12"><input type="checkbox" name="drone"> Drone-dakscreening (+${qs12.formatEuro(qs12.DRONE_PRICE)})</label><small>${qs12.DRONE_OPTION.condition}</small><div class="price12" aria-live="polite"></div>`
function pricing12(form){
 const price=form.querySelector('.price12'); if(!price)return
 const update=()=>{
  const pkg=qs12.getPackage(form.elements.pakket.value)
  const drone=form.elements.drone
  drone.disabled=!pkg?.droneAllowed
  if(drone.disabled)drone.checked=false
  if(!pkg){price.textContent='Kies een beschikbaar pakket.';return}
  price.innerHTML='Totaal incl. btw <strong>'+qs12.formatEuro(qs12.scanTotal(form.elements.pakket.value,form.elements.drone.checked))+'</strong>'}
 form.elements.pakket.onchange=form.elements.drone.onchange=update;update()
}
function contact12(){return `<section class="wrap split5 contact14page"><div>${label('Contact · Diest')}<h1>Vertel ons over<br><em>uw plannen.</em></h1><p>Een woning op het oog of al een project in gedachten? We luisteren graag naar uw vragen.</p><div class="lines12"><a href="tel:+3213335335">013 33 53 35 ${rise}</a><a href="mailto:info@dimac.be">info@dimac.be ${rise}</a><a target="_blank" rel="noopener" href="https://maps.google.com/?q=Schansstraat+8+3290+Diest">Schansstraat 8, 3290 Diest ${rise}</a></div><p>DIMAC BV · BE 0479.917.693</p><figure class="fotoContact14">${photo('schaffen-woonruimte','Woonruimte na een renovatie van DIMAC in Schaffen')}</figure></div><form class="form12" id="contact12">${pick12('Waarover wilt u ons spreken?','topic',[['3','Een algemene vraag'],['2','Renovaties'],['1','Woningscan']])}<div class="cond12"></div>${who12()+policy12()+requestExtras14+primary12('Verstuur mijn vraag','send12')}</form></section>`}
const cover12=(key,kicker,title,copy,extra='')=>`<section class="cover lead"><div class="leadphoto">${photo(key,kicker)}</div><div class="leadcopy">${label(kicker)}<h1>${title}</h1><p>${copy}</p>${extra}</div></section>`
function story12(){return storySite13()}
function project12(town){
 const ps=projectList13(town), first=ps[0],parts=[...new Set(ps.map(p=>p.part.split('-')[0]))],words=parts.join(', ').replace(/, ([^,]+)$/,' en $1')
 const services={woonruimte:'renovatie-benedenverdieping',keuken:'keukenrenovatie',badkamer:'badkamerrenovatie',trap:'binnenschrijnwerk',gevel:'gevelrenovatie',terras:'terrassen'}
 const others=townsSite13,next=others[(others.indexOf(town)+1)%others.length]
 return cover12(first.key,'Realisaties · '+two8(others.indexOf(town)+1)+' / 05','Project <em>'+town+'.</em>','Bekijk de '+words+' van dit project in '+town+'.','<div class="ctas">'+action('album12','Foto’s bekijken '+down,'cta')+link('projecten','Alle projecten','thin')+'</div>')+`<section class="wrap" id="album12">${label('DIMAC · '+town)}<h2>Van dichtbij <em>bekeken.</em></h2><div class="album12">${nodes(ps,(p,i)=>`<button data-img="${i}">${photo(p.key,p.part.split('-')[0]+' in '+town)}<span>${p.part.split('-')[0]} ${rise}</span></button>`)}</div>
 <div class="btns12">${nodes(parts,p=>{const s=work.find(s=>s.key===services[p]);return s?link(s.key,s.title+' '+rise,'under12'):''})}</div></section>
 <section class="wrap sand"><h2>Iets gelijkaardigs <em>in gedachten?</em></h2><div class="btns12">${link('contact','Bespreek uw project '+rise,'primary12')+link('project-'+next.toLowerCase(),'Volgend project · '+next+' '+arrow,'under12')+link('projecten','Alle projecten','under12')}</div></section>`
}
function wireProject12(town){
 chosenTown13=town;animateProject13(town);albums8=townsSite13.map(t=>({town:t,list:projectList13(t)}))
 all('[data-img]').forEach(b=>b.onclick=()=>{showAlbum8(town,b);openPic(+b.dataset.img)})
}
function total12(){
 $('#realisaties').insertAdjacentHTML('beforebegin',totalSite13())
}
function law12(i){
 const p=legal12[i]
 return `<section class="lawhero12 wrap">${label('DIMAC · '+qs12.LEGAL_POLICY.updated.split('-').reverse().join('/'))}<h1>${p.title}</h1><p>${esc12(p.intro)}</p>${legalLinks12()}</section>
 <section class="wrap law12"><div><details open><summary>Inhoud</summary>${nodes(p.sections,([t],j)=>action('legal-'+j,t,''))}</details><button data-print141 class="under12">Afdrukken ${rise}</button></div><div>${nodes(p.sections,([t,s],j)=>`<article id="legal-${j}">${label(two8(j+1))}<h3>${esc12(t)}</h3>${nodes(s.split('\n\n'),v=>'<p>'+esc12(v)+'</p>')}</article>`)}</div></section>`
}
function compare13(){
 const node=$('#meer'),rec=result12?.v23.recommendation
 const products=[{id:'quickscan',name:'Quickscan',price:0},...qs12.PHYSICAL_PRODUCTS]
 node.className='scanCompare wrap offers13'
 node.innerHTML=`<div>${label('Online of ter plaatse')}<h2>Welke scan <em>past bij u?</em></h2>
 <p>${rec&&qs12.getPackage(rec.productId)?esc12(outcomeFirst13(rec.motivation)):'Kies voor een eerste online indicatie of laat uw woning ter plaatse bekijken.'}</p></div>
 <div class="plans13">${nodes(products,(p,i)=>{
 const chosen=p.id===rec?.productId
 const items=[['Op basis van uw antwoorden','Aandachtspunten per bouwdeel','Persoonlijke documentenmap'],['Bezoek aan de woning','Visuele controle van bereikbare delen','Digitaal rapport met prioriteiten'],['Uitgebreider plaatsbezoek','Rapport met fotodocumentatie','Persoonlijk renovatiestappenplan']][i]
 return `<article class="plan13 ${chosen?'advised13':''}"><div>${photo(['report13','35','tech13'][i],['Voorbeeld van een woningrapport','Sfeerbeeld · zicht op de gevel en het dak van een woning','Sfeerbeeld · detail van de technische ruimte en de leidingen in een woning'][i])}${chosen?'<span>Voor u aanbevolen</span>':''}</div>
 <div><small>${i?'Ter plaatse':'Online'}</small><h3>${p.name}</h3><strong>${i?qs12.formatEuro(p.price):'Gratis'}</strong>
 <ul>${nodes(items,t=>'<li>'+t+'</li>')}</ul>${link(i?'pakket-'+p.id:'quickscan',(i?'Kies dit pakket':result12?'Mijn resultaat':Q12.current?'Scan hervatten':'Gratis starten')+' '+arrow,chosen?'primary12':'thin')}</div></article>`
 })}</div>
 <div class="drone13">${photo('drone13','Sfeerbeeld van een drone boven een dak')}<div><b>Drone-dakscreening · optioneel + €125</b><p>${esc12(qs12.DRONE_OPTION.condition)} Alle prijzen zijn inclusief btw.</p></div></div>
 <p class="quote13">Weet u al welke werken u wilt uitvoeren? ${link('intake','Vraag een gratis renovatieofferte aan '+rise,'under12')}</p>`
}
const pcode13=()=>'<label>Postcode van de woning<input name="postcode" type="text" inputmode="numeric" pattern="[1-9][0-9]{3}" required maxlength="4" title="Vul een Belgische postcode van vier cijfers in."></label>'
const readValues13=(f,values)=>{
 for(const el of f.elements)if(el.name&&el.name!=='website'&&el.type!=='radio')values[el.name]=el.type==='checkbox'?el.checked:el.value
}
const putValues13=(f,values)=>{
 for(const el of f.elements)if(el.name&&el.name!=='website'&&values[el.name]!==undefined){
  if(el.type==='checkbox')el.checked=!!values[el.name]
  else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===values[el.name]))el.value=values[el.name]
 }
}
function wireContact12(){
 const f=$('#contact12'),t=f.elements.topic,box=$('.cond12'),btn=$('#send12')
 const submitContact14=bindRequest14(f)
 const state=contactDraft13
 if(state.topic)t.value=state.topic
 putValues13(f,{naam:profile13.voornaam,mail:profile13.mail,...state})
 function update(){
  const topic=+t.value
  box.innerHTML=(topic===1?`<div class="ask13"><b>Wilt u een bezoek laten uitvoeren?</b><p>U kunt hier vrijblijvend een vraag stellen. Een Woningscan ter plaatse is betalend.</p>${link('pakketten','Vergelijk de pakketten '+rise,'under12')}</div>`:topic===2?pick12('Hoe kunnen we u helpen?','doel',[['vraag','Ik heb een vraag'],['offerte','Ik wil een gratis renovatieofferte']])+`<div id="works13">${pick12('Welke werken overweegt u?','werk',[['','Kies de werken'],...work.map(w=>[w.key,w.title]),['anders','Andere werken']])+pcode13()+field12('Gemeente','gemeente')}</div>`:'')+note12('Uw vraag of toelichting')
  putValues13(f,{postcode:profile13.postcode,...state})
  if(f.elements.doel)f.elements.doel.onchange=sync
  sync()
 }
 function sync(){
  const quote=f.elements.doel?.value==='offerte'
  if($('#works13')){
   $('#works13').hidden=!quote
   all('input,select',$('#works13')).forEach(el=>el.disabled=!quote)
  }
  f.elements.bericht.required=!quote
  btn.innerHTML=(quote?'Gratis offerte aanvragen':'Verstuur mijn vraag')+arrow
 }
 f.oninput=()=>readValues13(f,state)
 t.onchange=()=>{readValues13(f,state);update()}
 update()
 f.onsubmit=async e=>{
  e.preventDefault()
  const receipt=await submitContact14(contactData14(f))
  if(!receipt||!f.isConnected)return
  f.innerHTML=requestDone14(receipt)+link('keuze','Terug naar keuze','under12')
  contactDraft13={}
  f.querySelector('.success12').focus()
 }
}
// Enkel foto's van werkelijk afgebeelde ruimtes aan een dienst koppelen.
const partSite13=['woonruimte keuken','woonruimte','woonruimte keuken',null,null,null,null,'badkamer','keuken','badkamer woonruimte',null,'trap',null,null,null,'badkamer',null,null,null,null,null,null,null,null,null,null,'gevel','gevel',null,null,null,null,null,'terras','terras']
function examplesSite13(){
 const wanted=(curr?partSite13[work.indexOf(curr)]:['woonruimte keuken gevel','badkamer keuken trap',null,'gevel',null,'terras'][cat])?.split(' ')
 if(!wanted)return []
 const used=new Set(curr?[curr.img,curr.page?.second,'schaffen-badkamer']:[routes[cat]?.[2]])
 return townsSite13.flatMap(town=>{
  const p=projectList13(town).find(p=>wanted.includes(p.part.split('-')[0])&&!used.has(p.key))
  return p?[p]:[]
 }).slice(0,3)
}
function projectJump13(name,cls){
 return cat<0||examplesSite13().length?action('realisaties',name,cls):link('projecten',name,cls)
}
function chosenSite13(){
 const list=examplesSite13()
 if(!list.length)return ''
 return `<section class="wrap reveal5 gallery13" id="realisaties"><div>${label('Realisaties')}<h2>Uit onze <em>projecten.</em></h2></div><div class="examples13">${nodes(list,p=>`<article><a href="/projecten/${p.town.toLowerCase()}/">${photo(p.key,p.part.split('-')[0]+' in '+p.town)}<span>${p.town}${rise}</span></a><button class="thin" data-photo13="${p.key}">Foto’s bekijken ${arrow}</button></article>`)}</div></section>`
}
function faqSite13(items){
 return `<section class="wrap split5 reveal5" id="vragen"><div>${label('Veelgestelde vragen')}<h2>Over <em>${curr.title.toLowerCase()}.</em></h2></div><div>${rows(items,true)}</div></section>`
}
function compactApproach13(){
 return `<section class="wrap sand compact13 reveal5" id="aanpak">${label('Onze aanpak')}<h2>Van uw vraag tot <em>oplevering.</em></h2>
 <div>${nodes([['Plaatsbezoek','We bekijken de werken bij u ter plaatse en bespreken uw wensen.'],['Gratis offerte','U ziet per onderdeel wat we voorstellen en hoeveel het kost.'],['Uitvoering','Eén contactpersoon volgt de werken op tot we samen het resultaat bekijken.']],([h,t],i)=>`<div><small>0${i+1}</small><h3>${h}</h3><p>${t}</p></div>`)}</div></section>`
}
function scanIntro13(){
 return `<section class="wrap scanIntro13">${label('Woningscan')}<h2>Twijfelt u over <em>de eerste stap?</em></h2><p>Een Woningscan is een afzonderlijk, betalend bezoek. Voor een gratis offerte over concrete werken hebt u geen scan nodig.</p>${link('woningscan','Ontdek de Woningscan '+rise,'thin')}</section>`
}
function renoSite13(){
 if(cat<0)return topSection()+anchors()+services()+why()+gallery()+approach()+bridge()+`<section class="wrap miniStory13" id="over">${label('Over DIMAC')}<h2>Het begon met <em>eigen panden.</em></h2>${link('verhaal','Ontdek ons verhaal '+rise,'thin')}</section>`+faq()+offer()+footer()
 if(!curr)return topSection()+services()+chosenSite13()+(cat===0?'':compactApproach13())+faq()+([0,3,4].includes(cat)?scanIntro13():'')+offer()+footer()
 const relevant=[0,1,2,3,24,25,27,28,31].includes(work.indexOf(curr))
 return '<div class="service13">'+topSection()+services()+chosenSite13()+faq()+compactApproach13()+related()+(relevant?scanIntro13():'')+'</div>'+offer()+footer()
}
function setupSite13(){
 detailZ()
 if($('.wheel'))setupWheel8()
 else{
  albums8=townsSite13.map(t=>({town:t,list:projectList13(t)}))
  all('[data-photo13]').forEach(b=>b.onclick=()=>{
   const p=photos.find(v=>v.key===b.dataset.photo13)
   showAlbum8(p.town,b.closest('article').querySelector('img'))
   openPic(projectList13(p.town).indexOf(p))
  })
 }
 if(cat===2&&!curr){
  const items=all('.serviceLine')
  Object.entries({0:'Elektriciteit en domotica',3:'Sanitair',4:'Verwarming en binnenklimaat',9:'Energie en laden'}).forEach(([i,t])=>{
   items[i].insertAdjacentHTML('beforebegin','<h3 class="serviceGroup13">'+t+'</h3>')
  })
 }
}

function kennismakenZ(){
 return `<section class="introZ"><div class="copyZ">${label('Ons verhaal · DIMAC')}<h1>Eerst onze panden.<br><em>Vandaag ook die van u.</em></h1>
 <p>Onze eerste renovaties deden we voor eigen rekening. Elke keuze over de indeling, de technieken en het budget moesten we zelf maken.</p>
 <p>Vandaag bespreken we diezelfde keuzes met u, van het eerste plaatsbezoek tot de afwerking.</p>
 <div class="ctas">${action('tijd13','Ontdek ons verhaal '+down,'thin')}${link('contact','Contact '+rise,'thin')}</div></div>
 <figure class="serieZ">
 <div class="kaderZ">${photo('portretZ','Portret van de zaakvoerder van DIMAC','hoofdfotoZ')}</div>
 <figcaption class="onderschriftZ">De zaakvoerder van DIMAC</figcaption></figure></section>`
}
function detailZ(){
 const vloer=curr?.key==='vloer-en-tegelwerken', terras=curr?.key==='terrassen'
 if(!vloer&&!terras)return
 const v=$('#diensten .split5 figure')
 if(!v)return
 const f=v.querySelector('img'),c=v.querySelector('figcaption')
 const details=vloer?[
 ['schulen-woonruimte','Vloer in de woonruimte in Schulen · DIMAC'],['stage4','Sfeerbeeld · materiaalkeuze'],['7','Sfeerbeeld · aansluiting van parket en tegels'],['schaffen-woonruimte','Afgewerkte woonruimte in Schaffen · DIMAC']
 ]:[
 ['paal-terras','Terras in Paal · DIMAC'],['stage4','Sfeerbeeld · stalen vergelijken'],['paal-terras-2','Terras ter hoogte van de woning in Paal · DIMAC'],['c3','Sfeerbeeld · afgewerkt terras']
 ]
 const regels=all('#diensten .split5 details')
 const wijzig=i=>{const [key,label]=details[i]||details[0];f.src=pics[key];f.alt=label;c.textContent=label}
 regels.forEach((el,i)=>el.addEventListener('toggle',()=>wijzig(el.open?i:regels.findLastIndex(d=>d.open))))
 wijzig(0)
}

function storySite13(){
 const milestones=[
  ['2003','Eigen panden','In en rond Diest kopen, renoveren en verkopen we onze eerste panden. Voor elk gebouw begint het met dezelfde vraag. Wat kunnen we behouden en wat moeten we eerst aanpakken?','paal-gevel','Gevel in Paal'],
  ['2013','Aan de slag voor klanten','Ook eigenaars schakelen ons in voor hun renovatie. Onze eigen vakmensen en vaste partners stemmen de verschillende werken op elkaar af. U hebt één aanspreekpunt.','schaffen-trap','Trap in Schaffen'],
  ['Vandaag','Ook vóór de aankoop','Sommige kopers ontdekken pas na de aankoop hoeveel werk hun woning vraagt. Met de Woningscan brengen we de zichtbare aandachtspunten al vroeger in kaart. Vanuit Diest werken we in Limburg en Vlaams-Brabant.','schulen-woonruimte','Woonruimte in Schulen']]
 return kennismakenZ()+
 `<section id="tijd13" class="wrap timelineSite13"><div class="timeLinks13">${nodes(milestones,([time],i)=>action('jaar13'+i,time,''))}</div>
 ${nodes(milestones,([time,title,copy,key,cap],i)=>`<article id="jaar13${i}"><div><small>${time}</small><h2>${title}<em>.</em></h2><p>${copy}</p>${i===2?link('woningscan','Naar Woningscan '+rise,'thin'):link('project-'+key.split('-')[0],'Bekijk dit project '+rise,'thin')}</div><figure>${photo(key,cap)}<figcaption>DIMAC · ${cap}</figcaption></figure></article>`)}
 <div class="btns12">${link('renoveren','Renovaties '+arrow,'primary12')+link('woningscan','Woningscan '+arrow,'primary12')+link('contact','Contact','under12')}</div></section>`
}
if(pics.charge13)work[23].img='charge13'
if(pics.tech13)routes[2][2]='tech13'
function linkSecondaries(){const secondary13={4:'roof13',5:'stage4',6:'9',8:'paal-keuken',14:'10',16:'tech13',17:'tech13',18:'tech13',21:'roof13',23:'20',25:'roof13',26:'c1',28:'vochtplekken13',29:'stage5',30:'c2',31:'stage5',32:'27',37:'stage4'}
Object.entries(secondary13).forEach(([i,k])=>{if(pics[k])work[i].page.second=k})

// Navigatie, pop-ups en gemeenschappelijke paginavoet
}
const siteMenu13=document.createElement('dialog')
siteMenu13.id='siteMenu13'
siteMenu13.setAttribute('aria-label','Hoofdmenu')
body.append(siteMenu13)
const handset13=icon('M5 3h4l2 5-2.6 2.4a14 14 0 0 0 5.2 5.2L16 13l5 2v4a2 2 0 0 1-2 2C10 20 4 14 3 5a2 2 0 0 1 2-2Z')
const mailSite13=icon('M3 5h18v14H3z M3 6l9 7 9-7')
const pinSite13=icon('M12 22S4.5 15 4.5 10a7.5 7.5 0 0 1 15 0c0 5-7.5 12-7.5 12Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0')
const upSite13=icon('M12 21V4m-7 7 7-7 7 7')
function contactSite13(){
 return `<a href="tel:+3213335335">${handset13}013 33 53 35</a><a href="mailto:info@dimac.be">${mailSite13}info@dimac.be</a><a href="https://maps.google.com/?q=Schansstraat+8+3290+Diest" rel="noopener" target="_blank">${pinSite13}<span>Schansstraat 8, 3290 Diest</span>${rise}</a>`
}
all('[data-dialog]').forEach(btn=>btn.onclick=()=>{
 const story=btn.dataset.dialog==='over'
 const blue=body.classList.contains('blue')
 $('#modal-body').innerHTML=`<div class="tag">DIMAC · Diest</div><h2 id="modal-title">${story?'Over DIMAC':'Contact'}</h2>`+(story?
  `<figure>${photo('schulen-woonruimte','Gerenoveerde woonruimte in Schulen')}<figcaption>Project Schulen</figcaption></figure><p>We renoveren sinds 2003 onze eigen panden en sinds 2013 ook die van klanten. ${blue?'Die ervaring nemen we mee bij elk woningbezoek.':'Vanuit Diest werken we in Limburg en Vlaams-Brabant.'}</p>${link('verhaal','Ontdek ons verhaal '+rise,'solid')}`:
  `<p>${blue?'Een vraag over uw scan of rapport?':'Uw plannen bespreken of een vraag stellen?'}</p><div class="contactSite13">${contactSite13()}</div>${link('contact','Naar het contactformulier '+rise,'solid')}`)
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
})
function showSiteMenu13(trigger){
 const start=!body.classList.contains('deep'),scan=!!$('#woning')&&!start,renovation=!!$('#renMenu')&&!start
 const menuTitle=start?'DIMAC':scan?'Woningscan':renovation?'Renovaties':'DIMAC'
 const mainLinks=start?link('renoveren','Renovaties '+arrow)+link('woningscan','Woningscan '+arrow):scan?
  action('woning','Voorbeeldwoning','')+action('aanpak','Onze aanpak','')+action('meer','Vergelijk scans','')+action('scanfaq12','Veelgestelde vragen',''):renovation?
  link('renoveren','Alle renovaties')+`<details class="navServices13"><summary>Diensten ${down}</summary>${nodes(routes,([t,k],i)=>`<details name="mobilediensten"><summary>${t}${down}</summary>${link(k,'Overzicht '+arrow)+serviceLinks(i)}</details>`)}</details>`+projectJump13('Projecten','')+action('aanpak','Onze aanpak','')+action('vragen','Veelgestelde vragen',''):
  link('renoveren','Renovaties '+arrow)+link('woningscan','Woningscan '+arrow)+link('projecten','Projecten')
 const primary=renovation?quote():scan?link('quickscan','Gratis Quickscan '+arrow,'cta'):link('contact','Contactformulier '+arrow,'cta')
 const shift=scan?link('renoveren','Naar renovaties '+rise):renovation?link('woningscan','Naar Woningscan '+rise):''
 siteMenu13.innerHTML=`<div class="menuHead13"><strong>${menuTitle}</strong><button aria-label="Menu sluiten" data-hide13 autofocus>${cross}</button></div><div class="menuList13">${mainLinks}<button data-pop="over">Over DIMAC</button>${link('verhaal','Ons verhaal')}<button data-pop="contact">Contact</button>${start?'':link('keuze','Terug naar keuze')}${legalLinks12()}</div><div class="menuFoot13">${shift}${primary}</div>`
 trigger.setAttribute('aria-expanded','true')
 siteMenu13.onclose=()=>{trigger.setAttribute('aria-expanded','false');siteMenu13.replaceChildren()}
 siteMenu13.showModal()
}
window.addEventListener('click',ev=>{
 const trigger=ev.target.closest('#burger,#menu12,#siteStart13')
 if(trigger&&!block12()){
  ev.preventDefault();ev.stopImmediatePropagation()
  if($('#mega'))hideMenu()
  showSiteMenu13(trigger)
  return
 }
 if(siteMenu13.open&&ev.target.closest('button,a'))siteMenu13.close()
 if(ev.target.closest('[data-top13]')){
  window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'})
  $('#detail h1')?.focus({preventScroll:true})
 }
 const toggle=ev.target.closest('[data-foot13]')
 if(toggle)toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')==='false'?'true':'false')
},true)
window.addEventListener('keydown',e=>{if(siteMenu13.open&&e.key.toLowerCase()==='d')siteMenu13.close()},true)
window.addEventListener('hashchange',()=>{if(siteMenu13.open)siteMenu13.close()})
function footerSite13(){
 const col=(title,key,html)=>`<div class="footCol13"><strong>${title}</strong><button data-foot13 aria-expanded="false" aria-controls="foot13-${key}">${title} ${down}</button><div id="foot13-${key}">${html}</div></div>`
 return `<footer class="footSite13"><div class="footInfo13"><div class="footlogo">${link('keuze',brand.innerHTML,'brand')}</div><div class="contactSite13">${contactSite13()}</div></div>
 ${col('Renovaties','renovaties',link('renoveren','Onze diensten')+link('totaalrenovaties','Totaalrenovaties')+link('projecten','Projecten')+($('#renMenu')&&!body.classList.contains('extra12')&&!body.classList.contains('blue')?action('offerte','Gratis offerte aanvragen',''):link('intake','Gratis offerte aanvragen')))}
 ${col('Woningscan','scan',link('quickscan','Gratis Quickscan')+link('woningscan','Voorbeeldwoning')+link('pakketten','Vergelijk scans'))}
 ${col('DIMAC','bedrijf',link('verhaal','Ons verhaal')+link('contact','Contact')+link('keuze','Terug naar keuze'))}
 <div class="footbase"><span>© DIMAC BV · BE 0479.917.693</span>${legalLinks12()}<button data-top13>Naar boven ${upSite13}</button></div></footer>`
}
const townsSite13=['Schaffen','Paal','Diest','Herk-de-Stad','Schulen']
let chosenTown13=townsSite13[0],sourceSite13=null
const projectCovers13={Schaffen:'gevel',Paal:'badkamer-2',Diest:'keuken','Herk-de-Stad':'badkamer',Schulen:'woonruimte'}
function projectList13(town){
 const ps=photos.filter(p=>p.town===town)
 const cover=ps.find(p=>p.part===projectCovers13[town])
 return cover?[cover,...ps.filter(p=>p!==cover)]:ps
}
function openProjectSite13(town,card){
 chosenTown13=town
 if(!reduced.matches)sourceSite13={town,rect:card.getBoundingClientRect(),src:card.querySelector('img').src}
 go12('project-'+town.toLowerCase())
}
function animateProject13(town){
 const start=sourceSite13
 sourceSite13=null
 if(!start||start.town!==town||reduced.matches)return
 const rect=start.rect, dest=$('.leadphoto').getBoundingClientRect()
 const ghost=new Image()
 ghost.alt='';ghost.className='flight10';ghost.src=start.src
 body.append(ghost)
 const pos=r=>({left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
 ghost.animate([{...pos(rect),borderRadius:'16px',opacity:1},{...pos(dest),borderRadius:'0px',opacity:1,offset:.77},{...pos(dest),opacity:0}],{duration:680,easing:'cubic-bezier(.25,.68,.22,1)'}).finished.then(()=>ghost.remove(),()=>ghost.remove())
}
function totalSite13(){
 const tasks=[
  ['Wat kan blijven?','We bekijken de toestand van de woning en bespreken welke onderdelen u wilt behouden.','paal-gevel','Gevel in Paal'],
  ['De indeling','We spreken af welke ruimtes een nieuwe functie krijgen en welke ingrepen daarvoor nodig zijn.','schaffen-woonruimte','Woonruimte in Schaffen'],
  ['De technieken','We leggen de positie van leidingen, afvoer, verwarming en elektriciteit vast vóór de vloeren en wanden dichtgaan.','tech13','Sfeerbeeld · verwarming'],
  ['De afwerking','We stemmen vloer, binnenschrijnwerk en schilderwerk op elkaar af en lopen het resultaat samen na.','diest-woonruimte-2','Woonruimte in Diest']]
 return `<section class="wrap sand totalSite13" id="aanpak">${label('Onze aanpak')}<h2>Van eerste plan tot <em>laatste afwerking.</em></h2>
 <div>${nodes(tasks,([h,t,key,cap],i)=>`<article><figure>${photo(key,cap)}<figcaption>${cap}</figcaption></figure><div><h3>${h}</h3><p>${t}</p></div></article>`)}</div></section>`
}



const legal12=(()=>{const {LEGAL_POLICY,DRONE_OPTION, PHYSICAL_PRODUCTS, VAT_LABEL, formatEuro}=qs12;return [{
      title: "Privacyverklaring",
      intro: "Hoe DIMAC uw persoonsgegevens gebruikt voor uw woningrapport, aanvragen en administratieve opvolging, en welke rechten u heeft.",
      sections: [
        ["Wie is verantwoordelijk?", `${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.country}, ondernemingsnummer ${COMPANY.enterpriseNumber}, btw-nummer ${COMPANY.vatNumber}, is verwerkingsverantwoordelijke voor de Quickscan en haar eigen klanten. Contact: ${COMPANY.email} of ${COMPANY.phone}.\n\nSky-Lens ondersteunt het platform uitsluitend binnen de overeengekomen technische opdracht namens DIMAC en mag uw gegevens niet voor eigen commerciële doeleinden gebruiken.`],
        ["Welke gegevens verwerken wij?", `Bij een geslaagde Quickscan-registratie verwerken wij uw voornaam, e-mailadres, postcode van de woning, antwoorden en woningkenmerken, renovatieplannen en beslistermijn voor zover u die invult. Ook verwerken wij scores, aandachtspunten, adviezen, productaanbevelingen, de opgeslagen rapportsnapshot, rapportnummer en rapportversie.\n\nWij bewaren uw keuze voor commerciële toestemming, eventuele toestemmingsversie en tijdstip, technische verzendstatussen, registratiegebeurtenissen, administratieve status en eventuele opvolgnotities. Voor misbruikpreventie kan een gehashte afleiding van het IP-adres, een uurvenster en aanvraagteller worden verwerkt. Hashing maakt informatie niet automatisch anoniem.\n\nContact-, renovatie- en Woningscan-aanvragen worden na servervalidatie als beveiligde kopie opgeslagen in contact_submissions voordat een providerbericht wordt aangeboden. De kopie bevat de ingevulde gegevens, aanvraagreferentie en verzendstatus. De website opent hiervoor niet uw e-mailprogramma.\n\nWanneer u klant wordt of contact opneemt, verwerken wij daarnaast noodzakelijke correspondentie, afspraken, opdracht- en facturatiegegevens. Bij een fysieke scan kunnen relevante foto's van zichtbare bouwdelen deel uitmaken van het rapport; onnodige persoonsgegevens worden vermeden.`],
        ["Doeleinden en rechtsgronden", "Het gevraagde Quickscan-rapport wordt opgemaakt, opgeslagen en beschikbaar gesteld op basis van uitvoering van de door u gevraagde gratis rapportdienst (artikel 6.1.b AVG). Gegevens die nodig zijn voor het volledige rapport kunnen niet worden weggelaten als u dat rapport wilt ontvangen.\n\nWij beantwoorden aanvragen, bereiden een Woningscan voor, maken afspraken en voeren overeengekomen diensten uit op basis van precontractuele maatregelen of uitvoering van een overeenkomst (artikel 6.1.b AVG). Voor algemene correspondentie buiten een overeenkomst kan het gerechtvaardigd belang om vragen behoorlijk te beantwoorden gelden (artikel 6.1.f AVG).\n\nUitsluitend DIMAC mag u over uw renovatieplannen en passende DIMAC-diensten contacteren wanneer u daarvoor vrijwillig toestemming geeft (artikel 6.1.a AVG waar vereist). Die toestemming is niet nodig voor uw rapport.\n\nOpdrachtadministratie steunt op de overeenkomst; fiscale en boekhoudkundige verwerking op wettelijke verplichtingen (artikel 6.1.b en 6.1.c AVG). Beveiliging en misbruikpreventie steunen op het gerechtvaardigd belang van DIMAC en bezoekers bij een veilige dienstverlening (artikel 6.1.f AVG). Noodzakelijke bewijsgegevens kunnen worden bewaard voor geschillen."],
        ["Uw rapport en e-maillevering", "Uw e-mailadres identificeert uw persoonlijke rapportaanvraag en maakt administratieve opvolging mogelijk. Na geslaagde registratie wordt het rapport opgeslagen, online beschikbaar gesteld en kunt u het als PDF downloaden. Een e-mailbericht dat door een provider is aanvaard, bewijst niet dat het in uw mailbox is afgeleverd. Contactaanvragen worden bewaard, ook wanneer een providerbericht mislukt.\n\nVoor verzending kan de geconfigureerde maildienst de noodzakelijke naam, het e-mailadres, berichtinhoud, PDF-bijlage en technische verzendgegevens namens DIMAC verwerken. Een eventuele interne aanvraagmelding is uitsluitend voor bevoegde ontvangers."],
        ["Vrijwillige commerciële toestemming", "Het vakje voor commerciële opvolging staat standaard uit. Uw keuze wordt bij registratie vastgelegd; het rapport blijft zonder die toestemming beschikbaar.\n\nBij geldige toestemming mag uitsluitend DIMAC u contacteren over uw renovatieplannen en passende DIMAC-diensten. Uw gegevens worden niet aan Sky-Lens of andere entiteiten overgedragen voor hun eigen marketing, prospectie of verkoop. U kunt uw toestemming op elk moment intrekken via " + COMPANY.email + ". Intrekking heeft geen nadelige gevolgen voor uw rapport en maakt eerdere rechtsgeldige verwerking niet onrechtmatig."],
        ["Toegang en technische dienstverleners", "Opgeslagen Quickscan-gegevens zijn bedoeld voor bevoegde DIMAC-beheerders en technisch bevoegde personen voor zover hun noodzakelijke opdracht en toegangsrechten rechtsgeldig zijn geregeld. Quickscan-tabellen zijn niet openbaar toegankelijk.\n\nSupabase wordt gebruikt voor de beveiligde gegevensomgeving en serverfuncties. Een mailprovider kan geactiveerde rapport- en aanvraagberichten verwerken. Sky-Lens verzorgt uitsluitend technisch beheer, ontwikkeling en ondersteuning namens DIMAC binnen de overeengekomen opdracht; zelfstandig commercieel gebruik is niet toegestaan.\n\nDe toepasselijke verwerkersovereenkomsten, subverwerkers, toegang en gegevenslocaties moeten voor deze concrete dienstverlening vóór publieke lancering worden gecontroleerd. Leveranciersdocumentatie op zichzelf bewijst niet dat alle vereiste afspraken voor DIMAC zijn afgesloten."],
        ["Gegevenslocaties en internationale doorgiften", "Deze verklaring belooft niet dat alle gegevens uitsluitend in de Europese Economische Ruimte worden opgeslagen. De concrete opslaglocaties, subverwerkers en mogelijke toegang van buiten de EER moeten vóór publieke lancering voor deze omgeving worden geverifieerd.\n\nDe website laadt haar lettertypen uit lokale bestanden op de website. Voor die lettertypen wordt geen verbinding met Google Fonts gemaakt. Een doorgifte buiten de EER mag alleen plaatsvinden met een geldige grondslag en passende bescherming volgens hoofdstuk V AVG. U kunt informatie over relevante waarborgen vragen via " + COMPANY.email + "."],
        ["Bewaartermijnen", `Quickscan-leads zonder verdere klantrelatie worden maximaal ${LEGAL_POLICY.nonCustomerRetentionMonths} maanden na registratie bewaard. Dit beleid omvat contactgegevens, antwoorden, rapportgegevens, snapshots en opvolggegevens die niet langer nodig zijn.\n\nAutomatische verwijdering na twaalf maanden is momenteel niet aangetoond als actief. Een gecontroleerde verwijderingsprocedure voor alle gekoppelde gegevens moet vóór publieke lancering zijn ingericht en getest. Deze verklaring is geen claim dat een automatische verwijdertaak al bestaat.\n\nVoor klanten worden noodzakelijke gegevens gedurende de klantrelatie en vervolgens alleen voor een gerechtvaardigde wettelijke, administratieve of bewijsperiode bewaard. Factuur- en boekhoudgegevens volgen de wettelijke bewaarplicht. Technische beveiligingsgegevens, leverancierslogs en reservekopieën moeten een afzonderlijke, zo kort mogelijke en gerechtvaardigde bewaartermijn krijgen.`],
        ["Automatische woninganalyse", "De Quickscan verwerkt uw antwoorden automatisch met vaste regels om indicatieve woningscores en adviezen te genereren. De uitkomst steunt op de informatie die u verstrekt en is geen technische inspectie. De rapportgeneratie neemt geen besluit dat op zichzelf rechtsgevolgen voor u heeft of u op vergelijkbare wijze aanzienlijk treft.\n\nU kunt vragen stellen over het rapport of onjuiste persoonsgegevens laten corrigeren via " + COMPANY.email + ". Opgeslagen rapporten bewaren de oorspronkelijke analyse; historische rapporten worden niet stilzwijgend opnieuw berekend."],
        ["Uw privacyrechten", "Voor zover de wettelijke voorwaarden zijn vervuld, heeft u recht op inzage, rectificatie, verwijdering, beperking en gegevensoverdraagbaarheid. U kunt bezwaar maken tegen verwerking op basis van gerechtvaardigd belang en altijd tegen direct marketing. U kunt toestemming op elk moment intrekken.\n\nStuur uw verzoek naar " + COMPANY.email + ". DIMAC kan noodzakelijke aanvullende informatie vragen om uw identiteit te verifiëren. U krijgt in beginsel binnen één maand antwoord. Bij complexe of meerdere verzoeken kan die termijn met maximaal twee maanden worden verlengd; u wordt binnen de eerste maand over de verlenging en redenen geïnformeerd. Wettelijke bewaarplichten en andere toepasselijke uitzonderingen kunnen bepaalde rechten beperken."],
        ["Klachten en browseropslag", "Voor vragen of een privacyklacht kunt u contact opnemen via " + COMPANY.email + ". U kunt ook een klacht indienen bij de Belgische Gegevensbeschermingsautoriteit, Drukpersstraat 35, 1000 Brussel (gegevensbeschermingsautoriteit.be/burger).\n\nDe Quickscan bewaart tijdelijk uw vragenlijstvoortgang in de browsersessie. Beheerderssessies gebruiken browseropslag om veilig aangemeld te blijven. Meer informatie staat in het cookiebeleid. Deze verklaring wordt aangepast wanneer de werkelijke verwerking wijzigt."],
      ],
    },{
      title: "Cookiebeleid",
      intro: "Welke browseropslag DIMAC gebruikt voor de Quickscan en beveiligde beheerderssessies.",
      sections: [
        ["Werkelijk gebruik", "Deze website gebruikt browseropslag voor de Quickscan-voortgang en, bij aangemelde beheerders, de beveiligde sessie. De DIMAC-app verstuurt geen analytics- of marketinggebeurtenissen naar een externe tracker. Daarom is er momenteel geen banner voor niet-noodzakelijke cookies.\n\nDe dataLayer-gebeurtenissen bestaan alleen in het geheugen van de huidige pagina en bevatten geen naam, e-mailadres of ingevulde woningantwoorden. Er zijn geen marketingcookies of externe trackingpixels vanuit de DIMAC-app actief."],
        ["Quickscan-voortgang", `De website gebruikt session storage met de sleutel DIMAC.v141.tab en oudere versiegebonden sleutels voor sessiemigratie. Dit bewaart tijdelijk uw antwoorden, voortgang en starttijd zodat u in dezelfde browsersessie kunt verdergaan. De website wist de huidige voortgang wanneer u opnieuw begint of het volledige rapport bereikt. Naam, e-mailadres en telefoonnummer uit het contactgedeelte worden niet in deze voortgangsopslag bewaard.`],
        ["Beveiligde beheerderssessie", "Bij een aangemelde beheerder gebruikt Supabase lokale browseropslag voor de sessie, met een projectgebonden sleutel volgens het patroon sb-…-auth-token. Dit is nodig voor aanmelding, sessievernieuwing en beheerstoegang, niet voor bezoekersprofilering. Local storage wordt niet automatisch verwijderd wanneer een tab sluit; de sessie blijft tot afmelding, verwijdering of vervanging bestaan. Gewone bezoekers hoeven zich niet aan te melden."],
        ["Gebeurtenissen zonder externe tracking", "De app houdt beperkte gebruiksgebeurtenissen bij in window.dataLayer in het geheugen van de huidige pagina. Er is geen aangesloten tagmanager die deze gebeurtenissen vanuit de app extern verstuurt. De laag plaatst geen cookie en bewaart geen naam, e-mailadres of ingevulde woningantwoorden. De informatie verdwijnt wanneer de pagina opnieuw wordt geladen."],
        ["Lettertypen", "De website gebruikt onder meer de lokaal gehoste lettertypen Manrope en Newsreader. Uw browser hoeft voor deze lettertypen geen verbinding te maken met Google Fonts."],
        ["Uw browseropslag beheren", "U kunt websitegegevens wissen via de privacyinstellingen van uw browser. Dit kan de bewaarde Quickscan-voortgang verwijderen of een beheerderssessie beëindigen. De knop om een nieuwe Quickscan te starten wist de huidige vragenlijstvoortgang. Voor gegevens die na registratie worden opgeslagen, zie de privacyverklaring."],
      ],
    },{
      title: "Algemene voorwaarden",
      intro: "Voor de gratis Quickscan, Woningscan, Woningscan Plus en de optionele drone-dakscreening van DIMAC.",
      sections: [
        ["Onderneming en toepassingsgebied", `${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.country}. Ondernemingsnummer ${COMPANY.enterpriseNumber}; btw-nummer ${COMPANY.vatNumber}. Contact: ${COMPANY.email} of ${COMPANY.phone}.\n\nDeze voorwaarden betreffen uitsluitend de gratis online Quickscan, de betalende Woningscan en Woningscan Plus en de vrijwillige drone-dakscreening. Totaalrenovaties en vastgoedontwikkeling worden via afzonderlijke overeenkomsten geregeld. De online budgetraming is nog niet bestelbaar en valt niet onder dit aanbod. Afwijkende afspraken worden vóór de opdracht schriftelijk overeengekomen. Dwingende wettelijke regels en consumentenrechten blijven gelden.`],
        ["Gratis online Quickscan", "De Quickscan is gratis. Op basis van uw antwoorden worden een persoonlijk woningrapport, een renovatiebarometer en indicatieve aandachtspunten gegenereerd. De kwaliteit van de analyse hangt af van de juistheid en volledigheid van uw informatie.\n\nEr vindt geen technische inspectie ter plaatse plaats. Het rapport is geen wettelijke keuring, officieel attest, technische diagnose of garantie over de toestand, veiligheid of geschiktheid van de woning. Het vervangt geen onderzoek door een bevoegde deskundige. Bij acute gevaarssignalen schakelt u onmiddellijk de passende hulp of deskundige in.\n\nHet rapport kan na een geslaagde registratie online worden bekeken en als PDF worden gedownload. E-maillevering aan gewone bezoekers is nog niet geactiveerd: de huidige verzending blijft beperkt tot toegestane tests. Commerciële toestemming is niet vereist voor het gratis rapport."],
        ["Diensten, prijzen en onderzoeksomvang", `${PHYSICAL_PRODUCTS.map((product) => `${product.name}: ${formatEuro(product.price)} ${VAT_LABEL}`).join("; ")}. Optionele drone-dakscreening: ${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}, uitsluitend bij een fysieke scan.\n\nEr worden geen afzonderlijke verplaatsingskosten aangerekend. DIMAC aanvaardt een opdracht afzonderlijk, rekening houdend met locatie en praktische haalbaarheid. De dienstomvang volgt uit de pakketomschrijving en de bevestigde opdracht. Fysieke inspecties zijn visueel en niet-destructief; alleen bereikbare, zichtbare onderdelen kunnen worden beoordeeld. Destructief onderzoek, officiële keuringen, gespecialiseerde stabiliteitsstudies en asbestonderzoek zijn niet standaard inbegrepen.`],
        ["Aanvraag en contractsluiting", "Een websiteaanvraag is geen definitieve boeking, overeenkomst of betalingsverplichting. Contact- en Woningscan-aanvragen worden na validatie opgeslagen en voor opvolging aan DIMAC aangeboden. Het opslaan of aanbieden van een aanvraag is geen garantie dat een e-mail in een mailbox wordt afgeleverd. DIMAC bevestigt de opdracht en een eventueel bezoek afzonderlijk.\n\nVóór een overeenkomst ontvangt u duidelijke informatie over de dienst, totale prijs, uitvoering, voorwaarden en toepasselijk herroepingsrecht. Er is momenteel geen online bestel- of betalingsproces."],
        ["Uitvoering en rapportlevering", `U zorgt voor toegestane en veilige toegang tot het pand en bezorgt relevante beschikbare documenten. DIMAC beoordeelt onderdelen die binnen de overeengekomen opdracht bereikbaar en zichtbaar zijn.\n\nHet fysieke Woningscan-rapport wordt uiterlijk binnen ${LEGAL_POLICY.reportWorkingDays} werkdagen na het plaatsbezoek digitaal opgeleverd. Werkdagen zijn maandag tot en met vrijdag, met uitzondering van Belgische wettelijke feestdagen. Bij bijzondere omstandigheden informeert DIMAC u en wordt een aangepaste leveringstermijn overeengekomen.`],
        ["Betaling", `Een factuur is betaalbaar binnen ${LEGAL_POLICY.paymentCalendarDays} kalenderdagen na oplevering van het rapport. De betalingsgegevens staan op de factuur. Er vindt momenteel geen online betaling plaats. Deze voorwaarden leggen geen voorschot, administratiekosten, herinneringskosten of boetepercentage op. Eventuele betalingsopvolging moet de toepasselijke wettelijke regels respecteren.`],
        ["Annulering en afspraakwijzigingen", `Deze regeling betreft uitsluitend een definitief bevestigde afspraak. ${LEGAL_POLICY.freeCancellationHours} uur of meer vóór het bezoek kan kosteloos worden geannuleerd. Een voorgestelde compensatie bij annulering korter dan ${LEGAL_POLICY.freeCancellationHours} uur bedraagt ${LEGAL_POLICY.proposedLateCancellationPercent}% van de overeengekomen pakketprijs.\n\nConceptclausule: deze voorgestelde vergoeding is nog niet toepasbaar. Proportionaliteit, evenwichtigheid en een passende wederkerige regeling bij vergelijkbare tekortkomingen door DIMAC moeten vóór publieke publicatie of toepassing juridisch worden beoordeeld. De optionele drone is geen onderdeel van dit voorgestelde beding.\n\nEen afspraak kan kosteloos worden verplaatst wanneer beide partijen akkoord gaan. Het wettelijke herroepingsrecht heeft altijd voorrang; deze regeling mag dat recht niet beperken. Er worden via de website geen automatische annulatiekosten berekend of gefactureerd.`],
        ["Herroepingsrecht voor consumenten", `Bij toepasselijke dienstenovereenkomsten op afstand of buiten de verkoopruimte heeft u als consument in beginsel ${LEGAL_POLICY.withdrawalCalendarDays} kalenderdagen vanaf het sluiten van de overeenkomst om zonder opgave van reden te herroepen. Een vrijblijvende aanvraag doet die termijn niet starten. Ontbreekt wettelijk verplichte informatie, dan geldt de wettelijke verlenging.\n\nU oefent uw recht uit door vóór het einde van de termijn een ondubbelzinnige verklaring naar ${COMPANY.email} of per post naar ${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city} te sturen. Een modelformulier kan worden gebruikt, maar dat is niet verplicht.\n\nWilt u dat de dienstverlening tijdens de herroepingstermijn begint, dan is bij de daadwerkelijke contractbevestiging een afzonderlijk uitdrukkelijk verzoek nodig, met de wettelijk vereiste informatie. Een vrijblijvende aanvraag of marketingvakje houdt geen verzoek tot vervroegde uitvoering of afstand van rechten in. Na een rechtsgeldige start is alleen een evenredige vergoeding verschuldigd wanneer aan de wettelijke voorwaarden is voldaan.\n\nBij volledige uitvoering kan het herroepingsrecht slechts vervallen wanneer aan alle wettelijke voorwaarden is voldaan, waaronder voorafgaande uitdrukkelijke instemming en erkenning dat u na volledige uitvoering uw herroepingsrecht verliest. Bij geldige herroeping betaalt DIMAC ontvangen bedragen zonder onnodige vertraging en uiterlijk binnen veertien kalenderdagen terug, behoudens een rechtsgeldig verschuldigde evenredige vergoeding.`],
        ["Modelformulier voor herroeping", `Dit model is uitsluitend bedoeld voor het herroepen van een reeds gesloten overeenkomst waarop een herroepingsrecht van toepassing is. De weergave op deze pagina verstuurt niets.\n\nAan: ${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.email}.\n\nHierbij deel ik/delen wij (*) u mee dat ik/wij (*) onze overeenkomst betreffende de verrichting van de volgende dienst herroep/herroepen (*):\nDienst: …\nBesteld op (*): …\nNaam van de consument(en): …\nAdres van de consument(en): …\nHandtekening van de consument(en), alleen wanneer dit formulier op papier wordt ingediend: …\nDatum: …\n\n(*) Doorhalen wat niet van toepassing is.`],
        ["Optionele drone-dakscreening", `De drone-optie is vrijwillig, afzonderlijk te kiezen en alleen beschikbaar bij een fysieke Woningscan. DIMAC beslist of de vlucht veilig en wettelijk mogelijk is, rekening houdend met weer, locatie, veiligheid en luchtvaartregels.\n\nWanneer de dienst niet kan worden uitgevoerd, wordt de optie niet aangerekend, tenzij beide partijen een andere regeling of datum overeenkomen. Dronebeelden beoordelen alleen zichtbare onderdelen en bewijzen niet de afwezigheid van verborgen gebreken. Beelden worden alleen voor de overeengekomen beoordeling en rapportage gebruikt; onnodige opnamen van personen of naburige eigendommen worden vermeden.`],
        ["Rapporten en aansprakelijkheid", "Een Woningscan beschrijft zichtbare vaststellingen op het moment van het bezoek binnen de afgesproken onderzoeksomvang. Niet-zichtbare of niet-bereikbare onderdelen en verborgen gebreken kunnen niet volledig worden beoordeeld. Het rapport garandeert niet dat alle gebreken zijn ontdekt en is geen wettelijke keuring of bindende renovatieofferte.\n\nDeze onderzoeksbeperkingen sluiten de wettelijke aansprakelijkheid van DIMAC niet uit. DIMAC blijft verantwoordelijk volgens het toepasselijke recht, waaronder dwingende consumentenregels. Geen bepaling beperkt rechten of aansprakelijkheid die wettelijk niet mogen worden uitgesloten."],
        ["Klachten en toepasselijk recht", `Voor vragen of klachten schrijft u naar ${COMPANY.email}, bij voorkeur met de opdracht- of rapportreferentie en een beschrijving van uw vraag. Belgisch recht is van toepassing, met behoud van eventuele dwingende bescherming die u als consument geniet. Geschillen kunnen worden voorgelegd aan de volgens de wet bevoegde rechtbanken.`],
      ],
    }]})();

function makeSite11(photo) {
 const W=2048, atlas=document.createElement('canvas')
 atlas.width=atlas.height=W
 const c=atlas.getContext('2d',{willReadFrequently:true})
 c.drawImage(photo,0,0,1122,1402)
 let seed=3819
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pi=Math.PI,sin=Math.sin,cos=Math.cos
 c.fillStyle='#fff';c.fillRect(2000,1990,48,58)
 function disk(x,y,r,stops){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  for(const [t,col] of stops)g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 disk(1280,128,125,[[0,'#000f'],[.46,'#000a'],[.8,'#0002'],[1,'#0000']])
 disk(1550,128,122,[[0,'#ffffffff'],[.04,'#fff9'],[.19,'#fff5'],[.5,'#fff1'],[1,'#fff0']])
 // Drie soorten beplanting met vaste, gevarieerde bladstructuur.
 for(let k=0;k<3;k++){
  const cx=1280+290*k,cy=530
  if(k<2){
   disk(cx,cy-119,103,[[0,'#0c1910'],[.85,'#0c170f'],[1,'#0b150c00']])
   for(let j=0;j<3900;j++){
    const a=rand()*2*pi,r=Math.sqrt(rand())*(96+rand()*22)
    const x=r*cos(a),y=r*sin(a)
    const l=7+rand()*19-y*.059-x*.036+4*sin(x/11)*sin(y/14)
    c.fillStyle='hsl('+(k?75+rand()*23:96+rand()*33)+', '+(23+rand()*24)+'%, '+l+'%)'
    c.beginPath();c.ellipse(cx+x,cy+y-120,2+rand()*5,1.3+rand()*2,a+rand(),0,pi*2);c.fill()
   }
  }else{
   for(let j=0;j<960;j++){
    const dx=(rand()-.5)*208,x=cx+(rand()-.5)*83
    const h=235-rand()*111-.6*Math.abs(dx)
    c.strokeStyle='hsl('+(42+rand()*42)+',34%,'+(9+rand()*28)+'%)';c.lineWidth=.9+rand()*2.2
    c.beginPath();c.moveTo(x,cy);c.quadraticCurveTo(cx+.7*dx,cy-h-23,cx+dx,cy-h+rand()*57);c.stroke()
   }
  }
 }
 // Gazon en natuurstenen pad
 function noise(x,y,w,h,base,swing){
  let pixels=c.createImageData(w,h),p=pixels.data
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=(j*w+i)*4, v=rand()*swing+3*Math.sin((i+j)/13)
   p[k]=base[0]+v;p[k+1]=base[1]+v;p[k+2]=base[2]+v;p[k+3]=255
  }
  c.putImageData(pixels,x,y)
 }
 noise(1150,600,850,860,[17,23,11],25)
 c.fillStyle='#0a111a';c.fillRect(0,1490,1944,480)
 noise(16,1504,870,410,[57,52,48],54)
 // Mipniveaus krijgen een gelijkmatige rand bij minificatie
 c.save();c.beginPath();c.rect(1150,600,850,860);c.clip();c.globalCompositeOperation='destination-in'
 const g=c.createRadialGradient(1575,1030,245,1575,1030,424)
 g.addColorStop(0,'#fff');g.addColorStop(.71,'#fffffffa');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(1150,600,850,860);c.restore()
 // Sommige canvas-engines passen destination-in op het hele vlak toe.
 if(!c.getImageData(500,500,1,1).data[3])throw Error('atlas')
 return atlas
}
function geometry11(mode) {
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
 function poly(p,tex,col=[1,1,1],alpha=1){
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
 function exterior(){
  ground()
  const trim='#222129',black='#12131a',edge='#383336',metal='#45434a'
  // Twee snijdende zadeldaken, eigen volume en diepte per gevel
  const left=-1.60,right=5,mid=1.70,bottom=3.76,ridge=8.51,front=-3.6,rear=3.6
  const frontX=x=>left+(x-235)/354*6.6,frontZ=y=>(593-y)/54.15
  const frontRect=(x,y)=>[frontX(x),front,frontZ(y)]
  const verts=[[235,593],[589,593],[589,390],[412,132],[235,390]]
  poly(verts.map(v=>frontRect(...v)),verts.map(v=>uv(...v)),[1.09,1.065,1.08])
  const annexX=x=>-5+(x-49)*3.40/184,annexZ=y=>(589-y)*4.48/239
  const wing=-2.8
  poly([[-5,wing,0],[left,wing,0],[left,wing,4.48],[-5,wing,4.48]],pic(49,350,184,239),[1.13,1.10,1.12])
  // De dagkanten, staalprofielen en dorpels liggen vóór het metselwerk
  function glass(pt,w,h,tex,dir,depth=.075){
   const [x,y,z]=pt,[u,v]=dir,nx=v,ny=-u
   function point(r,k,a){return [x+r*u+nx*k,y+r*v+ny*k,z+a]}
   function component(r,k,a,W,D,H,col){box(...point(r,k,a),u?W:D,u?D:W,H,col)}
   component(0,depth*.49,h/2,w+.078,depth,h+.085,black)
   poly([point(-w/2,depth+.003,0),point(w/2,depth+.003,0),point(w/2,depth+.003,h),point(-w/2,depth+.003,h)],pic(...tex),[1.1,1.08,1.055])
   component(0,depth,-.058,w+.19,.219,.069,'#8e8279')
   component(0,depth,h+.036,w+.117,.14,.038,'#432d26')
   for(const sign of [-1,1])component(w*.495*sign,depth+.012,h*.5,.034,.057,h+.064,black)
   component(0,depth+.012,h*.955,w,.046,.026,black)
  }
  // Contactschaduw aan de dagkanten.
  function eave(x,y,z,X,Y,Z,H){
   const qq=[[x,y,z-H],[X,Y,Z-H],[X,Y,Z],[x,y,z]]
   overlay(qq,square(1265,125,30,123),[1,1,1],.54)
  }
  eave(-5,wing-.013,4.47,-1.6,wing-.013,4.47,.43)
  eave(-5,3.611,4.47,-1.6,3.611,4.47,.48)
  eave(5.013,-3.6,3.76,5.013,3.6,3.76,.70)
  for(const y of [-3.612,3.612])for(const s of [-1,1])eave(mid,y,ridge,mid+s*3.3,y,bottom,.58)
  const mainWindows=[[409,455,133,104],[386,312,99,90],[404,211,24,53],[282,459,68,127]]
  mainWindows.forEach(([x,y,w,h])=>glass([frontX(x+w/2),front,frontZ(y+h)],w/53.64,h/54.15,[x,y,w,h],[1,0]))
  for(const [x,y,w,h] of [[85,467,135,94],[111,358,53,60],[200,358,32,60]])glass([annexX(x+w/2),wing,annexZ(y+h)],w/54.12,h/53.35,[x,y,w,h],[1,0])
  box(-.07,-3.73,.049,1.56,.489,.109,'#958b7e')
  function brickPanel(x,y,z,w,h,side,col){
   const xyz=(a,b)=>[x+side[0]*a,y+side[1]*a,z+b]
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
  poly([[left,rear,bottom-.012],[right,rear,bottom-.012],[mid,rear,ridge]], [uv(235,390),uv(589,390),uv(412,132)],sideA)
  glass([1.98,rear,.305],3.72,2.34,[409,455,132,104],[-1,0])
  glass([-3.37,rear,.33],2.42,2.16,[87,470,129,84],[-1,0])
  glass([-3.33,rear,3.04],1.35,1.18,[112,359,51,59],[-1,0])
  glass([frontX(435.5),rear,frontZ(402)],99/53.64,90/54.15,[386,312,99,90],[-1,0])
  glass([frontX(416),rear,frontZ(264)],24/53.64,53/54.15,[404,211,24,53],[-1,0])
  // Pannendak, windveren, nok en het kilvlak van de zijvleugel
  const slope=(ridge-bottom)/3.3,roofCol=[1.11,1.17,1.26]
  const line=(x,y,z,X,Y,Z,w,col)=>{
   const p=[x,y,z],q=[X,Y,Z],len=Math.hypot(X-x,Y-y),dx=(Y-y)*w/2/len,dy=(x-X)*w/2/len
   const strip=(a,b)=>[ [x+dx*a,y+dy*a,z+b],[X+dx*a,Y+dy*a,Z+b] ]
   let [a,b]=strip(1,0),[c,d]=strip(-1,0),[e,f]=strip(1,-w),[g,h]=strip(-1,-w)
   face([a,b,d,c],col);face([a,b,f,e],trim);face([c,d,h,g],trim);face([e,f,h,g],black)
  }
  const bY=.4,hY=6.49,wingSlope=(hY-4.48)/3.20
  for(const s of [-1,1]){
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
   const wingPt=(x,t)=>[x,bY+s*t*(s>0?.954:1),hY-t*wingSlope]
   for(let j=0;j<2;j++)for(let k=0;k<3;k++){
    const a=j*1.7,b=a+1.7,u=-5.18+k*1.92,v=u+1.92
    poly([wingPt(u,b),wingPt(v,b),wingPt(v,a),wingPt(u,a)],pic(136,267,123,74),roofCol)
   }
   line(...wingPt(-5.18,0),...wingPt(-5.18,3.4),.115,metal)
   line(...wingPt(-5.18,3.4),...wingPt(-1.32,3.4),.119,trim)
   poly([[-5,bY,4.46],[-5,bY+s*3.22,4.46],[-5,bY,hY]], [uv(262,436),uv(358,436),uv(262,342)],sideB)
   cylinder(-4.9,bY+3.26*s,2.15,.049,4.3,trim)
  }
  box(mid,0,ridge+.041,.14,7.64,.13,metal)
  box(-2.57,bY,hY+.004,5.26,.165,.135,metal)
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
  cylinder(4.91,3.68,1.799,.063,3.61,trim)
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
  box(5.04,.26,2.56,.111,.56,.43,black)
  for(let j=0;j<6;j++)box(5.106,.26,2.39+j*.063,.072,.59,.033,metal)
  shade(-5.37,1.72,.004,1.62,2.85,.78)
 }
 if(mode)interior11({box,face,cylinder,shade,ground,plant})
 else exterior()
 return [solid,cut,blend].map(rows=>new Float32Array(rows))
}

function interior11({box,face,cylinder,shade,ground,plant}){
  // De bovenzijde van de vloer ligt op +0,12 m.
  const cream='#f0e2cc', chalk='#fff6e8', wall='#eadcc6', cap='#fff2dd', sand='#c8ad91', oak='#a3734c',
        walnut='#69452e', linen='#ddc7ad', zinc='#525e60', bronze='#ac7241', iron='#2c3234',
        black='#1e2426', glass='#46646c', petrol='#446262', floor=.12
  const slab=(x0,y0,x1,y1,z,c)=>face([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],c)
  const rect=(x,y,z,w,d,c)=>slab(x-w/2,y-d/2,x+w/2,y+d/2,z,c)
  // Afgeronde kuipen, schalen en stoelen bestaan uit opeenvolgende ellipsen.
  function ring(x,y,rings,n=16){
    let prev=null
    for(const [w,d,z,c] of rings){
      const pts=[]
      for(let j=0;j<n;j++){
        const a=Math.PI*2*j/n
        pts.push([x+w*.5*Math.cos(a),y+d*.5*Math.sin(a),z])
      }
      if(prev)for(let j=0;j<n;j++){
        const k=(j+1)%n
        face([prev[j],prev[k],pts[k],pts[j]],c)
      }
      prev=pts
    }
    const last=rings[rings.length-1]
    for(let j=1;j<n-1;j++)face([prev[0],prev[j],prev[j+1]],last[4]||last[3])
  }
  const disk=(x,y,z,r,c,n=12)=>ring(x,y,[[2*r,2*r,z,c]],n)
  function planter(x,y,z,r,h){
    cylinder(x,y,z+r*.56,r,r*1.12,'#ba9270',9)
    disk(x,y,z+r*1.13,r*.87,'#44392c',9)
    plant(x,y,z+r,r*1.62,h)
  }
  ground()
  box(0,.40,.05,10,6.4,.10,'#736557')
  box(1.70,-3.20,.05,6.60,.8,.10,'#736557')
  // Afwisselende planklengtes en licht verschillende tinten van geoliede eik.
  const plank=['#c19469','#cfa477','#c79e76','#bb9067','#c0976f','#c99f77','#c49b71','#c59b75','#cea37b']
  for(let j=0;j<36;j++){
    const y=-3.6+j*.2
    let x=j<4?-1.60:-5, stop=j<17?1.48:5, k=0
    while(x<stop-.001){
      const end=Math.min(stop,x+(k?2.36:1.04+(j*13%21)*.087))
      if(end>x+.01)slab(x+.004,y+.004,end-.004,y+.196,floor,plank[(j*31+k*11+j*k)%plank.length])
      x=end;k++
    }
  }
  // Dagkanten en raamprofielen. De buitenwanden zijn 20 cm dik.
  function wallStrip(ax,ay,bx,by,height=1.35,thick=.20,exterior=false){
    const x=(ax+bx)/2,y=(ay+by)/2,w=bx-ax||thick,d=by-ay||thick
    box(x,y,.5*(height+.10),w,d,height-.10,wall)
    rect(x,y,height+.003,w,d,cap)
    if(exterior){
      const offX=ax===bx?Math.sign(x)*thick*.504:0, offY=ay===by?Math.sign(y)*thick*.504:0
      face([[ax+offX,ay+offY,.08],[bx+offX,by+offY,.08],[bx+offX,by+offY,height],[ax+offX,ay+offY,height]],'#8b5341')
    }
    shade(x,y,floor+.008,w+.68,d+.68,.28)
  }
  // Bouw langs de wandas. Een negatief aantal vakken duidt de voordeur aan.
  function perimeter(horizontal,a,b,fix,openings){
    const strip=(lo,hi,h=1.35)=>{
      if(hi-lo<.001)return
      if(horizontal)wallStrip(lo,fix,hi,fix,h,.20,true)
      else wallStrip(fix,lo,fix,hi,h,.20,true)
    }
    const bar=(u,z,w,h,d,c)=>horizontal?box(u,fix,z,w,d,h,c):box(fix,u,z,d,w,h,c)
    let start=a
    for(const [mid,w,n,sill=.32] of openings){
      const min=mid-w/2,max=mid+w/2
      strip(start,min)
      if(sill>.15)strip(min,max,sill)
      bar(mid,sill+.025,w+.06,.05,.255,sand)
      bar(mid,.5*(1.31+sill),w,1.31-sill,.035,glass)
      bar(mid,1.315,w+.04,.07,.092,iron)
      if(n===-1){
        bar(mid+.15,.735,w-.32,1.21,.078,'#513929')
        bar(mid-.25,.777,.038,.52,.153,bronze)
        bar(min+.30,.742,.055,1.22,.117,iron)
      }
      const m=Math.abs(n)
      for(let j=0;j<=m;j++)bar(min+j*w/m,(1.35+sill)*.5,.047,1.35-sill,.092,iron)
      start=max
    }
    strip(start,b)
  }
  perimeter(true,-5,-1.6,-2.70,[[-3.25,2.50,3,.43]])
  perimeter(true,-1.60,5,-3.50,[[-.05,1.25,-1,.12],[2.9,2.47,3,.49]])
  perimeter(true,-5,5,3.50,[[-2.42,1.88,2,1.11],[2.88,3.38,4,.13]])
  perimeter(false,-2.60,3.40,-4.90,[[-1.35,1.52,2,.8]])
  perimeter(false,-3.40,3.40,4.90,[[-1.84,1.15,1,.96],[1.53,2.19,3,.32]])
  wallStrip(-1.5,-3.5,-1.5,-2.8,1.35,.20,true)
  wallStrip(-.77,-3.4,-.77,-.49,1.35,.14)
  wallStrip(1.48,-3.4,1.48,-2.25,1.35,.14)
  wallStrip(1.48,-1.36,1.48,1.63,1.35,.14)
  wallStrip(1.48,-.14,4.8,-.14,1.35,.14)
  // Inkom met verdeelbord, deurmat en eiken trap.
  rect(-.03,-2.96,.135,1.19,.66,'#605043')
  rect(-.03,-2.96,.143,1.11,.58,'#997759')
  box(-.603,-1.99,.922,.19,.91,.808,iron)
  for(let j=0;j<3;j++)for(let k=0;k<6;k++){
    const z=.69+j*.223,y=-2.325+k*.134
    face([[-.50,y-.06,z-.082],[-.50,y+.06,z-.082],[-.50,y+.06,z+.082],[-.50,y-.06,z+.082]],k===0?'#e1a051':chalk)
    face([[-.49,y-.04,z-.015],[-.49,y+.04,z-.015],[-.49,y+.04,z+.03],[-.49,y-.04,z+.03]],black)
  }
  shade(.82,.56,.133,1.87,2.65,.42)
  for(let i=0;i<7;i++){
    const y=-.60+i*.281,h=(i+1)*.172
    box(.81,y,floor+h*.5,1.037,.277,h,oak)
    rect(.81,y-.013,floor+h+.003,1.052,.286,i%2?'#e1b580':'#d5a674')
  }
  box(.265,.257,.746,.052,1.974,1.238,cream)
  // Badkamer met kalksteen, vrijstaand bad en twee wastafels.
  const tile=['#d8caba','#d6c6b7','#d6c8b7','#d8c9b9','#d1c2b1']
  rect(3.21,-1.81,.121,3.35,3.20,'#a29487')
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)rect(1.875+i*.651,-3.08+j*.638,.125,.643,.63,tile[(i*3+j*4)%5])
  shade(3,-2.68,.134,2.79,1.41,.57)
  ring(3,-2.68,[[1.31,.53,.136],[1.75,.79,.68,'#e1dacf'],[1.65,.69,.683,'#fffaf1'],[1.35,.45,.45,'#adaca4','#d4d7cf']],22)
  disk(3.45,-2.68,.458,.043,zinc,8)
  cylinder(3.95,-2.80,.53,.028,.79,bronze,8)
  box(3.85,-2.80,.908,.23,.041,.045,bronze)
  shade(3.51,-.55,.14,2.38,1.23,.50)
  box(3.51,-.51,.602,1.85,.56,.59,walnut)
  box(3.51,-.51,.932,1.90,.602,.075,chalk)
  for(const x of [3.05,3.97]){
    ring(x,-.56,[[.372,.33,.970],[.515,.394,1.111,'#e9e3da'],[.46,.337,1.114,'#fffcf5'],[.29,.21,1,'#b4b1a6','#dad5c9']],13)
    cylinder(x,-.316,1.087,.023,.24,iron,7)
    box(x,-.385,1.208,.037,.164,.035,iron)
  }
  box(1.98,-.754,.155,.86,1.077,.052,chalk)
  rect(1.98,-.754,.19,.782,.981,'#dcdad4')
  rect(1.735,-.75,.202,.06,.65,zinc)
  box(2.42,-.75,.756,.052,1.039,1.17,'#90a8a6')
  box(2.42,-.75,1.34,.066,1.065,.033,iron)
  cylinder(1.998,-.245,.929,.024,.802,iron,6)
  ring(4.397,-1.456,[[.425,.296,.14],[.607,.445,.529,'#e8e1d9'],[.61,.451,.56,'#fffaf3']],12)
  box(4.71,-1.456,.58,.153,.434,.92,cream)
  // Zithoek
  rect(-2.78,-1.177,.133,2.94,1.996,'#9b795a')
  rect(-2.78,-1.177,.14,2.87,1.933,linen)
  for(let j=0;j<12;j++)rect(-2.78,-2.019+.15*j,.145,2.86,.014,'#c7af91')
  shade(-4.063,-1.13,.15,2.37,3.87,.57)
  box(-4.073,-1.103,.342,1.021,2.61,.28,'#a88970')
  box(-4.49,-1.103,.677,.22,2.62,.65,'#bfaa92')
  for(let i=0;i<3;i++){
    const y=-1.882+i*.782
    box(-3.963,y,.548,.866,.769,.245,'#e1cbb0')
    box(-4.32,y,.822,.206,.751,.463,cream)
  }
  for(const s of [-1,1])box(-4.07,-1.103+s*1.244,.557,1.123,.133,.546,'#ccb096')
  box(-3.228,-1.882,.437,.636,.769,.466,'#e1cbb0')
  box(-4.101,-1.889,.842,.24,.434,.324,petrol)
  box(-4.101,-.303,.854,.216,.479,.341,'#b97743')
  shade(-2.72,-.946,.154,1.79,1.308,.45)
  cylinder(-2.72,-.946,.327,.284,.347,walnut,12)
  cylinder(-2.72,-.946,.546,.542,.097,oak,20)
  box(-2.62,-1.07,.626,.271,.38,.064,cream)
  rect(-2.62,-1.07,.665,.267,.372,petrol)
  planter(-2.864,-.81,.596,.08,.225)
  shade(-1.049,-1.47,.15,1.27,2.62,.47)
  box(-1.082,-1.47,.421,.42,1.99,.39,walnut)
  box(-1.068,-1.47,.978,.062,1.335,.746,black)
  planter(-4.448,.826,.127,.205,.761)
  // Keuken en kookeiland
  shade(-2.65,3,.135,5.74,2.2,.43)
  box(-2.69,3.042,.565,4.13,.70,.85,walnut)
  for(let j=0;j<7;j++){
    const x=-4.445+j*.585
    box(x,2.685,.618,.574,.042,.753,j%3?oak:'#976540')
    box(x,2.654,.883,.203,.022,.025,iron)
  }
  box(-2.69,3.035,1.026,4.149,.726,.072,cream)
  rect(-2.42,3.01,1.066,.817,.47,black)
  rect(-2.42,3.01,1.071,.744,.409,zinc)
  disk(-2.42,3.11,1.079,.054,iron,8)
  cylinder(-2.42,3.29,1.203,.024,.28,iron,8)
  box(-2.42,3.18,1.339,.042,.247,.035,iron)
  planter(-1.028,3.097,1.065,.119,.201)
  shade(-2.407,1.128,.134,3.89,2.04,.49)
  box(-2.407,1.161,.563,2.35,.836,.834,petrol)
  box(-2.407,1.093,1.018,2.603,1.027,.084,'#efe6d5')
  rect(-2.799,1.133,1.072,.79,.563,black)
  for(const u of [-.182,.182])for(const v of [-.134,.134])disk(-2.799+u,1.133+v,1.076,.105,zinc,9)
  cylinder(-1.704,1.21,1.085,.192,.041,oak,14)
  for(const x of [-3.05,-2.307,-1.564]){
    shade(x,.34,.152,.7,.7,.39)
    cylinder(x,.34,.187,.178,.068,black,8)
    cylinder(x,.34,.472,.042,.583,iron,6)
    cylinder(x,.34,.794,.208,.082,walnut,10)
  }
  // Eettafel met vier gestoffeerde stoelen
  const cx=3.227,cy=1.706
  shade(cx,cy,.142,3.24,2.94,.39)
  cylinder(cx,cy,.50,.291,.741,walnut,12)
  cylinder(cx,cy,.922,.814,.117,'#ba8861',24)
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=cx+s*.903,y=cy+t*.537
    shade(x,y,.136,.891,.922,.42)
    box(x,y,.341,.278,.303,.419,walnut)
    box(x,y,.57,.472,.51,.094,petrol)
    box(x+s*.203,y,.765,.068,.535,.489,petrol)
    disk(cx+s*.462,cy+t*.344,.985,.146,cream,12)
    disk(cx+s*.462,cy+t*.344,.991,.116,'#e5d6be',12)
  }
  planter(cx,cy,.988,.108,.216)
  planter(4.495,2.961,.129,.19,.77)
}

function camera11(mode,deg){
 const a=deg*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
 const tilt=(mode?52:12.5)*Math.PI/180,C=Math.cos(tilt),S=Math.sin(tilt)
 const w=mode?16.78:15.10,h=w*684/816,z=mode?.63:3.88
 return [u/w,v/w,0,0,-v*S/h,u*S/h,C/h,-z*C/h,v*C,-u*C,S,0]
}
function renderer11(model,atlas){
 const geometry=[geometry11(0),geometry11(1)]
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
function cpu11(canvas,atlas,geometry){
 const ctx=canvas.getContext('2d')
 const a=atlas.getContext('2d'),maps=[a.getImageData(0,0,2048,2048).data]
 let src=atlas
 for(let i=1;i<=4;i++){
  const mi=document.createElement('canvas'),s=2048>>i
  mi.width=mi.height=s
  const t=mi.getContext('2d')
  t.drawImage(src,0,0,s,s)
  maps.push(t.getImageData(0,0,s,s).data)
  src=mi
 }
 const buf=[1,canvas.clientWidth<480?.40625:.46875].map(r=>{
  const w=Math.round(canvas.width*r),h=Math.round(canvas.height*r)
  return {w,h,image:ctx.createImageData(w,h),depth:new Float32Array(w*h)}
 })
 let fast=false
 function draw(mode,m,moving){
  const {w,h,image,depth}=buf[Number(!!moving)]
  const out=image.data
  out.fill(0);depth.fill(-100)
  for(let pass=0;pass<3;pass++){
   const data=geometry[mode][pass]
   for(let b=0;b<data.length;b+=27){
    const x0=data[b],y0=data[b+1],z0=data[b+2],x1=data[b+9],y1=data[b+10],z1=data[b+11],x2=data[b+18],y2=data[b+19],z2=data[b+20]
    const X=w*(.5+m[0]*x0+m[1]*y0),Y=h*(.5-m[4]*x0-m[5]*y0-m[6]*z0-m[7]),Z=m[8]*x0+m[9]*y0+m[10]*z0
    const A=w*(.5+m[0]*x1+m[1]*y1),B=h*(.5-m[4]*x1-m[5]*y1-m[6]*z1-m[7]),C=m[8]*x1+m[9]*y1+m[10]*z1-Z
    const D=w*(.5+m[0]*x2+m[1]*y2),E=h*(.5-m[4]*x2-m[5]*y2-m[6]*z2-m[7]),F=m[8]*x2+m[9]*y2+m[10]*z2-Z
    const det=(A-X)*(E-Y)-(B-Y)*(D-X)
    if(Math.abs(det)<.015)continue
    const minX=Math.max(0,Math.ceil(Math.min(X,A,D)-.5)),maxX=Math.min(w-1,Math.floor(Math.max(X,A,D)-.5)),minY=Math.max(0,Math.ceil(Math.min(Y,B,E)-.5)),maxY=Math.min(h-1,Math.floor(Math.max(Y,B,E)-.5))
    const dx=(E-Y)/det,dy=(X-D)/det,ex=(Y-B)/det,ey=(A-X)/det
    const u=data[b+3],v=data[b+4],U=data[b+12]-u,V=data[b+13]-v,L=data[b+21]-u,M=data[b+22]-v
    const lvl=Math.min(4,Math.max(0,Math.floor(Math.log2(Math.max(1,Math.abs(U*dx+L*ex),Math.abs(V*dy+M*ey),Math.abs(U*dy+L*ey),Math.abs(V*dx+M*ex)))+.38)))
    const tx=maps[lvl],tw=2048>>lvl,r=255*data[b+5],g=255*data[b+6],bl=255*data[b+7],alpha=data[b+8]
    for(let j=minY;j<=maxY;j++){
     let s=(minX+.5-X)*dx+(j+.5-Y)*dy,t=(minX+.5-X)*ex+(j+.5-Y)*ey,k=j*w+minX
     for(let i=minX;i<=maxX;i++,s+=dx,t+=ex,k++){
      if(s<0||t<0||s+t>1)continue
      const dep=Z+C*s+F*t
      if(dep<depth[k])continue
      let rr=r,gg=g,bb=bl,op=alpha
      if(u!==2024){
       const f=4*(((v+s*V+t*M)>>lvl)*tw+((u+s*U+t*L)>>lvl))
       rr*=tx[f]/255;gg*=tx[f+1]/255;bb*=tx[f+2]/255;op*=tx[f+3]/255
      }
      const l=k*4
      if(pass!==2){
       if(op<.32)continue
       depth[k]=dep;out[l]=rr;out[l+1]=gg;out[l+2]=bb;out[l+3]=255
      }else if(op>0){
       const old=out[l+3]*(1-op)/255,newA=op+old
       out[l]=(rr*op+out[l]*old)/newA;out[l+1]=(gg*op+out[l+1]*old)/newA;out[l+2]=(bb*op+out[l+2]*old)/newA;out[l+3]=newA*255
      }
     }
    }
   }
  }
  if(fast!==!!moving){canvas.width=w;canvas.height=h;fast=!!moving}
  ctx.putImageData(image,0,0)
 }
 return {draw,release(){}}
}

function mountHouse10(signal,q=false){
 const area=$('.orbit10'),group=$('.model10'),buttons=all('.point10'),menu=$('.readSel select'),reader=$('.reading10')
 const source=$('.scan .scene img'),limits=[58,67,61,40,52,66,64,62]
 let model=$('.house10'),renderer=null,mode=0,chosen=0,angle=checks10[0][6],raf=0,drag=null,spinTo=angle,spinning=false
 const wrap=a=>mod8(a,360)
 const diff=(a,b)=>wrap(a-b+180)-180
 const visible=(i,deg)=>mode||Math.abs(diff(deg,checks10[i][5]))<=limits[i]
 let w=area.offsetWidth,h=area.offsetHeight
 function project(m){
  const shown=[]
  const order=[chosen,...buttons.map((_,i)=>i).filter(i=>i!==chosen)]
  for(const i of order){
   const b=buttons[i], [, ,x,y,z]=checks10[i]
   if((q && !group.available.has(i))||(i>=exterior10)!==!!mode||!visible(i,angle)){b.hidden=true;continue}
   const xx=.5+m[0]*x+m[1]*y,yy=.5-m[4]*x-m[5]*y-m[6]*z-m[7]
   if(shown.some(([a,b])=>Math.hypot((a-xx)*w,(b-yy)*h)<(w<420?35:43))){b.hidden=true;continue}
   shown.push([xx,yy]);b.hidden=false
   b.style.transform='translate3d('+(xx*w)+'px,'+(yy*h)+'px,0) translate(-50%,-50%)'
  }
 }
 function paint(a,moving=false){
  angle=a
  const m=camera11(mode,a),deg=wrap(Math.round(a))
  area.setAttribute('aria-valuenow',deg)
  area.setAttribute('aria-valuetext',deg+' graden')
  if(!renderer)return
  renderer.draw(mode,m,moving)
  project(m)
 }
 function software(atlas){
  if(signal.aborted)return
  const replace=model.cloneNode(false)
  model.replaceWith(replace);model=replace
  renderer=cpu11(model,atlas,[geometry11(0),geometry11(1)])
  paint(angle)
 }
 function start(){
  if(signal.aborted)return
  const atlas=makeSite11(source)
  try {
   renderer=renderer11(model,atlas)
   paint(angle)
   model.addEventListener('webglcontextlost',()=>software(atlas),{once:true,signal})
  }catch(e){software(atlas)}
 }
 function stop(){
  cancelAnimationFrame(raf);raf=0;spinning=false
 }
 function turn(goal,manual=false){
  stop()
  const a=angle,d=diff(goal,a),start=performance.now(),duration=manual?515:Math.min(920,405+Math.abs(d)*3.25)
  spinTo=a+d
  if(reduced.matches||Math.abs(d)<.15){paint(spinTo);if(manual)alignVisible();return}
  spinning=true
  function step(now){
   const x=cap8((now-start)/duration)
   if(x>=1){
    raf=0;spinning=false;paint(spinTo)
    if(manual)alignVisible()
    return
   }
   paint(a+d*(1-Math.cos(x*Math.PI))*.5,true)
   raf=requestAnimationFrame(step)
  }
  raf=requestAnimationFrame(step)
 }
 function pick(i,rotate=true){
  chosen=mod8(i,checks10.length)
  const cp=checks10[chosen],next=Number(chosen>=exterior10)
  const change=next!==mode
  mode=next
  menu.value=String(chosen)
  $('.readSel h3').textContent=cp[0]
  $('#count10').textContent='Controlepunt '+two8(chosen+1)+' / '+checks10.length
  $('.reading10 .sr').textContent=cp[0]+'. '
  $('.reading10 p').textContent=cp[1]
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===chosen))
  all('[data-mode]').forEach((b,j)=>b.setAttribute('aria-pressed',j===mode))
  if(rotate&&!reduced.matches) $('.reading10 p').animate?.([{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:270})
  if(change){
   stop();paint(cp[6]);spinTo=angle
   if(!reduced.matches)model.animate?.([{opacity:.35,scale:'.96'},{opacity:1,scale:'1'}],{duration:380,easing:'ease-out'})
  }else if(rotate)turn(cp[6])
  else paint(angle)
 }
 function alignVisible(){ if(q)return;
  if(visible(chosen,angle))return
  const best=checks10.slice(0,exterior10).reduce((a,c,i)=>Math.abs(diff(angle,c[5]))<Math.abs(diff(angle,checks10[a][5]))?i:a,0)
  pick(best,false)
 }
 function showReading(i){
  if(q){if(i!=null)group.choose?.(i);return}
  if(innerWidth<=760)reader.style.setProperty('--shift','0px')
  if(i!=null)pick(i)
  if(innerWidth>760)return
  const space=innerHeight-reader.getBoundingClientRect().bottom
  if(space<0){
   const y=Math.min(16-space,Math.max(0,reader.getBoundingClientRect().top-84))
   if(y>0)window.scrollBy({top:y,behavior:reduced.matches?'instant':'smooth'})
  }
 }
 function rotateBy(dir){
  turn((spinning?spinTo:angle)+dir*44,true)
 }
 $('.read11').onclick=()=>showReading()
 buttons.forEach((b,i)=>b.onclick=()=>showReading(i))
 menu.onchange=()=>pick(+menu.value)
 all('[data-jump]').forEach(b=>b.onclick=()=>pick(chosen+Number(b.dataset.jump)))
 all('[data-mode]').forEach(b=>b.onclick=()=>{if(+b.dataset.mode!==mode)pick(+b.dataset.mode?exterior10:0)})
 all('[data-turn]').forEach(b=>b.onclick=()=>rotateBy(+b.dataset.turn))
 area.onkeydown=e=>{
  if(e.key==='Home'||e.key==='End'){e.preventDefault();turn(e.key==='Home'?0:180,true)}
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();rotateBy(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)}
 }
 let follow=angle,prev=0
 function track(now){
  const dt=Math.max(1,Math.min(100,now-prev));prev=now
  const ease=reduced.matches?1:1-Math.exp(-dt/(drag?31:59))
  const a=angle+ease*(follow-angle)
  raf=0
  if(Math.abs(follow-a)>.037){
   paint(a,true);raf=requestAnimationFrame(track)
  }else{
   paint(follow,!!drag)
   if(!drag)alignVisible()
  }
 }
 const followPointer=()=>{
  if(raf)return
  prev=performance.now()-12;raf=requestAnimationFrame(track)
 }
 group.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!e.target.closest('.orbit10,.point10'))return
  stop();follow=angle
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:angle,moved:false,last:e.timeStamp,speed:0}
 },{signal})
 group.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved){
   if(Math.max(Math.abs(dx),Math.abs(dy))<4)return
   if(Math.abs(dy)>Math.abs(dx)){drag=null;paint(angle);return}
   drag.moved=true;group.setPointerCapture(e.pointerId);group.classList.add('moving')
  }
  const next=drag.a-dx*187/Math.max(1,w)
  const dt=Math.max(5,e.timeStamp-drag.last)
  drag.speed+=(1-Math.exp(-dt/38))*((next-follow)/dt-drag.speed)
  drag.last=e.timeStamp
  follow=next
  followPointer()
 },{signal})
 const done=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const last=drag;drag=null
  if(group.hasPointerCapture(e.pointerId))group.releasePointerCapture(e.pointerId)
  group.classList.remove('moving')
  if(!last.moved){paint(angle);return}
  if(!reduced.matches&&e.type==='pointerup'){
   follow+=Math.min(20,Math.max(-20,last.speed*73))*Math.exp(-Math.max(0,e.timeStamp-last.last)/55)
  }
  followPointer()
 }
 window.addEventListener('pointerup',done,{signal})
 window.addEventListener('pointercancel',done,{signal})
 group.addEventListener('lostpointercapture',e=>{if(e.target===group)done(e)},{signal})
 const resize=new ResizeObserver(()=>{
  w=area.offsetWidth;h=area.offsetHeight
  if(renderer)project(camera11(mode,angle))
 })
 resize.observe(area)
 signal.addEventListener('abort',()=>{stop();resize.disconnect();renderer?.release();renderer=null},{once:true})
 group.orient=(i)=>pick(i)
 group.available=new Set()
 group.refresh=()=>project(camera11(mode,angle))
 pick(0,false)
 if(source.complete&&source.naturalWidth)start()
 else source.addEventListener('load',start,{signal,once:true})
}


const bank12=qs12.Q237, storeName12='DIMAC.v141.tab'
const read12=restore141
let Q12=read12(), result12=null, preview12=false, house12=null, area12=null, stage12='intro', pending12=null
const risk12=()=>qs12.resolveAcuteSafety(Q12.a)
const save12=()=>{try{sessionStorage.setItem(storeName12,JSON.stringify(Q12))}catch{}}
function block12(){
 if(!risk12().blocked)return false
 if(!$('#lock12'))safety12()
 return true
}
function safety12(){
 const s=risk12()
 if(!s.blocked)return
 modal.close();viewer.close();if(siteMenu13.open)siteMenu13.close()
 if(!body.classList.contains('qpage')){body.className='rpage deep blue qpage';gate.hidden=true;detail.hidden=false}
 document.title='Veiligheidsmelding — DIMAC'
 let z=$('#lock12')
 if(!z){z=document.createElement('div');z.id='lock12';body.append(z)}
 for(let child of body.children)if(child!==z)child.inert=true
 const affected=['Q42','Q43','Q41'].filter(id=>[Q12.a[id]].flat().includes(({Q42:'gas',Q43:'ja',Q41:'rook'})[id]))
 z.innerHTML=`<div><div role="alert"><h1 tabindex="-1">${s.title}</h1><p>${s.intro}</p><ul>${nodes(s.steps,t=>'<li>'+esc12(t)+'</li>')}</ul><strong>${s.emergency}</strong><p>${s.status}</p></div><hr><h2>Foutief ingevuld?</h2>${nodes(affected,id=>`<label>${esc12(bank12.questionText(bank12.map[id],Q12.a))}<select data-correct="${id}">${nodes(bank12.questionOptions(bank12.map[id],Q12.a),o=>`<option value="${o.id}" ${o.id===Q12.a[id]?'selected':''}>${esc12(o.label)}</option>`)}</select></label>`)}</div>`
 z.querySelector('h1').focus()
 z.onchange=e=>{
  const id=e.target.dataset.correct
  if(!affected.includes(id))return
  Q12.a[id]=e.target.value;if(Q12.memo)Q12.memo[id]=e.target.value; Q12.current=id;save12()
  if(risk12().blocked){safety12();return}
  Q12.a=bank12.activeAnswers(Q12.a);save12();z.remove()
  for(let child of body.children)child.inert=false
  pending12='question'
  go12('quickscan')
 }
}
const pins12={dak:0,ramen:1,gevel:2,isolatie:3,vocht:5,verwarming:6,ventilatie:7,sanitair:8,elektriciteit:9,constructie:11,historiek:4}
const colors12={geen:'#8ddfba',beperkt:'#8ddfba',duidelijk:'#ffaf52',ernstig:'#ff7770',prioritair:'#ff7770'}
function mount12(){
 body.className='deep rpage blue qpage'
 document.title='Gratis Quickscan — DIMAC'
 nav.innerHTML=link('woningscan',left+' Woningscan','qHome')+'<span>Quickscan</span><button id="qIndex">Antwoorden '+icon('M4 5h16M4 12h16M4 19h16')+'</button>'
 detail.innerHTML=`<div class="qframe"><div class="qhouse"><div id="subject12"></div>${scanPage10(data.woningscan).split('<div class="model10"')[1].split('<div class="scanCtas')[0].replace(/^/,'<div class="model10"').replace('</button></div><div class="reading10"','</button><div class="reading10"')}</div><div class="qpanel"><div id="qstage"></div></div></div>`
 life10=new AbortController()
 house12=$('.qhouse .model10');area12=$('#qstage')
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
const primary12=(text,id='',attrs='')=>`<button class="primary12" ${id?'id="'+id+'"':''} ${attrs}>${text} ${arrow}</button>`
function intro12(){
 model13()
 let resume=Object.keys(Q12.a).length||Q12.extra?.motive
 panel12('start',`<div class="qbody">${label('Gratis online Quickscan')}<h1>Hoe staat uw<br><em>woning ervoor?</em></h1><p>Vertel ons wat u weet over de woning. U ontdekt welke onderdelen aandacht verdienen en wat u eerst kunt laten nakijken.</p><div class="qsteps">${nodes(['Uw woning','Bouwkundige toestand','Energie en installaties','Uw plannen'],(t,i)=>'<div><span>'+two8(i+1)+'</span>'+t+'</div>')}</div><div class="btns12">${primary12(resume?'Ga verder':'Start de Quickscan','begin12')}${resume?'<button id="again12" class="under12">Opnieuw beginnen</button>':''}</div><small>Uw antwoorden blijven in dit tabblad. Deze eerste indicatie vervangt geen inspectie ter plaatse.</small></div>`)
 if(matchMedia('(max-width:760px),(max-height:740px)').matches) $('.qsteps').before($('#begin12').parentElement)
 $('#begin12').onclick=()=>question12(Q12.current)
 if(resume)$('#again12').onclick=()=>{reset13();question12()}
}
function calculate12(delay=true){
 if(block12())return
 sync13();save12()
 const missing=vis12().find(q=>!answered13(q))
 if(missing)return question12(missing.id)
 const prepared=qs12.prepareSubmission237(payload141())
 if(!prepared.ok){if(!block12())overview12();return}
 if(!result12?.meta||reportSessions13.get(profile13)?.snapshot!==JSON.stringify([Q12.a,Q12.extra])){result12=prepared.report;delete profile13.reportRef}
 if(!delay)return results12()
 const signal=life10.signal
 model13();panel12('wait',`<div class="qbody" role="status"><div class="loader12">${brand.innerHTML}</div><h1>Uw woning<br><em>in beeld.</em></h1></div>`)
 setTimeout(()=>{if(!signal.aborted&&!block12()&&stage12==='wait')results12()},reduced.matches?0:680)
}

// Alleen actieve antwoorden aan de bestaande berekening doorgeven.
let profile13={},book13={},contactDraft13={},own13=null,origin13='question',edit13=false,hasFlow13=false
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
 Q12.startedAt??=Date.now();
 Q12.extra??={};Q12.memo??=structuredClone(Q12.a);Q12.extra.notes??={}
 // Recovery is one-way: an edited empty field must not be refilled on the next sync.
 if(!Q12.contextReady){
  const m=Q12.memo,x=Q12.extra,first=m.B03?.[0]
  if(m.Q06)x.docs=m.Q06
  for(const id of ['FL00','FL01','FL02'])if(m[id])(x.scores??={})[id]=m[id]
  if(first)for(const [id,key] of Object.entries({B08:'Jaar',B09:'Lengte (m)',B10:'Breedte (m)'})){
   if(/^\d/.test(m[id]||''))(x.notes['B03_'+first]??={})[key]??=m[id]
  }
  Q12.contextReady=true
 }
 if(!risk12().blocked&&qs12.resolveAcuteSafety(Q12.memo).blocked)Q12.a={...Q12.memo}
}
function reset13(){Q12={a:{}};hydrate13();result12=null;book13={};profile13={};edit13=false;save12()}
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
 if(m.Q03&&m.Q03!=='onbekend'&&!m.BJ00)m.BJ00='onbekend'
 if(m.Q06)x.docs=m.Q06
 const active=bank12.activeAnswers(m)
 if(risk12().blocked)return
 Q12.a=active
 if(aChanged13(m,active))Q12.a=bank12.activeAnswers(m)
}
function vis12(){
 const a=Q12.a,x=Q12.extra, apt=a.Q02==='appartement'
 let base=bank12.visibleQuestions(a), plain=new Set(bank12.visibleQuestions({...a,Q46:undefined,Q46A:undefined}).map(q=>q.id))
 const has=id=>base.some(q=>q.id===id)
 const out=[extraQ13('motive')], skipped=new Set(Object.values(combine13).flat())
 const late=base.filter(q=>q.step<4&&!plain.has(q.id))
 const source=base.filter(q=>!late.includes(q)&&q.id!=='Q06')
 source.splice(source.findIndex(q=>q.id==='Q46'||q.id==='Q46A')+1,0,...late.map(q=>({...q,step:4,late:true})))
 if(x.motive==='verkoop'&&!has('FL00'))source.splice(source.findIndex(q=>q.id==='R00'),0,bank12.map.FL00)
 if(a.Q02)source.splice(source.findIndex(q=>q.id==='Q07'||q.id==='Q07A'||q.step>1),0,bank12.map.Q06)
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
  derive('Q27',moment?[moment]:undefined)
 }
 sync13()
 save12()
}
function note13(el){
 const k=el.dataset.note,row=el.dataset.row,v=el.value.trim(),x=Q12.extra
 if(!k||x.notes[k]?.[row]===v)return
 ;(x.notes[k]??={})[row]=v
 // Keep invalid or unfinished edits out of the report if the visitor opens the overview.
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
  if(id==='facade'&&['crepi','hout','platen'].includes(v)&&m.Q18?.includes('voegen'))m.Q18=m.Q18.filter(i=>i!=='voegen')
 }else{
  if(matches13(id)){
   x[id]=v
   const order=id==='Q30'?['groot','verzakking','haar']:['vocht','dak','technieken','tocht','gemeenschappelijk','anders']
   v=order.find(k=>v?.includes(k))||v?.[0]
  }
  if(id==='Q01'){if(old!==v)delete m.Q49;x.role=v}
  if(id==='Q03'&&v!==old)m.BJ00=undefined
  if(id==='Q06')x.docs=v
  if(id.startsWith('FL'))(x.scores??={})[id]=v
  if(id==='K01'&&has13(v,'geen','kruip')&&Array.isArray(m.Q25))m.Q25=m.Q25.filter(t=>t!=='kelder')
  if(id==='V01'&&has13(v,'geen','verluchten')&&m.Q39==='defect')delete m.Q39
  if(id==='Q24'&&has13(v,'schimmel')&&m.Q29==='geen')delete m.Q29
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
    const labels=(v||[]).map(t=>strQ13('Q24',t))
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
 const detail=(k==='Q30'||k==='Q24')&&pics[id+'13']?`<img loading="lazy" class="qpic13" src="${pics[id+'13']}" alt="">`:''
 return `<button type="button" class="qo ${isMany13(q)?'multi':''} ${art?'withArt13':''}" data-answer="${id}" aria-pressed="${has13(value13(q),id)}">${art||detail}<div>${esc12(o.label)}${note?'<em>'+note+'</em>':''}</div><span></span></button>`
}
const input13=(k,v,kind='decimal')=>`<input id="typed12" inputmode="${kind==='decimal'?'decimal':'numeric'}" autocomplete="off" maxlength="${kind==='decimal'?6:4}" value="${esc12(v)}" placeholder="${kind==='year'?'Bijv. 1974':kind==='m2'?'Bijv. 140':'Bijv. 4,25'}" aria-label="${kind==='year'?'Jaar':kind==='m2'?'Bewoonbare oppervlakte in vierkante meter':'Maat in meter'}">`
function fields13(q){
 const a=Q12.a,id=q.id,x=Q12.extra,opts=opts13(q),option=o=>choice13(q,o)
 let first='',sel=value13(q)
 if(id==='Q03'||q.input||id==='O01'||id==='O02'){
  const kind=id==='Q03'?'year':q.input||'m2'
  let n=id==='Q03'?a.BJ00:kind==='m2'?(x.m2?.id===id?x.m2.n:''):sel
  first=`<label class="typed13">${kind==='year'?'Jaartal':kind==='m2'?'Oppervlakte in m²':'Lengte in meter'}${input13(id,/^\d/.test(n??'')?n:'',kind)}</label>`
 }
 if(id==='Q03'){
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
 if(['Q25','Q25A'].includes(id)&&selected.length)html=selected.map(t=>addon(t,noteInput13(id+'_'+t,'Verschijnsel',(a.Q24||[]).map(k=>strQ13('Q24',k)).concat('Combinatie'))+noteInput13(id+'_'+t,'Wanneer',['Bij regen','Bij koude','Na koken of douchen','Zonder vast patroon'])+noteInput13(id+'_'+t,'Hoe vaak',['Eenmalig','Soms','Regelmatig','Doorlopend'])+noteInput13(id+'_'+t,'Herstelling',['Eerder hersteld','Geen herstelling','Onbekend']))).join('')
 if(id==='Q30')html=selected.map(t=>addon(t,noteInput13(id+'_'+t,'Locatie',['Gevel','Binnenmuur','Vloer','Plafond','Gemeenschappelijk deel','Andere'])+noteInput13(id+'_'+t,'Evolutie',['Stabiel','Toegenomen','Nog niet duidelijk']))).join('')
 if(id==='A06'&&selected.length>1)html='<strong>Stand van zaken per onderdeel</strong>'+selected.map(t=>noteInput13(id+'_'+t,strQ13(id,t),bank12.map.A07.options.map(o=>o.label))).join('')
 
 if(id==='Q44'&&a.H01?.length>1)html=a.H01.filter(t=>t!==a.H01B).map(t=>`<details class="fold13"><summary>${esc12(strQ13('H01',t))}</summary>${noteInput13('H01_'+t,'Leeftijd',bank12.map.H02.options.map(o=>o.label))+noteInput13('H01_'+t,'Onderhoud',bank12.map.Q44.options.map(o=>o.label))}</details>`).join('')
 if(['Q07','Q07A','Q30'].includes(id)&&selected.length>1)html+='<small>De barometer gebruikt één hoofdsignaal uit deze groep. Alle aangeduide problemen komen in uw rapport.</small>'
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
 const heading=qs12.stepTitle237(q.step,Q12.a)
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
  if(id==='Q03')delete Q12.memo.BJ00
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
   if(id==='Q03'){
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
 panel12('index',`<div class="qbody">${label('Uw Quickscan')}<h1>Uw <em>antwoorden.</em></h1><p>Pas een antwoord aan. Alleen de vragen die bij uw woning passen, tellen mee.</p>${nodes([1,2,3,4],n=>`<details class="index13" ${n===1?'open':''}><summary>${two8(n)}　${qs12.stepTitle237(n,Q12.a)}</summary>${nodes(list.filter(q=>q.step===n),q=>`<button class="answerRow" data-question="${q.id}">${esc12(topic13(q))}<span>${esc12(summary13(q))} ↗</span></button>`)}</details>`)}<button class="under12" id="restart13">Opnieuw beginnen</button></div><div class="qactions"><button id="toCurrent">${left} Terug</button>${primary12(complete?'Bekijk resultaat':'Ga verder','more12')}</div>`)
 $('.qpanel').append($('.qactions',area12))
 all('[data-question]').forEach(b=>b.onclick=()=>{edit13=true;question12(b.dataset.question)})
 $('#toCurrent').onclick=()=>{if(['result','report'].includes(origin13)&&complete)return calculate12(false);question12(Q12.current)}
 $('#more12').onclick=()=>calculate12()
 $('#restart13').onclick=()=>{reset13();question12()}
}

function booking12(id){
 hydrate13()
 const a=Q12.a,x=Q12.extra
 window.scrollTo(0,0);gate.hidden=true;detail.hidden=false
 body.className='deep rpage blue qpage booking13'
 document.title='Woningscan aanvragen — DIMAC'
 nav.innerHTML=link('pakketten',left+' Vergelijk scans','qHome')+link('quickscan',result12?'Mijn resultaat':'Quickscan','under12')
 const model=scanPage10(data.woningscan).split('<div class="model10"')[1].split('<button class="read11"')[0].replace(/^/,'<div class="model10"').replace(/<\/div>\s*$/,'')
 detail.dataset.phase='booking'
 detail.innerHTML=`<div class="qframe" id="aanvraag"><div class="qhouse"><div id="subject12"></div>${model}</div><div class="qpanel"><div id="qstage"><div class="qbody">${label('Betalende Woningscan')}<h1>Uw <em>plaatsbezoek.</em></h1>
 <form id="book12" class="form12" novalidate><div class="bookStep12"></div>
 <fieldset>${scanOptions12()}<small>U betaalt niets online. We nemen eerst contact op om uw aanvraag te bespreken.</small></fieldset>
 <fieldset hidden>${pick12('Woningtype','type',[['','Kies een woningtype'],...Object.entries(homes13).map(([k,v])=>[k,v[0]])])}
 ${pick12('Situatie','sit',[['','Kies een situatie'],['eigen','Eigen woning'],['koop','Mogelijke aankoop'],['verkoop','Verkoop'],['anders','Andere situatie']])}
 ${field12('Straat en huisnummer','straat')+pcode13()+field12('Gemeente','plaats')+bookingExtras14+note12()}</fieldset>
 <fieldset hidden>${field12('Voornaam','voornaam')+field12('Familienaam','familienaam')+field12('E-mailadres','mail','email')+field12('Telefoonnummer','tel','tel')}<div class="reviewBook13"></div>${bookingTerms14+policy12()}</fieldset>${requestExtras14}
 <div class="btns12"><button class="under12" type="button" data-prev></button>${primary12('Verder','bookNext12')}</div></form></div></div></div></div>`
 life10=new AbortController();house12=$('.qhouse .model10');area12=$('#qstage')
 mountModel13();drag12($('.qpanel'))
 const f=$('#book12'),steps=all('fieldset',f),btn=$('#bookNext12'),prev=$('[data-prev]')
 const dataHint={type:a.Q02,sit:x.motive==='verkoop'?'verkoop':a.Q01==='koper'?'koop':a.Q01==='eigenaar'?'eigen':''}
 const submitBooking14=bindRequest14(f)
 const params14=new URLSearchParams(location.search)
 const hints14=scanParams14(params14)
 putValues13(f,{...dataHint,...profile13,...book13,pakket:id})
 if(hints14.situatie)f.elements.sit.value=hints14.situatie==='kopen'?'koop':'eigen'
 if(params14.has('drone'))f.elements.drone.checked=['1','true'].includes(params14.get('drone'))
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
  if(['pakket','drone','sit'].includes(ev.target.name)){
   const address14=new URL(location.href)
   address14.pathname='/woningscan/aanvraag'
   address14.hash=''
   address14.searchParams.set('pakket',book13.pakket)
   address14.searchParams.set('drone',book13.drone?'1':'0')
   if(ev.target.name==='sit'){
    if(book13.sit==='koop')address14.searchParams.set('situatie','kopen')
    else address14.searchParams.delete('situatie')
   }
   history.replaceState(history.state,'',address14)
   if(ev.target.name==='pakket')track('woningscan_package_select',{page_type:'woningscan',item_id:book13.pakket})
   if(ev.target.name==='drone')track('woningscan_drone_toggle',{page_type:'woningscan',enabled:book13.drone})
  }
  if(['type','drone','pakket'].includes(ev.target.name))showHome()
 }
 prev.onclick=()=>{requestStatus14(f);keep();if(step){step--;draw()}else go12('pakketten')}
 f.onsubmit=async ev=>{
  ev.preventDefault()
  if(f.hasAttribute('aria-busy'))return
  requestStatus14(f)
  keep()
  if(!f.reportValidity())return
  if(step===1){
   const home=homeData14(f)
   if(!home.ok)return requestStatus14(f,home.error)
  }
  if(step<2){step++;draw();return}
  const receipt=await submitBooking14(bookingData14(f))
  if(!receipt||!f.isConnected)return
  const summary=review()
  book13={}
  f.innerHTML=requestDone14(receipt)+'<div class="reviewBook13">'+summary+'</div>'+link('woningscan','Terug naar de woning '+rise,'under12')+(result12?link('quickscan','Mijn resultaat','under12'):'')
  area12.scrollTop=0;f.querySelector('.success12').focus({preventScroll:true})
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
function surround13(api,o,k){
 const {box,poly,face,pic}=api
 const x=6.79*k
 const a=x-1.8,b=x+1.8
 const base='#374249',trim='#48606a'
 box(x,.23,2.51,3.55,6.46,5.02,base)
 box(x,.23,5.056,3.7,6.65,.16,trim)
 for(const dir of [-1,1]){
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
   const y=.23+dir*3.243,z=.32+j*2.49,w=1.41,h=1.91,cx=x+(i-.5)*1.69
   box(cx,y,z+h/2,1.5,.18,h+.09,trim)
   const yy=y+.1*dir
   poly([[cx-w/2,yy,z],[cx+w/2,yy,z],[cx+w/2,yy,z+h],[cx-w/2,yy,z+h]],pic(387,314,97,87),[.366,.478,.56])
  }
 }
 for(const s of [-1,1])box(x+s*1.68,-3.015,2.54,.085,.092,4.99,trim)
 box(x,.23,.112,3.71,6.78,.26,base)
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
 const light=o.inks.bijgebouw&&(!o.activeShed||o.activeShed===id)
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
 if(o.sheds.length||o.showGarden){
  const yard=o.neighbours===2||o.showGarden
  const x=yard?0:o.cx,y=yard?6.6:0
  overlay(plane(x,y,-.027,o.width+2,yard?9:13),api.square(1152,602,846,856),[1.23,1.41,1.24],1)
 }
 if(o.neighbours)surround13(api,o,1)
 if(o.neighbours===2)surround13(api,o,-1)
 o.sheds.forEach(s=>shed13(api,o,s))
 function outline(cx,cy,w,d,z,c){
  for(const k of [-1,1]){
   box(cx+k*w/2,cy,z,.068,d,.055,c)
   box(cx,cy+k*d/2,z,w,.068,.055,c)
  }
  overlay(plane(cx,cy,z-.015,w,d),null,tint(c),.13)
 }
 if(o.inks.perceel){
  const w=o.neighbours===2?10.4:o.neighbours===1?o.sheds.length?15.49:11.05:o.width
  const cx=o.neighbours===2?0:o.neighbours===1?5.2-w*.5:o.cx
  outline(cx,o.cy,w,o.neighbours===2&&o.sheds.length?17.99:14.4,.11,o.inks.perceel)
 }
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
 const apt=a.Q02==='appartement',n=a.Q02==='halfopen'?1:a.Q02==='gesloten'?2:0
 const flat=e.roof==='plat'||apt, mixed=e.roof==='combi'&&!apt
 const old=a.Q03==='voor1962',modern=has(a.Q03,'2001-2020','vanaf2021'),solar=a.Q03==='vanaf2021'
 const ink='#ffa557',natural={hout:'#935932',pvc:'#eee8d7',alu:'#444c53',staal:'#1e2326',mix:'#898d85'}
 const o={qid,apartment:apt,neighbours:n,flat,mixed,style:old?1:0,basement:a.K01,cellar:false,
  frame:natural[e.frame]||(old?'#e4d7b6':modern?'#242c30':'#191f25'),
  skin:({crepi:1,hout:2,steen:3,platen:4,mix:5,baksteen:0})[e.facade]??(solar?1:0),
  brick:old?[1.08,.87,.8]:a.Q03==='1962-1978'?[1.22,1.035,.85]:modern?[1.02,1.13,1.16]:[1,1,1],
  roofTone:old?[2.19,1.25,1.03]:a.Q03==='1962-1978'?[1.75,1.18,1.05]:modern?[.91,1.02,1.13]:[1.11,1.17,1.26],
  storage:e.loft==='berging',furnished:e.loft==='wonen',loftFloor:has(e.insulation,'vloer','beide'),roofInsulation:has(e.insulation,'dak','beide'),floorIso:has(a.VL02,'ja','gedeeltelijk'),
  unit:!apt&&n<2&&has(a.H01,'warmtepomp','luchtlucht'),heated:has(a.H03,'vloerverwarming')||a.VL03==='aanwezig',
  panes:has(a.G01,'driedubbel','hr-drie')?3:a.G01==='enkel'?1:2,wallIns:arr(a.MI02)[0],bareWall:a.MI01==='nee',bareFloor:a.VL02==='nee',wood:a.VL01==='hout',
  mode:0,angle:-16,label:'Illustratieve woning',focus:'',inks:{},points:[],sheds:[],cx:n===1?1.79:0,cy:0,width:n===2?18:n?14.92:11.81
 }
 const shedIds=a.B01==='ja'?arr(a.B03).filter(id=>id&&id!=='onbekend'):[],rear=n===2
 for(let i=0;i<shedIds.length;i++){
  const total=shedIds.length
  const x=rear?(i-(total-1)/2)*3.95:(i<2||n===1?-7.66:7.66)
  const y=rear?7.53:n===1&&total>2?(i-(total-1)/2)*3.94:i%2?2.16:-1.97
  o.sheds.push({x,y,id:shedIds[i],material:e.notes?.['B03_'+shedIds[i]]?.Materiaal||arr(a.B05)[0]})
 }
 if(o.sheds.length){
  if(rear)o.cy=2.06
  else {o.cx=n===1||o.sheds.length>2?-.4:-2.2;o.width=n===1||o.sheds.length>2?20.62:16.5}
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
 if(spotId&&qid==='B04')o.activeShed=spotId
 if(/^B\d\d$/.test(qid))k='bijgebouw'
 if(k==='bijgebouw'&&!o.sheds.length){
  k=''
  if(a.B01==='ja'||qid==='B01'){o.angle=146;o.showGarden=true;o.label='Tuin en perceel'}
 }
 if(qid==='K01'&&(!a.K01||a.K01==='onbekend')){k='';o.cellar=true;o.angle=-6;o.label='Onderbouw in doorsnede'}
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
 else if(k==='bijgebouw')o.angle=rear?163:-29
 else if(k==='perceel')o.angle=-14
 else if(k==='unit')o.angle=-71
 else if(k==='ramen'||k==='gevel')o.angle=-9
 else if(k==='goot')o.angle=32
 if(labels[k])o.label=labels[k]
 if(k==='vloer'&&!['O01','O02'].includes(qid))o.label='Vloer'
 if(!o.loft&&k==='zolder')o.label='Dak'
 if(k==='vloerdetail'&&o.cellar)o.label+=' · Bekijk ook de onderbouw via Buiten'
 if(o.activeShed)o.label=({garage:'Garage',tuinhuis:'Tuinhuis',duiventil:'Duiventil',andere:'Ander bijgebouw'})[o.activeShed]||'Bijgebouw'
 if(o.sheds.length&&rear&&k!=='bijgebouw')o.cy=.73
 if(parts)o.label=parts.find(p=>p.id===selectedId)?.title||'Bouwdelen van de voorbeeldwoning'
 return o
}
function framing13(o,mode,angle){
 const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
 let cx=o.cx,cy=o.cy,w=Math.max(14.55,o.width+2.25),z=o.apartment?3.92:o.flat?2.9:3.74,tilt=o.apartment||o.flat?18:12.5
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
  tilt=30;w=Math.max(20.3,w,Math.hypot(o.width,14.4)+.48);z=2.76
 }else if(o.sheds.length){
  w=Math.max(w,o.neighbours===2?24.28:20.27)
  if(o.focus==='bijgebouw'){tilt=28;z=2.54}
 }
 if(o.showGarden&&!mode){w=Math.max(w,18.3);tilt=28}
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
  const frontX=x=>left+(x-235)/354*6.6,frontZ=y=>(593-y)/54.15
  const frontRect=(x,y)=>[frontX(x),front,frontZ(y)]
  const verts=[[235,593],[589,593],[589,390],[412,132],[235,390]]
  marker='gevel'
  if(o.flat||o.loft){
    const limit=o.flat?5.68:4.48, y=593-limit*54.15
    verts.splice(2,3,[589,y],[235,y])
  }
  if(o.loft&&!o.skin){
    brickPanel(left,front,0,6.6,4.48,[1,0],[1.09,1.065,1.08])
    glass([2.22,front,2.99],1.6,1.225,[387,314,97,87],[1,0])
    marker='gevel'
  }else if(o.skin){
    const shape=verts.map(v=>frontRect(...v))
    shell13(api,o,shape,1.0)
  }else poly(verts.map(v=>frontRect(...v)),verts.map(v=>uv(...v)),[1.09,1.065,1.08].map((v,i)=>v*o.brick[i]))
  const annexX=x=>-5+(x-49)*3.40/184,annexZ=y=>(589-y)*4.48/239
  const wing=-2.8
  if(o.skin)shell13(api,o,[[-5,wing,0],[left,wing,0],[left,wing,4.48],[-5,wing,4.48]],.96)
  else poly([[-5,wing,0],[left,wing,0],[left,wing,4.48],[-5,wing,4.48]],pic(49,350,184,239),[1.13,1.10,1.12].map((v,i)=>v*o.brick[i]))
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
  eave(5.013,-3.6,3.76,5.013,3.6,3.76,.70)
  if(!o.flat&&!o.loft)for(const y of [-3.612,3.612])for(const s of [-1,1])eave(mid,y,ridge,mid+s*3.3,y,bottom,.58)
  const mainWindows=[[409,455,133,104],[386,312,99,90],[404,211,24,53],[282,459,68,127]]
  if(o.flat||o.loft)mainWindows.splice(2,1);if(o.loft)mainWindows.splice(1,1)
  mainWindows.forEach(([x,y,w,h])=>glass([frontX(x+w/2),front,frontZ(y+h)],w/53.64,h/54.15,[x,y,w,h],[1,0]))
  for(const [x,y,w,h] of [[85,467,135,94],[111,358,53,60],[200,358,32,60]])glass([annexX(x+w/2),wing,annexZ(y+h)],w/54.12,h/53.35,[x,y,w,h],[1,0])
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
  const slope=(ridge-bottom)/3.3,roofCol=o.roofTone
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
   const wingPt=(x,t)=>[x,bY+s*t*(s>0?.954:1),hY-t*wingSlope]
   for(let j=0;j<2;j++)for(let k=0;k<3;k++){
    const a=j*1.7,b=a+1.7,u=-5.18+k*1.92,v=u+1.92
    poly([wingPt(u,b),wingPt(v,b),wingPt(v,a),wingPt(u,a)],pic(136,267,123,74),roofCol)
   }
   line(...wingPt(-5.18,0),...wingPt(-5.18,3.4),.115,metal)
   line(...wingPt(-5.18,3.4),...wingPt(-1.32,3.4),.119,trim)
   poly([[-5,bY,4.46],[-5,bY+s*3.22,4.46],[-5,bY,hY]], [uv(262,436),uv(358,436),uv(262,342)],sideB)
   cylinder(-4.9,bY+3.26*s,2.15,.049,4.3,trim)
  }
  }
  if(o.flat)flat13(api,o,mid,0,5.67,6.78,7.43)
  else box(mid,0,ridge+.041,.14,7.64,.13,metal)
  if(o.flat||o.mixed){
   flat13(api,o,-3.31,.4,4.49,3.57,6.63)
   if(o.mixed)for(const y of [wing,rear])poly([[-1.61,y,4.45],[-1.14,y,4.45],[-1.61,y,3.7]],[uv(268,348),uv(296,348),uv(268,389)],sideB)
  }else{
  box(-2.57,bY,hY+.004,5.26,.165,.135,metal)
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
  cylinder(4.91,3.68,1.799,.063,3.61,trim)
  marker=''
  if(o.inks.goot){for(const x of [4.93,-4.93])cylinder(x,x>0?3.7:-2.86,1.90,.086,3.80,o.inks.goot)}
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
 const signal=life10.signal,root=house12,orbit=$('.orbit10',root),pins=$('.pins10',root),modes=$('.modes10',root),source=$('.scan .scene img')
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
  if(!renderer)return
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
  if(o.activeShed===options.activeShed&&o.focus===options.focus&&ev.type!=='change')return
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
  // visitor has a separate profile and never inherits these checks.
  const snapshot=JSON.stringify([Q12.a,Q12.extra])
  const same=state?.snapshot===snapshot
  state={report:result12,parts,selected:'',snapshot,done:same?state.done:new Set(),opened:same&&state.opened,delivery:same?state.delivery:null}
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
 // The same versioned document snapshot is used in the PDF and the browser.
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
 outcomeRender13(false,true)
}
function outcomeForm13(){
 return `<div class="rform13">
 ${label('Gratis rapport · Quickscan')}
 <h1>Uw rapport <em>aanvragen.</em></h1>
 <p class="help12">${esc12(result12.category.label)} · Uw aandachtspunten per bouwdeel en uw documentenlijst in één rapport.</p>
 <form class="form12" id="reportForm12">
 <label>Voornaam<input name="voornaam" autocomplete="given-name" required pattern=".*\\S.*" maxlength="80" value="${esc12(profile13.voornaam)}"></label>
 <label>Postcode van de woning<input name="postcode" inputmode="numeric" autocomplete="postal-code" required pattern="[1-9][0-9]{3}" maxlength="4" title="Vul een Belgische postcode van vier cijfers in" value="${esc12(profile13.postcode)}"></label>
 <label>E-mailadres<input type="email" name="mail" autocomplete="email" required maxlength="160" value="${esc12(profile13.mail)}"></label>
 <label class="policy12"><input type="checkbox" name="marketingConsent"> DIMAC mag mij vrijblijvend contacteren over mijn renovatieplannen.</label>
 <input name="website" type="text" autocomplete="off" tabindex="-1" aria-hidden="true" style="position:absolute!important;left:-10000px!important;width:1px!important">
 <div role="status" data-status141></div>
 ${policy12()}${primary12('Vraag mijn gratis rapport aan','','type="submit"')}
 <button type="button" class="under12" id="return12">Terug naar mijn resultaat</button>
 </form></div>`
}
function outcomeBindForm13(){
 const form=$('#reportForm12')
 function keep(){
  for(const key of ['voornaam','mail','postcode'])profile13[key]=form.elements[key].value
 }
 form.oninput=keep
 form.onsubmit=e=>{
  e.preventDefault()
  if(block12()||!form.reportValidity())return
  keep()
  profile13.voornaam=profile13.voornaam.trim()
  void submit141(form)
 }
}
function outcomeRender13(full,form){
 const state=outcomeState13(),r=state.report,parts=state.parts
 const [purpose,follow]=outcomeMotive13()
 const incomplete=r.category.id==='onvoldoende'
 const heading=form?'h2':'h1'
 const jump=(t,id,up=false)=>'<button type="button" class="under12" data-jump13="'+id+'">'+t+(up?' ↑':' ↓')+'</button>'
 const request=state.opened?primary12('Mijn rapport bekijken','getReport12'):primary12('Gratis rapport aanvragen','getReport12')
 const intro=full?`<div class="opened13">${label('Uw gratis rapport · '+purpose)}<p role="status">${esc12(profile13.voornaam)}, ${responseCopy141(state.delivery)}</p><button class="primary12" type="button" id="pdf141">Rapport downloaden als pdf</button><span id="pdfStatus141" role="status"></span></div>`:label('Quickscan · '+purpose)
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
 if($('#pdf141'))$('#pdf141').onclick=pdf141
 if(form)outcomeBindForm13()
 if($('#return12'))$('#return12').onclick=results12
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


import { imageOf } from './share.js'
import { SUPABASE_URL, ALLOW_INDEXING } from '../../lib/constants'
import { SESSION_KEY, readSaved } from '../../lib/quickscanSession'
import { resolveAcuteSafety } from '../../../supabase/functions/_shared/quickscan/safety239'
import { upgradeFrom236 } from '../../../supabase/functions/_shared/quickscan/v237/normalize237'
import { prepareSubmission237 } from '../../../supabase/functions/_shared/quickscan/v237/submit237'
import { serialize141 } from '../../../supabase/functions/_shared/quickscan/v237/extras141'
import { Q237, SKIP, stepTitle237, QUESTION_VERSION_237 } from '../../../supabase/functions/_shared/quickscan/v237/questions237'
import { rateLimitMessage } from '../../lib/rateLimitMessage'

const live141 = ALLOW_INDEXING && location.protocol==='https:' && ['dimac.be','www.dimac.be'].includes(location.hostname)
const activation141 = 'qs-questions-2.3.7; qs-report-2.4.1'
async function accepts141(){
 if(!live141)return true
 try{
  const req=await fetch(SUPABASE_URL+'/functions/v1/quickscan-submit',{method:'OPTIONS',signal:AbortSignal.timeout(8000),cache:'no-store'})
  return req.ok&&req.headers.get('X-Dimac-Quickscan')===activation141
 }catch{return false}
}
function restore141(){
 try{
  const prev = readSaved(sessionStorage)
  const next = JSON.parse(sessionStorage.getItem(storeName12)||'null')
  if(next?.a && resolveAcuteSafety(next.a).blocked) return next
  if(prev?.answers && (resolveAcuteSafety(prev.answers).blocked || !next?.a && Object.keys(prev.answers).length)){
    const a=resolveAcuteSafety(prev.answers).blocked?prev.answers:upgradeFrom236(prev.answers)
    const updated={a,view:'question',startedAt:prev.startedAt||Date.now()}
    sessionStorage.setItem(storeName12,JSON.stringify(updated))
    sessionStorage.removeItem(SESSION_KEY)
    return updated
  }
  if(next?.a && !Array.isArray(next.a) && typeof next.a==='object')return next
 }catch{}
 return {a:{}}
}
function meta13(key=keyOf(location.pathname,location.search)){
 const m=pageMeta(key)
 document.title=m.title
 const path=key==='totaalrenovaties'?'/renovaties/totaalrenovaties/':normalPath(location.pathname).replace(/\/?$/,'/')
 const addr='https://dimac.be'+path
 const canon=document.querySelector('link[rel=canonical]')
 if(canon)canon.href=addr
 const share='https://dimac.be'+imageOf(key)
 for(const [name,value] of [['description',m.description],['og:title',m.title],['og:description',m.description],['og:url',addr],['og:image',share],['twitter:image',share],['twitter:title',m.title],['twitter:description',m.description],['robots',!live141||key===NOT_FOUND||key.startsWith('pakket-')?'noindex, nofollow':'index, follow']]){
  const el=document.querySelector('meta[name="'+name+'"],meta[property="'+name+'"]')
  if(el)el.content=value
 }
}
let serial141=0
let ready141=false
function routeChanged(){
 if(block12())return
 if(siteMenu13.open)siteMenu13.close()
 navigate()
}
function go12(k){
 if(block12())return
 push141(U(k))
}
function push141(dest){
 const url=new URL(dest,location.href)
 if(url.origin!==location.origin||block12())return
 if(location.href!==url.href)history.pushState(null,'',url.href)
 routeChanged()
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]')
 if(!a||e.defaultPrevented||e.button||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||a.target||a.download||!hashOf(a))return
 e.preventDefault()
 push141(a.href)
})
function render(move=false){
 const current=++serial141
 const key=keyOf(location.pathname,location.search)
 if(block12())return
 const show=()=>{
  if(current!==serial141||block12())return
  renderScreen(move)
  meta13(key)
  if(location.hash&&!key.startsWith('pakket-')){
   const id=location.hash.slice(1)
   const node=document.getElementById(LEGACY_FRAGMENTS[id]||id)
   if(node)requestAnimationFrame(()=>node.scrollIntoView())
  }
 }
 if(key==='quickscan'&&live141&&!ready141){
  gate.hidden=true;detail.hidden=false;body.className='rpage deep blue'
  detail.innerHTML='<section class="wrap"><h1>De Quickscan wordt geladen…</h1></section>'
  accepts141().then(ok=>{
   if(current!==serial141)return
   if(ok){ready141=true;show();return}
   detail.innerHTML='<section class="wrap"><h1>De Quickscan is even niet bereikbaar.</h1><p>Uw antwoorden blijven bewaard in dit tabblad. Probeer het zo meteen nog eens.</p><button class="cta" id="retry141">Opnieuw proberen</button></section>'
   $('#retry141').onclick=()=>render(true)
  })
 }else show()
}
function extraRoute141(k){
 let title,content
 if(k==='projecten'){
  title='Onze projecten'
  content='<section class="wrap"><h1>Onze <em>projecten.</em></h1></section>'+gallery()
 }else if(k===NOT_FOUND){
  title='Pagina niet gevonden'
  content='<section class="wrap"><h1>'+title+'</h1>'+link('keuze','Terug naar DIMAC '+rise,'cta')+'</section>'
 }else return false
 window.scrollTo(0,0);gate.hidden=true;detail.hidden=false
 body.className='deep rpage extra12'
 const links=link('renoveren','Renovaties')+link('woningscan','Woningscan')+link('verhaal','Over DIMAC')
 nav.innerHTML='<div class="navwide12">'+links+'</div>'+link('contact','Contact '+rise,'cta')+menuBtn12()
 menu12(links)
 detail.innerHTML='<div class="sub12">'+content+'</div>'+footer()
 if(k==='projecten'){setupWheel8();all('.reveal5').forEach(el=>el.classList.add('visible5'))}
 return true
}
function responseCopy141(t){
 return ({delivered:'Uw rapport is per e-mail afgeleverd.',accepted:'Uw rapport is meegegeven voor verzending.',failed:'Uw rapport is klaar. De e-mail is niet verzonden. Download uw rapport hieronder.',niet_geconfigureerd:'Download uw rapport hieronder. Verzending per e-mail is niet beschikbaar.'})[t]||'Uw rapport is klaar. De verzending per e-mail is nog niet bevestigd.'
}
async function pdf141(ev){
 const btn=ev.currentTarget, status=$('#pdfStatus141'),snapshot=result12
 if(!snapshot?.meta||block12())return
 btn.disabled=true; status.textContent='Uw pdf wordt opgemaakt…'
 try{
  const [{buildReportPdf},{downloadBlob}]=await Promise.all([import('../../lib/quickscanPdf'),import('../../lib/downloadBlob')])
  const file=await buildReportPdf(snapshot,snapshot.meta)
  if(!btn.isConnected||block12())return
  downloadBlob(file,'DIMAC-Quickscan-'+snapshot.meta.reportNumber+'.pdf')
  status.textContent='Uw pdf is klaar.'
  track('quickscan_report_download')
 }catch{status.textContent='De pdf kon niet worden gemaakt. Probeer het opnieuw.'}
 finally{btn.disabled=false}
}
function payload141(){return serialize141(Q12.a,Q12.extra)}
async function submit141(form){
 const status=form.querySelector('[data-status141]'),btn=form.querySelector('[type=submit]')
 if(!live141){status.textContent='In de werkversie worden geen persoonsgegevens of aanvragen verzonden.';return}
 if(btn.disabled||block12()||!form.reportValidity())return
 const answers=payload141()
 const before=JSON.stringify(answers)
 const name=profile13.voornaam.trim()
 if(!name)return
 const body={firstName:name,email:profile13.mail.trim(),municipality:profile13.postcode,marketingConsent:form.elements.marketingConsent.checked,website:form.elements.website.value,startedAt:Q12.startedAt,questionVersion:QUESTION_VERSION_237,answers}
 btn.disabled=true;status.textContent='Uw aanvraag wordt verwerkt…'
 track('quickscan_lead_submit_attempt')
 try{
  const {supabase}=await import('../../integrations/supabase/client')
  if(!btn.isConnected||block12()||before!==JSON.stringify(payload141()))return
  const {data,error}=await supabase.functions.invoke('quickscan-submit',{body})
  if(!btn.isConnected||block12()||before!==JSON.stringify(payload141()))return
  if(error){
   const response=error.context
   const info=await response?.json?.().catch(()=>({}))
   if(response?.status===429){status.textContent=rateLimitMessage(info?.retryAt);return}
   if(response?.status===409){status.textContent='De aanvraag is gestopt. Controleer uw antwoorden op de veiligheidsvragen.';block12();return}
   status.textContent=info?.error||'De aanvraag kon niet worden verwerkt. Probeer het opnieuw.';return
  }
  if(!data?.ok||!data.report?.meta?.reportNumber||data.report?.reportVersion!=='qs-report-2.4.1')throw Error('response')
  result12=data.report
  const state=outcomeState13()
  state.opened=true;state.delivery=data.deliveryStatus
  profile13.reportRef=data.report.meta.reportNumber
  track('quickscan_lead_saved')
  track('quickscan_report_generated')
  outcomeRender13(true,false)
  try{sessionStorage.removeItem(storeName12)}catch{}
 }catch{status.textContent='We konden uw aanvraag niet bevestigen. Probeer opnieuw.'}
 finally{btn.disabled=false}
}

document.addEventListener('click',e=>{if(e.target.closest('[data-print141]'))window.print()})
if(!block12()){
 loadServicePages13().then(()=>{if(!block12())render()}).catch(e=>{console.error(e);if(!block12())render()})
}
