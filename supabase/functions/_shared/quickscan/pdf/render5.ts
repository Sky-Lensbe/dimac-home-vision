/** DIMAC V14.1 · five-page export for newly marked 2.4.1 snapshots, shared by browser & mail. */
import type { PdfDependencies, PdfLoadOptions, ReportMeta } from './render240.ts';
import type { QuickscanReport241 } from '../v237/report241.ts';
import { model5, first } from './model5.ts';

const images: Record<string,string> = {
  condens:'qs-condens.jpg', wand:'qs-wand.jpg', isolatie:'qs-isolatie.jpg', afvoer:'qs-afvoer.jpg',
  dak:'qs-dak.jpg', gevel:'qs-gevel.jpg', ramen:'qs-ramen.jpg', verwarming:'qs-verwarming.jpg',
  elektra:'qs-elektra.jpg', woning:'qs-woning.jpg', plan:'qs-plan.jpg', badkamer:'qs-badkamer.jpg',
  keuken:'qs-keuken.jpg', vloer:'qs-vloer.jpg', zolder:'qs-zolder.jpg', schimmel:'qs-schimmel.jpg',
  scheur:'qs-scheur.jpg', ventilatie:'qs-ventilatie.jpg', vocht:'qs-vocht.jpg',
};
const fonts = ['Manrope-460.ttf','Manrope-555.ttf','Manrope-685.ttf','Newsreader-416.ttf'];
const cover = 'qs-cover.jpg', logo = 'dimac-qs.png';
const navy='#10212e', ink='#132632', grey='#41515b', paper='#faf8f3', white='#ffffff',
  hair='#cdd3d4', rust='#994412', orange='#ff8a40', green='#246154';
