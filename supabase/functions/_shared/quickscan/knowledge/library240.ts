/**
 * 2.4.0 central knowledge library: every answer-dependent customer text of the 2.4.0 report layer.
 * Fragments are typed so the composer can integrate them per building part without losing information:
 *   f = personal finding (never deduplicated), e = specific consequence, a = useful next step,
 *   k = shared technical concept (general knowledge, explained once per report).
 * Wording rule: a possible cause or consequence is never written as an established diagnosis.
 * Pure data; no scoring or routing input may ever be derived from this file.
 */
export interface Insight { f: string; e?: string; a?: string; k?: string; point?: string }
type Lib = Record<string, Record<string, Insight>>;

/** General technical knowledge, explained once at the first place it is relevant. */
export const CONCEPTS: Record<string, string> = {
  condens: 'Condensatie ontstaat wanneer vochtige binnenlucht in contact komt met een oppervlak waarvan de temperatuur onder het dauwpunt ligt. Voldoende ventilatie en een goede thermische isolatie helpen het risico hierop te beperken.',
  warmteverlies: 'Waar warmte ongecontroleerd weglekt, stijgt het energieverbruik en worden binnenoppervlakken kouder, wat het comfort vermindert.',
  luchtdicht: 'Luchtdichtheid en ventilatie horen samen: hoe beter een woning afgedicht wordt, hoe belangrijker een goed werkende, gecontroleerde ventilatie.',
  infiltratie: 'Water dat via dak, gevel of aansluitingen binnendringt, kan zich eerst onzichtbaar in de constructie verspreiden; de plek van een vlek is daardoor niet altijd de plek van de oorzaak.',
  levensduur: 'Bouwdelen en installaties verouderen geleidelijk; leeftijd alleen bewijst geen gebrek, maar helpt om onderhoud en vervanging tijdig te plannen.',
};

/** Shared consequences and next steps; identical strings are deduplicated report-wide. */
const E = {
  waterConstructie: 'Water dat de onderliggende lagen bereikt, kan houtwerk, isolatie en afwerking aantasten.',
  tocht: 'Tocht geeft warmteverlies en koudere zones in de buurt van de ramen.',
  koudeZones: 'Koudere binnenoppervlakken zijn gevoeliger voor condensatie.',
};
const A = {
  dakControle: 'Een gerichte controle van bedekking, aansluitingen en onderliggende lagen kan de toestand en eventuele oorzaken verduidelijken.',
  dichtingen: 'Vaak volstaat het om ramen bij te regelen of dichtingen te vervangen; soms ligt de oorzaak in de aansluiting tussen kader en muur.',
  opbouw: 'De bestaande opbouw bepaalt welke isolatiemethode technisch past.',
  deskundige: 'Laat dit beoordelen door een deskundige; afhankelijk van de vaststellingen kan een stabiliteitsstudie nodig zijn.',
  evolutie: 'Noteer de breedte en neem gedateerde foto\'s, zodat u kunt nagaan of de toestand evolueert.',
};

