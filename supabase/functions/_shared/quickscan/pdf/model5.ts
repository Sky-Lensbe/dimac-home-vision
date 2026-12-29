/** Presentation only. Never recalculate from the stored answers or overwrite historic report data. */
import type { QuickscanReport241 } from '../v237/report241.ts';
import type { Answers } from '../engine.ts';
import { insights5 } from './insights5.ts';
import { actions5 } from './actions5.ts';

const voices = {
  koop: ['Vóór u', 'koopt.', 'Wat vraagt u', 'vóór uw bod?', 'Laat belangrijke gebreken vóór uw bod beoordelen. Vraag wat de nodige herstellingen kosten en houd daar rekening mee in uw aankoopbudget.', 'vóór de aankoop?'],
  verkoop: ['Klaar voor', 'verkoop.', 'Wat bereidt u voor', 'vóór de verkoop?', 'Leg voor de kijkdagen de beschikbare attesten en facturen klaar. Maak duidelijk wat al is hersteld en welke punten nog onderzocht worden.', 'vóór de verkoop?'],
  renovatie: ['Uw', 'renovatie.', 'Waar begint u', 'met renoveren?', 'Gebruik deze aandachtspunten om de volgorde van de werken met uw vakmensen te bespreken. Laat open vragen uitklaren vóór u offertes vergelijkt.', 'vóór de werken?'],
  probleem: ['Uw woning', 'onderzocht.', 'Wat laat u', 'eerst nakijken?', 'Houd bij waar en wanneer u het probleem merkt. Deel ook eerdere herstellingen met de vakpersoon die de oorzaak onderzoekt.', 'over de oorzaak?'],
  energie: ['Energie', 'besparen.', 'Wat kunt u', 'eerst verbeteren?', 'Leg het EPC naast de uitgevoerde werken. Zo ziet u welke veranderingen al in het verslag staan en wat u nog kunt laten onderzoeken.', 'over uw plannen?'],
  inzicht: ['Uw woning', 'in beeld.', 'Wat volgt u', 'verder op?', 'Gebruik dit overzicht bij uw volgende rondgang. Noteer veranderingen en bewaar onderhoudsverslagen en foto’s per onderdeel.', 'over uw woning?'],
} as const;
export const first = (t: string, limit: number, fallback: string) => {
  const clean = t.replace(/volgens u volgens u/gi, 'volgens u').replaceAll('; ', '. ').replace(/\. ([a-z])/g, (_,c:string)=>'. '+c.toUpperCase()).trim();
  if (clean.length <= limit) return clean || fallback;
  return clean.slice(0, limit).match(/^.*[.?!](?= |$)/)?.[0] || fallback;
};
type Item = {title:string; text:string; next:string};
const includes = (v: Answers[string], key:string) => Array.isArray(v) ? v.includes(key) : v === key;
export function model5(r:QuickscanReport241) {
  const a = r.v241.answers;
  const x = (r.v241 as {extraAnswers?:Answers}).extraAnswers ?? {};
  const code = String(x.X14_motive ?? '');
  const motive = Object.hasOwn(voices,code) ? code as keyof typeof voices :
    a.Q01 === 'koper' ? 'koop' : a.Q01 === 'eigenaar' ? 'renovatie' : 'inzicht';
  const voice = voices[motive];
  const apt = a.Q02 === 'appartement';
  const few = r.category.id === 'onvoldoende';
  const actions = actions5(r, motive);
  const insights = insights5(r);
  const safety = r.safety.map(s => ({title:s.title,text:s.text, next:''}));
  const findings:Item[] = [];
  for (const f of r.v23.findings) {
    if (findings.length >= 3 || (f.safety && safety.length)) continue;
    const fallback = 'Neem dit punt mee bij een gerichte controle van de woning.';
    const item = {title:f.title, text:first(f.short,184,'U hebt dit aandachtspunt in de Quickscan gemeld.'), next:first(f.next,165,fallback)};
    if (f.id === 'AP-ELEK') {
      if (a.Q41 === 'zekeringen') item.title = 'De zekeringen vallen geregeld uit';
      if (a.Q40 === 'nietconform') {
        item.text = 'Volgens uw antwoorden is de elektrische installatie niet conform. ' +
          (a.Q40B === 'beperkt' ? 'Het verslag bevat beperkte opmerkingen.' : a.Q40B === 'inbreuken' ? 'U meldt belangrijke inbreuken in het verslag.' : 'Bekijk de opmerkingen in het verslag.');
        item.next = (a.Q41 === 'zekeringen' ? 'Laat een elektricien de oorzaak opsporen en de gebreken verhelpen.' : 'Laat de gebreken door een vakbekwaam elektricien verhelpen.') + ' Laat de installatie daarna herkeuren door een erkend controleorganisme.';
      } else if (a.Q41 === 'zekeringen') item.next = 'Laat een vakbekwaam elektricien de oorzaak van de uitval onderzoeken.';
    }
    if (f.id === 'AP-DAK-SLIJTAGE' && a.Q14 === 'slijtage') {
      item.title = 'Het dak vertoont slijtage';
      if (a.Q16 === 'oud') item.text = 'U zag oude, droge vochtsporen onder het dak. Of er nu nog water binnendringt, valt daaruit niet af te leiden.';
      item.next = 'Laat een dakwerker de dakbedekking, aansluitingen en onderliggende lagen controleren.';
    }
    if (f.id === 'AP-VOCHT-REGEN' && includes(apt?a.Q25A:a.Q25,'ramen') && !r.safety.some(s=>s.id==='SAFE-04')) {
      const mold = ['plaatselijk','meerdere','ruimtes'].includes(String(a.Q29));
      item.title = mold ? 'Vocht en schimmel rond de ramen' : 'Vocht rond de ramen';
      item.text = 'U merkt vocht tijdens of na regen.' + (mold ? ' U meldt ook schimmel.' : '') + ' Het is nog onduidelijk waar het vocht vandaan komt.';
      item.next = 'Laat de ventilatie en de raamaansluitingen nakijken om te achterhalen of er naast condens ook water binnendringt.';
    }
    findings.push(item);
  }
  // Mandatory warnings keep their own wording and scope. No numerical cap on these.
  const cards = [...safety, ...findings.slice(0,Math.max(0,3-safety.length))];
  const top = cards.length;
  if (!top) {
    const syndic = r.v23.recommendation.reasonCode === 'NONE-VME';
    cards.push({title: few ? 'Welke informatie ontbreekt?' : 'Wat vertellen uw antwoorden?', text: few ?
      'Er is nog te weinig informatie om de algemene renovatienood te beoordelen.' :
      'U meldt weinig concrete technische aandachtspunten' + (apt ? ' binnen het appartement.' : '.') + ' Sommige gebreken zijn alleen ter plaatse zichtbaar.',
      next:syndic ? 'Vraag de syndicus naar de laatste verslagen en de geplande werken aan de gemeenschappelijke delen.' : 'Controleer de onbekende punten op de volgende pagina en verzamel de bijbehorende documenten.'});
  }
  const details = r.v241.details;
  // Keep the most relevant observation in each group, regardless of questionnaire order.
  const extra:string[] = [];
  const shortLabel = (label:string) => label.split(' · ')[0].split(',')[0].replace('Zichtbare verzakking of doorbuiging','Verzakking of doorbuiging');
  const observed = (pattern:RegExp, priority:string[]) => {
    const matches=details.filter(d=>pattern.test(d.id));
    const selected=priority.map(v=>matches.find(d=>d.value===v)).find(Boolean) ?? matches[0];
    if(selected)extra.push(shortLabel(selected.label)+' · '+selected.value);
  };
  observed(/^X14_Q30_.*_change$/,['Toegenomen','Nog niet duidelijk']);
  observed(/^X14_Q25A?_.*_freq$/,['Doorlopend','Regelmatig','Soms']);
  const size=details.find(d=>/^X14_B03_.*_length$/.test(d.id)) ?? details.find(d=>/^X14_B03_.*_width$/.test(d.id));
  if(size)extra.push(shortLabel(size.label)+(size.id.endsWith('_length')?' · lengte ':' · breedte ')+size.value+' m');
  const actual = (k:string)=>r.v23.facts.find(z=>z.label===k)?.value;
  const type = actual('Woningtype')||'Onbekend';
  const facts = [type==='Gesloten bebouwing'?'Rijwoning':type,actual('Bouwjaar')??actual('Bouwperiode')??'Onbekend', x.X14_m2 ? x.X14_m2+' m²' : actual('Geschatte oppervlakte') || 'Onbekend',(actual('EPC-label')??'Onbekend').replace(/^EPC /,'')];
  const intro = safety.length ? 'Laat de onderstaande signalen eerst beoordelen. De renovatiebarometer is geen veiligheidsbeoordeling.' :
    few ? 'Voor een algemene beoordeling ontbreken nog gegevens. Wat u wél kon aangeven, staat hieronder. Verzamel bijkomende informatie voor de openstaande punten.' : voice[4];
  return { motive, voice, intro, apt, few, cards, top, facts,year:!!actual('Bouwjaar'),area:!!x.X14_m2,
    reasons:details.find(d=>d.id==='X14_motive')?.value,
    withFlood:actions.documents.some(d=>d.title.includes('Overstroming')),extra,...insights,...actions };
}