const water='https://www.waterinfo.vlaanderen.be/informatieplicht';
const premium='https://www.premiezoeker.be/';
const to64 = (bytes:Uint8Array) => {
  let out = '';
  for(let i=0;i<bytes.length;i+=16384) out+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(out);
};
const fetchFile=async(path:string)=>{
  const response=await fetch(path,{signal:AbortSignal.timeout(8000)});
  if(!response.ok) throw new Error('PDF material unavailable '+response.status);
  return response.arrayBuffer();
};
const clean=(v:string)=>String(v).replace(/[\x00-\x1f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();
const day=(date:string)=>new Date(date).toLocaleDateString('nl-BE',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Brussels'});
const pageNo=(n:number)=>String(n).padStart(2,'0');
export async function renderFive(r:QuickscanReport241,meta:ReportMeta,deps:PdfDependencies,opts:PdfLoadOptions={}):Promise<Blob>{
  if(r.reportVersion!=='qs-report-2.4.1'||!r.v241||r.v235?.acute?.length||r.safety.some(s=>s.id==='SAFE-01'||s.id==='SAFE-02')) throw new Error('Invalid or acute Quickscan');
  const m=model5(r), rec=r.v23.recommendation;
  const load=opts.load??fetchFile;
  const material=[...new Set([logo,cover,...fonts,...m.links.map(l=>images[l.image]||images.plan)])];
  const files:Record<string,Uint8Array>={};
  await Promise.all(material.map(async(file)=>{
    const bytes=new Uint8Array(await load('/qs5/'+file));
    const valid=file.endsWith('.ttf')?bytes[0]===0&&bytes[1]===1:file===logo?bytes[0]===137&&bytes[1]===80:bytes[0]===255&&bytes[1]===216;
    if(!valid||bytes.length>100000) throw new Error('Invalid PDF material '+file);
    files[file]=bytes;
  }));
  const d=new deps.jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true,floatPrecision:4});
  d.setProperties({title:'DIMAC Quickscan · '+meta.reportNumber,author:'DIMAC',subject:'Persoonlijk woningrapport'});
  d.setLanguage('nl-BE');
  const faces=['MReg','MMed','MBold','NIt'];
  fonts.forEach((f,i)=>{
    d.addFileToVFS(f,to64(files[f]));d.addFont(f,faces[i],'normal');
    d.setFont(faces[i],'normal');
    if(!d.getFont().metadata?.Unicode)throw new Error('Invalid PDF font '+f);
  });
  const pen=(face:number,size:number,color=ink)=>d.setFont(faces[face],'normal').setFontSize(size).setTextColor(color);
  function width(s:string,face:number,size:number){pen(face,size);return d.getTextWidth(s);}
  function rule(y:number,color=hair,x=16,end=194,thickness=.23){d.setDrawColor(color).setLineWidth(thickness).line(x,y,end,y);}
  function rect(x:number,y:number,w:number,h:number,c:string){d.setFillColor(c).rect(x,y,w,h,'F');}
  // Fit all text without truncating answers. Width and baseline rhythm are measured with the final embedded font.
  function one(s:string,x:number,y:number,max:number,size:number,face=0,color=ink,align:'left'|'center'|'right'='left'){
    const text=clean(s); const pt=Math.min(size,size*max/Math.max(.1,width(text,face,size)));
    pen(face,pt,color).text(text,x,y,{align});
    return width(text,face,pt);
  }
  function block(s:string,x:number,y:number,w:number,h:number,pt=10.6,face=0,color=grey,draw=true,spacing=1.41){
    const text=clean(s);
    if(!text)return 0;
    for(let sz=pt;sz>=6;sz-=.2){
      pen(face,sz,color);
      const lines=d.splitTextToSize(text,w-.35) as string[];
      const stride=sz*.35278*spacing, height=(lines.length-1)*stride+sz*.35278;
      if(height>h+.01)continue;
      if(draw)lines.forEach((line,i)=>d.text(line,x,y+sz*.302+i*stride));
      return height;
    }
    throw new Error('Quickscan block exceeds allocated space');
  }
  function title(a:string,b:string,y:number,size=30.5,x=15.6,max=178,color=ink){
    const left=width(a,1,size),gap=size*.075, right=width(b,3,size*1.065);
    const scale=Math.min(1,max/(left+gap+right));
    one(a,x,y,max,size*scale,1,color);
    one(b,x+(left+gap)*scale,y,max,size*1.065*scale,3,color);
  }
  function anchor(label:string,url:string,x:number,y:number,size=9.6){
    const w=one(label,x,y,145,size,2,rust);
    rule(y+.95,rust,x,x+w,.22);d.link(x,y-4,w,6,{url});
  }
  function checkbox(id:string,y:number){
    const box=new (d.AcroForm.CheckBox as any)();
    box.fieldName=id; box.Rect=[16.25,y+.24,4.55,4.55];box.appearanceState='Off';box.value='Off';
    box.showWhenPrinted=true;box.fontSize=11;
    d.addField(box);
    d.setFillColor(white).setDrawColor('#465b6b').setLineWidth(.3).rect(16,y,5.05,5.05,'FD');
  }
  const ref=clean(meta.reportNumber),date=day(meta.date);
  function page(n:number,caption='',a='',b=''){
    if(n>1)d.addPage();
    rect(0,0,211,298,paper);rect(0,0,211,n===1?90:27,navy);
    if(n===1)d.addImage(files[cover],'JPEG',108,0,102.2,90,'cover');
    const y=n===1?15.7:13.6;
    d.addImage(files[logo],'PNG',16,y-6.4,20,12.8,'logo','FAST');
    d.link(16,y-6.4,20,12.8,{url:'https://dimac.be/'});
    d.setLineWidth(.22).setDrawColor('#63727c').line(42,y-4.1,42,y+4.1);
    const name=clean(meta.name).split(' ')[0];
    const label=n===1 && name && !ref.startsWith('TEST') ? 'Quickscan voor '+name : 'Quickscan';
    one(width(label.toUpperCase(),2,7.8)<=57 && /^[\p{Script=Latin}\p{M} ’'-]+$/u.test(label) ? label.toUpperCase() : 'QUICKSCAN',48,y+1.1,57,8.5,2,white);
    rule(279.3,'#aab9bc');
    one('dimac.be',16,286.7,30,8.4,2);d.link(16,282.7,18,6,{url:'https://dimac.be/'});
    one(date+'   ·   '+ref,105,286.7,119,8.35,0,grey,'center');
    one(pageNo(n),181.8,286.7,6,8.45,2);one('/',187.3,286.7,2,8.45,2,rust);one('05',194,286.7,6,8.45,2,ink,'right');
    if(n===1)return;
    rule(42,orange,16,25,.72);
    one(caption.toUpperCase(),28,43,160,8.15,2,'#536570');
    title(a,b,58.8);
  }
  page(1);
  title(m.voice[0],m.voice[1],48,41,15.5,90,white);
  rule(58.6,orange,16,23,.68);one('RENOVATIEBAROMETER',26,59.5,80,7.9,2,'#c7d9de');
  one(r.category.label,16,68.2,90,12.7,1,white);
  if(!m.few&&r.level!=null){
    for(let i=0;i<4;i++){
      const x=16+i*19.8;rect(x,73.2,18.55,1.05,i===r.level?orange:'#4f626e');
      if(i===r.level){
        d.setFillColor(navy).setDrawColor(orange).setLineWidth(.35).circle(x+9.3,73.7,1.8,'FD');
        d.setFillColor(orange).circle(x+9.3,73.7,1,'F');
      }
    }
  }else one('Vul de ontbrekende gegevens aan voor een algemene indicatie.',16,76.4,88,8.2,0,'#d7e3eb');
  const cols=[16,57,92,129,175,198];
  const labels=['Woning','Postcode',m.year?'Bouwjaar':'Bouwperiode',m.area?'Oppervlakte':'Oppervlakte (geschat)','EPC'];
  [m.facts[0],meta.municipality||'Onbekend',...m.facts.slice(1)].forEach((value,i)=>{
    const w=cols[i+1]-cols[i]-4;
    one(labels[i].toUpperCase(),cols[i],100.8,w,7.75,2,grey);
    one(value,cols[i],108.2,w,11.3,2);
  });
  rule(117);
  const head=m.top>3?['Uw','prioriteiten']:m.top===3?['Uw drie','prioriteiten']:m.top===2?['Uw twee','prioriteiten']:m.top===1?['Uw eerste','prioriteit']:['Uw','uitgangspunt'];
  title(head[0],head[1],133.5,23.5);
  block(m.intro,16,139,177,12,11.05);
  const count=m.cards.length;
  const total=count<3?83:120;
  const row=total/count;
  for(let i=0;i<count;i++){
    const c=m.cards[i], y=153+i*row;
    if(i)rule(y);
    if(count>4){
      one(pageNo(i+1),16,y+6.6,13,16,3,rust);
      one(c.title,32,y+5.25,161,12.1,2);
      block(c.text,32,y+7,160,row-8.5,10.35);
      continue;
    }
    one(pageNo(i+1),16,y+9.3,13,19,3,rust);
    one(c.title,32,y+8.8,161,13.7,2);
    const available=row-15.5;
    const h=block(c.text,32,y+12,160,c.next?available*.46:available,10.8);
    if(c.next)block(c.next,32,y+14+h,160,available-h-1.6,10.8,2,ink);
  }
  if(count<3){
    rule(235);
    const guide=m.links[0];
    const subject=m.few?'Wat ontbreekt er nog?':m.apt?'Uw appartement en het gebouw':'Bij uw volgende bezoek';
    one(subject,16,245,172,13.8,2);
    const relevant=m.few?m.parts.filter(p=>p.tone==='unknown').slice(0,3).map(p=>p.title.toLowerCase()):[];
    const note=relevant.length?'Verzamel eerst informatie over '+relevant.join(', ')+'. Op de volgende pagina vindt u de bijbehorende vragen.' :
      m.apt?'Bekijk de staat van uw eigen appartement en de gemeenschappelijke delen afzonderlijk. Vraag de syndicus welke ingrepen al zijn beslist en welke kosten nog worden besproken.' :
      m.questions.slice(0,2).map(q=>q.title).join(' ') || guide?.text || m.tip;
    block(note,16,249,175,21,11);
  }

  page(2,'Bouwtechnische inzichten',m.apt?'Uw appartement':'Uw woning','van dichtbij.');
  const scope=m.apt?'De renovatiebarometer gaat over uw eigen appartement. Bespreek de gemeenschappelijke delen afzonderlijk met de syndicus.':
    'Hieronder ziet u per onderdeel wat volgens uw antwoorden goed lijkt te werken, wat aandacht vraagt en waarover u nog informatie kunt verzamelen.';
  block(scope,16,65,177,12,10.8);
  if(m.reasons)one(m.reasons,194,43,78,9.3,1,grey,'right');
  const section=190/Math.max(1,m.parts.length);
  m.parts.forEach((p,i)=>{
    const y=84+i*section;
    rule(y);
    one(p.title,16,y+8.8,51,12.35,2);
    const color=p.tone==='good'?green:p.tone==='watch'?rust:grey;
    d.setFillColor(color).setDrawColor(color).setLineWidth(.3).circle(16.95,y+13.6,.79,p.tone==='unknown'?'S':'F');
    one(p.status,19.5,y+14.55,49,9.25,2,color);
    block(p.text,72,y+5,122,section-8.3,10.5);
  });
  page(3,'Verbanden tussen uw antwoorden','Wat betekent dit voor',m.motive==='probleem'?'uw situatie?':'uw plannen?');
  const lead={
    koop:'Leg deze vragen voor aan de verkoper of neem ze mee naar een tweede bezoek. Ze helpen om te bepalen wat u vóór een bod wilt laten uitzoeken.',
    verkoop:'Bereid u voor op vragen van kopers. Maak een onderscheid tussen wat u zelf hebt opgemerkt en wat u met een verslag of factuur kunt aantonen.',
    renovatie:'Door deze punten samen te bekijken, kunt u de werken beter op elkaar afstemmen en dubbel werk vermijden.',
    energie:'Bekijk de mogelijkheden voor energiebesparing samen met de technische staat van uw woning. Deze vragen helpen u om de opties te vergelijken.',
    probleem:'De volgende vragen helpen om de mogelijke oorzaken uit elkaar te houden. Een controle ter plaatse kan uitwijzen wat er precies speelt.',
    inzicht:'Deze vragen verbinden uw antwoorden over verschillende onderdelen. Gebruik ze bij een rondgang door de woning of bij het volgende onderhoud.',
  };
  block(lead[m.motive],16,65,177,12,10.8);
  const linkH=Math.min(79,(m.extra.length?171:181)/Math.max(1,m.links.length));
  m.links.forEach((l,i)=>{
    const y=84+i*linkH, w=Math.min(55,(linkH-10)*380/324),h=w*324/380;
    const file=images[l.image]||images.plan;
    d.saveGraphicsState();
    d.roundedRect(16,y+(linkH-h)/2,w,h,3,3,null);d.clip();d.discardPath();
    d.addImage(files[file],'JPEG',16,y+(linkH-h)/2,w,h,file);
    d.restoreGraphicsState();
    rule(y);
    const x=23+w;
    const height=block(l.text,x,0,194-x,linkH-15,10.55,0,grey,false);
    const ty=y+(linkH-height-8)/2;
    one(l.title,x,ty+4,194-x,12.95,2);
    block(l.text,x,ty+7.5,194-x,linkH-15,10.55);
  });
  if(m.extra.length){
    rule(257);one(m.extra.join('      /      '),16,263.3,178,9.65,2,grey);
  }
  one('De foto’s illustreren de bouwdelen en zijn geen opnamen van uw woning.',16,272,178,8.85,0,grey);

  page(4,'Persoonlijk actieplan',m.voice[2],m.voice[3]);
  const stepsH=Math.min(15,69/Math.max(m.steps.length,1));
  const split=167+(69-stepsH*m.steps.length)*.64;
  const qH=(split-68)/Math.max(1,m.questions.length);
  m.questions.forEach((q,i)=>{
    const y=68+qH*i;rule(y);checkbox('actie_'+(i+1),y+4.5);
    one(q.title,26,y+8.1,168,12,2);
    block(q.text,26,y+10.2,168,qH-12.5,10.4);
  });
  rule(split,'#acb8bb');
  title('Een logische',m.motive==='renovatie' || (r.v240.plan?.future?.length && m.motive==='koop')?'volgorde voor uw werken':'volgorde voor uw volgende stappen',split+12,19.8);
  const start=split+16;
  m.steps.forEach((s,i)=>{
    const y=start+i*stepsH;
    if(i)rule(y);
    one(pageNo(i+1),16,y+stepsH*.62,10,13,3,rust);
    const label=s.title+'.';
    const scale=Math.min(1,166/(width(label,2,10.4)+1+width(s.text,0,10.4)));
    const tw=one(label,27,y+stepsH*.62,110,10.4*scale,2);
    one(s.text,28+tw,y+stepsH*.62,166-tw,10.4*scale,0,grey);
  });
  const noteY=start+stepsH*m.steps.length+1.6;
  rule(noteY,'#bb6533',16,194,.37);
  block(m.tip,16,noteY+3.1,178,11.3,10.35);
  const aid=m.motive==='energie'||m.motive==='renovatie'||m.motive==='koop'||r.v240.plan?.future?.length;
  if(m.withFlood)anchor('Waterinfo',water,16,Math.min(274,noteY+19.2));
  if(aid)anchor('Premiezoeker',premium,m.withFlood?41:16,Math.min(274,noteY+19.2));

  page(5,'Persoonlijke documentenmap','Wat hebt u','al in handen?');
  block('Vink elk document af zodra u het hebt nagekeken. In de rechterkolom ziet u welke informatie u bij het invullen van de Quickscan al had.',16,65,178,12,10.85);
  one('DOCUMENT',27,86,60,8,2,grey);one('STAND VAN ZAKEN',88,86,94,8,2,grey);
  const heights=m.documents.map(z=>block(z.text,88,0,106,11.6,10.05,0,grey,false));
  const padding=Math.min(9.1,(104-heights.reduce((s,n)=>s+Math.max(n,5.1),0))/(m.documents.length*2));
  let y=90;
  m.documents.forEach((doc,i)=>{
    const h=Math.max(5.1,heights[i])+padding*2,mid=y+h/2;
    rule(y);checkbox('document_'+(i+1),mid-2.5);
    one(doc.title,27,mid+1.35,58,10.55,2);
    const watch=/^(Niet conform|Op te vragen|Na te kijken|Niet beschikbaar|Onbekend|Nog na te kijken)/i.test(doc.text);
    block(doc.text,88,mid-heights[i]/2,106,11.6,10.05,0,watch?rust:grey);
    y+=h;
  });
  y=Math.min(196,Math.max(163,y+2));rule(y,'#aab9bc');
  const sale=!!rec.productId, online=rec.productId==='online-budgetindicator',syndic=rec.reasonCode==='NONE-VME';
  if(!sale){
    title('Uw volgende',syndic?'stap met de syndicus':'stap',y+13,20);
    const note=syndic?'Vraag de syndicus naar recente besluiten, het reservefonds en geplande werken aan de gemeenschappelijke delen. Ga na welke kosten voor uw rekening komen.':first(rec.motivation,310,'Volg de gemelde punten op en bewaar de documenten bij uw woning.');
    block(note,16,y+18,177,30,11.2);
  }else{
    title(online?'Een eerste':'Meer zekerheid',online?'budgetindicatie':m.voice[5],y+12.75,20);
    const focus=first(rec.motivation,185,'Tijdens het bezoek bespreekt u de aandachtspunten uit uw Quickscan.');
    const scopeNote=online?first(rec.motivation,245,rec.gains):
      focus+' De Woningscan is een visuele controle zonder breekwerk en vervangt geen officiële keuring.';
    block(scopeNote,16,y+16,178,17.4,10.45);
    const by=y+36;
    d.setFillColor(navy).roundedRect(16,by,178,21.5,4,4,'F');
    one(rec.title,22.5,by+9.1,111,12,2,white);
    const price=rec.price===null?'':deps.formatEuro(rec.price)+' '+deps.vatLabel;
    one((rec.availability==='coming_soon'?'Binnenkort beschikbaar':'Optioneel')+(price?' · '+price:''),22.5,by+15.2,120,9.5,0,'#e1e9ed');
    if(rec.ctaPath&&rec.availability==='available'){
      one(online?rec.ctaLabel:'Bezoek aanvragen',180,by+12.2,44,10,2,white,'right');
      d.setLineWidth(.52).setDrawColor(orange).line(183.5,by+12.7,187.5,by+8.7).line(184,by+8.7,187.5,by+8.7).line(187.5,by+8.7,187.5,by+12.2);
      d.link(16,by,178,21.5,{url:deps.absoluteUrl(deps.withReportRef(rec.ctaPath,ref))});
    }
    if(rec.comparePath)anchor('Vergelijk de Woningscans',deps.absoluteUrl(rec.comparePath),16,by+27.3);
    if(rec.drone)one('Optionele dakscreening per drone   + '+deps.formatEuro(rec.drone.price)+' '+deps.vatLabel,194,by+27.3,116,9.25,1,grey,'right');
  }
  block('De gratis Quickscan steunt op uw antwoorden. DIMAC heeft de woning en de documenten niet gecontroleerd. Dit rapport is geen diagnose, officiële keuring, attest of garantie. Het vervangt geen beoordeling door een vakpersoon.',16,264,178,11.6,8.8,0,'#526169');
  return opts.arrayBuffer?(d.output('arraybuffer') as unknown as Blob):d.output('blob');
}