export const LIB: Lib = {
  // ---------- Dak en regenwater ----------
  Q14: {
    geen: { f: 'Er zijn geen gekende problemen met het dak.', a: 'Een periodieke visuele controle van bedekking, goten en aansluitingen helpt om dat zo te houden.' },
    oud: { f: 'Het dak is ouder, zonder gekende problemen.', k: 'levensduur', e: 'Ook zonder lekken kunnen dichtingen, bevestigingen en aansluitingen geleidelijk verouderen.', a: 'Een periodieke visuele controle helpt om onderhoud tijdig te plannen.', point: 'Een ouder dak zonder gekende problemen vraagt vooral om tijdige opvolging van bedekking en aansluitingen.' },
    slijtage: { f: 'Er is zichtbare slijtage aan het dak.', e: 'Slijtage kan erop wijzen dat bedekking of afwerking aan het einde van hun levensduur komen, en maakt het dak kwetsbaarder bij zware regen of wind. Of er al water binnendringt, valt online niet uit te sluiten.', a: A.dakControle, point: 'Slijtage aan het dak kan op termijn tot lekken leiden en hoort bij de onderhoudsplanning.' },
    beschadigd: { f: 'Er zijn beschadigde dakonderdelen.', k: 'infiltratie', e: 'Beschadigde onderdelen kunnen water doorlaten. ' + E.waterConstructie, a: A.dakControle, point: 'Beschadigde dakonderdelen kunnen water doorlaten naar onderliggende lagen.' },
    lek: { f: 'Er is een actieve daklekkage.', k: 'infiltratie', e: 'Hoe langer water binnenkomt, hoe groter de kans op schade aan houtwerk, isolatie en afwerking.', a: 'Een snelle voorlopige waterdichte oplossing en daarna een gericht herstel van de oorzaak zijn de logische volgorde.', point: 'Een actieve daklekkage brengt water in de constructie en vraagt snelle opvolging.' },
    los: { f: 'Er zijn mogelijk losse dakonderdelen.', e: 'Losse onderdelen kunnen bij wind naar beneden vallen en een risico voor personen vormen.', a: 'Laat de toestand dringend beveiligen door een vakman en ga niet zelf het dak op.', point: 'Losse dakonderdelen kunnen bij wind vallen; laat ze dringend beveiligen.' },
  },
  Q15: {
    bedekking: { f: 'De schade zit aan de dakbedekking zelf, de meest rechtstreekse weg voor regenwater naar binnen.' },
    los: { f: 'Er liggen losse onderdelen in de dakbedekking, die bij wind verder kunnen verschuiven.' },
    randen: { f: 'De problemen zitten aan dakranden of aansluitingen rond schouwen, dakramen en opstanden, waar verschillende materialen en bewegingen samenkomen.' },
    meerdere: { f: 'Er is schade op verschillende plaatsen van het dak.', e: 'Schade op verschillende plaatsen kan wijzen op algemene veroudering, uitvoeringsproblemen of weersinvloeden.', a: 'Een beoordeling van het volledige dak helpt bepalen of plaatselijk herstel volstaat of een ruimere aanpak aangewezen is.' },
  },
  Q16: {
    nee: { f: 'Onder het dak zijn geen vochtsporen gekend.' },
    oud: { f: 'Onder het dak zijn oude, droge vochtsporen zichtbaar. Die kunnen van een vroeger, intussen hersteld lek komen, maar dat staat niet vast.', a: 'Ga na of de sporen na regen onveranderd blijven.' },
    recent: { f: 'Onder het dak zijn recente vochtsporen na regen zichtbaar; dat kan erop wijzen dat er nog water binnenkomt.', k: 'infiltratie', a: 'Hoe sneller de oorsprong gevonden wordt, hoe kleiner de kans op gevolgschade.' },
    actief: { f: 'Er is actieve waterinsijpeling onder het dak.', k: 'infiltratie', e: E.waterConstructie, a: 'Bescherm wat eronder ligt en laat de instroomroute zo snel mogelijk opsporen.' },
  },
  Q19: {
    geen: { f: 'Goten en regenwaterafvoer hebben geen gekende problemen.' },
    verstopt: { f: 'De goten zijn regelmatig verstopt.', e: 'Overlopend regenwater kan langs gevel of dakrand terechtkomen waar het niet hoort.', a: 'Regelmatige reiniging en eventueel bladvangers beperken dat.' },
    lekkend: { f: 'De goten lekken of zijn beschadigd.', e: 'Lekkende goten kunnen water geconcentreerd op dezelfde plek van gevel of dakrand brengen en daar vochtschade veroorzaken.', a: 'Laat de goten en hun bevestiging nakijken.' },
    overstromend: { f: 'De regenwaterafvoer loopt over.', e: 'Een overlopende regenwaterafvoer kan ontstaan door verstoppingen, onvoldoende afvoercapaciteit, een verkeerde uitvoering of uitzonderlijk hevige neerslag. Regelmatig overlopen kan de vochtbelasting van gevels en de funderingszone verhogen.' },
  },
  // ---------- Isolatie ----------
  DI01: {
    degelijk: { f: 'Het dak is recent of aantoonbaar degelijk geïsoleerd.', e: 'Dat beperkt het warmteverlies via het dak, vaak een van de grootste verliesposten.', a: 'Bewaar de attesten of facturen; ze tonen materiaal en dikte bij een latere verkoop of renovatie.' },
    beperkt: { f: 'Het dak is beperkt of met oudere isolatie geïsoleerd.', e: 'De isolerende werking van een dak hangt af van het gebruikte materiaal, de dikte, de aansluiting en de uitvoering.', a: 'Bij oudere of beperkte isolatie is het interessant om na te gaan of bijkomende isolatie het energieverbruik en temperatuurcomfort kan verbeteren.' },
    gedeeltelijk: { f: 'Het dak is gedeeltelijk geïsoleerd.', k: 'warmteverlies', e: 'Niet-geïsoleerde zones laten meer warmte door; op de overgangen kunnen koudere plekken ontstaan. ' + E.koudeZones, a: A.opbouw },
    niet: { f: 'Het dak is niet geïsoleerd.', k: 'warmteverlies', e: 'Via een niet-geïsoleerd dak gaat in de meeste woningen veel warmte verloren, en in de zomer kan het binnen sterk opwarmen.', a: 'Dakisolatie is vaak een van de eerste verbeteringen om te bekijken, zeker in combinatie met eventuele dakwerken.' },
  },
  MI01: {
    geisoleerd: { f: 'De buitenmuren zijn geïsoleerd.', a: 'Isolatiedikte en uitvoering zijn uit facturen of het EPC-verslag af te leiden.' },
    gedeeltelijk: { f: 'De buitenmuren zijn gedeeltelijk geïsoleerd.', k: 'warmteverlies', e: 'De niet-geïsoleerde zones blijven kouder. ' + E.koudeZones, a: A.opbouw },
    spouw: { f: 'De buitenmuren zijn spouwmuren; of de spouw geïsoleerd is, is niet gekend.', a: 'Een eenvoudige inspectie kan aantonen of er isolatie in de spouw zit en of na-isolatie mogelijk is.' },
    massief: { f: 'De buitenmuren zijn massief; of ze geïsoleerd zijn, is niet gekend.', e: 'Een massieve muur kan alleen langs binnen of buiten geïsoleerd worden, met gevolgen voor vochtgedrag, uitzicht en ruimte.', a: 'Zo\'n ingreep vraagt een doordachte aanpak.' },
    niet: { f: 'De buitenmuren zijn niet geïsoleerd.', k: 'warmteverlies', e: 'De binnenzijde van de muur blijft koel, wat het comfort beïnvloedt. ' + E.koudeZones, a: A.opbouw },
  },
  VL02: {
    ja: { f: 'De vloer is geïsoleerd.' },
    gedeeltelijk: { f: 'De vloer is gedeeltelijk geïsoleerd.', e: 'Er kunnen koude zones blijven, vooral boven onverwarmde kelders of kruipruimtes.' },
    nee: { f: 'De vloer op het gelijkvloers is niet geïsoleerd.', k: 'warmteverlies', e: 'Dat kan koude voeten en warmteverlies naar de grond of kelder geven.', a: 'Bij vloerwerken is dat het logische moment om isolatie mee te nemen.' },
  },
  // ---------- Gevel ----------
  Q18: {
    geen: { f: 'De gevel heeft geen gekende problemen.' },
    verwering: { f: 'De gevel vertoont plaatselijke verwering.', e: 'Een aangetaste buitenlaag kan op termijn meer water opnemen.', a: 'Volg op of de verwering zich uitbreidt.' },
    voegen: { f: 'De voegen of de gevelafwerking zijn beschadigd.', k: 'infiltratie', e: 'Regenwater kan dan gemakkelijker in het metselwerk dringen, met mogelijke vochtplekken binnen en vorstschade aan stenen.', a: 'Tijdig voegwerk beperkt die risico\'s.' },
    infiltratie: { f: 'Er is waterinfiltratie via de gevel of de aansluitingen.', k: 'infiltratie', e: 'De buitenschil beschermt plaatselijk niet meer tegen regen; aansluitingen rond ramen, dorpels en dakranden zijn daarbij vaak de zwakke plek.', a: 'Laat de instroomroute gericht opsporen voordat u binnen afwerkt.' },
  },
  // ---------- Ramen en beglazing (integrated by windows240) ----------
  G01: {
    enkel: { f: 'enkel glas', k: 'condens', e: 'Enkel glas isoleert nauwelijks, voelt koud aan en is vaak de eerste plek waar condensatie zichtbaar wordt.', a: 'Of de kaders behouden kunnen blijven, hangt af van hun technische staat.' },
    dubbel: { f: 'ouder dubbel glas', e: 'Ouder dubbel glas isoleert merkbaar minder dan hedendaags hoogrendementsglas; dat hoeft niet meteen tot vervanging te leiden, maar telt mee wanneer u werken aan ramen of isolatie plant.' },
    'dubbel-recent': { f: 'recent dubbel glas', e: 'Recent dubbel glas isoleert redelijk; de aansluiting tussen kader en muur blijft bepalend voor tocht en koudebruggen.' },
    hr: { f: 'hoogrendementsglas', e: 'Hoogrendementsglas isoleert duidelijk beter dan ouder dubbel glas; tocht en koudebruggen hangen dan vooral af van kaders en aansluitingen.' },
    driedubbel: { f: 'driedubbel glas', e: 'Driedubbel glas isoleert zeer goed; tocht en koudebruggen hangen dan vooral af van kaders en aansluitingen, en goede ventilatie wordt belangrijker.', k: 'luchtdicht' },
    gemengd: { f: 'verschillende soorten beglazing', e: 'Comfort en warmteverlies kunnen dan per ruimte verschillen.', a: 'Breng in kaart welke ramen het zwakst presteren.' },
  },
  Q20: {
    geen: { f: 'zonder gekende problemen aan het schrijnwerk' },
    verouderd: { f: 'verouderd schrijnwerk', k: 'warmteverlies', e: 'Verouderde ramen sluiten vaak minder goed af; dat kan warmteverlies, tocht en op termijn vocht langs de aansluitingen geven.', point: 'Verouderd schrijnwerk kan warmteverlies en tocht geven.' },
    tocht: { f: 'tocht of sluitproblemen', k: 'warmteverlies', e: E.tocht + ' Mogelijke oorzaken zijn versleten dichtingen, een verkeerde afstelling of onvolledige aansluitingen tussen kader en muur.', a: A.dichtingen, point: 'Tocht langs het schrijnwerk geeft warmteverlies en koudere zones bij de ramen.' },
    beschadigd: { f: 'beschadigd schrijnwerk', e: 'Beschadigd schrijnwerk kan water en lucht doorlaten.', a: 'Of herstel nog zinvol is of vervanging logischer, hangt af van materiaal, leeftijd en de toestand van de aansluitingen.' },
  },
  Q22: {
    nee: { f: 'geen tocht langs gesloten ramen of deuren' },
    beperkt: { f: 'beperkte tocht langs gesloten ramen of deuren', k: 'warmteverlies', e: E.tocht },
    duidelijk: { f: 'duidelijke tocht langs gesloten ramen of deuren', k: 'warmteverlies', e: E.tocht },
  },
  Q21: {
    ja: { f: 'condens tussen de glasplaten', e: 'Condens tussen de glasplaten wijst erop dat de randafdichting van dat glaspakket niet meer luchtdicht is, waardoor het minder isoleert.', a: 'Meestal volstaat het om het glaspakket te vervangen; het kader kan vaak blijven.' },
  },
  // ---------- Vocht (overige) ----------
  Q23: {
    soms: { f: 'Rond ramen of gevel verschijnen soms vochtplekken na regen.', k: 'infiltratie', e: 'Het verband met regen maakt een infiltratie via aansluitingen, dorpels of voegen mogelijk, maar bevestigt die nog niet.', a: 'Een gerichte controle van aansluitingen, dorpels en voegen kan de route bevestigen of uitsluiten.' },
    herhaaldelijk: { f: 'Rond ramen of gevel verschijnen herhaaldelijk vochtplekken na regen.', k: 'infiltratie', e: 'Dat maakt een infiltratie via de buitenschil waarschijnlijker.', a: 'Een gerichte controle van aansluitingen, dorpels en voegen kan de route bevestigen of uitsluiten.' },
  },
  AB02: {
    geen: { f: 'In de badkamer zijn geen vochtproblemen gekend.' },
    beperkt: { f: 'In de badkamer zijn er vochtsporen of beschadigde voegen.', e: 'Vochtsporen of beschadigde voegen in de badkamer kunnen wijzen op problemen met aansluitingen, ventilatie of de onderliggende waterdichting.', a: 'Tijdige controle helpt om uitbreiding van eventuele vochtschade te beperken.' },
    duidelijk: { f: 'In de badkamer is er duidelijke vochtschade of lekkage.', e: 'Mogelijke oorzaken zijn een gebrekkige waterdichting onder de tegels of een lekkende leiding; gevolgschade kan zich uitbreiden naar onderliggende ruimtes, bij een appartement ook naar de buren.', a: 'Laat de oorzaak opsporen voordat u tegels of voegen vernieuwt.' },
  },
  // ---------- Constructie ----------
  Q30: {
    geen: { f: 'Er zijn geen gekende scheuren of vervormingen.' },
    haar: { f: 'Er zijn kleine scheuren die volgens u stabiel zijn.', e: 'Kleine scheuren kunnen ontstaan door krimp, temperatuurverschillen of bewegingen tussen materialen. Hun plaats, richting, breedte en evolutie helpen bepalen of het om een oppervlakkig afwerkingsprobleem of een dieperliggend aandachtspunt gaat.', a: A.evolutie, point: 'Plaats, richting, breedte en evolutie van de kleine scheuren bepalen of het om een afwerkingsprobleem of een dieperliggend aandachtspunt gaat.' },
    groot: { f: 'Er zijn grote of toenemende scheuren.', e: 'Zulke scheuren kunnen wijzen op bewegingen in de constructie, bijvoorbeeld door zetting, belasting of waterproblemen in de ondergrond.', a: A.deskundige },
    verzakking: { f: 'Er is een zichtbare verzakking of vervorming.', e: 'Zichtbare verzakkingen of vervormingen kunnen verband houden met de vloeropbouw, draagstructuur of fundering.', a: 'Een deskundige beoordeling is aangewezen om de oorzaak en eventuele gevolgen vast te stellen voordat herstelwerken worden gepland.', point: 'Een zichtbare verzakking of vervorming vraagt een deskundige beoordeling voordat herstelwerken gepland worden.' },
  },
  Q31: {
    nee: { f: 'Voor zover bekend worden de scheuren niet groter.' },
    onzeker: { f: 'Of de scheuren groter worden, is onzeker.', a: A.evolutie },
    groter: { f: 'De scheuren worden duidelijk groter.', e: 'Dat maakt een actieve beweging waarschijnlijker.', a: 'Leg de evolutie vast met foto\'s en metingen en laat dit prioritair beoordelen.' },
  },
  Q32: {
    licht: { f: 'De vloeren zijn mogelijk licht vervormd.', e: 'Dat kan samenhangen met doorbuiging van balken, zetting of een oneffen dekvloer; de betekenis hangt af van vloertype en evolutie.' },
    duidelijk: { f: 'De vloeren zijn duidelijk verzakt of vervormd.', e: 'Dat kan wijzen op een probleem in de draagstructuur of de fundering.', a: A.deskundige },
  },
  Q33: {
    ja: { f: 'Ramen of deuren klemmen zonder duidelijke oorzaak.', e: 'Dat kan een gevolg zijn van vervormingen in de constructie, maar ook van vocht of een verkeerde afstelling; samen met scheuren is het een signaal om mee te bekijken.' },
  },
  // ---------- Energie en comfort ----------
  Q34: {
    aplus: { f: 'Een EPC-label A+ of A wijst op een zeer goede energieprestatie. Het label beschrijft het berekende energiegebruik op basis van opbouw en installaties, niet de bouwtechnische toestand of het onderhoud.' },
    b: { f: 'Een EPC-label B wijst op een goede energieprestatie. Het label zegt iets over isolatie en installaties, maar niets over de bouwtechnische toestand, vochtproblemen of onderhoud.' },
    c: { f: 'Een EPC-label C wijst op een redelijke energieprestatie met nog verbeterpunten, vaak in isolatie, beglazing of verwarming. Het EPC-verslag toont welke maatregelen het meeste effect hebben; over de bouwtechnische toestand zegt het label niets.' },
    d: { f: 'Een EPC-label D wijst op duidelijke energetische verbeterpunten, vaak in isolatie, beglazing of verwarming. Het EPC-verslag toont welke maatregelen het meeste effect hebben.' },
    e: { f: 'Een EPC-label E wijst op een zwakke energieprestatie. Het EPC-verslag is een goed vertrekpunt om werken te plannen; de toelichting over regelgeving verderop geeft aan welke verplichtingen kunnen gelden.' },
    f: { f: 'Een EPC-label F wijst op een zeer zwakke energieprestatie. Isolatie, beglazing en verwarming worden dan best in samenhang bekeken.' },
  },
  Q37: {
    nee: { f: 'Er zijn geen gekende problemen met koude of oververhitting.' },
    kamers: { f: 'Bepaalde ruimtes zijn moeilijk warm te krijgen.', e: 'Mogelijke oorzaken zijn een plaatselijk groter warmteverlies, een te kleine warmteafgifte of een ongelijke verdeling van de warmte.', a: 'Ga eerst na welke oorzaak speelt voordat u in de verwarming investeert.' },
    sterk: { f: 'Er is sterke koude of oververhitting.', e: 'Dat kan samenhangen met isolatie, luchtdichtheid, zonwering of warmteafgifte; meestal spelen meerdere factoren samen.', a: 'Ga eerst na welke oorzaak speelt voordat u in de verwarming investeert.' },
  },
};

