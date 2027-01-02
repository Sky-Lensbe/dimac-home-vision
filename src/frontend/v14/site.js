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
import { track, observeAnalytics } from "../../lib/analytics";
import { isIsolated } from "../../lib/environment";
import analyticsConfig from "../../data/analytics.json" with { type: "json" };
import { composeOfferRequest } from "../../lib/renovationOffer";
import { pics } from "./media.js";
import { LEGACY_FRAGMENTS, NOT_FOUND, hrefOf, keyOf, normalPath, pageMeta } from "./paths.js";

/** Prijzen, pakketten en beleidswaarden: uitsluitend uit de bestaande centrale bronnen. */
const qs12={DRONE_OPTION,DRONE_PRICE,PHYSICAL_PRODUCTS,PRODUCTS,VAT_LABEL,LEGAL_POLICY,formatEuro,formatPrice,getPackage,scanTotal}
// Houd de optionele meetcode buiten het eerste paginapakket. Onthoud alleen de huidige
// openbare route zolang die module laadt, nooit eerdere interacties of formulierwaarden.
const firstUrl = new URL(location.href)
const measure = Boolean(analyticsConfig.measurementId) && !isIsolated()
let currentPage = null
let stats = { available: measure, page(path,title) { currentPage = [path,title] } }
if (measure) import("../../lib/ga4.js").then(({initAnalytics}) => {
  stats = initAnalytics(analyticsConfig.measurementId, true, firstUrl)
  if (!stats.available) {
    document.querySelectorAll("[data-analytics-settings]").forEach(button => button.remove())
    return
  }
  observeAnalytics(stats.event)
  if (currentPage) stats.page(...currentPage)
  currentPage = null
}).catch(() => {
  stats.available = false
  document.querySelectorAll("[data-analytics-settings]").forEach(button => button.remove())
})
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
const $ = s=>document.querySelector(s)
const detail=$('#detail'),gate=$('#keuze')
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
 if(pending||body.classList.contains('deep'))return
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
 if(reduced.matches){commit();return}
 body.classList.add('taking')
 complete=commit
 brand.addEventListener('transitionend',arrive)
 pending=setTimeout(arrive,1600)
}
choices.forEach(a=>{
 a.addEventListener('pointermove',ev=>{
   if(ev.pointerType!=='mouse'||ev.buttons||pending)return
   if(!hoverReady&&root.classList.contains('opening'))return
   if(!ev.movementX&&!ev.movementY&&a.classList.contains('active'))return
   focusMode=false;touchDown=false;armed=null
   select(a)
 })
 a.addEventListener('focus',()=>{if(focusMode){finish();select(a)}})
 a.addEventListener('click',ev=>{
   if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return
   ev.preventDefault()
   if(pending)return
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
 finish()
},true)
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&e.target.closest('header')&&!e.target.closest('.brand')&&!pending)reset()
})
document.documentElement.addEventListener('pointerleave',e=>{
 if(e.pointerType==='mouse'&&!focusMode)reset()
})
window.addEventListener('blur',()=>{if(!touchDown&&!focusMode)reset()})
document.addEventListener('keydown',e=>{
 if(viewer.open||siteMenu13.open)return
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
document.addEventListener('focusin',e=>{if(focusMode&&!e.target.closest('.half'))reset()})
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
 return servicePages13??=import('./service-pages.json').then(m=>{work.forEach((service,i)=>{if(m.default[i])service.page=m.default[i]})})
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
const photo=(key,alt='',cls='')=>'<img loading="lazy" decoding="async" class="'+cls+'" src="'+pics[key]+'" alt="'+alt+'" draggable="false">'
/** Het eerste beeld van een pagina laadt meteen; alle andere beelden pas wanneer ze in de buurt komen. */
const lead14=(key,alt='')=>'<img fetchpriority="high" src="'+pics[key]+'" alt="'+alt+'" draggable="false">'
const link=(key,title,cls='')=>'<a class="'+cls+'" href="'+U(key)+'">'+title+'</a>'
const action=(id,title,cls='thin')=>'<button class="'+cls+'" data-to="'+id+'">'+title+'</button>'
const quote=(txt='Gratis offerte aanvragen')=>action('offerte',txt+arrow,'cta')
const look=()=>curr&&!examplesSite13().length?action('diensten','Wat we voor u doen','thin'):projectJump13('Bekijk onze realisaties','thin')
const nodes=(a,f)=>a.map(f).join('')
let curr=null,cat=-1,activeGroup=0,closeMenu,ob,headerScroll,projectView=[],index=0
const navLinks=()=>projectJump13('Projecten','')+action('aanpak','Onze aanpak','')+link('verhaal','Over DIMAC')+link('contact','Contact')+link('woningscan','Woningscan')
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
 return `<section class="lead ${hero?'cover':'sublead'}"><div class="leadphoto">${lead14(key)}${hero||photos.some(p=>p.key===key)?'':'<span class="sfeer13">Sfeerbeeld</span>'}</div>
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
function bridge(){return `<section class="bridge reveal5"><div class="detailZ">${photo('2','Sfeerbeeld · tuinzijde van een woning met een aanbouw')}</div><div>${label('DIMAC Woningscan')}<h2>Eerst inzicht.<br><em>Dan renoveren.</em></h2><p>Nog onzeker over de staat van uw woning of de volgorde van de werken? Tijdens een afzonderlijk, betalend bezoek brengen we met de Woningscan uw aandachtspunten en prioriteiten in kaart.</p><div class="ctas">${link('woningscan','Ontdek de Woningscan '+arrow,'cta')}${external('Gratis Quickscan '+rise,quick,'thin')}</div></div></section>`}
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
 if(!townsSite13.length)return ''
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
  const vh=innerHeight,rect=stage.getBoundingClientRect(),hr=lead.getBoundingClientRect()
  const rects=morphNodes.map(el=>el.getBoundingClientRect())
  const soft=x=>{const t=cap8(x);return t*t*(3-2*t)}
  const still=reduced.matches
  const opened=still?1:soft((vh-rect.top)/Math.min(vh*.52,height*.94))
  const leaving=still?0:soft((-rect.top+vh*.14)/height)
  if(opened!==entry||leaving!==exit){entry=opened;exit=leaving;draw()}
  const pct=still?0:cap8((window.scrollY||0)/Math.max(1,hr.height))
  leadImg.style.transform=pct?'translate3d(0,'+(pct*6)+'%,0) scale('+(1+pct*.125)+')':''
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
 <label class="wide">Korte omschrijving (optioneel)<textarea rows="3" name="vraag"></textarea></label>
 <label class="wide policy12"><input type="checkbox" required> Ik las de <a href="${U('privacy')}" target="_blank">privacyverklaring</a>.</label>
 <label class="sr">Website<input name="website" tabindex="-1" autocomplete="off"></label>
 <div class="wide status14" role="alert" id="formStatus"></div>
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
 const startedAt=Date.now(),status=$('#formStatus'),send=f.querySelector('button[type=submit]')
 const allowed=new Map(work.map(w=>[w.key,w.title]))
 let started=false
 f.oninput=()=>{if(!started){started=true;track('renovation_intake_start',{page_type:'renovaties'})}}
 f.onsubmit=async e=>{
   e.preventDefault()
   status.textContent='';need.textContent=''
   const v=new FormData(f)
   const composed=composeOfferRequest({name:v.get('naam'),phone:v.get('tel'),email:v.get('email'),postcode:v.get('postcode'),town:v.get('gemeente'),description:v.get('vraag'),works:all('[name=werk]:checked',f).map(c=>c.value)},allowed)
   if(composed.ok===false){
    if(composed.field==='works'){need.textContent=composed.error;picker.open=true;picker.querySelector('summary').focus()}
    else{status.textContent=composed.error;f.querySelector('[name="'+({name:'naam',phone:'tel',email:'email',postcode:'postcode',town:'gemeente',description:'vraag'})[composed.field]+'"]')?.focus()}
    return
   }
   const idle=send.innerHTML
   send.disabled=true;send.textContent='Bezig met verzenden…'
   try{
    const result=await sendRequest14('offerte',{...composed.request,website:String(v.get('website')??'')},startedAt)
    if(!f.isConnected)return
    track('renovation_request_saved',{page_type:'renovaties'})
    $('#thanks p').textContent=savedText14(result)
    f.reset();picker.open=false;refresh()
    f.hidden=true;$('#thanks').hidden=false;$('#thanks').focus();jumpTo('offerte')
   }catch(error){
    if(f.isConnected)status.textContent=failText14(error)
   }finally{send.disabled=false;send.innerHTML=idle}
 }
 $('#again').onclick=()=>{f.reset();picker.open=false;refresh();f.hidden=false;$('#thanks').hidden=true;jumpTo('offerte')}
}
function related(){return `<section class="wrap more5 reveal5">${label('Verder kijken')}<h2>Ook interessant <em>voor u.</em></h2>${nodes((curr?.page?curr.page.related.map(i=>work[i]):curr?.key==='badkamerrenovatie'?work.filter(s=>['sanitairwerken','vloer-en-tegelwerken','ventilatiesystemen'].includes(s.key)):group(cat).filter(s=>s!==curr).slice(0,3)),s=>link(s.key,s.title+rise))}</section>`}
function legalLinks12(){return '<div class="legalLinks12">'+link('privacy','Privacy')+link('voorwaarden','Algemene voorwaarden')+link('cookies','Cookies')+(stats.available?'<button type="button" data-analytics-settings>Cookiekeuze</button>':'')+'</div>'}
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
 <small>Prijzen ${qs12.VAT_LABEL}. Bij een plaatsbezoek in Limburg of Vlaams-Brabant kunt u voor ${qs12.formatEuro(qs12.DRONE_PRICE)} extra het dak met een drone laten bekijken.</small></div></section>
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
 const images=scan?['24','tech13','report13']:['report13','24','stage3','stage4','stage5','6']
 const subjectsZ={stage3:'Bespreking van de offerte',stage4:'Hout en tegelstalen voor de materiaalkeuze',stage5:'Vakmensen bouwen een scheidingswand op de werf',6:'De afgewerkte keuken bij de oplevering',24:'Detail van de gevel en het raam van een woning',tech13:'Technische installatie tijdens de rondgang',report13:scan?'Een voorbeeld van een woningrapport':'Bouwplannen op tafel bij de kennismaking'}
 const title=scan?'Van plaatsbezoek <em>tot rapport.</em>':'Zo verloopt <em>uw renovatie.</em>'
 return `<section class="wrap story10 sand" id="aanpak">
 <div>${label(scan?'De Woningscan ter plaatse':'Onze aanpak')}<h2>${title}</h2></div>
 <div class="storyGrid"><div class="still10"><div class="storyImages">${nodes(images,(k,i)=>photo(k,'Sfeerbeeld · '+subjectsZ[k],'scene14 '+(/^[0-9]/.test(k)?'ruimte'+k:k)+(i===0?' here10':'')).replace('<'+'img ','<'+'img aria-hidden="'+(i!==0)+'" '))}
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
 if(scan)house14.mountHouse10(signal)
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
 if(!a||!hashOf(a)||!body.classList.contains('rpage')||hashOf(a)===hashNow())return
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
 meta13('woningscan')
 detail.innerHTML=scanPage10(cfg)+scanFAQ12()+foot10(true);$('#meer').insertAdjacentHTML('afterend','<div id="aanvraag" hidden></div>');scanNav12();compare13()
 $('.footlogo a').setAttribute('aria-label','DIMAC – terug naar keuze')
 if(move)$('#detail h1').focus({preventScroll:true})
 run10(true);drag12($('.reading10'),true)
}

let turn14=0
/** Onderdelen die een scherm nodig heeft voordat het getekend kan worden; null wanneer alles er al is. */
function needs14(key){
 const jobs=[]
 if(key==='woningscan'&&!house14)jobs.push(loadHouse14())
 if((key==='quickscan'||key.startsWith('pakket-'))&&!quick14)jobs.push(loadQuick14())
 if(['privacy','cookies','voorwaarden'].includes(key)&&!legal14)jobs.push(loadLegal14())
 const service=work.find(w=>w.key===key)
 if(service&&service.key!=='badkamerrenovatie'&&!service.page)jobs.push(loadServicePages13())
 return jobs.length?Promise.all(jobs):null
}
function loading14(on){
 let x=$('#load14')
 if(!on){x?.remove();return}
 if(x)return
 x=document.createElement('div');x.id='load14';x.setAttribute('role','status')
 x.innerHTML='<div class="loader12">'+brand.innerHTML+'</div><span class="sr">De pagina wordt geladen…</span>'
 body.append(x)
}
function failed14(){
 loading14(false)
 notice12('De pagina kon niet volledig laden. Controleer uw verbinding en probeer opnieuw.')
}
function render(move=false){
 if(block12()){loading14(false);return}
 life10?.abort(); life10=null
 teardown8()
 if(viewer.open)viewer.close()
 hideMenu();nav.replaceChildren();ob?.disconnect()
 let key=hashNow().slice(1)
 const turn=++turn14
 // Wat dit scherm nodig heeft, laadt eerst; intussen blijft het vorige scherm staan met een laadmelding.
 const wait=needs14(key)
 if(wait){
  loading14(true)
  wait.then(()=>{if(turn===turn14)render(move)},error=>{console.error('Een onderdeel van de pagina kon niet laden.',error);if(turn===turn14)failed14()})
  return
 }
 loading14(false)
 $('header').classList.remove('floats10')
 const anchor=key==='projecten'?'realisaties':LEGACY_FRAGMENTS[decodeURIComponent(location.hash.slice(1))]||decodeURIComponent(location.hash.slice(1))
 if(anchor)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(turn===turn14)jumpTo(anchor)}))
 if(route12(key))return
 if(key.startsWith('pakket-')){quick14.booking12(key.slice(7));meta13(key);return}
 const listing=key==='projecten'
 if(listing)key='renoveren'
 curr=work.find(s=>s.key===key)
 cat=curr?curr.g:routes.findIndex(r=>r[1]===key)
 if(key==='woningscan'){renderScan10(move);return}
 if(key!=='renoveren'&&cat<0){original(move);return}
 body.className='deep rpage'
 window.scrollTo(0,0)
 gate.hidden=true;detail.hidden=false
 meta13(listing?'projecten':curr?.key||routes[cat]?.[1]||'renoveren')
 track('renovation_view',{page_type:'renovaties',item_id:curr?.key||routes[cat]?.[1]})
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
let toastTimer12=0
/** Het adres van een scherm openen zonder de pagina te herladen. */
function go12(k){
 if(block12())return
 const url=U(k)
 if(normalPath(location.pathname)+location.search===url.split('#')[0]&&!url.includes('#')){navigate();return}
 const old=hashNow()
 history.pushState(null,'',url)
 routeChanged(old)
}
function routeChanged(old=''){
 window.dispatchEvent(new CustomEvent('dimac:route',{detail:{old}}))
 navigate()
}
function notice12(t){
 let x=$('#toast12');x.hidden=false;x.textContent=t;clearTimeout(toastTimer12);toastTimer12=setTimeout(()=>x.hidden=true,3200)
}
let contactDraft13={}
/** De Quickscan-module zodra ze geladen is; zij beheert de antwoorden, het resultaat en de veiligheidsblokkade. */
let quick14=null,house14=null
const loadQuick14=()=>import('./quickscan.js').then(m=>quick14=m)
const loadHouse14=()=>import('./house.js').then(m=>house14=m)
function block12(){return quick14?quick14.block12():false}
function closeMenu12(){
 $('#drop12')?.remove()
 $('#menu12')?.setAttribute('aria-expanded','false')
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('#drop12')){closeMenu12();$('#menu12')?.focus()}
})
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(e.target.closest('#lock12'))return
 if(block12()){e.preventDefault();e.stopImmediatePropagation();return}
 if(hashOf(a)){
  if(viewer.open)viewer.close()
  if(hashOf(a)===hashNow()&&a.closest('#viewer')){e.preventDefault();navigate();return}
 }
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
const primary12=(text,id='',attrs='')=>`<button class="primary12" ${id?'id="'+id+'"':''} ${attrs}>${text} ${arrow}</button>`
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
 let links=link('renoveren','Renovaties')+action('aanpak','Onze aanpak','')+action('meer','Vergelijk scans','')+action('scanfaq12','Vragen','')+link('verhaal','Over DIMAC')+link('contact','Contact')
 nav.innerHTML='<div class="navwide12">'+links+'</div>'+link('quickscan','Quickscan '+rise,'cta')+menuBtn12()
 menu12(links)
}
function route12(k){
 let p=Object.keys(projects).find(t=>'project-'+t.toLowerCase()===k)
 // Een project zonder foto's heeft nog geen eigen pagina.
 if(k.startsWith('project-')&&!(p&&projects[p].length)){p=undefined;k=NOT_FOUND}
 if(!p&&!['verhaal','contact','privacy','cookies','voorwaarden','quickscan',NOT_FOUND].includes(k))return false
 window.scrollTo(0,0);gate.hidden=true;detail.hidden=false
 if(k==='quickscan'){quick14.mount12();return true}
 body.className='deep rpage extra12'
 const links=link('renoveren','Renovaties')+link('woningscan','Woningscan')+link('projecten','Projecten')+link('verhaal','Over DIMAC')
 nav.innerHTML='<div class="navwide12">'+links+'</div>'+link('contact','Contact '+rise,'cta')+menuBtn12()
 menu12(links)
 const map={verhaal:story12,contact:contact12,privacy:()=>law12(0),cookies:()=>law12(1),voorwaarden:()=>law12(2),[NOT_FOUND]:missing14}
 detail.innerHTML='<div class="sub12">'+(p?project12(p):map[k]())+'</div>'+footer()
 $('.footlogo a').setAttribute('aria-label','Naar het keuzescherm')
 meta13(k)
 $('#detail h1').setAttribute('tabindex','-1');$('#detail h1').focus({preventScroll:true})
 if(k==='contact')wireContact12()
 if(k==='verhaal'){
  const host=$('.pasZ')
  import('./lanyard.js').then(({attachPass})=>{
   if(host?.isConnected)attachPass(host,reduced)
  }).catch(()=>{if(host?.isConnected)host.classList.add('stillZ')})
 }
 if(p)wireProject12(p)
 return true
}
function scanFAQ12(){
 return `<section class="wrap split5" id="scanfaq12"><div>${label('Goed om te weten')}<h2>Vaak gestelde<br><em>vragen.</em></h2></div><div>${rows([['Wat is het verschil met een Quickscan?','De gratis Quickscan vertrekt van uw antwoorden. Bij een Woningscan bekijken we de zichtbare en bereikbare onderdelen ter plaatse.'],['Welke onderdelen onderzoekt DIMAC?','We bekijken de bouwschil, vochtsporen en zichtbare installaties. We breken niets open. Een plaatsbezoek vervangt geen wettelijke keuring, EPC of asbestattest.'],['Kan ik een dak laten bekijken met een drone?',qs12.DRONE_OPTION.condition+' De toeslag bedraagt '+qs12.formatEuro(qs12.DRONE_PRICE)+' inclusief btw.'],['Is een aanvraag al een afspraak?','We nemen eerst contact op om de situatie en de planning te bespreken. U betaalt niets online.'],['Wat kan ik voorbereiden?','Leg beschikbare plannen, offertes, keuringsattesten en informatie over eerdere werken klaar.']])}</div></section>`
}
const field12=(t,n,type='text')=>`<label>${t}<input name="${n}" type="${type}" required autocomplete="off" ${type==='tel'?'minlength="7"':''} maxlength="120"></label>`
const pick12=(t,n,values)=>`<label>${t}<select name="${n}" required>${nodes(values,v=>`<option value="${v[0]}">${v[1]}</option>`)}</select></label>`
const policy12=()=>`<label class="policy12"><input type="checkbox" required> Ik las de <a href="${U('privacy')}" target="_blank">privacyverklaring</a>.</label><label class="sr">Website<input name="website" tabindex="-1" autocomplete="off"></label>`
/**
 * Aanvragen gaan naar de bestaande aanvraagverwerking (contact-submit). Dezelfde inhoud opnieuw versturen houdt
 * hetzelfde kenmerk, zodat de server geen dubbele aanvraag bewaart. Buiten dimac.be wordt niets verzonden.
 */
