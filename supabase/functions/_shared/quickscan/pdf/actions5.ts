import type { QuickscanReport241 } from '../v237/report241.ts';

type Item = { title: string; text: string };
type Answers = QuickscanReport241['v241']['answers'];
const item = (title: string, text: string): Item => ({ title, text });
const values = (v: Answers[string] | undefined) => Array.isArray(v) ? v : v && v !== '__skip' ? [v] : [];
const has = (v: Answers[string] | undefined, ...ids: string[]) => values(v).some(id => ids.includes(id));
const score = (v: Answers[string]) => typeof v === 'string' && /^[a-d]$/.test(v) ? v.toUpperCase() : '';

/** Short copy for the two checklists. Read only the saved answers and document cards. */
export function actions5(r: QuickscanReport241, motive: string) {
  const a = r.v241.answers;
  const x = (r.v241 as { extraAnswers?: Answers }).extraAnswers ?? {};
  const cards = r.v233.documents;
  const apt = a.Q02 === 'appartement';
  const buy = motive === 'koop', sell = motive === 'verkoop', energy = motive === 'energie';
  const transaction = buy || sell;
  const chosen = values(apt ? a.Q46A : a.Q46).filter(id => !['geen', 'nogtebepalen'].includes(id));
  const work = (...ids: string[]) => has(chosen, ...ids);
  const hasWorks = chosen.length > 0;
  const full = work('volledig');
  const structural = work('afbraak', 'ruwbouw', 'uitbreiding', 'garage');
  const listed = (code: string) => has(a.Q06 ?? x.X14_docs, code);
  const card = (id: string) => cards.find(d => d.id === 'DOC-' + id);
  const available = (id: string, code: string) => listed(code) || card(id)?.status === 'beschikbaar';
  const epc = available('EPC', 'epc');
  const asbest = available('ASBEST', 'asbest');
  const confirmedAttest = has(a.AS01, 'attest_geen', 'attest_toepassingen') || (asbest && !has(a.AS01, 'gekend', 'geen_attest', 'onbekend'));
  const material = has(a.AS01, 'attest_toepassingen', 'gekend') || a.B06 === 'ja'
    || Object.entries(x).some(([k, v]) => k.startsWith('X14_B03_') && k.endsWith('_asbestos') && v === 'ja');
  const veranda = has(a.ST02, 'veranda');
  const permit = x.X14_permit;
  const checkPermit = veranda || !!permit || has(a.ST01, 'ja', 'twijfel', 'nietnagegaan') || structural;
  const flood = a.FL00 ?? x.X14_FL00;
  const p = score(a.FL01 ?? x.X14_FL01);
  const g = score(a.FL02 ?? x.X14_FL02) || ((a.FL02 ?? x.X14_FL02) === 'nvt' ? 'n.v.t.' : '');
  const scores = `P-score ${p || 'onbekend'}, G-score van het gebouw ${g || 'onbekend'}`;
  const nonconform = a.Q40 === 'nietconform';
  const fuses = a.Q41 === 'zekeringen';
  const damaged = a.Q41 === 'beschadigd';
  const roof = !apt && (has(a.Q14, 'slijtage', 'beschadigd', 'lek', 'los') || has(a.Q16, 'recent', 'actief') || has(x.X14_Q07 ?? a.Q07, 'dak'));
  const active = [a.M01, a.Q16, a.Q28, a.KV01, a.Q45].includes('actief');
  const moisture = active || has(a.Q24, 'vochtplekken', 'insijpeling', 'condens', 'schimmel')
    || has(a.M01, 'regen', 'zonderregen', 'vermoeden') || has(a.Q28, 'soms', 'seizoen', 'regelmatig')
    || has(a.Q18, 'infiltratie') || has(apt ? x.X14_Q07A ?? a.Q07A : x.X14_Q07 ?? a.Q07, 'vocht');
  const windows = has(apt ? a.Q25A : a.Q25, 'ramen');
  const rain = has(a.Q27, 'regen') || a.M01 === 'regen' || a.Q16 === 'recent'
    || Object.entries(x).some(([k, v]) => k.startsWith('X14_Q25') && k.endsWith('_when') && v === 'regen');
  const cracks = has(x.X14_Q30 ?? a.Q30, 'groot', 'verzakking') || a.Q31 === 'groter' || a.Q32 === 'duidelijk';

  const questions: Item[] = [];
  const ask = (title: string, text: string) => questions.push(item(title, text));
  if (active) ask('Wie kan de waterbron meteen opsporen?',
    apt && has(a.Q25A, 'gemkelder') ? 'Verwittig de syndicus meteen en meld waar het water binnenkomt. Vraag wie het lek laat opsporen.'
      : 'Laat de herkomst meteen ter plaatse onderzoeken. Noteer waar het water verschijnt en sinds wanneer.');
  if (cracks) ask('Hoe is de toestand van de draagstructuur veranderd?',
    apt && has(a.SC01, 'gemeenschappelijk', 'beide') ? 'Meld dit aan de syndicus. Vraag om een beoordeling door een stabiliteitsingenieur en bezorg eerdere foto’s.'
      : 'Bezorg eerdere foto’s en plannen aan een stabiliteitsingenieur. Laat de toestand ter plaatse beoordelen.');
  if (nonconform || fuses || damaged) ask(nonconform ? 'Wat is er sinds de elektrische keuring veranderd?'
    : fuses ? 'Wanneer vallen de zekeringen uit?' : 'Welke delen van de installatie zijn beschadigd?',
    nonconform && buy ? (fuses ? 'Vraag welke gebreken al zijn verholpen, wanneer de zekeringen uitvallen en of er een verslag van een herkeuring is.'
      : 'Vraag de verkoper welke opmerkingen al zijn verholpen. Vraag naar de facturen en het verslag van een eventuele herkeuring.')
      : nonconform ? 'Bespreek het verslag met een elektricien. Laat de inbreuken verhelpen en de installatie daarna opnieuw keuren.'
      : fuses ? 'Noteer welke toestellen toen aanstonden. Laat een elektricien de betrokken kringen nakijken.'
      : 'Laat een elektricien de schade beoordelen. Vraag een overzicht van de nodige herstellingen.');
  if (material || work('asbest')) ask('Welke materialen vragen extra aandacht?',
    hasWorks ? 'Laat een asbestdeskundige nagaan welke materialen de werken raken en welke voorzorgen nodig zijn.'
      : 'Laat een asbestdeskundige de gemelde materialen beoordelen en vraag welke opvolging nodig is.');
  if (apt) ask('Wat heeft de vereniging van mede-eigenaars al beslist?',
    'Vraag de syndicus naar de laatste verslagen, het reservefonds en uw aandeel in eventuele bijzondere bijdragen.');
  if (energy) ask('Waar verliest de woning de meeste warmte?',
    epc ? 'Vergelijk de isolatiegegevens in het EPC met facturen van latere werken. Noteer welke kamers moeilijk warm worden.'
      : 'Verzamel de isolatiegegevens van de woning en het jaarverbruik. Noteer welke kamers moeilijk warm worden.');
  if (moisture && !active) {
    const where = windows && (has(a.Q16, 'oud', 'recent', 'actief') || has(a.Q25, 'zolder')) ? 'onder het dak en rond de ramen' : windows ? 'rond de ramen'
      : has(a.Q25, 'kelder') ? 'in de kelder' : has(a.Q25A, 'gemkelder') ? 'in de gemeenschappelijke kelder'
      : has(apt ? a.Q25A : a.Q25, 'buurmuur') ? 'aan de muur naast de buren' : 'op de gemelde plaatsen';
    ask(rain ? 'Veranderen de vochtsporen na regen?' : 'Wanneer merkt u het vocht op?',
      buy ? `Bekijk de plekken ${where}. Vraag de verkoper naar vroegere foto’s en facturen van herstellingen.`
        : `Fotografeer het vocht ${where}. Noteer de datum, het weer en wat er sindsdien veranderde.`);
  }
  if (checkPermit) ask(veranda ? 'Staat de veranda of aanbouw op de vergunde plannen?'
    : structural ? 'Wat mag u bouwen of afbreken?' : 'Komen de vergunde plannen overeen met de woning?',
    permit === 'aanvraag' ? 'Vraag de gemeente naar de stand van de aanvraag en welke plannen bij het dossier horen.'
      : structural && !veranda ? 'Vraag de gemeente welke vergunning u nodig hebt en of u een architect moet inschakelen.'
      : has(a.B03, 'garage') ? 'Vergelijk de plannen met de woning en de garage. Vraag bij twijfel uitleg aan de gemeente.'
      : 'Vergelijk de plannen met de huidige indeling en afmetingen. Leg verschillen voor aan de gemeente.');
  if (transaction) ask(flood === 'ja' ? 'Welke scores staan in het overstromingsrapport?'
    : buy ? 'Kan ik het overstromingsrapport inkijken?' : 'Welk overstromingsrapport kunt u de koper bezorgen?',
    flood === 'ja' ? 'Controleer het adres en vergelijk de P-score van het perceel en de G-score van het gebouw met de advertentie.'
      : buy ? 'Vraag de verkoper om het rapport of raadpleeg Waterinfo. Kijk de P-score van het perceel en de G-score van het gebouw na.'
      : 'Vraag het rapport op via Waterinfo. Neem de P-score van het perceel en de G-score van het gebouw over uit het rapport.');
  if (sell) ask('Welke informatie wilt u bij een bezoek kunnen tonen?',
    'Bundel de attesten en facturen. Bespreek met uw notaris welke informatie u nog moet opvragen voor de verkoop.');
  if (roof && !(moisture && windows)) ask('Wanneer is het dak voor het laatst nagekeken?',
    'Verzamel foto’s en facturen van dakwerken. Laat de dakbedekking, randen en aansluitingen ter plaatse nakijken.');
  if (has(a.Q42, 'storingen', 'vervanging')) ask('Wat heeft de verwarming nodig?',
    'Bespreek de werking en het laatste onderhoud met een technicus. Vraag welke onderdelen nog hersteld kunnen worden.');
  if (has(a.Q45, 'verstopping', 'terugkerend')) ask('Waar treden de afvoerproblemen op?',
    'Noteer welke afvoeren tegelijk problemen geven. Vraag een loodgieter om het leidingverloop na te kijken.');
  if (has(a.Q20, 'tocht', 'aansluiting', 'glas', 'schrijnwerk') || has(a.Q22, 'beperkt', 'duidelijk')) ask('Welke ramen vragen aandacht?',
    'Laat het glas, de dichtingen en de aansluiting op de gevel nakijken. Vraag wat hersteld kan worden.');
  if (has(a.Q39, 'defect', 'beperkt') || has(a.V01, 'geen', 'verluchten', 'lokaal') || work('ramen', 'isolatie', 'ventilatie'))
    ask('Hoe komt er verse lucht binnen?', 'Laat per kamer de luchttoevoer en de afvoer van vochtige lucht bekijken. Neem ook badkamer en keuken mee.');
  if (energy) ask('Hoeveel energie verbruikt u nu?', 'Leg uw jaarafrekeningen naast elkaar. Vergelijk het verbruik in kWh en houd rekening met wijzigingen in uw gezin.');
  if (motive === 'probleem') ask('Wat ging er aan het probleem vooraf?',
    'Noteer wanneer u het voor het eerst opmerkte, hoe vaak het terugkomt en welke herstellingen al zijn geprobeerd.');
  if (hasWorks || motive === 'renovatie') ask('Wat moet in de offerte staan?',
    'Beschrijf per ruimte wat u wilt behouden en vernieuwen. Vraag aparte prijzen voor materiaal, plaatsing en afwerking.');
  if (!nonconform && !fuses && !damaged && a.Q40 !== 'conform') ask('Wat weet u over de elektrische keuring?',
    a.Q40 === 'resultaatonbekend' ? 'Lees de conclusie en de opmerkingen in het verslag. Bespreek onduidelijke punten met een elektricien.'
      : 'Ga na wanneer de installatie voor het laatst gekeurd is en welke aanpassingen nadien zijn uitgevoerd.');
  ask('Welke werken zijn al uitgevoerd?', buy ? 'Vraag de verkoper naar facturen, foto’s en garanties. Vergelijk de data met het EPC en de keuringsverslagen.'
    : 'Orden facturen, foto’s en garanties per ruimte. Noteer bij elk werk de datum en de naam van de uitvoerder.');
  ask('Welk onderhoud komt eraan?', 'Bekijk de laatste onderhoudsverslagen. Noteer per toestel wanneer de volgende controle is aanbevolen.');
  ask('Wat vraagt nog een controle ter plaatse?', 'Duid op een plattegrond aan welke delen nog niet te zien waren. Bespreek hoe u ze kunt laten nakijken.');
  ask('Welke informatie ontbreekt nog?', 'Noteer per open vraag wie ze kan beantwoorden en spreek af wanneer u het antwoord verwacht.');

  const steps: Item[] = [];
  const step = (title: string, text: string) => steps.push(item(title, text));
  if (!hasWorks) {
    if (motive === 'probleem' || active || cracks) step('Onderzoek', 'Laat de oorzaak ter plaatse beoordelen door een vakpersoon.');
    if (buy) step('Tweede bezoek', 'Overloop de open vragen met de verkoper en vraag bewijsstukken.');
    if (sell) step('Verkoopdossier', 'Leg attesten, facturen en plannen klaar voor uw notaris.');
    if (apt) step('Mede-eigendom', 'Vraag de syndicus welke kosten voor uw rekening komen.');
    if (energy) {
      step('Verbruik', 'Noteer de meterstanden en vergelijk ze met uw jaarafrekening.');
      step('Maatregelen', 'Vergelijk per ingreep de kosten en de verwachte besparing.');
    }
    if (nonconform) step('Elektriciteit', 'Laat de inbreuken verhelpen en de installatie herkeuren.');
    if (moisture && !active) step('Vocht', 'Laat de oorzaak opsporen en bespreek welke opvolging nodig is.');
    if (steps.length < 2) step('Rondgang', 'Noteer per ruimte wat u opmerkt en voeg gedateerde foto’s toe.');
    if (steps.length < 3) step('Overzicht', 'Leg de documenten naast de huidige toestand van de woning.');
    step(buy ? 'Vóór uw bod' : sell ? 'Vóór de verkoop' : 'Prioriteiten',
      buy ? 'Houd in uw budget rekening met herstelkosten en open vragen.'
        : sell ? 'Bespreek onduidelijkheden vooraf met uw notaris.'
        : 'Noteer wat eerst aandacht vraagt en wat u later kunt opvolgen.');
  } else {
    if (apt) step('Voorbereiding', 'Ga in de basisakte na wat privé is. Overleg met de syndicus.');
    else if (structural) step('Voorbereiding', 'Bespreek de plannen en vergunningen met de gemeente.');
    else step('Voorbereiding', confirmedAttest && moisture ? 'Bekijk het asbestattest en laat de vochtbron onderzoeken.'
      : moisture ? 'Laat de oorzaak van het vocht ter plaatse onderzoeken.'
      : full ? 'Leg per ruimte vast wat u behoudt en wat u vernieuwt.'
      : 'Laat de bestaande toestand opmeten en vergelijk de offertes.');
    if (material || work('asbest')) step('Asbest', 'Laat een deskundige de aanpak bepalen vóór u materialen laat wegnemen.');
    if (structural) step('Bouwplaats', work('afbraak') ? 'Laat vóór afbraak de materialen en draagstructuur beoordelen.'
      : 'Laat de fundering en de aansluiting op de woning beoordelen.');
    if (moisture || work('vocht', 'kelder')) {
      if (!apt && roof && windows) step('Dak en gevel', 'Laat eventuele lekken en gebrekkige raamaansluitingen herstellen.');
      else if (moisture) step('Vocht', 'Laat de oorzaak aanpakken en controleer of de ondergrond droog is.');
      else if (work('kelder')) step('Kelder', 'Controleer vocht en ventilatie vóór de kelderafwerking.');
      else step('Vocht', 'Laat eerst de vochtbron bepalen en bespreek dan de aanpak.');
    }
    if (work('dak', 'ramen', 'gevel', 'isolatie') || full) {
      if (apt) step('Isolatie en ramen', 'Stem de aansluitingen en ventilatie af met de syndicus.');
      else if (work('ramen') && !work('dak', 'gevel', 'isolatie') && !full)
        step('Ramen', 'Laat de aansluitingen op de gevel en de luchttoevoer uitwerken.');
      else step('Buitenschil', 'Stem dak, gevel, ramen en isolatie op elkaar af vóór de afwerking.');
    }
    if (work('riolering', 'regenwater')) step('Afvoer', 'Leg het tracé voor afvalwater en regenwater vast vóór de grondwerken.');
    if (work('zonnepanelen')) step('Zonnepanelen', 'Laat eerst het dak en de elektrische installatie nakijken.');
    if (full || work('verwarming', 'airco', 'ventilatie', 'elektriciteit', 'sanitair', 'badkamer', 'keuken'))
      step('Technieken', work('verwarming', 'airco', 'ventilatie') ? 'Bepaal het nodige vermogen en plan leidingen en luchtkanalen.'
        : 'Stem elektriciteit, leidingen en afvoeren op de nieuwe indeling af.');
    if (work('badkamer', 'keuken')) step(work('badkamer') && work('keuken') ? 'Badkamer en keuken' : work('badkamer') ? 'Badkamer' : 'Keuken',
      'Bereid de aansluitingen en de vloeropbouw voor.');
    if (work('zolder', 'pleister', 'gyproc')) step(work('zolder') ? 'Zolder en wanden' : 'Wanden',
      work('gyproc') && work('pleister') ? 'Plaats gipsplaten en pleister zodra de ondergrond droog is.'
        : work('zolder') ? 'Controleer dak en isolatie vóór de zolderafwerking.'
        : 'Laat de ondergrond drogen vóór u de wanden afwerkt.');
    if (full || work('vloeren', 'trap', 'binnenschrijnwerk', 'schilder', 'interieur'))
      step('Afwerking', work('vloeren') && work('trap') && work('keuken') ? 'Werk de vloeren, tegels, keuken en trap af na de technische werken.'
        : work('vloeren') ? 'Plaats de vloer na de leidingen. Controleer de hoogte van de deuren.'
        : work('schilder') ? 'Schilder of behang pas wanneer de ondergrond droog is.'
        : work('trap') ? 'Meet de trap op zodra de definitieve vloerhoogte vastligt.'
        : 'Laat het maatwerk opmeten wanneer de vloeren en wanden klaar zijn.');
    if (work('terras', 'tuin', 'garage')) step('Buitenaanleg', 'Plan de aanleg na de grondwerken en de plaatsing van leidingen.');
    if (steps.length < 2) step('Uitvoering', 'Spreek per werk af wie het uitvoert en wanneer het klaar moet zijn.');
    if (steps.length < 4) step('Oplevering', 'Loop de werken samen na en bewaar facturen, foto’s en garanties.');
  }
  // Keep the entire sequence visible when many works overlap.
  if (steps.length > 6 && hasWorks) {
    const grouped = [steps[0]];
    const combine = (titles: string[], title: string, text: string) => {
      const group = steps.filter(s => titles.includes(s.title));
      if (group.length) grouped.push(group.length === 1 ? group[0] : item(title, text));
    };
    combine(['Asbest', 'Bouwplaats'], 'Vooraf', 'Laat asbest en de draagstructuur beoordelen vóór de werken.');
    combine(['Dak en gevel', 'Vocht', 'Kelder', 'Isolatie en ramen', 'Ramen', 'Buitenschil'],
      'Buitenschil', 'Laat vocht en aansluitingen nakijken vóór de isolatie en afwerking.');
    combine(['Afvoer', 'Zonnepanelen', 'Technieken', 'Badkamer', 'Keuken', 'Badkamer en keuken'],
      'Technieken', 'Plan leidingen, doorvoeren en aansluitingen vóór de afwerking.');
    combine(['Wanden', 'Zolder en wanden', 'Afwerking'], 'Binnenafwerking', 'Werk de wanden en vloeren af op een droge ondergrond.');
    grouped.push(...steps.filter(s => s.title === 'Buitenaanleg'));
    steps.splice(0, steps.length, ...grouped);
  }
  const tip = work('vloeren') ? has(a.VL03, 'ja', 'twijfel')
    ? 'Bespreek vóór de offerte hoeveel ruimte er is voor vloerverwarming, isolatie en de nieuwe vloer.'
    : 'Bespreek vóór de offerte of er onder de nieuwe vloer ruimte is voor isolatie.'
    : energy ? 'Vergelijk offertes op dezelfde uitgangspunten. Vraag welk verbruik en welke energieprijs de installateur gebruikt.'
    : apt ? 'Vraag de syndicus een schriftelijk overzicht van de gemeenschappelijke kosten en het aandeel van dit appartement.'
    : buy ? 'Neem de vragen mee naar uw volgende bezoek. Vraag de verkoper om de antwoorden en bewijsstukken ook per mail te bezorgen.'
    : sell ? 'Maak per uitgevoerde herstelling een map met de factuur en foto’s van vóór en na de werken.'
    : hasWorks ? 'Laat elke aannemer vermelden welke voorbereiding en afwerking in de prijs zitten. Zo vermijdt u onverwachte meerkosten.'
    : 'Bewaar foto’s met datum en plaats. Zo kunt u bij een volgend bezoek tonen wat er veranderd is.';

  const documents: Item[] = [];
  const doc = (title: string, text: string) => documents.push(item(title, text));
  const status = (id: string, code: string, advice: string) => {
    const source = id.startsWith('VME-') ? a.A05 : a.Q06 ?? x.X14_docs;
    const known = has(source, code) || card(id)?.status === 'beschikbaar';
    if (known) return 'Beschikbaar. ' + advice;
    if (has(source, 'geen') || card(id)?.status === 'niet-beschikbaar') return 'Niet beschikbaar. ' + advice;
    return 'Na te kijken. ' + advice;
  };
  const label = a.Q34 === 'aplus' ? 'A+' : typeof a.Q34 === 'string' && /^[a-f]$/.test(a.Q34) ? a.Q34.toUpperCase() : '';
  doc('Volledig EPC', label ? epc ? `Beschikbaar met label ${label}. Kijk de datum na.`
    : `Label ${label} gekend. Controleer of u het volledige verslag hebt.`
    : a.Q34 === 'geen' ? epc ? 'Uw antwoorden verschillen. Ga na of u een geldig EPC hebt.' : 'Volgens u is er geen EPC beschikbaar.'
    : a.Q34 === 'geenlabel' ? epc ? 'Beschikbaar zonder label. Kijk het kengetal na.' : 'Ouder EPC zonder label. Kijk het volledige verslag na.'
    : status('EPC', 'epc', 'Kijk het label en de datum na.'));
  doc('Elektrische keuring', nonconform ? a.Q40B === 'beperkt' ? 'Niet conform. Beperkte opmerkingen gemeld.'
    : a.Q40B === 'inbreuken' ? 'Niet conform. Belangrijke inbreuken gemeld.' : 'Niet conform. Ernst van de opmerkingen onbekend.'
    : a.Q40 === 'conform' ? 'Volgens u conform. Kijk de keuringsdatum na.'
    : a.Q40 === 'resultaatonbekend' ? 'Beschikbaar. Lees het resultaat nog na.'
    : listed('keuring') ? 'Verslag aangeduid. Kijk de datum en het resultaat na.'
    : a.Q40 === 'nee' ? 'Geen recent keuringsverslag gemeld.'
    : status('KEURING', 'keuring', 'Ga de laatste keuringsdatum na.'));
  if (card('ASBEST') || asbest || has(a.AS01, 'attest_geen', 'attest_toepassingen', 'gekend'))
    doc(apt ? 'Asbestattest appartement' : 'Asbestattest',
      a.AS01 === 'attest_geen' ? 'Volgens u staat er geen asbest in het attest. Dat geeft geen volledige zekerheid.'
      : a.AS01 === 'attest_toepassingen' ? 'Volgens u vermeldt het attest asbest. Kijk de locaties na.'
      : a.AS01 === 'gekend' ? asbest ? 'U meldt asbest. Ga na of u een geldig attest hebt.' : 'U meldt asbest zonder attest. Vraag deskundig advies.'
      : asbest && has(a.AS01, 'geen_attest', 'onbekend') ? 'Uw antwoorden verschillen. Controleer of u een attest hebt.'
      : a.AS01 === 'geen_attest' ? 'Geen attest gemeld. Ga na of u er een nodig hebt.'
      : status('ASBEST', 'asbest', 'Lees na welke materialen vermeld staan.'));
  if (apt) {
    doc('Verslagen van de VME', status('VME-AV', 'verslagen', 'Bekijk de laatste beslissingen.'));
    doc('Reservefonds', status('VME-FONDS', 'reservefonds', 'Vraag het saldo aan de syndicus.'));
    doc('Bijzondere bijdragen', status('VME-BIJDRAGEN', 'bijdragen', 'Ga uw aandeel na bij de syndicus.'));
  }
  if (transaction || has(flood, 'ja', 'nee', 'onbekend') || p || g || card('OVERSTROMING'))
    doc('Overstromingsrapport', `${flood === 'ja' ? 'Beschikbaar' : flood === 'nee' ? 'Op te vragen' : 'Na te kijken'}. ${scores}`.replace(/\.$/, '') + '.');
  if (checkPermit) doc(veranda ? 'Vergunning voor de aanbouw' : 'Omgevingsvergunning',
    permit === 'aanwezig' ? 'Beschikbaar volgens u. Vergelijk met de plannen.'
    : permit === 'aanvraag' ? 'In aanvraag. Vraag de stand van zaken op.'
    : permit === 'geen' ? 'Geen vergunning gekend. Vraag de gemeente om uitleg.'
    : permit === 'onzeker' ? 'Ga bij de gemeente na of een vergunning nodig is.'
    : 'Nog na te kijken bij de gemeente.');
  if (card('PLANNEN') || listed('plannen') || checkPermit || transaction)
    doc('Bouwplannen', status('PLANNEN', 'plannen', 'Vergelijk met de huidige indeling.'));
  if (listed('stedenbouw') || checkPermit || transaction)
    doc('Stedenbouwkundig uittreksel', status('STEDENBOUW', 'stedenbouw', 'Leg het naast de bouwplannen.'));
  if (!apt && (card('RIOLERING') || values(a.RI01).length || work('riolering', 'regenwater')))
    doc('Info over de riolering', buy ? 'Vraag de verkoper naar het verloop van de afvoer.' : 'Controleer het verloop van de afvoer op plan.');
  if (listed('onderhoud') || card('ONDERHOUD') || has(a.H01, 'pelletkachel', 'pelletketel', 'warmtepomp', 'gas', 'mazout', 'hout'))
    doc(has(a.H01, 'pelletkachel') && values(a.H01).length === 1 ? 'Onderhoud pelletkachel' : 'Onderhoud verwarming',
      a.Q44 === 'nooit' && !listed('onderhoud') ? 'Nog geen onderhoud gemeld. Kijk de ingebruikname na.'
      : available('ONDERHOUD', 'onderhoud') ? 'Beschikbaar. Kijk de onderhoudsdatum na.'
      : buy ? 'Vraag het bewijs van het laatste onderhoud.' : 'Ga de datum van het laatste onderhoud na.');
  if (apt) {
    if (has(a.A05, 'besluiten')) doc('Renovatiebesluiten', 'Beschikbaar. Kijk de planning na.');
    if (has(a.A05, 'onderhoudsplan')) doc('Onderhoudsplan', 'Beschikbaar. Bekijk welke werken volgen.');
    doc('Basisakte', 'Ga na wat privé en wat gemeenschappelijk is.');
    doc('EPC gemeenschappelijke delen', 'Vraag dit na bij de syndicus.');
  }
  if (card('STOOKOLIE')) doc('Stookolietank', 'Ga na welke keuringsverslagen er zijn.');
  if (a.Q05 === 'facturen') doc('Bewijzen van eerdere werken', 'Beschikbaar. Orden ze per ingreep.');
  if (energy || work('isolatie')) doc('Isolatiegegevens', 'Vergelijk het EPC met facturen en technische fiches.');
  if (steps.length > 6) steps.splice(5, steps.length - 6);
  return { questions: questions.slice(0, 4), steps, tip, documents: documents.slice(0, 9) };
}