/** Building parts: which answers are integrated into one paragraph, and in which domain the paragraph appears. */
/** Windows and glazing: natural composition (main answer + refining follow-up answers). */
export const WIN = {
  glass: (g: string) => `Uw ramen zijn voorzien van ${g}.`,
  noGlass: 'Over het type beglazing is geen informatie beschikbaar.',
  draught: { tocht: 'tocht of sluitproblemen', beperkt: 'beperkte tocht', duidelijk: 'duidelijke tocht' } as Record<string, string>,
  combo: (x: string) => `In combinatie met de ${x} kan dit het thermisch comfort verminderen.`,
  comboNoGlass: (x: string) => `U merkt ${x} aan de ramen; dat kan het thermisch comfort verminderen.`,
  refined: 'U merkt tocht of sluitproblemen aan de ramen, al blijft de tocht langs gesloten ramen beperkt.',
  state: { verouderd: 'Het schrijnwerk is verouderd.', beschadigd: 'Het schrijnwerk is beschadigd.', condens: 'Tussen de glasplaten verschijnt condens.' } as Record<string, string>,
  check: 'Een controle van de raamafstelling, dichtingen en aansluitingen helpt bepalen of gericht onderhoud volstaat of een grotere investering zinvol is.',
};
/** Insulation: parts with the same state are named in one sentence. */
export const INSUL = {
  part: { DI01: 'het dak', MI01: 'de buitenmuren', VL02: 'de vloer' } as Record<string, string>,
  state: { degelijk: 'recent of aantoonbaar degelijk geïsoleerd', geisoleerd: 'geïsoleerd', ja: 'geïsoleerd', beperkt: 'beperkt of met oudere isolatie geïsoleerd', gedeeltelijk: 'gedeeltelijk geïsoleerd', niet: 'niet geïsoleerd', nee: 'niet geïsoleerd' } as Record<string, string>,
  comfort: { kamers: 'Daarbij zijn bepaalde ruimtes moeilijk warm te krijgen, wat met die isolatietoestand kan samenhangen, maar ook met de warmteafgifte of de verdeling van de warmte.', sterk: 'Daarbij merkt u sterke koude of oververhitting; dat kan met die isolatietoestand samenhangen, maar ook met luchtdichtheid, zonwering of warmteafgifte.' } as Record<string, string>,
  comfortOnly: { kamers: 'Bepaalde ruimtes zijn moeilijk warm te krijgen. Mogelijke oorzaken zijn een plaatselijk groter warmteverlies, een te kleine warmteafgifte of een ongelijke verdeling van de warmte.', sterk: 'U merkt sterke koude of oververhitting. Dat kan samenhangen met isolatie, luchtdichtheid, zonwering of warmteafgifte; meestal spelen meerdere factoren samen.' } as Record<string, string>,
  comfortNext: 'Ga eerst na welke oorzaak speelt voordat u in de verwarming investeert.',
};
export const PARTS: { id: string; domain: 'B' | 'V' | 'E' | 'S'; questions: string[] }[] = [
  { id: 'dak', domain: 'B', questions: ['Q14', 'Q15', 'Q16', 'Q19'] },
  { id: 'gevel', domain: 'B', questions: ['Q18'] },
  { id: 'ramen', domain: 'B', questions: ['G01', 'Q20', 'Q22', 'Q21'] },
  { id: 'vocht-regen', domain: 'V', questions: ['Q23'] },
  { id: 'badkamer', domain: 'V', questions: ['AB02'] },
  { id: 'isolatie', domain: 'E', questions: ['DI01', 'MI01', 'VL02'] },
  { id: 'comfort', domain: 'E', questions: ['Q37'] },
  { id: 'constructie', domain: 'S', questions: ['Q30', 'Q31', 'Q32', 'Q33'] },
];

