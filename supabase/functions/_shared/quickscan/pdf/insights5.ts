/** Compact presentation of the saved report. No questionnaire or engine imports. */
import type { QuickscanReport241 } from '../v237/report241.ts';

type Tone = 'good' | 'watch' | 'unknown';
type Part = { title: string; tone: Tone; status: string; text: string };
type Image = 'condens' | 'wand' | 'isolatie' | 'afvoer' | 'dak' | 'gevel' | 'ramen' | 'verwarming' | 'elektra' | 'woning' | 'plan' | 'badkamer' | 'keuken' | 'vloer' | 'zolder' | 'schimmel' | 'scheur' | 'vocht' | 'ventilatie';
type Link = { title: string; text: string; image: Image };
type Fields = Record<string, string | string[] | undefined>;

const asList = (v: Fields[string]): string[] => Array.isArray(v) ? v : v && v !== '__skip' ? [v] : [];
const join = (xs: string[]) => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' en ' + xs.at(-1);
const defaultStatus = { good: 'Geen probleem gemeld', watch: 'Laten nakijken', unknown: 'Nog onbekend' };

export function insights5(r: QuickscanReport241): { parts: Part[]; links: Link[] } {
  const a = r.v241.answers;
  const x = (r.v241 as { extraAnswers?: Fields }).extraAnswers ?? {};
  const values = (q: string) => asList(x['X14_' + q] ?? a[q]);
  const has = (q: string, ...choices: string[]) => values(q).some(v => choices.includes(v));
  const read = (q: string, names: Record<string, string>) => names[values(q)[0]] ?? '';
  const apt = a.Q02 === 'appartement';
  const buyer = a.Q01 === 'koper';
  const works = (...ids: string[]) => has(apt ? 'Q46A' : 'Q46', ...ids);
  const recurs = (...ids: string[]) => has(apt ? 'Q07A' : 'Q07', ...ids);
  const places = values(apt ? 'Q25A' : 'Q25');
  const sharedCellar = apt && places.includes('gemkelder');
  const commonOnly = sharedCellar && places.length === 1;
  const commonCracks = apt && has('SC01', 'gemeenschappelijk', 'beide');
  const mixedWorks = new Set(Object.entries(x).filter(([id]) => /^X14_A06_.+_progress$/.test(id)).flatMap(([, v]) => asList(v))).size > 1;
  const damp = !commonOnly && (has('Q24', 'condens', 'schimmel', 'insijpeling', 'vochtplekken') || has('M01', 'actief', 'zonderregen', 'regen'));
  const mould = damp && a.Q29 !== 'geen' && (has('Q24', 'schimmel') || has('Q29', 'plaatselijk', 'meerdere', 'ruimtes'));
  const draught = recurs('tocht') || has('Q22', 'beperkt', 'duidelijk');
  const wetWindow = damp && places.includes('ramen');
  const water = damp && has('M01', 'actief', 'zonderregen');
  const basement = !apt && has('Q28', 'soms', 'seizoen', 'regelmatig', 'actief');
  const saved = new Set(r.v240.parts.map(p => p.id));
  const links: Link[] = [];
  const rows = new Map<string, Part>();
  const first = new Set<string>();
  const row = (id: string, title: string, tone: Tone, text: string, status = defaultStatus[tone], priority = false) => {
    rows.set(id, { title, tone, text, status });
    if (priority) first.add(id);
  };

  if (!apt && (saved.has('dak') || a.Q14 || a.Z01)) {
    const title = has('Z01', 'luik', 'vast', 'moeilijk') ? 'Dak en zolder' : 'Dak en goten';
    const loose = has('Q14', 'los') || has('Q15', 'los');
    const leak = has('Q14', 'lek') || has('Q16', 'actief');
    const loft = read('loft', { leeg: 'De zolder is ongebruikt.', berging: 'De zolder dient als berging.', wonen: 'De zolder is een woon- of slaapruimte.' });
    const access = read('Z01', { luik: 'U bereikt de zolder via een luik of ladder.', vast: 'Een vaste trap leidt naar de zolder.', moeilijk: 'De zolder is moeilijk bereikbaar.' });
    const cover = read('insulation', { dak: 'De isolatie zit tegen het dak.', vloer: 'De isolatie zit in of op de zoldervloer.', beide: 'Dak en zoldervloer zijn geïsoleerd.' });
    const gutter = read('Q19', { verstopt: 'De afvoer raakt geregeld verstopt.', lekkend: 'De goten lekken of zijn beschadigd.', overstromend: 'De regenafvoer loopt over.' });
    if (loose) row('dak', title, 'watch', 'U meldt mogelijk losse dakdelen.' + (leak ? ' Ook komt er water binnen.' : '') + ' Blijf uit de buurt van de zone onder het dak. Ga het dak niet op en schakel meteen een dakwerker in.', 'Afstand houden', true);
    else if (leak) row('dak', title, 'watch', 'U meldt dat het dak lekt. Laat een dakwerker zo snel mogelijk de plaats van het lek opsporen en ook de onderliggende lagen controleren.', 'Snel laten nakijken', true);
    else if (has('Q16', 'oud', 'recent')) {
      const trace = a.Q16 === 'oud' ? 'Vraag wanneer de droge vochtsporen ontstonden en of er toen dakwerken zijn uitgevoerd.' : 'Laat de recente sporen na regen onderzoeken bij de dakbedekking en de aansluitingen.';
      const context = [cover, loft, access].filter(Boolean).join(' ');
      row('dak', title, 'watch', [context.length + trace.length < 190 ? context : [cover || loft, access].filter(Boolean).join(' '), trace].filter(Boolean).join(' '));
    } else if (gutter) row('dak', title, 'watch', gutter + ' Laat de goten en aansluitingen nakijken. Kijk na een regenbui vanaf de grond waar water langs de gevel afloopt.');
    else if (has('Q14', 'slijtage', 'beschadigd', 'oud') || recurs('dak')) {
      const fact = recurs('dak') ? 'Een eerder dakprobleem keert terug.' : read('Q14', { slijtage: 'U ziet slijtage aan het dak.', beschadigd: 'U ziet schade aan het dak.', oud: 'U beschrijft het dak als verouderd.' });
      row('dak', title, 'watch', fact + ' Laat een dakwerker de bedekking, de randen en de aansluitingen bekijken. Vraag welke delen nog kunnen blijven liggen.');
    } else if (a.Q14 === 'geen') row('dak', title, 'good', [loft || access, 'U meldt geen dakproblemen. Bewaar foto’s van de dakbedekking en noteer wanneer de goten voor het laatst zijn nagekeken.'].filter(Boolean).join(' '));
    else row('dak', title, 'unknown', 'De toestand van het dak is nog onduidelijk. Vraag recente foto’s en facturen van dakwerken op. Laat moeilijk zichtbare delen door een dakwerker bekijken.');
  }

  if (!apt && (saved.has('gevel') || a.Q18)) {
    const front = read('facade', { baksteen: 'De bakstenen gevel', hout: 'De houten gevel', steen: 'De natuurstenen gevel', platen: 'De gevelbekleding' }) || 'De gevel';
    if (has('Q18', 'infiltratie')) row('gevel', 'Gevel', 'watch', 'U meldt dat water via de gevel of een aansluiting binnendringt. Laat de toegang van het water snel opsporen, ook boven de zichtbare vochtplek.', 'Snel laten nakijken', true);
    else if (has('Q18', 'barsten', 'voegen', 'afwerking', 'vochtplekken', 'verwering')) {
      const defects = [['barsten', 'barsten'], ['voegen', 'beschadigde voegen'], ['afwerking', 'loskomende afwerking'], ['vochtplekken', 'vocht of aanslag'], ['verwering', 'plaatselijke verwering']];
      const what = join(defects.filter(([k]) => has('Q18', k)).slice(0, 2).map(([, v]) => v));
      row('gevel', 'Gevel', 'watch', front + ' vertoont ' + what + '. Vergelijk met oudere foto’s. Laat nagaan of de schade toeneemt en waar herstel nodig is.', 'Opvolgen');
    } else if (has('Q18', 'geen')) row('gevel', 'Gevel', 'good', front + ' vertoont volgens u geen gekende problemen. Neem bij een volgende controle ook de randen van de ramen en de onderkant van de gevel mee.');
    else row('gevel', 'Gevel', 'unknown', 'De staat van de gevel is nog onbekend. Bekijk vanop de grond de zones rond de ramen, onder de goten en net boven het maaiveld. Let op barsten en verkleuring.');
  }

  const glass = read('G01', { enkel: 'enkel glas', gemengd: 'enkel en dubbel glas', 'dubbel-oud': 'ouder dubbel glas', 'dubbel-recent': 'recent dubbel glas', 'hr-dubbel': 'hoogrendementsglas', 'hr-drie': 'driedubbel hoogrendementsglas', driedubbel: 'driedubbel glas', 'hr-onbekend': 'dubbel of driedubbel glas' });
  const frame = read('frame', { pvc: 'pvc-ramen', hout: 'houten ramen', alu: 'aluminium ramen', staal: 'stalen ramen' });
  const windows = glass && frame ? 'U hebt ' + frame + ' met ' + glass + '.' : glass ? 'U meldt vooral ' + glass + '.' : frame ? 'U hebt ' + frame + '.' : '';
  const vent = read('V01', { A: 'U meldt systeem A.', B: 'U meldt systeem B.', C: 'U meldt systeem C.', Cplus: 'U meldt systeem C+.', D: 'U meldt systeem D.', roosters: 'U ventileert via roosters.', lokaal: 'U hebt enkel een plaatselijke ventilator.', verluchten: 'U verlucht door ramen of deuren te openen.', geen: 'U meldt geen ventilatievoorzieningen.' });
  const ventIssue = has('Q39', 'beperkt', 'defect') || has('V01', 'geen', 'verluchten', 'lokaal');
  const separateVent = ventIssue || (!vent && (saved.has('ventilatie') || a.V01));
  if (saved.has('ramen') || a.G01 || a.Q20 || draught) {
    const fault = has('Q20', 'glas', 'schrijnwerk', 'aansluiting', 'tocht', 'verouderd') || draught || wetWindow || a.Q21 === 'ja';
    const note = a.Q21 === 'ja' ? 'U ziet condens tussen de glasplaten. Laat de beglazing zelf nakijken.'
      : has('Q20', 'glas', 'schrijnwerk') ? 'Laat de schade aan het raam beoordelen. Vraag of een plaatselijke herstelling volstaat.'
      : draught && wetWindow ? 'Noteer waar u tocht voelt en bij welke ramen u vocht ziet. Vallen die plaatsen samen?'
      : draught || has('Q20', 'tocht') ? 'Laat de sluiting en de dichtingen controleren. Kijk ook naar de voeg tussen kader en muur.'
      : wetWindow ? 'Noteer waar het vocht verschijnt en of het op het glas, het kader of de muur zit.'
      : has('Q20', 'aansluiting') ? 'U vermoedt dat isolatie rond de ramen ontbreekt. Laat de aansluiting met de muur nakijken.'
      : has('Q20', 'verouderd') ? 'Laat nagaan of de oudere ramen nog goed sluiten en welke delen herstel nodig hebben.'
      : has('Q20', 'geen') ? 'U meldt geen problemen aan de ramen. Controleer af en toe of de dichtingen nog aansluiten.'
      : 'Kijk hoe de ramen sluiten en vraag wanneer het glas en de kaders voor het laatst vernieuwd zijn.';
    row('ramen', separateVent || !vent ? 'Ramen en beglazing' : 'Ramen en ventilatie', fault ? 'watch' : has('Q20', 'geen') ? 'good' : 'unknown', [windows, !separateVent && vent, note].filter(Boolean).join(' '));
  }
  if (separateVent) {
    const note = a.Q39 === 'defect' ? 'U meldt een defect. Laat de luchttoevoer en de afvoer in de keuken en badkamer nakijken.'
      : a.Q39 === 'beperkt' ? 'De werking is beperkt of onduidelijk. Laat nagaan waar verse lucht binnenkomt en hoe vochtige lucht weg kan.'
      : 'Ga na hoe er ook bij gesloten ramen verse lucht binnenkomt en hoe vochtige lucht uit de badkamer en keuken verdwijnt.';
    row('ventilatie', 'Ventilatie', ventIssue ? 'watch' : 'unknown', [vent, note].filter(Boolean).join(' '), ventIssue ? 'Laten nakijken' : 'Te verduidelijken');
  }

  if (basement) row('kelder', 'Kelder', 'watch', (a.Q28 === 'actief' ? 'Er stroomt nu water in de kelder. Laat de oorzaak meteen onderzoeken.' : 'U meldt water in de kelder. Noteer wanneer het verschijnt.') + ' Laat ook de afvoer en de aansluiting tussen vloer en muur controleren.', 'Laten nakijken', a.Q28 === 'actief');
  if (damp || recurs('vocht') || has('AB02', 'duidelijk', 'beperkt')) {
    const fact = water ? (a.M01 === 'actief' ? 'Er komt nu water binnen.' : 'Er komt ook zonder regen water binnen.')
      : recurs('vocht') ? 'Het vochtprobleem keert terug na een eerdere herstelling.'
      : has('AB02', 'duidelijk', 'beperkt') ? 'U meldt vocht of problemen met de afdichting in de badkamer.'
      : 'U meldt ' + (mould ? 'schimmel' : has('Q24', 'insijpeling') ? 'waterinsijpeling' : has('Q24', 'vochtplekken') ? 'vochtplekken' : 'condens') + (wetWindow && places.length === 1 ? ' rond de ramen.' : '.');
    row('vocht', 'Vocht in huis', 'watch', fact + (water ? ' Laat de herkomst snel onderzoeken en beperk waar mogelijk verdere schade.' : ' Noteer wanneer de plekken verschijnen. Laat de oorzaak onderzoeken voordat u de ondergrond herstelt.'), 'Laten nakijken', water);
  }
  const epc = read('Q34', { aplus: 'A+', a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F' });
  const roofIns = has('DI01', 'gekend', 'recent') && !has('insulation', 'vloer');
  const ins = join([roofIns && 'het dak', has('MI01', 'ja') && 'de buitenmuren', has('VL02', 'ja') && 'de vloer'].filter(Boolean) as string[]);
  if (saved.has('isolatie') || a.Q34 || ins) {
    const lack = join([a.DI01 === 'niet' && 'het dak', a.MI01 === 'nee' && 'de buitenmuren', a.VL02 === 'nee' && 'de vloer'].filter(Boolean) as string[]);
    const partial = has('DI01', 'gedeeltelijk', 'beperkt') || has('MI01', 'deels') || has('VL02', 'gedeeltelijk');
    const note = lack ? 'U meldt geen isolatie van ' + lack + '.' : partial ? 'U meldt beperkte, oudere of gedeeltelijke isolatie.' : ins ? 'U meldt isolatie van ' + ins + '.' : '';
    const year = typeof a.Q35 === 'string' && /^\d{4}$/.test(a.Q35) ? ' uit ' + a.Q35 : '';
    const check = epc ? 'Het EPC' + year + ' heeft label ' + epc + '.' + (a.Q35 === 'onbekend' ? ' De datum is onbekend.' : '') + ' Kijk na welke werken het verslag vermeldt en wat er later is uitgevoerd.' : 'Kijk de opbouw na op plannen en facturen. Vergelijk die gegevens met het EPC als u dat hebt.';
    const watch = !!lack || partial || has('Q34', 'e', 'f');
    row('isolatie', 'Isolatie en EPC', watch ? 'watch' : ins || epc ? 'good' : 'unknown', [note, check].filter(Boolean).join(' '), watch ? 'Verder bekijken' : ins ? 'Isolatie aanwezig' : epc ? 'EPC-label gekend' : 'Nog onbekend');
  }

  if (saved.has('verwarming') || a.H01 || a.Q42) {
    const multi = values('H01').length > 1;
    const source = read(multi ? 'H01B' : 'H01', { gas: 'De gasverwarming', mazout: 'De mazoutverwarming', pelletkachel: 'De pelletkachel', pelletketel: 'De pelletketel', speksteen: 'De speksteenkachel', warmtepomp: 'De warmtepomp', luchtlucht: 'De lucht-luchtwarmtepomp', elektrisch: 'De elektrische verwarming', accumulatie: 'De accumulatieverwarming' }) || 'De verwarming';
    const age = read('H02', { '0-5': 'hoogstens 5', '6-10': '6 tot 10', '11-20': '11 tot 20', gt20: 'meer dan 20' });
    const service = r.v241.maintenance?.basis;
    const late = service === 'achterstand' || service === 'nooit-achterstand';
    const intro = age ? source + ' is ' + age + ' jaar oud.' : '';
    const note = has('H01', 'geen') ? 'U meldt geen vaste verwarming. Bespreek welke ruimtes u wilt verwarmen en hoeveel warmte ze na isolatiewerken nodig hebben.'
      : a.Q42 === 'storingen' ? 'U meldt storingen of te weinig warmte. Laat een technicus de installatie en de regeling samen controleren.'
      : a.Q42 === 'vervanging' ? 'Vervanging werd u aangeraden. Vraag welke onderdelen niet meer voldoen en wat herstel zou kosten.'
      : late ? 'U meldt geen onderhoud in de voorbije drie jaar. Laat de installatie nakijken en onderhouden.'
      : multi ? 'U gebruikt meerdere systemen. Ga per toestel na wanneer het onderhouden is en welke herstellingen zijn uitgevoerd.'
      : a.Q42 === 'ouder' ? 'De installatie werkt nog. Bespreek bij het volgende onderhoud welke onderdelen aan vervanging toe zijn.'
      : a.Q42 === 'normaal' && service === 'recent' ? 'Volgens u werkt de installatie goed. Het laatste onderhoud viel in de voorbije twaalf maanden.'
      : a.Q42 === 'normaal' ? 'Volgens u werkt de verwarming normaal. Ga na wanneer het volgende onderhoud nodig is.'
      : 'Noteer het type en bouwjaar van het toestel. Vraag het laatste onderhoudsverslag op en kijk na welke herstellingen al zijn uitgevoerd.';
    const problem = late || has('Q42', 'ouder', 'storingen', 'vervanging');
    row('verwarming', 'Verwarming', problem ? 'watch' : a.Q42 === 'normaal' ? 'good' : 'unknown', [intro, note].filter(Boolean).join(' '), problem ? 'Opvolgen' : a.Q42 === 'normaal' ? 'Werkt volgens u goed' : has('H01', 'geen') ? 'Geen vast systeem' : 'Te verduidelijken');
  }
  if (saved.has('elektriciteit') || a.Q40 || a.Q41) {
    const issue = read('Q41', { beschadigd: 'U meldt beschadigde onderdelen.', zekeringen: 'De zekeringen vallen geregeld uit.' });
    const failed = a.Q40 === 'nietconform';
    if (issue || failed) row('elektriciteit', 'Elektriciteit', 'watch', [issue, failed && 'U meldt een niet-conform verslag.', failed ? 'Laat een vakbekwaam elektricien de opmerkingen verhelpen en laat de installatie daarna opnieuw keuren.' : 'Laat een vakbekwaam elektricien de oorzaak onderzoeken en de installatie vergelijken met het laatste keuringsverslag.'].filter(Boolean).join(' '), 'Laten nakijken', a.Q40B === 'inbreuken' || a.Q41 === 'beschadigd');
    else if (a.Q40 === 'conform') row('elektriciteit', 'Elektriciteit', 'good', 'Volgens u was de laatste keuring conform. Kijk na of er sindsdien kringen of stopcontacten bij kwamen en of de schema’s nog kloppen.', 'Conform volgens u');
    else row('elektriciteit', 'Elektriciteit', 'unknown', a.Q40 === 'resultaatonbekend' ? 'U hebt een keuringsverslag, maar kent het resultaat nog niet. Lees het besluit en de opmerkingen na. Vraag ook welke punten intussen zijn aangepakt.' : 'Ga na wanneer de elektrische installatie voor het laatst is gekeurd. Vraag het verslag en de schema’s op en kijk welke wijzigingen er sindsdien zijn geweest.', 'Verslag nakijken');
  }
  if (saved.has('sanitair') || a.SL01 || a.Q45 || works('badkamer', 'keuken', 'sanitair', 'riolering')) {
    const issue = read('Q45', { actief: 'U meldt een lek. Laat het zo snel mogelijk herstellen en de omliggende vloer of muur op vochtschade controleren.', verstopping: 'De afvoer raakt geregeld verstopt. Laat nagaan welke toestellen op dezelfde leiding uitkomen en waar de verstopping ontstaat.', terugkerend: 'U meldt afvoerproblemen of rioolgeur. Laat de afvoer en de aansluitingen nakijken vóór u vloeren of wanden sluit.' });
    const age = read('SL01', { '0-5': 'hoogstens 5', '6-10': '6 tot 10', '11-15': '11 tot 15', '16-20': '16 tot 20', '21-25': '21 tot 25', gt25: 'meer dan 25' });
    const fact = age ? 'De leidingen zijn volgens u ' + age + ' jaar oud.' : read('SL01', { origineel: 'De leidingen zijn vermoedelijk nog origineel.', gedeeltelijk: 'Een deel van de leidingen is vernieuwd.' });
    const good = a.Q45 === 'geen';
    row('sanitair', 'Leidingen en afvoer', issue ? 'watch' : good ? 'good' : 'unknown', issue || [fact || (good ? 'U meldt geen afvoerproblemen.' : 'De ouderdom van de leidingen is nog onbekend.'), 'Ga na welke leidingen al vernieuwd zijn, waar ze lopen en of er ooit lekken of verstoppingen waren.'].join(' '), issue ? 'Laten nakijken' : good ? 'Geen probleem gemeld' : 'Nog te verifiëren', a.Q45 === 'actief');
  }
  if (a.SC01 !== 'gemeenschappelijk' && (saved.has('constructie') || a.Q30 || a.SI01)) {
    const settlement = has('Q30', 'verzakking') || a.Q32 === 'duidelijk';
    const cracks = has('Q30', 'groot') || a.Q31 === 'groter';
    const changed = has('SI01', 'ja', 'begeleid');
    const title = 'Muren en vloeren';
    if (settlement || cracks) row('constructie', title, 'watch', 'U meldt ' + join([cracks && 'grote of groeiende scheuren', settlement && 'een verzakking of doorbuiging'].filter(Boolean) as string[]) + '. Laat dit prioritair ter plaatse beoordelen door een architect of stabiliteitsingenieur.', 'Prioritair nakijken', true);
    else if (changed) row('constructie', title, 'watch', 'U meldt een ingreep aan een binnenmuur of de plaatsing van een steunbalk. Vergelijk de plannen van vóór en na de werken en vraag de technische nota op.', 'Plannen nakijken');
    else if (has('Q30', 'haar') || a.Q32 === 'licht') row('constructie', title, 'watch', 'Leg vast waar u ' + (a.Q32 === 'licht' ? 'een mogelijke doorbuiging' : 'kleine scheurtjes') + ' ziet. Bewaar gedateerde foto’s en bespreek veranderingen met een architect of stabiliteitsingenieur.', 'Opvolgen');
    else if (a.Q30 === 'geen') row('constructie', title, 'good', 'U meldt geen scheuren of verzakkingen. Vergelijk de indeling met de bouwplannen om te zien waar muren staan en of er openingen zijn bijgemaakt.');
    else row('constructie', title, 'unknown', 'Het is nog niet duidelijk of er scheuren of vervormingen zijn. Bekijk de hoeken van deuren en ramen en vraag of er ooit een muur is weggenomen of een steunbalk geplaatst.');
  }
  if (apt) {
    const critical = r.safety.some(s => s.collective);
    const common = [
      sharedCellar && (a.KV01 === 'actief' ? 'waterinstroom in de kelder of berging' : 'vocht in de kelder of berging'),
      commonCracks && (has('Q30', 'verzakking') ? 'een verzakking of vervorming' : 'scheuren'),
      a.CD01 === 'problemen' && 'problemen met dak of gevel',
      a.A01 === 'duidelijk' && 'andere problemen',
    ].filter(Boolean) as string[];
    const state = mixedWorks ? 'De stand van de werken verschilt per onderdeel.' : read('A07', { besproken: 'De werken zijn besproken, maar nog niet goedgekeurd.', goedgekeurd: 'De algemene vergadering heeft werken goedgekeurd.', uitgevoerd: 'De werken zijn al deels of volledig uitgevoerd.' });
    const text = common.length ? 'U meldt ' + join(common.slice(0, 2)) + '. Vraag de syndicus ' + (critical ? 'meteen een deskundige in te schakelen.' : 'wat al onderzocht is en welk herstel is voorzien.') :
      (state || 'Bekijk het laatste verslag van de algemene vergadering.') + ' Vraag de syndicus welke werken u mee betaalt en welk bedrag uit het reservefonds komt.';
    row('vme', 'Gemeenschappelijke delen', common.length || state ? 'watch' : 'unknown', text, critical ? 'Snel melden' : 'Bij de syndicus', true);
  }
  const shedAsbestos = a.B06 === 'ja' || Object.entries(x).some(([id, value]) => /^X14_B03_.+_asbestos$/.test(id) && value === 'ja');
  if (has('AS01', 'attest_toepassingen', 'gekend') || shedAsbestos) {
    row('asbest', 'Asbest', 'watch', (shedAsbestos ? 'U meldt asbest in een bijgebouw.' : 'U meldt asbesthoudende materialen.') + ' Laat vóór werken een bevoegde deskundige nagaan welke materialen u zou raken en hoe u veilig verder kunt.', 'Vooraf laten bekijken', true);
  }

  // Include urgent observations and findings beyond the first page. Preserve
  // the reading order of the building parts after selecting the available rows.
  const partFor: Record<string, string> = {
    'AP-DAK-SLIJTAGE': 'dak', 'AP-DAK-LOS': 'dak', 'AP-DAK-TERUG': 'dak', 'AP-GOTEN': 'dak',
    'AP-ELEK': 'elektriciteit', 'AP-VERW': 'verwarming', 'AP-KELDER': 'kelder',
    'AP-VERZAKKING': 'constructie', 'AP-SCHEUR-TOENAME': 'constructie', 'AP-GEVEL': 'gevel',
    'AP-TOCHT': 'ramen', 'FND-RAMEN': 'ramen', 'AP-RAMEN-OUD': 'ramen', 'AP-CONDENS-GLAS': 'ramen',
    'AP-VENT': 'ventilatie', 'FND-VENT': 'ventilatie', 'AP-SANITAIR': 'sanitair', 'AP-LEIDINGEN': 'sanitair',
    'AP-SCHIMMEL': wetWindow ? 'ramen' : 'vocht', 'AP-VOCHTPLEKKEN': 'vocht', 'AP-BADKAMER': 'vocht',
    'AP-VOCHT-REGEN': 'vocht', 'AP-VOCHT-TERUG': 'vocht', 'AP-EPC': 'isolatie', 'AP-DAKISOL': 'isolatie',
    'AP-MUURISOL': 'isolatie', 'AP-ENKELGLAS': 'ramen', 'AP-VLOERISOL': 'isolatie',
  };
  const top = new Set(r.v23.highlights.map(f => f.id));
  const others = r.v23.findings.filter(f => !top.has(f.id)).map(f => partFor[f.id]);
  const all = [...rows.keys()];
  const withTone = (tone: Tone) => all.filter(id => rows.get(id)?.tone === tone);
  const preferred = [
    ...first, ...others, ...withTone('unknown').slice(0, 1), ...withTone('good').slice(0, 1),
    ...withTone('watch').filter(id => ![...top].some(f => partFor[f] === id)),
    ...['dak', 'gevel', 'ramen', 'isolatie', 'verwarming', 'sanitair', 'constructie'].filter(id => saved.has(id)),
    ...all,
  ];
  const shown = [...new Set(preferred.filter(id => rows.has(id)))].slice(0, 7);
  const parts = all.filter(id => shown.includes(id)).map(id => rows.get(id)!);

  // The stored connections retain their order. More specific questions from
  // the actual choices can fill the remaining slots, one question per theme.
  const used = new Set<string>();
  const add = (theme: string, image: Image, title: string, text: string) => {
    if (links.length === 4 || used.has(theme) || links.some(l => l.image === image)) return;
    used.add(theme);
    links.push({ image, title, text });
  };
  const base = (id: string) => {
    switch (id) {
      case 'LINK-RAAM-CONDENS':
      case 'LINK-VOCHT-VENT-RAMEN':
      case 'LINK-VOCHT-VENT':
        if (!damp) break;
        if (draught && has('G01', 'hr-dubbel', 'hr-drie')) {
          add('raamtocht', has('Q24', 'condens') ? 'condens' : 'ramen', 'Hoe kan er tocht zijn bij hoogrendementsglas?', 'Het glas kan goed isoleren terwijl er lucht langs het raamkader komt. ' + (recurs('tocht') ? 'Ga na waar de tocht vroeger is aangepakt. ' : '') + 'Voelt u tocht waar ook vocht verschijnt? Laat de aansluiting tussen raam en gevel nakijken.');
        } else if (wetWindow && a.Q21 === 'ja') {
          add('lucht', 'condens', 'Waar zit de condens precies?', 'Condens tussen de glasplaten vraagt een controle van de beglazing. Zit er ook vocht aan de binnenkant van het raam? Laat dan de ventilatie en de temperatuur van het kader mee bekijken.');
        } else if (wetWindow) {
          add('lucht', has('Q24', 'condens') ? 'condens' : 'ramen', 'Wanneer verschijnt er vocht aan het raam?', 'Noteer of de plek vooral na regen, op koude dagen of na het douchen verschijnt. Dat helpt om te bepalen of de raamaansluiting, een koud oppervlak of de ventilatie verder onderzoek vraagt.');
        } else add('lucht', 'ventilatie', 'Welke rol speelt de ventilatie bij het vocht?', 'Ga na hoe verse lucht de ruimte binnenkomt en waar vochtige lucht weg kan. Laat ook de plaats van de vochtsporen onderzoeken. Vocht kan ook van een lek of een koude wand komen.');
        break;
      case 'LINK-VOCHT-AFWERKING':
        if (!damp || !works('pleister', 'gyproc', 'schilder', 'interieur', 'vloeren', 'binnenschrijnwerk')) break;
        if (works('pleister', 'gyproc', 'schilder')) add('afwerking', mould ? 'schimmel' : 'wand', 'Wanneer kunt u de muren afwerken?', mould
          ? 'Een nieuwe afwerking kan de gemelde schimmel verbergen. Laat eerst de vochtbron opsporen en aanpakken en de schimmel behandelen. Wacht met afwerken tot de muur droog is.'
          : 'Een nieuwe afwerking kan vochtsporen verbergen. Laat eerst nagaan waar het vocht vandaan komt en of de oorzaak verholpen is. Werk de muur pas af als de ondergrond droog is.');
        else add('afwerking', 'wand', 'Wat doet u met vocht vóór de binnenwerken?', 'Duid de vochtplekken aan op het plan van de werken. Laat de bron eerst onderzoeken en aanpakken. Vraag de aannemer hoe hij nagaat of de ondergrond droog genoeg is voor de nieuwe afwerking.');
        break;
      case 'LINK-DAK-ISOL':
        if (!apt) add('dak', 'isolatie', 'Wanneer laat u de dakisolatie nakijken?', 'Laat de dakwerker ook de isolatie, de naden en de aansluitingen bekijken. Als de bedekking open moet, kan hij tegelijk aangeven welke delen van de isolatie bruikbaar blijven.');
        break;
      case 'LINK-VERW-ISOL':
        add('warmte', 'verwarming', 'Hoeveel warmte hebt u na de werken nodig?', 'Isolatie en nieuwe ramen kunnen de warmtebehoefte veranderen. Laat eerst per kamer het warmteverlies na de geplande werken berekenen. Kies daarna het vermogen van de verwarming.');
        break;
      case 'LINK-GEVEL-RAMEN':
        if (!apt) add('gevel', 'gevel', 'Waar komen de gevel en de ramen samen?', 'Bekijk met de vakman de voeg rond het raam, de dorpel en de aansluiting van de isolatie. Spreek vóór de werken af wie de aansluiting afwerkt en controleert of ze waterdicht is.');
        break;
      case 'LINK-SANITAIR-VLOER':
        if (works('vloeren')) add('afvoer', 'vloer', 'Wat moet u weten vóór de nieuwe vloer er ligt?', 'Vraag waar de leidingen lopen en welke stukken al vernieuwd zijn. Laat de afvoer en aansluitingen controleren zolang ze bereikbaar zijn. Zo hoeft de nieuwe vloer niet meteen weer open.');
        break;
      case 'LINK-KELDER-REGEN':
        if (!apt) add('kelder', 'vocht', 'Waar komt het vocht in de kelder vandaan?', 'Geef aan waar de eerste vochtsporen zichtbaar zijn en of dat na regen gebeurt. Laat de kelderwand, de vloer en de afvoer samen onderzoeken. De plaats van het vocht wijst de oorzaak niet altijd aan.');
        break;
      case 'LINK-VME-KOSTEN':
        if (apt) {
          const state = mixedWorks ? 'De stand van de werken verschilt per onderdeel.' : read('A07', { besproken: 'De besproken werken zijn nog niet goedgekeurd.', goedgekeurd: 'De algemene vergadering heeft werken goedgekeurd.', uitgevoerd: 'Een deel of het geheel van de werken is al uitgevoerd.' });
          add('vme', 'woning', 'Welke kosten komen er voor uw appartement bij?', [state, 'Leg de verslagen naast het overzicht van het reservefonds. Vraag de syndicus naar uw aandeel, eventuele extra bijdragen en de bedragen die nog niet vastliggen.'].filter(Boolean).join(' '));
        }
        break;
    }
  };
  if (apt && (commonCracks || sharedCellar)) add('gedeeld', commonCracks ? 'scheur' : 'vocht', 'Wat legt u voor aan de syndicus?', 'Meld de plaats en het tijdstip van de ' + (commonCracks ? 'scheuren of vervormingen' : 'vochtsporen in de gemeenschappelijke kelder of berging') + '. Vraag wat al onderzocht is en wie de opvolging op zich neemt. Bekijk de basisakte voor de verdeling van de kosten.');
  if (wetWindow && draught) base('LINK-RAAM-CONDENS');
  for (const link of r.v23.connections) if (link.id !== 'LINK-SANITAIR-VLOER' || !works('badkamer') || !a.RI01) base(link.id);
  if (damp) base('LINK-VOCHT-AFWERKING');
  if (works('verwarming') && (works('isolatie', 'ramen') || has('DI01', 'beperkt', 'niet', 'gedeeltelijk') || has('MI01', 'deels', 'nee'))) base('LINK-VERW-ISOL');
  if (!apt && works('zolder')) add('dak', 'zolder', 'Wat controleert u vóór u de zolder inricht?', a.Q16 === 'oud'
    ? 'Na de afwerking is de dakisolatie moeilijker bereikbaar. Laat de dakwerker de isolatie bij de oude vochtsporen nakijken. Plan herstellingen en leidingen vóór u de zolder afwerkt.'
    : 'Laat de dakbedekking en de isolatie controleren voordat u de binnenkant afwerkt. Bespreek waar leidingen, ventilatie en verlichting komen, zodat de afwerking later niet opnieuw open moet.');
  if (works('badkamer', 'sanitair', 'riolering', 'regenwater')) {
    const drain = read('RI01', { septisch_riolering: 'Het afvalwater gaat via een septische put naar de riolering.', septisch_geen: 'U meldt een septische put zonder rioolaansluiting.', septisch_onbekend: 'De aansluiting na de septische put is nog onbekend.', riolering: 'Het afvalwater gaat rechtstreeks naar de riolering.', iba: 'U meldt een individuele waterzuivering.', opvangput: 'U meldt een gesloten opvangput.', gracht: 'Het afvalwater gaat volgens u naar een gracht of waterloop.' });
    const split = read('RW01', { ja: 'Regenwater loopt apart weg.', nee: 'Regenwater en afvalwater lopen samen weg.', gedeeltelijk: 'Regenwater en afvalwater lopen deels samen weg.' });
    const title = works('badkamer') ? 'Wat laat u nakijken vóór de badkamerwerken?' : 'Waar loopt het afvalwater naartoe?';
    add('afvoer', 'afvoer', title, apt ? 'Laat de loodgieter op het plan aanduiden waar uw afvoer uitkomt. Vraag de syndicus welke leidingen gemeenschappelijk zijn en of er werken aan de afvoer op stapel staan.' :
      [drain || 'Laat de loodgieter de afvoer op een plan aanduiden.', split, 'Vraag de rioolbeheerder of u voor de geplande werken de afvoer moet aanpassen.'].filter(Boolean).join(' '));
  }
  if (apt && !used.has('vme') && !used.has('gedeeld')) add('vme', 'woning', 'Wat hoort bij het appartement en wat bij het gebouw?', 'Kijk in de basisakte welke ramen, leidingen en installaties gemeenschappelijk zijn. Vraag de syndicus wie ze onderhoudt en of er voor die onderdelen werken zijn besproken.');
  if (works('zonnepanelen')) add('panelen', 'dak', 'Wat controleert u vóór u zonnepanelen plaatst?', 'Laat beoordelen of het dak en de elektrische installatie geschikt zijn. Vraag welke dakwerken eerst nodig zijn en waar de kabels kunnen lopen, zodat de panelen later niet opnieuw van het dak moeten.');
  if (works('asbest', 'afbraak')) add('materiaal', 'plan', 'Welke materialen raakt u tijdens de werken?', 'Duid op een plan aan welke delen u wilt wegnemen. Bespreek met een bevoegde deskundige welke materialen eerst onderzocht moeten worden en wat dat voor de planning betekent.');
  if (works('ramen', 'ventilatie') || ventIssue) add('lucht', 'ventilatie', 'Hoe krijgt u verse lucht als de ramen dicht zijn?', works('ramen')
    ? 'Nieuwe ramen kunnen kieren dichten waar nu lucht door komt. Vraag vóór de bestelling hoe er straks verse lucht binnenkomt en hoe de vochtige lucht uit de keuken en badkamer weg kan.'
    : 'Volg de lucht van de leefruimte en slaapkamers naar de keuken en badkamer. Laat nagaan waar de aanvoer en de afvoer zitten en of de lucht ook bij gesloten binnendeuren kan doorstromen.');
  if (works('keuken')) add('keuken', 'keuken', 'Waar komen de toestellen in de keuken?', 'Teken de spoelbak en de toestellen in op het keukenplan. Laat de loodgieter en de elektricien vóór de plaatsing controleren waar aansluitingen nodig zijn en of ze bereikbaar blijven.');
  if (works('vloeren') && has('VL03', 'ja', 'twijfel', 'aanwezig')) add('vloer', 'vloer', 'Hoeveel ruimte vraagt de vloerverwarming?', 'Vraag de volledige vloeropbouw op, van de isolatie tot de afwerking. Vergelijk de uiteindelijke hoogte met deuren, dorpels en traptreden vóór u de vloer bestelt.');
  if (works('dak') && !apt) base('LINK-DAK-ISOL');
  if (has('Q40', 'nietconform') || works('elektriciteit')) add('elektra', 'elektra', 'Welke elektriciteitswerken kunnen samen?', 'Leg het laatste keuringsverslag en het elektrische schema naast de huidige indeling. Vraag de elektricien welk herstel nodig is en wat u tegelijk kunt laten aanpassen vóór de afwerking.');
  if (works('volledig') || r.v23.connections.some(l => l.id === 'LINK-WERKVOLGORDE') || (r.v240.plan.future.length > 1 && values(apt ? 'Q46A' : 'Q46').length > 1)) {
    const phases = r.v240.plan.future;
    if (phases.length > 1) add('planning', 'plan', 'Hoe stemt u de verschillende werken op elkaar af?', 'Uw plan begint met ' + phases[0].title.toLowerCase() + '. Daarna volgt de fase ‘' + phases[1].title + '’. Vraag de betrokken vakmensen wat er klaar moet zijn vóór die volgende fase kan starten.');
  }
  if (links.length < 3 && has('SI01', 'ja', 'begeleid') && has('Q30', 'haar', 'groot') && !commonCracks) add('constructie', 'scheur', 'Wat veranderde er aan de indeling?', 'Leg de oorspronkelijke plannen naast de huidige indeling. Toon een architect of stabiliteitsingenieur waar de ingreep gebeurde en waar u nu veranderingen ziet. Alleen een onderzoek kan een verband aantonen.');
  if (links.length < 3 && places.includes('buurmuur')) add('buurmuur', 'wand', 'Wat weet u over de andere kant van de muur?', (a.BM01 === 'ja' ? 'Ook aan de andere kant is volgens u vocht gemeld. ' : '') + 'Vergelijk met de buren waar en wanneer er vocht verschijnt. Bespreek de waarnemingen samen met een deskundige. De plek alleen zegt niet waar het vocht vandaan komt.');
  if (links.length < 3 && (epc || a.Q34 || saved.has('isolatie'))) {
    if (epc) add('energie', 'isolatie', 'Wat vertelt het EPC over de isolatie?', 'U kent label ' + epc + '. Bekijk in het volledige EPC welke isolatie met bewijsstukken is aangetoond. Vergelijk de opgegeven dikte en het materiaal met wat zichtbaar is op foto’s van de werken.');
    else add('energie', 'isolatie', 'Hoe achterhaalt u waar er isolatie zit?', 'Zoek naar foto’s van de werken waarop de isolatielaag zichtbaar is. Koppel die aan de facturen voor het materiaal. Die combinatie zegt meer over de plaats en de dikte dan de bouwperiode alleen.');
  }
  if (links.length < 3 && buyer) add('bezoek', 'plan', 'Waar kijkt u bij een tweede bezoek naar?', 'Neem de bouwplannen mee en loop met de verkoper door de woning. Vraag bij verschillen wanneer de indeling veranderde en of er plannen, foto’s of facturen van die werken zijn.');
  if (links.length < 3 && a.H01 && !has('H01', 'geen', 'onbekend') && !has('Q44', 'nooit', 'nvt')) add('warmte', 'verwarming', 'Wat leert u uit de onderhoudsverslagen?', 'Vergelijk de gegevens van het toestel met die op de verslagen. Noteer welke onderdelen herhaaldelijk aandacht vroegen en vraag wat de technicus bij de volgende controle wil nakijken.');
  if (!links.length) add('informatie', 'plan', 'Hoe vult u de ontbrekende gegevens aan?', 'Neem het plan van de woning en duid aan waar u nog vragen hebt. Leg er beschikbare foto’s en facturen naast. Vraag per ruimte wat er is vernieuwd en wat nog ter plaatse moet worden nagekeken.');
  return { parts, links };
}