const sent14=new Map()
async function sendRequest14(slot,request,startedAt){
 const signature=JSON.stringify(request)
 let memo=sent14.get(slot)
 if(!memo||memo.signature!==signature){memo={signature,id:crypto.randomUUID()};sent14.set(slot,memo)}
 const {submitRequest}=await import('../../lib/requestSubmission')
 return submitRequest({...request,id:memo.id,startedAt})
}
const savedText14=result=>{
 const owner=result.ownerStatus==='failed'?' De melding aan DIMAC is mislukt. Bel ons op '+COMPANY.phone+'.':''
 const receipt=result.duplicate?' We ontvingen dezelfde aanvraag al.':result.confirmationStatus==='accepted'?' De maildienst heeft uw bevestiging aanvaard.':result.confirmationStatus==='failed'?' De bevestigingsmail kon niet worden verzonden.':' De e-mailstatus is nog niet bevestigd.'
 return 'Uw aanvraag is geregistreerd.'+owner+receipt+' Dit is nog geen afspraak of opdracht.'
}
const failText14=error=>error instanceof Error&&error.message?error.message:'Uw aanvraag kon niet worden bevestigd. Probeer later opnieuw of mail '+COMPANY.email+'.'
/** Bevestiging na een werkelijk opgeslagen aanvraag; de tekst volgt de status die de server teruggeeft. */
const saved14=(title,result,extra='')=>`<div class="success12" tabindex="-1" role="status">${label('Aanvraag ontvangen')}<h2>${title}</h2><p>${esc12(savedText14(result))}</p>${extra}</div>`
const who12=()=>field12('Voor- en achternaam','naam')+field12('E-mailadres','mail','email')+field12('Telefoonnummer','tel','tel')
const building12=()=>field12('Straat en huisnummer','straat')+field12('Postcode en gemeente','plaats')+pick12('Woningtype','type',[['open','Open bebouwing'],['halfopen','Halfopen bebouwing'],['rij','Rijwoning'],['app','Appartement'],['ander','Andere']])+pick12('Situatie','sit',[['eigen','Eigen woning'],['koop','Mogelijke aankoop']])
const note12=(txt='Toelichting (optioneel)')=>`<label>${txt}<textarea rows="3" maxlength="4000" name="bericht" ${txt.includes('optioneel')?'':'required'}></textarea></label>`
const scanOptions12=()=>pick12('Kies uw pakket','pakket',qs12.PHYSICAL_PRODUCTS.map(x=>[x.id,x.name+' · '+qs12.formatEuro(x.price)]))+`<label class="policy12"><input type="checkbox" name="drone"> Drone-dakscreening (+${qs12.formatEuro(qs12.DRONE_PRICE)})</label><small>${qs12.DRONE_OPTION.condition}</small><div class="price12"></div>`
function pricing12(form){
 const price=form.querySelector('.price12'); if(!price)return
 const update=()=>{price.innerHTML='Totaal incl. btw <strong>'+qs12.formatEuro(qs12.scanTotal(form.elements.pakket.value,form.elements.drone.checked))+'</strong>'}
 form.elements.pakket.onchange=form.elements.drone.onchange=update;update()
}
function contact12(){return `<section class="wrap split5 contact14page"><div>${label('Contact · Diest')}<h1>Vertel ons over<br><em>uw plannen.</em></h1><p>Een woning op het oog of al een project in gedachten? We luisteren graag naar uw vragen.</p><div class="lines12"><a href="tel:+3213335335">013 33 53 35 ${rise}</a><a href="mailto:info@dimac.be">info@dimac.be ${rise}</a><a target="_blank" rel="noopener" href="https://maps.google.com/?q=Schansstraat+8+3290+Diest">Schansstraat 8, 3290 Diest ${rise}</a></div><p>DIMAC BV · BE 0479.917.693</p><figure class="fotoContact14">${photo('schaffen-woonruimte','Woonruimte na een renovatie van DIMAC in Schaffen')}</figure></div><form class="form12" id="contact12">${pick12('Waarover wilt u ons spreken?','topic',[['3','Een algemene vraag'],['2','Renovaties'],['1','Woningscan']])}<div class="cond12"></div>${who12()+policy12()+primary12('Verstuur mijn vraag','send12')}</form></section>`}
const cover12=(key,kicker,title,copy,extra='')=>`<section class="cover lead"><div class="leadphoto">${lead14(key,kicker)}</div><div class="leadcopy">${label(kicker)}<h1>${title}</h1><p>${copy}</p>${extra}</div></section>`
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
 const p=legal14[i],x=legalExtra14
 const date=(p.revision?.updated??qs12.LEGAL_POLICY.updated).split('-').reverse().join('/')
 const stamp=p.revision?date+' · versie '+p.revision.version:date
 const more=t=>nodes(x.LEGAL_LINKS.filter(([page,title])=>page===i&&title===t).flatMap(v=>v[2]),([text,url,file])=>`<p><a class="under12" href="${esc12(url)}" ${file?'download':'target="_blank" rel="noopener noreferrer"'}>${esc12(text)} ${rise}</a></p>`)
 return `<section class="lawhero12 wrap">${label('DIMAC · '+stamp)}<h1>${p.title}</h1><p>${esc12(p.intro)}</p>${legalLinks12()}</section>
 <section class="wrap law12"><div><details open><summary>Inhoud</summary>${nodes(p.sections,([t],j)=>action('legal-'+j,t,''))}</details><button data-print14 class="under12">Afdrukken ${rise}</button></div><div>${nodes(p.sections,([t,v],j)=>`<article id="legal-${j}"><span class="lawAnchor14" id="${esc12(x.legalAnchor(t))}"></span>${label(two8(j+1))}<h3>${esc12(t)}</h3>${nodes(v.split('\n\n'),w=>'<p>'+esc12(w)+'</p>')}${more(t)}</article>`)}</div></section>`
}
/** De juridische teksten laden pas op een juridische pagina. */
let legal14=null
let legalExtra14=null
const loadLegal14=()=>import('../../data/legal-pages').then(m=>{legal14=m.LEGAL_PAGES;legalExtra14=m})
function missing14(){
 return `<section class="lawhero12 wrap">${label('DIMAC · Diest')}<h1>Deze pagina <em>bestaat niet.</em></h1><p>Controleer het adres of kies hieronder waar u naartoe wilt.</p><div class="btns12">${link('keuze','Naar de startpagina '+arrow,'primary12')+link('renoveren','Renovaties','under12')+link('woningscan','Woningscan','under12')+link('contact','Contact','under12')}</div></section>`
}
function compare13(){
 const node=$('#meer'),known=quick14?.peek(),result12=known?.result,rec=result12?.v23.recommendation,resume=known?.Q.current||resumable14()
 const soon=qs12.PRODUCTS.filter(x=>x.availability!=='available')
 const products=[qs12.PRODUCTS.find(x=>x.id==='quickscan'),...qs12.PHYSICAL_PRODUCTS]
 node.className='scanCompare wrap offers13'
 node.innerHTML=`<div>${label('Online of ter plaatse')}<h2>Welke scan <em>past bij u?</em></h2>
 <p>${rec&&qs12.getPackage(rec.productId)?esc12(String(rec.motivation||'').split(/(?<=[.!?])\s+/)[0]):'Kies voor een eerste online indicatie of laat uw woning ter plaatse bekijken.'}</p></div>
 <div class="plans13">${nodes(products,(p,i)=>{
 const chosen=p.id===rec?.productId
 const items=[['Op basis van uw antwoorden','Aandachtspunten per bouwdeel','Persoonlijke documentenmap'],['Bezoek aan de woning','Visuele controle van bereikbare delen','Digitaal rapport met prioriteiten'],['Uitgebreider plaatsbezoek','Rapport met fotodocumentatie','Persoonlijk renovatiestappenplan en budgetraming']][i]
 return `<article class="plan13 ${chosen?'advised13':''}"><div>${photo(['report13','35','tech13'][i],['Voorbeeld van een woningrapport','Sfeerbeeld · zicht op de gevel en het dak van een woning','Sfeerbeeld · detail van de technische ruimte en de leidingen in een woning'][i])}${chosen?'<span>Voor u aanbevolen</span>':''}</div>
 <div><small>${i?'Ter plaatse':'Online'}</small><h3>${p.name}</h3><strong>${i?qs12.formatEuro(p.price):'Gratis'}</strong>
 <ul>${nodes(items,t=>'<li>'+t+'</li>')}</ul>${link(i?'pakket-'+p.id:'quickscan',(i?'Kies dit pakket':result12?'Mijn resultaat':resume?'Scan hervatten':'Gratis starten')+' '+arrow,chosen?'primary12':'thin')}</div></article>`
 })}</div>
 <div class="drone13">${photo('drone13','Sfeerbeeld van een drone boven een dak')}<div><b>Drone-dakscreening · optioneel + ${qs12.formatEuro(qs12.DRONE_PRICE)}</b><p>${esc12(qs12.DRONE_OPTION.condition)} Alle prijzen zijn inclusief btw.</p></div></div>
 ${nodes(soon,x=>`<p class="soon14"><b>${esc12(x.name)} · ${esc12(qs12.formatPrice(x))}</b> Binnenkort beschikbaar. ${esc12(x.tagline)}</p>`)}
 <p class="quote13">Weet u al welke werken u wilt uitvoeren? ${link('intake','Vraag een gratis renovatieofferte aan '+rise,'under12')}</p>`
}
const pcode13=()=>'<label>Postcode van de woning<input name="postcode" type="text" inputmode="numeric" pattern="[1-9][0-9]{3}" required maxlength="4" title="Vul een Belgische postcode van vier cijfers in."></label>'
const readValues13=(f,values)=>{
 for(const el of f.elements)if(el.name&&el.type!=='radio')values[el.name]=el.type==='checkbox'?el.checked:el.value
}
const putValues13=(f,values)=>{
 for(const el of f.elements)if(el.name&&values[el.name]!==undefined){
  if(el.type==='checkbox')el.checked=!!values[el.name]
  else if(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===values[el.name]))el.value=values[el.name]
 }
}
function wireContact12(){
 const f=$('#contact12'),t=f.elements.topic,box=$('.cond12'),btn=$('#send12')
 const state=contactDraft13
 if(state.topic)t.value=state.topic
 const known=quick14?.peek().profile||{}
 putValues13(f,{naam:known.voornaam,mail:known.mail,...state})
 function update(){
  const topic=+t.value
  box.innerHTML=(topic===1?`<div class="ask13"><b>Wilt u een bezoek laten uitvoeren?</b><p>U kunt hier vrijblijvend een vraag stellen. Een Woningscan ter plaatse is betalend.</p>${link('pakketten','Vergelijk de pakketten '+rise,'under12')}</div>`:topic===2?pick12('Hoe kunnen we u helpen?','doel',[['vraag','Ik heb een vraag'],['offerte','Ik wil een gratis renovatieofferte']])+`<div id="works13">${pick12('Welke werken overweegt u?','werk',[['','Kies de werken'],...work.map(w=>[w.key,w.title]),['anders','Andere werken']])+pcode13()}</div>`:'')+note12('Uw vraag of toelichting')
  putValues13(f,state)
  if(f.elements.doel)f.elements.doel.onchange=sync
  sync()
 }
 function sync(){
  const quote=f.elements.doel?.value==='offerte'
  if($('#works13')){
   $('#works13').hidden=!quote
   all('input,select',$('#works13')).forEach(el=>el.disabled=!quote)
  }
  btn.innerHTML=(quote?'Gratis offerte aanvragen':'Verstuur mijn vraag')+arrow
 }
 f.oninput=()=>readValues13(f,state)
 t.onchange=()=>{readValues13(f,state);update()}
 update()
 const startedAt=Date.now()
 f.insertAdjacentHTML('beforeend','<div class="status14" role="alert"></div>')
 f.onsubmit=async e=>{
  e.preventDefault()
  const status=f.querySelector('.status14');status.textContent=''
  readValues13(f,state)
  const topic=+t.value,quote=topic===2&&state.doel==='offerte'
  const name=String(state.naam||'').trim(),email=String(state.mail||'').trim(),phone=String(state.tel||'').trim(),text=String(state.bericht||'').trim()
  let request
  if(quote){
   const title=state.werk==='anders'?'Andere werkzaamheden':work.find(w=>w.key===state.werk)?.title
   if(!title){status.textContent='Kies de werken die u overweegt.';return}
   request={type:'renovation',name,email,phone,location:String(state.postcode||'').trim(),renovationType:title,message:'Gewenste werkzaamheden:\n- '+title+(text?'\n\nOmschrijving:\n'+text:'')}
  }else{
   if(!text){status.textContent='Schrijf uw vraag in het tekstvak.';f.elements.bericht?.focus();return}
   request={type:'contact',name,email,phone,subject:['','Woningscan','Renovaties','Algemene vraag'][topic]||'Algemene vraag',message:text}
  }
  request.website=String(state.website||'')
  const idle=btn.innerHTML
  btn.disabled=true;btn.textContent='Bezig met verzenden…'
  try{
   const result=await sendRequest14('contact',request,startedAt)
   if(!f.isConnected)return
   track(quote?'renovation_request_saved':'contact_request_saved',{page_type:'contact'})
   f.innerHTML=saved14(quote?'Uw offerteaanvraag is geregistreerd.':'Uw bericht is geregistreerd.',result)+link('keuze','Terug naar keuze','under12')
   contactDraft13={};$('.success12').focus()
  }catch(error){
   if(f.isConnected){status.textContent=failText14(error);btn.disabled=false;btn.innerHTML=idle}
  }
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
 return `<section class="wrap reveal5 gallery13" id="realisaties"><div>${label('Realisaties')}<h2>Uit onze <em>projecten.</em></h2></div><div class="examples13">${nodes(list,p=>`<article><a href="${U('project-'+p.town.toLowerCase())}">${photo(p.key,p.part.split('-')[0]+' in '+p.town)}<span>${p.town}${rise}</span></a><button class="thin" data-photo13="${p.key}">Foto’s bekijken ${arrow}</button></article>`)}</div></section>`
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
 <div class="pasZ">
   <button type="button" class="kaartZ" aria-label="Laat de DIMAC-pas van Tom Devroye, zaakvoerder, bengelen" aria-describedby="hintZ" disabled>
   <span class="slotZ"></span>
   ${photo('portretZ','Tom Devroye, zaakvoerder van DIMAC','hoofdfotoZ')}
   <span class="pasVoetZ"><span>Tom Devroye<small>Zaakvoerder</small></span><img loading="lazy" src="/favicon.svg" alt="DIMAC" draggable="false"></span>
   </button>
 </div>
 <figcaption class="onderschriftZ" id="hintZ">Sleep de pas of tik erop</figcaption></figure></section>`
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

// Navigatie en gemeenschappelijke paginavoet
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
function showSiteMenu13(trigger){
 const start=!body.classList.contains('deep'),scan=!!$('#woning')&&!start,renovation=!!$('#renMenu')&&!start
 const menuTitle=start?'DIMAC':scan?'Woningscan':renovation?'Renovaties':'DIMAC'
 const mainLinks=start?link('renoveren','Renovaties '+arrow)+link('woningscan','Woningscan '+arrow):scan?
  action('woning','Voorbeeldwoning','')+action('aanpak','Onze aanpak','')+action('meer','Vergelijk scans','')+action('scanfaq12','Veelgestelde vragen',''):renovation?
  link('renoveren','Alle renovaties')+`<details class="navServices13"><summary>Diensten ${down}</summary>${nodes(routes,([t,k],i)=>`<details name="mobilediensten"><summary>${t}${down}</summary>${link(k,'Overzicht '+arrow)+serviceLinks(i)}</details>`)}</details>`+projectJump13('Projecten','')+action('aanpak','Onze aanpak','')+action('vragen','Veelgestelde vragen',''):
  link('renoveren','Renovaties '+arrow)+link('woningscan','Woningscan '+arrow)+link('projecten','Projecten')
 const primary=renovation?quote():scan?link('quickscan','Gratis Quickscan '+arrow,'cta'):link('contact','Contactformulier '+arrow,'cta')
 const shift=scan?link('renoveren','Naar renovaties '+rise):renovation?link('woningscan','Naar Woningscan '+rise):''
 siteMenu13.innerHTML=`<div class="menuHead13"><strong>${menuTitle}</strong><button aria-label="Menu sluiten" data-hide13 autofocus>${cross}</button></div><div class="menuList13">${mainLinks}${link('verhaal','Over DIMAC')}${link('contact','Contact')}${start?'':link('keuze','Terug naar keuze')}${legalLinks12()}</div><div class="menuFoot13">${shift}${primary}</div>`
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
 if(ev.target.closest('[data-print14]'))window.print()
 const toggle=ev.target.closest('[data-foot13]')
 if(toggle)toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')==='false'?'true':'false')
},true)
window.addEventListener('dimac:route',()=>{if(siteMenu13.open)siteMenu13.close()})
function footerSite13(){
 const col=(title,key,html)=>`<div class="footCol13"><strong>${title}</strong><button data-foot13 aria-expanded="false" aria-controls="foot13-${key}">${title} ${down}</button><div id="foot13-${key}">${html}</div></div>`
 return `<footer class="footSite13"><div class="footInfo13"><div class="footlogo">${link('keuze',brand.innerHTML,'brand')}</div><div class="contactSite13">${contactSite13()}</div></div>
 ${col('Renovaties','renovaties',link('renoveren','Onze diensten')+link('totaalrenovaties','Totaalrenovaties')+link('projecten','Projecten')+($('#renMenu')&&!body.classList.contains('extra12')&&!body.classList.contains('blue')?action('offerte','Gratis offerte aanvragen',''):link('intake','Gratis offerte aanvragen')))}
 ${col('Woningscan','scan',link('quickscan','Gratis Quickscan')+link('woningscan','Voorbeeldwoning')+link('pakketten','Vergelijk scans'))}
 ${col('DIMAC','bedrijf',link('verhaal','Ons verhaal')+link('contact','Contact')+link('keuze','Terug naar keuze'))}
 <div class="footbase"><span>© DIMAC BV · BE 0479.917.693</span>${legalLinks12()}<button data-top13>Naar boven ${upSite13}</button></div></footer>`
}
// De volgorde van het ontwerp voor de bekende projecten; een nieuw project uit src/projects.json sluit achteraan aan.
const townsSite13=[...['Schaffen','Paal','Diest','Herk-de-Stad','Schulen'].filter(t=>projects[t]?.length),...Object.keys(projects).filter(t=>projects[t].length&&!['Schaffen','Paal','Diest','Herk-de-Stad','Schulen'].includes(t))]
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
window.addEventListener('dimac:route',e=>{
 const old=e.detail.old
 if(old.startsWith('#project-')&&['#renoveren','#projecten'].includes(hashNow())){
  requestAnimationFrame(()=>{const card=$('.frame8[aria-current="true"]');if(card){card.scrollIntoView({block:'center',behavior:'instant'});card.focus({preventScroll:true})}})
 }
})
function totalSite13(){
 const tasks=[
  ['Wat kan blijven?','We bekijken de toestand van de woning en bespreken welke onderdelen u wilt behouden.','paal-gevel','Gevel in Paal'],
  ['De indeling','We spreken af welke ruimtes een nieuwe functie krijgen en welke ingrepen daarvoor nodig zijn.','schaffen-woonruimte','Woonruimte in Schaffen'],
  ['De technieken','We leggen de positie van leidingen, afvoer, verwarming en elektriciteit vast vóór de vloeren en wanden dichtgaan.','tech13','Sfeerbeeld · verwarming'],
  ['De afwerking','We stemmen vloer, binnenschrijnwerk en schilderwerk op elkaar af en lopen het resultaat samen na.','diest-woonruimte-2','Woonruimte in Diest']]
 return `<section class="wrap sand totalSite13" id="aanpak">${label('Onze aanpak')}<h2>Van eerste plan tot <em>laatste afwerking.</em></h2>
 <div>${nodes(tasks,([h,t,key,cap],i)=>`<article><figure>${photo(key,cap)}<figcaption>${cap}</figcaption></figure><div><h3>${h}</h3><p>${t}</p></div></article>`)}</div></section>`
}


/* Titel, beschrijving en deelgegevens per adres: dezelfde bron als de HTML-bestanden van de build. */
function meta13(key){
 const m=pageMeta(key===undefined?hashNow().slice(1):key)
 document.title=m.title
 // Alleen adressen uit de vaste router. Rapportnummers, hashes en invoer blijven lokaal.
 const route=keyOf(location.pathname,location.search)
 try {stats.page(route===NOT_FOUND || route.startsWith('pakket-') ? null : hrefOf(route),m.title)}
 catch { /* De pagina moet ook zonder statistieken werken. */ }
 const set=(sel,attr,value)=>{const tag=document.head.querySelector(sel);if(tag)tag.setAttribute(attr,value)}
 set('meta[name="description"]','content',m.description)
 set('meta[property="og:title"]','content',m.title)
 set('meta[property="og:description"]','content',m.description)
 const base=document.documentElement.dataset.site||location.origin
 set('meta[property="og:image"]','content',base+m.image)
 const current=normalPath(location.pathname)
 const path=current==='/totaalrenovaties'?'/renovaties/totaalrenovaties':current==='/projecten'?'/renovaties':current
 set('link[rel="canonical"]','href',base+(path==='/'?'/':path))
 set('meta[property="og:url"]','content',base+(path==='/'?'/':path))
 set('meta[name="twitter:image"]','content',base+m.image)
 set('meta[name="twitter:title"]','content',m.title)
 set('meta[name="twitter:description"]','content',m.description)
 const photo=$('.leadphoto img')
 if(photo&&!photo.alt&&!body.classList.contains('qpage'))photo.alt=m.title.split(' | ')[0]
}

/* Links binnen de site openen zonder de pagina te herladen; elk adres bestaat ook als eigen HTML-bestand. */
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
 const a=e.target.closest('a')
 if(!a||a.target||a.hasAttribute('download')||!hashOf(a))return
 e.preventDefault()
 if(block12())return
 const url=new URL(a.href),old=hashNow()
 if(url.pathname+url.search===location.pathname+location.search&&hashOf(a)===old){
  if(url.hash){history.replaceState(null,'',url);jumpTo(fragmentOf(a))}
  return
 }
 history.pushState(null,'',url)
 routeChanged(old)
})
/** Een bewaarde Quickscan in dit tabblad, zonder de Quickscan-module te laden. */
function stored14(){
 for(const name of ['dimac-quickscan-v14-237','dimac-quickscan-v14']){
  try{const saved=JSON.parse(sessionStorage.getItem(name));if(saved?.a)return saved}catch{}
 }
 return null
}
/** Het keuzebeeld van de Woningscan is ook de textuur van de voorbeeldwoning; buiten het keuzescherm laadt het pas op vraag. */
function scanImage14(){const im=$('.scan .scene img');if(im.loading==='lazy')im.loading='eager';return im}
const resumable14=()=>{const saved=stored14();return !!(saved&&(saved.current||Object.keys(saved.a).length))}
/* Een acute veiligheidsmelding uit de Quickscan blijft gelden op elke pagina tot het antwoord gecorrigeerd is. */
const acute14=()=>['dimac-quickscan-v14','dimac-quickscan-v14-237','dimac-quickscan-v2.3.4'].some(key=>{
 try{
  const v=JSON.parse(sessionStorage.getItem(key))
  return [v?.a,v?.memo,v?.answers].some(a=>a&&([a.Q41].flat().includes('rook')||[a.Q42].flat().includes('gas')||[a.Q43].flat().includes('ja')))
 }catch{return false}
})

export {$,all,arrow,body,brand,cap8,checks10,cross,data,detail,down,drag12,esc12,exterior10,field12,gate,go12,icon,jumpTo,label,left,link,meta13,mod8,nav,navigate,nodes,note12,notice12,pcode13,photo,pick12,pics,policy12,pricing12,primary12,putValues13,qs12,readValues13,reduced,rise,root,saved14,savedText14,failText14,scanImage14,scanOptions12,scanPage10,sendRequest14,siteMenu13,two8,viewer,U,hashNow,work}
export const life14={get current(){return life10},set current(v){life10=v}}

if(acute14()){
 if(new URLSearchParams(location.search).get('versie')==='nieuw')history.replaceState(null,'','/woningscan/quickscan/')
 gate.hidden=true
 loadQuick14().then(()=>render(),()=>{loading14(false);$('header').inert=true;detail.hidden=false;detail.textContent='De veiligheidscontrole kon niet laden. Herlaad deze pagina.'})
}
else render()