/** Presentation blocks of chapter 03 (title, existing icon, scoring domain, research questions shown in the block). */
export const PART_META: { id: string; title: string; icon: 'roof' | 'drop' | 'leaf' | 'gear' | 'crack' | 'window' | 'fan' | 'bolt' | 'doc' | 'house' | 'shield' | 'plan' | 'building' | 'pipe' | 'flame'; domain: 'B' | 'V' | 'E' | 'T' | 'S' | 'H'; research: string[] }[] = [
  { id: 'dak', title: 'Dak en regenwaterafvoer', icon: 'roof', domain: 'B', research: ['Q14', 'Q15', 'Q16', 'Q19'] },
  { id: 'gevel', title: 'Gevel', icon: 'building', domain: 'B', research: ['Q18'] },
  { id: 'ramen', title: 'Ramen en beglazing', icon: 'window', domain: 'B', research: ['G01', 'Q20', 'Q21', 'Q22'] },
  { id: 'vocht', title: 'Vocht en waterinfiltratie', icon: 'drop', domain: 'V', research: ['Q24', 'Q25', 'Q25A', 'Q26', 'Q27', 'M01', 'Q29', 'Q23', 'AB02'] },
  { id: 'isolatie', title: 'Isolatie en comfort', icon: 'leaf', domain: 'E', research: ['DI01', 'MI01', 'VL02', 'Q37', 'Q34', 'Q35'] },
  { id: 'verwarming', title: 'Verwarming', icon: 'flame', domain: 'T', research: ['H01', 'H01B', 'H02', 'Q42', 'Q44'] },
  { id: 'elektriciteit', title: 'Elektriciteit', icon: 'bolt', domain: 'T', research: ['Q41', 'Q40'] },
  { id: 'ventilatie', title: 'Ventilatie', icon: 'fan', domain: 'T', research: ['V01', 'Q39'] },
  { id: 'sanitair', title: 'Sanitair en afvoer', icon: 'pipe', domain: 'T', research: ['SL01', 'Q45'] },
  { id: 'constructie', title: 'Scheuren en vervormingen', icon: 'crack', domain: 'S', research: ['Q30', 'Q32', 'Q33'] },
  { id: 'historiek', title: 'Renovatiegeschiedenis en asbest', icon: 'plan', domain: 'H', research: ['R01', 'Q04', 'Q04A', 'AS01'] },
];
export const CHAPTERS = ['Uw woning in beeld', 'Uw renovatiebarometer', 'Bouwtechnische inzichten', 'Verbanden die het verschil maken', 'Energie en toekomst', 'Uw appartement en de VME', 'Uw praktische actieplan', 'Uw aanbevolen volgende stap', 'Over dit rapport'] as const;
export const PLAN_ORDER: Record<'koper' | 'eigenaar' | 'interesse', ('priorities' | 'documents' | 'future')[]> = { koper: ['priorities', 'documents', 'future'], eigenaar: ['priorities', 'future', 'documents'], interesse: ['priorities', 'documents', 'future'] };
export const PLAN_TITLES = { priorities: 'Technische prioriteiten', documents: 'Nuttige documenten', future: 'Toekomstige investeringen' };

// ---------- Vocht ----------
export const MOIST = {
  loc: { zolder: 'onder het dak of op zolder', plafond: 'aan het plafond', buitenmuur: 'aan de buitenmuur', ramen: 'rond de ramen', badkamer: 'in de badkamer', kelder: 'in de kelder', meerdere: 'in meerdere ruimtes', gemkelder: 'in de gemeenschappelijke kelder of berging', anders: 'op een andere plaats' } as Record<string, string>,
  /** Mechanisms each location can activate; locations sharing a mechanism are explained together. */
  mech: { zolder: ['infiltratie', 'condensatie'], plafond: ['infiltratie', 'leiding', 'condensatie'], buitenmuur: ['infiltratie', 'condensatie', 'opstijgend'], ramen: ['condensatie', 'infiltratie'], badkamer: ['gebruik', 'leiding'], kelder: ['grond'], gemkelder: ['grond'], meerdere: ['algemeen'] } as Record<string, string[]>,
  mechText: {
    infiltratie: (w: string) => `Bij vocht ${w} kan het om binnendringend water gaan, via dak, gevel of aansluitingen.`,
    condensatie: (w: string) => `Bij vocht ${w} kan het ook om condensatie op een koud oppervlak gaan.`,
    leiding: (w: string) => `Bij vocht ${w} kan ook een lekkende leiding of een bovenliggende ruimte de bron zijn.`,
    opstijgend: (w: string) => `Bij vocht ${w} kan het onderaan de muur ook om vocht uit de grond gaan.`,
    gebruik: (_w: string) => 'In een badkamer komen veel waterdamp en spatwater samen; voegen, waterdichting en afzuiging spelen daar vaak een rol.',
    grond: (w: string) => `Bij vocht ${w} kan het om grondwater, een gebrekkige waterdichting, de afwatering rond het gebouw of zomercondensatie gaan.`,
    algemeen: (_w: string) => 'Vocht in meerdere ruimtes kan wijzen op een algemene vochtbelasting, zoals veel waterdamp en onvoldoende ventilatie, maar ook op meerdere afzonderlijke bronnen.',
  } as Record<string, (where: string) => string>,
  mechPhrase: { infiltratie: 'binnendringend water via dak, gevel of aansluitingen', condensatie: 'condensatie op een koud oppervlak', leiding: 'een lekkende leiding of een bovenliggende ruimte', opstijgend: 'vocht dat onderaan de muur uit de grond opstijgt', grond: 'grondwater, een gebrekkige waterdichting, de afwatering rond het gebouw of zomercondensatie' } as Record<string, string>,
  causes: (where: string, xs: string) => `Bij vocht ${where} zijn verschillende oorzaken mogelijk: ${xs}.`,
  cause: (where: string, x: string) => `Bij vocht ${where} kan ${x} de oorzaak zijn.`,
  mold: { plaatselijk: 'plaatselijk zichtbare schimmel', meerdere: 'zichtbare schimmel op meerdere plekken', ruimtes: 'zichtbare schimmel in verschillende ruimtes' } as Record<string, string>,
  /** Time profile: current, historic, recurring. */
  freq: { eenmalig: 'Het ging volgens u om een eenmalig voorval; nagaan of de plek sindsdien droog blijft, helpt om een afgesloten incident van een terugkerend probleem te onderscheiden.', afentoe: 'Het probleem keert af en toe terug', regelmatig: 'Het probleem keert regelmatig terug', voortdurend: 'Het probleem is vrijwel voortdurend aanwezig' } as Record<string, string>,
  when: { regen: 'na regen, wat een infiltratie aannemelijker maakt dan condensatie', koude: 'tijdens koude periodes, wat eerder past bij condensatie op koude oppervlakken', douchen: 'na douchen of koken, wat past bij veel waterdamp die onvoldoende wordt afgevoerd', geenpatroon: 'zonder duidelijk patroon; bijhouden wanneer het optreedt, kan de oorzaak helpen verduidelijken' } as Record<string, string>,
  water: {
    actief: 'Er komt actief water binnen. Beveilig eerst de instroomroute en werk pas daarna af.',
    regen: 'Er komt bij regen water binnen; de route van dat water opsporen is de eerste stap.',
    vermoeden: 'U vermoedt dat er bij regen water binnenkomt. Dat is een nuttige aanwijzing, maar nog geen bevestigde oorzaak.',
    nee: 'Er komt volgens u geen water zichtbaar binnen. Dat maakt condensatie of een plaatselijke vochtbron aannemelijker, maar sluit een verborgen infiltratie niet uit.',
  } as Record<string, string>,
  moldEffect: 'Schimmel wijst op een ondergrond die langere tijd vochtig blijft en kan de binnenluchtkwaliteit beïnvloeden; pak de vochtbron aan voordat u de schimmel verwijdert of herschildert.',
  finish: 'Zolang de oorzaak niet gekend is, verbergt herschilderen of afwerken het probleem zonder het op te lossen.',
  point: { terugkerend: 'Terugkerend vocht wijst op een blijvende vochtbelasting waarvan de oorzaak nog onderzocht moet worden.', plekken: (where: string) => `De oorsprong van de vochtplekken${where} is nog niet gekend en bepaalt welke aanpak zinvol is.` },
};

// ---------- Technische installaties ----------
export const HEAT = {
  name: { gas: 'de aardgasverwarming', mazout: 'de mazoutverwarming', warmtepomp: 'de warmtepomp', elektrisch: 'de rechtstreekse elektrische verwarming', hout: 'de hout- of pelletverwarming', collectief: 'de collectieve verwarming of het warmtenet', andere: 'de verwarmingsinstallatie' } as Record<string, string>,
  age: { '0-5': 'minder dan vijf jaar oud', '6-10': 'zes tot tien jaar oud', '11-20': 'elf tot twintig jaar oud', gt20: 'meer dan twintig jaar oud' } as Record<string, string>,
  none: 'Er is geen vaste verwarmingsinstallatie. Dat beïnvloedt het comfort en kan bij een renovatie een belangrijk investeringspunt zijn.',
  state: { normaal: 'functioneert volgens u normaal', ouder: 'functioneert nog, maar is volgens u verouderd', storingen: 'heeft regelmatig storingen of werkt onvoldoende' } as Record<string, string>,
  storingen: 'Mogelijke oorzaken zijn een versleten onderdeel, een slechte afstelling of een installatie die niet op de woning afgestemd is.',
  age1120: 'Bij die leeftijd is regelmatig onderhoud belangrijk voor een veilige en zuinige werking, en is het verstandig een toekomstige vervanging in uw planning op te nemen.',
  agegt20: 'Veel installaties naderen na twintig jaar het einde van hun technische levensduur; een vervanging hoort dan in uw investeringsplanning.',
  secondary: (xs: string) => `Daarnaast gebruikt u ${xs}; de opgegeven leeftijd geldt alleen voor de hoofdverwarming.`,
  secondaryNoAge: (xs: string) => `Daarnaast gebruikt u ${xs}.`,
  noMain: 'Er zijn meerdere verwarmingssystemen, maar welk systeem de woning hoofdzakelijk verwarmt, is niet gekend.',
  maint: { '12m': 'Het laatste gekende onderhoud van de verwarmingsinstallatie dateert van de afgelopen twaalf maanden.', '1-3j': 'Het laatste gekende onderhoud van de verwarmingsinstallatie dateert van één tot drie jaar geleden; ga na welke onderhoudsfrequentie voor uw installatietype geldt.', gt3j: 'Het laatste gekende onderhoud van de verwarmingsinstallatie dateert van meer dan drie jaar geleden. Ga na welke onderhoudsfrequentie voor uw installatietype verplicht of aanbevolen is; achterstallig onderhoud kan verbruik en storingsgevoeligheid verhogen.' } as Record<string, string>,
  collective: 'Werking en onderhoud van de collectieve installatie lopen via de syndicus of de beheerder.',
};
export const ELEC = {
  gedateerd: 'De elektrische installatie is verouderd, zonder gekende problemen. Oudere installaties hebben vaak minder kringen en een beperktere beveiliging; bij een renovatie is dat een logisch moment om ze te herbekijken.',
  zekeringen: 'Zekeringen vallen regelmatig uit. Dat kan wijzen op overbelaste kringen of een fout in de installatie; laat de oorzaak opsporen door een elektricien.',
  beschadigd: 'Er zijn beschadigde onderdelen aan de elektrische installatie. Dat is een mogelijk veiligheidsrisico; laat ze beoordelen door een elektricien en voer zelf geen herstellingen uit.',
  conformGeen: 'Er zijn geen gekende problemen met de elektriciteit en er is een gunstig keuringsverslag. Het verslag bevestigt de toestand op het moment van de keuring; lees het na op opmerkingen en geldigheidsduur.',
  conform: 'Er is een gunstig keuringsverslag; lees het na op opmerkingen en geldigheidsduur.',
  beperkt: 'Het keuringsverslag bevat beperkte opmerkingen. Het verslag vermeldt welke punten aandacht vragen en of er een termijn of herkeuring aan verbonden is.',
  inbreuken: 'Het keuringsverslag vermeldt belangrijke inbreuken. Laat de vermelde punten door een elektricien bekijken; het verslag geeft aan welke opvolging en eventuele herkeuring van toepassing zijn.',
  geenVerslag: 'Er is geen recent keuringsverslag gekend. Een keuringsverslag geeft het beste zicht op de toestand van de installatie; of een keuring verplicht is, hangt af van de situatie, zoals een verkoop of een grondige renovatie.',
  geen: 'Er zijn geen gekende problemen met de elektriciteit.',
};
export const SANI = {
  geen: 'Er zijn geen gekende problemen met sanitair of afvoer.',
  verstopping: 'Er zijn terugkerende verstoppingen. Mogelijke oorzaken zijn een te klein verval, afzettingen of een vernauwing in de afvoer; een camera-inspectie kan de oorzaak gericht opsporen.',
  terugkerend: 'Er zijn afvoerproblemen of rioolgeur. Dat kan wijzen op een ontbrekende of droogstaande sifon, een gebrekkige ontluchting of een beschadigde leiding.',
  actief: 'Er is een actieve lekkage aan sanitair of afvoer. Die kan snel gevolgschade geven aan vloeren, plafonds en muren; laat ze zo snel mogelijk herstellen.',
  old: (w: string) => `De sanitaire leidingen zijn ${w}. Oudere leidingen kunnen kalkaanslag of corrosie vertonen of uit verouderde materialen bestaan; bij werken in badkamer of keuken is het een logisch moment om ze mee te bekijken.`,
};

/** Ventilation: system × functioning, grammatically composed. */
export function ventilationInsight(v?: string, q?: string, moisture = false): Insight | null {
  if (!v || v === 'onbekend') return null;
  const tie = moisture ? ' Omdat er ook vochtsignalen zijn, is dat extra relevant, zonder dat de ventilatie daarmee als oorzaak vaststaat.' : '';
  if (v === 'geen') {
    if (q === 'normaal') return { f: 'Er is geen duidelijk ventilatiesysteem, maar u ervaart geen problemen.', e: 'De luchtverversing hangt dan af van het openen van ramen en van luchtlekken.', k: 'luchtdicht', a: 'Bij latere isolatie- of raamwerken wordt een ventilatievoorziening belangrijker.' };
    return { f: `Er is geen duidelijk ventilatiesysteem${q === 'defect' || q === 'beperkt' ? ' en de luchtverversing lijkt onvoldoende' : ''}.`, e: `Goede ventilatie voert vocht, geurtjes en verontreinigde lucht af en is nodig voor een gezond binnenklimaat.${tie}`, k: 'luchtdicht', a: 'Ga na welke ventilatievoorzieningen technisch mogelijk zijn.', point: 'Zonder duidelijk ventilatiesysteem wordt vocht minder goed afgevoerd.' };
  }
  const sys = v === 'mechanisch' ? 'mechanische ventilatie' : 'natuurlijke ventilatie';
  const checks = v === 'mechanisch' ? 'het luchtdebiet, de afzuigpunten, de filters en de onderhoudstoestand' : 'de toevoeropeningen, de afvoerkanalen en de luchtdoorgangen tussen de ruimtes';
  if (q === 'normaal') return { f: `De ${sys} werkt volgens u zonder problemen.`, a: `Regelmatig onderhoud, zoals het reinigen van ventielen${v === 'mechanisch' ? ' en filters' : ''}, helpt om dat zo te houden.` };
  if (q === 'beperkt') return { f: `De werking van de ${sys} lijkt beperkt of onduidelijk.`, e: `Een goed werkende ventilatie helpt om overtollig vocht af te voeren.${tie}`, k: 'luchtdicht', a: `Laat ${checks} controleren.`, point: `De ${sys} lijkt beperkt te werken; dat beïnvloedt de afvoer van vocht.` };
  if (q === 'defect') return { f: `De ${sys} is volgens u defect of duidelijk onvoldoende.`, e: `Vocht uit douche, keuken en ademhaling wordt dan onvoldoende afgevoerd, wat de kans op condensatie en schimmel verhoogt en de binnenluchtkwaliteit kan verminderen.${tie}`, k: 'luchtdicht', a: 'Herstel of bijregeling is hier de eerste stap.', point: `De ${sys} werkt onvoldoende; vocht wordt slecht afgevoerd.` };
  return null;
}

/** Unknown answers translated into concrete research points (question → "what; why"). */
export const RESEARCH: Record<string, string> = {
  Q14: 'de toestand van het dak; een visuele controle van bedekking, goten en aansluitingen geeft een eerste beeld',
  Q15: 'welke dakonderdelen problemen vertonen; de plaats bepaalt welke herstelling zinvol is',
  Q16: 'of er vochtsporen onder het dak zijn; die tonen of er water tot in de dakopbouw komt',
  Q19: 'de toestand van goten en regenwaterafvoer, die bepaalt waar regenwater terechtkomt',
  DI01: 'de opbouw van de dakisolatie; materiaal, dikte en uitvoering bepalen of bijkomende isolatie zinvol is',
  MI01: 'de opbouw en isolatie van de buitenmuren; die bepalen welke isolatiemethode mogelijk is',
  VL02: 'of de vloer geïsoleerd is; dat beïnvloedt comfort en warmteverlies naar de grond of kelder',
  G01: 'het type beglazing; dat zegt veel over comfort en warmteverlies aan de ramen',
  Q18: 'de toestand van de gevel en de voegen',
  Q20: 'de toestand en afstelling van de ramen',
  Q21: 'of er condens tussen de glasplaten zit; dat wijst op een defecte randafdichting',
  Q22: 'of er tocht is langs gesloten ramen of deuren',
  Q23: 'of er na regen vochtplekken rond ramen of gevel verschijnen; dat verband helpt om een infiltratie te herkennen',
  Q24: 'of er vochtproblemen zijn in de woning',
  Q25: 'waar het vocht precies optreedt; de plaats bepaalt welke oorzaken mogelijk zijn',
  Q25A: 'waar het vocht precies optreedt; de plaats bepaalt welke oorzaken mogelijk zijn',
  Q26: 'hoe vaak de vochtplekken optreden; de frequentie helpt om een eenmalig incident van een structureel probleem te onderscheiden',
  Q27: 'wanneer het vocht vooral optreedt; een verband met regen, koude of douchen geeft een belangrijke aanwijzing over de oorsprong',
  M01: 'of er daadwerkelijk water binnenkomt en in welke omstandigheden; samen met plaats en tijdstip helpt dat om infiltratie, condensatie en een lekkende leiding van elkaar te onderscheiden',
  Q29: 'of er zichtbare schimmel aanwezig is',
  AB02: 'of er vochtsporen in de badkamer zijn',
  Q30: 'eventuele scheuren of vervormingen',
  Q32: 'of vloeren vervormd zijn',
  Q33: 'of ramen of deuren zonder duidelijke oorzaak klemmen',
  Q34: 'het EPC-label; het EPC-verslag toont welke energetische maatregelen het meeste opleveren',
  Q35: 'de ouderdom van het EPC; een ouder EPC geeft de huidige toestand mogelijk niet meer correct weer',
  Q37: 'of bepaalde ruimtes moeilijk warm of koel te houden zijn',
  H01: 'welk verwarmingssysteem aanwezig is',
  H01B: 'welk systeem de woning hoofdzakelijk verwarmt; de opgegeven leeftijd heeft betrekking op die hoofdverwarming',
  Q44: 'de onderhoudshistoriek van de verwarming; recente onderhoudsattesten tonen of de installatie regelmatig nagekeken werd',
  H02: 'de ouderdom van de hoofdverwarming, die richting geeft aan de verwachte resterende levensduur',
  Q42: 'de werking van de verwarming',
  Q41: 'de toestand van de elektrische installatie',
  Q40: 'of er een recent keuringsverslag van de elektrische installatie is',
  V01: 'het ventilatiesysteem; type, inregeling en onderhoud bepalen hoe goed vocht wordt afgevoerd',
  Q39: 'de werking van de ventilatie',
  SL01: 'de ouderdom van de sanitaire leidingen en afvoeren',
  Q45: 'eventuele problemen met sanitair of afvoer',
  R01: 'wanneer de woning voor het laatst grondig gerenoveerd werd',
  Q04: 'welke onderdelen al vernieuwd werden; dat bepaalt welke bouwdelen nog hun oorspronkelijke ouderdom hebben',
  Q04A: 'welke onderdelen binnen het appartement al vernieuwd werden',
  AS01: 'de aanwezigheid van mogelijk asbesthoudende materialen; die is belangrijk vóór werken',
};
export const RESEARCH_DOMAIN: Record<string, 'B' | 'V' | 'E' | 'T' | 'S' | 'H'> = {
  Q14: 'B', Q15: 'B', Q16: 'B', Q19: 'B', Q18: 'B', Q20: 'B', Q21: 'B', Q22: 'B', G01: 'B',
  DI01: 'E', MI01: 'E', VL02: 'E', Q34: 'E', Q35: 'E', Q37: 'E',
  Q23: 'V', Q24: 'V', Q25: 'V', Q25A: 'V', Q26: 'V', Q27: 'V', M01: 'V', Q29: 'V', AB02: 'V',
  Q30: 'S', Q32: 'S', Q33: 'S',
  H01: 'T', H01B: 'T', Q44: 'T', H02: 'T', Q42: 'T', Q41: 'T', Q40: 'T', V01: 'T', Q39: 'T', SL01: 'T', Q45: 'T',
  R01: 'H', Q04: 'H', Q04A: 'H', AS01: 'H',
};
/** Questions whose answer is read from all answers (not only private signals). */
export const RESEARCH_ALL_ANSWERS = ['Q04', 'Q04A', 'R01', 'AS01'];
export const RESEARCH_TEXT = {
  one: (w: string) => `Nog te verduidelijken is ${w}.`,
  many: (w: string) => `Nog te verduidelijken zijn ${w}.`,
  skipped: (w: string) => `Niet ingevuld: ${w}; die informatie kan het beeld nog aanvullen.`,
  coverage: (n: number) => `${n === 1 ? 'Eén onderdeel is' : `${n} onderdelen zijn`} nog niet gekend of niet ingevuld; ze staan als concrete onderzoekspunten bij de betrokken bouwdelen.`,
  unknown: (w: string) => `Nog te verduidelijken zijn onder meer ${w}. Bij de betrokken bouwdelen leest u waarom die informatie telt.`,
};

// ---------- Verbanden ----------
export const LINKS: Record<string, string> = {
  'LINK-VOCHT-VENT-RAMEN': 'Vochtplekken, tocht langs het schrijnwerk en een beperkte ventilatie kunnen elkaar versterken: koude zones bij ramen en kaders trekken condensatie aan, en vocht dat onvoldoende wordt afgevoerd, blijft langer in de ruimte hangen. Tegelijk kan een vochtplek ook van een infiltratie of een leiding komen. Een meting van de luchtvochtigheid, een controle van de ventilatiedebieten en een inspectie van de aansluitingen helpen om die mogelijke oorzaken van elkaar te onderscheiden.',
  'LINK-VOCHT-VENT': 'Vochtproblemen en een beperkte ventilatie kunnen samenhangen: waterdamp die niet wordt afgevoerd, kan neerslaan op koude oppervlakken. Of de ventilatie hier een rol speelt, blijkt uit een controle van de debieten in combinatie met het patroon van het vocht.',
  'LINK-DAK-ISOL': 'Dakwerken en dakisolatie worden best samen gepland: wie de dakbedekking vernieuwt zonder te isoleren, moet later opnieuw aan dezelfde opbouw werken. Omgekeerd heeft isoleren onder een dak dat binnenkort vervangen moet worden, weinig zin.',
  'LINK-GEVEL-RAMEN': 'Gevel en schrijnwerk raken elkaar in de aansluitingen rond ramen en dorpels. Wie ramen vervangt of de gevel aanpakt, stemt beide best op elkaar af, zodat de nieuwe aansluitingen meteen water- en luchtdicht worden uitgevoerd.',
  'LINK-VERW-ISOL': 'Verwarming en isolatie hangen rechtstreeks samen: na isolatiewerken daalt de warmtevraag, waardoor een nieuwe installatie vaak kleiner kan. Het is daarom zinvol om eerst de isolatie te bekijken en de verwarming daarop af te stemmen.',
  'LINK-KELDER-REGEN': 'Water in de kelder dat samenhangt met regen, wijst eerder op afwatering, waterdichting of doorvoeren dan op condensatie. Door bij te houden wanneer het water verschijnt, kan de mogelijke route gerichter onderzocht worden.',
};

// ---------- Mede-eigendom ----------
export type VmeStatus = 'besproken' | 'goedgekeurd' | 'uitgevoerd' | 'gekend' | null;
/** A07 (explicit decision status) always wins over the more general A02 scope answer. */
export function vmeStatus(a02?: string, a07?: string): { status: VmeStatus; conflict: boolean } {
  const specific = a07 === 'besproken' || a07 === 'goedgekeurd' || a07 === 'uitgevoerd' ? a07 : null;
  const general: VmeStatus = a02 === 'besproken' ? 'besproken' : a02 === 'klein' || a02 === 'middel' || a02 === 'ingrijpend' ? 'gekend' : null;
  const conflict = (a02 === 'geen' && !!specific) || (general === 'besproken' && (specific === 'goedgekeurd' || specific === 'uitgevoerd'));
  return { status: specific ?? general, conflict };
}
export const VME = {
  works: {
    besproken: (w: string) => `In de mede-eigendom werden werken${w} besproken, maar nog niet goedgekeurd door de algemene vergadering. Omvang, timing en eventuele bijzondere bijdragen liggen dus nog niet vast.`,
    goedgekeurd: (w: string) => `De algemene vergadering keurde werken${w} goed. Vraag naar de goedgekeurde begroting, de timing en de manier waarop de kosten worden opgevraagd.`,
    uitgevoerd: (w: string) => `Werken${w} zijn al geheel of gedeeltelijk uitgevoerd. Vraag welke delen afgerond zijn, wat nog volgt en of er nog afrekeningen openstaan.`,
    gekend: (w: string) => `Er zijn werken${w} gekend in de mede-eigendom; hun beslissingsstatus is niet gekend.`,
  } as Record<string, (w: string) => string>,
  conflict: 'Uw antwoorden over de werken in de mede-eigendom lopen niet helemaal gelijk. Vraag de syndicus naar de actuele beslissingsstatus; tot dan behandelt dit rapport de meest specifieke status als uitgangspunt.',
  costs: 'Zulke werken staan los van de privatieve barometer, maar kunnen uw toekomstige kosten beïnvloeden. Welk deel u draagt, hangt af van de basisakte en de toepasselijke kostenverdeling; de verslagen van de algemene vergadering en de stand van het reservefonds geven meer duidelijkheid.',
  caption: { besproken: 'Besproken werken, nog niet goedgekeurd.', goedgekeurd: 'Goedgekeurde werken.', uitgevoerd: 'Geheel of gedeeltelijk uitgevoerde werken.', gekend: 'Gekende werken, status niet gekend.' } as Record<string, string>,
  decisions: { besproken: 'De werken zijn besproken, maar nog niet goedgekeurd. Een beslissing van de algemene vergadering en de verdeling van de kosten volgen pas later.', goedgekeurd: 'De werken zijn goedgekeurd door de algemene vergadering. De kostenverdeling volgt de basisakte en de genomen beslissing.', uitgevoerd: 'De werken zijn al geheel of gedeeltelijk uitgevoerd. Vraag of er nog fasen of afrekeningen volgen.' } as Record<string, string>,
  part: { dak: 'het dak', gevel: 'de gevel', balkons: 'de balkons', leidingen: 'de leidingen', installaties: 'de installaties', lift: 'de lift', andere: 'andere onderdelen' } as Record<string, string>,
  stateEnkele: 'Er zijn enkele aandachtspunten aan de overige gemeenschappelijke delen, zoals balkons, lift, traphal of collectieve installaties. Vraag welke punten gekend zijn en of ze in het onderhoudsplan opgenomen zijn.',
  stateDuidelijk: 'Er zijn duidelijke problemen aan de overige gemeenschappelijke delen. Welk deel van de herstelkosten u draagt, hangt af van de basisakte en de kostenverdeling; vraag welke beslissingen al genomen zijn.',
  docsNone: 'Er zijn nog geen VME-documenten beschikbaar. Verslagen van de algemene vergadering, het reservefonds en een eventueel onderhoudsplan geven het beste zicht op lopende beslissingen en toekomstige kosten.',
  signalsGeneral: 'Er zijn aandachtspunten aan de gemeenschappelijke delen. Ze wegen niet mee in de privatieve barometer; vraag de syndicus welke punten gekend zijn en hoe ze opgevolgd worden. Welk deel van eventuele herstelkosten u draagt, hangt af van de basisakte en de kostenverdeling.',
  crackSmall: 'U ziet kleine scheuren in de gemeenschappelijke delen. Die tellen niet mee in de privatieve barometer, maar het is nuttig om aan de syndicus te vragen of ze gekend zijn en opgevolgd worden.',
  crackLarge: 'U ziet grote scheuren of vervormingen in de gemeenschappelijke delen. Vraag de syndicus of dit onderzocht werd en of er een stabiliteitsadvies bestaat.',
  cellar: 'Er komt water in de gemeenschappelijke kelder of berging. Vraag de syndicus of de oorzaak gekend is en welke werken gepland zijn.',
  privateNoCracks: 'Binnen het appartement werden geen scheuren of vervormingen gemeld. De scheuren die u in de gemeenschappelijke delen ziet, komen aan bod bij de mede-eigendom.',
};

// ---------- Renovatiegeschiedenis, conclusie en product ----------
export const RENOV = {
  unknownParts: (when: string) => `De laatste grondige renovatie dateert van ${when}, maar welke technische onderdelen daarbij vernieuwd werden, is niet gekend. Een recente renovatie van het interieur betekent niet automatisch dat leidingen, elektriciteit, ventilatie of isolatie mee vernieuwd zijn; facturen of een postinterventiedossier kunnen dat verduidelijken.`,
  none: 'Er zijn geen technische renovaties gekend. Dat betekent niet automatisch dat alle installaties nog oorspronkelijk zijn; facturen, attesten of een postinterventiedossier kunnen verduidelijken welke onderdelen ooit vernieuwd werden.',
};
export const PRODUCT = {
  /** Singular/plural agreement is decided by the number of topics. */
  motivation: (topics: string, plural: boolean, when: string) => `${topics} ${plural ? 'verdienen' : 'verdient'} verdere aandacht ${when}.`,
  focus: (xs: string) => `Tijdens een Woningscan ter plaatse besteden we gericht aandacht aan ${xs}.`,
  close: 'Zo krijgt u een duidelijker beeld van de technische aandachtspunten en de mogelijke vervolgstappen.',
  soon: 'Omdat u binnen twee weken verdere stappen wilt zetten, is een tijdige planning aangewezen.',
  whenBuyer: 'voordat u een aankoopbeslissing neemt',
  whenOwner: 'voordat u werken laat uitvoeren',
  focusItems: {
    roof: 'de zichtbare toestand van het dak en de aansluitingen',
    windows: 'de toestand en aansluitingen van het buitenschrijnwerk',
    install: 'de zichtbare toestand van de verwarmings- en ventilatie-installaties',
    cracks: 'de gemelde scheuren en vervormingen',
    aptPrivate: 'relevante bouwtechnische aandachtspunten binnen het appartement',
    aptCommon: 'vragen over de gemeenschappelijke delen die verdere opvolging verdienen',
    moisture: (s: string) => `${s} en de mogelijke oorsprong`,
  },
};
/** Plural head nouns: decides "verdient"/"verdienen" by the grammatical subject, not only by array length. */
export const PLURAL_HEADS = ['vochtplekken', 'scheuren', 'ramen', 'problemen', 'dakonderdelen', 'signalen', 'aandachtspunten', 'goten', 'muren', 'buitenmuren', 'voegen', 'vervormingen', 'gebreken', 'werken', 'installaties', 'leidingen', 'vloeren', 'inbreuken', 'verstoppingen', 'zekeringen', 'sporen', 'vochtsporen'];
export const SUBJECTS: Record<string, string> = { 'AP-TOCHT': 'de tocht langs het buitenschrijnwerk', 'FND-RAMEN': 'de tocht langs het buitenschrijnwerk', 'AP-VENT': 'de onduidelijke werking van de ventilatie', 'FND-VENT': 'de onduidelijke werking van de ventilatie' };
/** Domain E without own insulation or comfort answers: refer to where the energy answers are explained. */
export const ENERGY_REFER = (epc: string | null, glass: boolean) => [epc ? `Het EPC-label ${epc} wordt toegelicht bij de energieprestatie.` : '', glass ? 'De beglazing komt aan bod bij de analyse van de ramen.' : ''].filter(Boolean).join(' ');
/** Fallback rewrite for frozen echo sentences in domains without a 2.4.0 paragraph. */
export const ECHO_REWRITE = (topic: string, list: string) => `Voor ${topic} werd het volgende gemeld: ${list}.`;
/** Shorter variants of connection texts once the condensation concept was explained earlier in the report. */
export const LINKS_BRIEF: Record<string, string> = {
  'LINK-VOCHT-VENT': 'Vochtproblemen en een beperkte ventilatie kunnen samenhangen. Of de ventilatie hier een rol speelt, blijkt uit een controle van de debieten in combinatie met het patroon van het vocht.',
};

/** Central closing section; dynamic per context. Meaning of all removed in-text disclaimers is preserved here. */
export function aboutReport(o: { apartment: boolean; product: string | null; legal: boolean }): string {
  const parts = [
    'De DIMAC Quickscan biedt een eerste, richtinggevende analyse van uw woning op basis van de door u verstrekte informatie. De analyse is bedoeld om u inzicht te geven in mogelijke aandachtspunten, bouwtechnische verbanden en relevante vervolgstappen.',
    'Er heeft geen technische inspectie ter plaatse plaatsgevonden. De bevindingen vormen geen officiële keuring, technische diagnose, attest of garantie. Niet-gemelde of verborgen gebreken kunnen niet worden uitgesloten. De renovatiebarometer is een richtinggevende indicator en geen gevalideerde technische meting.',
  ];
  if (o.apartment) parts.push('Bij appartementen worden privatieve en gemeenschappelijke aandachtspunten afzonderlijk behandeld. De basisakte en relevante documenten bepalen de afbakening, de verantwoordelijkheden en de kostenverdeling binnen de mede-eigendom; de Quickscan bepaalt niet wie verantwoordelijk is.');
  parts.push(`Ontbrekende of onbekende informatie betekent niet noodzakelijk dat documenten of voorzieningen ontbreken.${o.legal ? ' Regelgeving, renovatieverplichtingen, premievoorwaarden en financiële mogelijkheden dienen steeds bij de bevoegde instanties geverifieerd te worden; dit rapport is geen individueel juridisch advies en bevestigt geen premiegeschiktheid.' : ''} Vermelde bedragen, prijzen en voorwaarden zijn onderhevig aan de toepasselijke voorwaarden en kunnen wijzigen.`);
  parts.push('Een deskundige beoordeling ter plaatse kan bijkomend inzicht bieden in de technische toestand en de mogelijke noodzaak van onderhoud, herstellingen of renovatiewerken.');
  if (o.product) parts.push('Een Woningscan ter plaatse omvat een visuele, niet-destructieve beoordeling binnen de omschreven dienstverlening en vervangt geen wettelijke keuring, destructief onderzoek of stabiliteitsstudie.');
  return parts.join(' ');
}

/** Generic in-text disclaimers that move to the closing section (kept for the regression test). */
export const CENTRALIZED_SENTENCES = [
  'Onbekende informatie betekent niet dat een onderdeel defect is.',
  'Niet alle onderdelen zijn daarmee onderzocht.',
  'Een ingevulde vraag betekent niet dat het onderdeel onderzocht is.',
  'Dit is een indicatie en geen technische diagnose.',
  'Dit is geen keuring.',
  'Een EPC is geen bouwkundige keuring.',
  'Niet gekend of niet geselecteerd betekent niet automatisch onbestaand.',
];
/** Semantic patterns: any sentence matching one of these is a generic limitation covered by aboutReport(). */
export const DISCLAIMER_PATTERNS: RegExp[] = [
  /\b(is|vormt|vervangt) (dit |het )?(rapport |resultaat )?geen (officiële |wettelijke )?(keuring|technische diagnose|inspectie|garantie|attest)\b/i,
  /\bindicatie en geen (technische )?diagnose\b/i,
  /\bniet (alle onderdelen|onderzocht)\b.*\bonderzocht\b/i,
  /\b(onbekend\w*|niet gekend|niet geselecteerd|ingevulde vraag)\b[^.]{0,60}\bbetekent niet\b/i,
  /\bgeen (inspectie|bezoek) ter plaatse\b/i,
  /\bverborgen gebreken\b[^.]{0,40}\b(uitgesloten|uitsluiten)\b/i,
  /\bEPC is geen bouwkundige keuring\b/i,
];

/** Documented handling of answers that do not get an own library entry (coverage audit). */
export const HANDLING: Record<string, string> = {
  _profile: 'Profiel- en contextvragen (Q01, Q02, Q03, BJ01, O01, O02, K01, B01, ST01, FL01, FL02): sturen vraagzichtbaarheid, juridische toelichting en tekstkeuze (koper/eigenaar), geen eigen alinea.',
  _history: 'Renovatiegeschiedenis (R01, Q04, Q04A, Q05, Q06, Q07, Q07A, Q08, Q09, Q10, Q11, Q12, Q13, Q13A): recente renovatie zonder gekende technische onderdelen of zonder vernieuwde onderdelen krijgt RENOV-tekst; onbekend wordt onderzoekspunt; overige waarden blijven in de bevroren 2.3.8-tekst.',
  _moisture: 'Vocht (Q24, Q25, Q25A, Q26, Q27, Q29, M01, Q28, KV01): samengesteld door moisture240 met alle locaties per mechanisme; Q24=geen geeft geen alinea; onbekend wordt onderzoekspunt; KV01 bij appartementen gaat naar de mede-eigendom.',
  _installs: 'Installaties (H01, H01B, H02, H03, Q42, Q43, Q44, Q41, Q40, V01, Q39, SL01, RI01, Q45, AK01, AB01): HEAT/ELEC/SANI/ventilationInsight; gas, CO en rook blokkeren het rapport (veiligheid 2.3.9); H03, RI01, AK01, AB01 en SL01=0-15/16-25/gedeeltelijk blijven zonder eigen alinea.',
  _asbestos: 'Asbest (AS01, AS02): juridische toelichting uit legal.ts; AS01=onbekend wordt onderzoekspunt.',
  _energy: 'EPC (Q34, Q35): energieblok met LIB.Q34; Q35 onbekend wordt onderzoekspunt; Q38 verfijnt alleen de bevroren comforttekst.',
  _vme: 'Mede-eigendom (A01, A02, A03, A04, A05, A06, A07, CD01, CL01, SC01): vmeStatus() bepaalt de status met voorrang voor A07; teksten uit VME; tegenstrijdigheden worden een informatiepunt.',
  _plans: 'Plannen en timing (Q46, Q46A, VL03, Q47, Q48, Q49, Q50): sturen productkeuze en drone in de bevroren beslislaag; Q49=2w voegt PRODUCT.soon toe.',
  _safety: 'Q14=los blijft een veiligheidssignaal met eigen tekst; SAFE-meldingen blijven ongemoeid.',
  _access: 'Bereikbaarheid en drone (Q17, Z01): sturen uitsluitend de bevroren drone- en productlogica; geen eigen alinea, zodat geen technische toestand wordt verondersteld.',
  _floor: 'Vloeropbouw (VL01) en VL02=nvt: context voor de bevroren vloerverwarmingslogica; geen eigen alinea.',
  _negatives: 'Ontkennende antwoorden zonder kennisinhoud (Q21, Q23, Q32, Q33 = nee): bewust stil, omdat een alinea alleen opvulling zou zijn; de centrale afsluiting dekt niet-gemelde gebreken af.',
  _hidden: 'Verborgen of niet-toepasselijke vragen (nvt) krijgen geen tekst; overgeslagen zichtbare vragen worden als "niet ingevuld" vermeld; "Weet ik niet" wordt een onderzoekspunt.',
};
