/**
 * 2.4.0 central knowledge library: one place for answer-dependent report prose.
 * Each entry explains meaning, possible consequence and a useful next step in natural Flemish Dutch (u-vorm).
 * `concept` keys let the composer explain a shared mechanism (condensation, heat loss, …) only once per report.
 * Pure data; no scoring or routing input may ever be derived from this file.
 */
export interface Insight { text: string; point?: string; concept?: string; brief?: string }
type Lib = Record<string, Record<string, Insight>>;

/** Shared mechanisms, explained once at the first place they are relevant. */
export const CONCEPTS: Record<string, string> = {
  condens: 'Vocht in de binnenlucht slaat neer op de koudste oppervlakken, zoals glas, kaders, plafondhoeken en koudebruggen.',
  warmteverlies: 'Waar warmte ongecontroleerd weglekt, stijgt het energieverbruik en worden binnenoppervlakken kouder, wat het comfort vermindert.',
  luchtdicht: 'Luchtdichtheid en ventilatie horen samen: hoe beter een woning afgedicht wordt, hoe belangrijker een goed werkende, gecontroleerde ventilatie.',
  infiltratie: 'Water dat via dak, gevel of aansluitingen binnendringt, verspreidt zich vaak eerst onzichtbaar in de constructie, waardoor de plek van de vlek niet altijd de plek van de oorzaak is.',
};

export const LIB: Lib = {
  // ---------- Dak ----------
  Q14: {
    oud: { text: 'Het dak is ouder, zonder gekende problemen. Dakbedekkingen hebben een beperkte levensduur; ook zonder lekken kunnen dichtingen, bevestigingen en aansluitingen geleidelijk verouderen. Een periodieke visuele controle helpt om onderhoud tijdig te plannen.', point: 'Een ouder dak zonder gekende problemen vraagt vooral om tijdige opvolging van bedekking en aansluitingen.' },
    slijtage: { text: 'Zichtbare slijtage aan het dak wijst erop dat de bedekking of de afwerking haar beste jaren achter zich kan hebben. Zolang het water nog correct wordt afgevoerd, is dat vooral een onderhouds- en planningsvraag; slijtage maakt het dak wel kwetsbaarder voor lekken bij zware regen of wind.', point: 'Slijtage aan het dak kan op termijn tot lekken leiden en hoort bij de onderhoudsplanning.' },
    beschadigd: { text: 'Beschadigde dakonderdelen kunnen water doorlaten naar het dakbeschot, de isolatie of het plafond. Gevolgschade blijft vaak lang onzichtbaar, daarom is een gerichte controle van bedekking, aansluitingen en onderliggende lagen zinvol.', point: 'Beschadigde dakonderdelen kunnen water doorlaten naar onderliggende lagen.', concept: 'infiltratie' },
    lek: { text: 'Een actieve daklekkage brengt water in de constructie. Hoe langer dat duurt, hoe groter de kans op schade aan houtwerk, isolatie en afwerking. Een snelle, voorlopige waterdichte oplossing en daarna een gericht herstel van de oorzaak zijn hier de logische volgorde.', point: 'Een actieve daklekkage brengt water in de constructie en vraagt snelle opvolging.', concept: 'infiltratie' },
    los: { text: 'Losse dakonderdelen kunnen bij wind naar beneden vallen en vormen zo een risico voor personen. Laat de toestand dringend beveiligen door een vakman en ga niet zelf het dak op.', point: 'Losse dakonderdelen kunnen bij wind vallen; laat ze dringend beveiligen.' },
  },
  Q15: {
    bedekking: { text: 'Schade aan de dakbedekking zelf is de meest directe weg voor regenwater naar binnen.' },
    los: { text: 'Losse onderdelen in de dakbedekking verschuiven gemakkelijk verder bij wind.' },
    randen: { text: 'Dakranden en aansluitingen rond schouwen, dakramen en opstanden zijn klassieke zwakke plekken, omdat daar verschillende materialen en bewegingen samenkomen.' },
    meerdere: { text: 'Schade op verschillende plaatsen tegelijk wijst eerder op algemene veroudering dan op een plaatselijk incident.' },
  },
  Q16: {
    oud: { text: 'Oude, droge vochtsporen onder het dak kunnen afkomstig zijn van een vroeger, intussen hersteld lek. Het is nuttig om na te gaan of ze na regen onveranderd blijven.' },
    recent: { text: 'Recente vochtsporen na regen wijzen erop dat er vermoedelijk nog water binnenkomt. Hoe sneller de oorsprong gevonden wordt, hoe kleiner de kans op schade aan isolatie en houtwerk.', concept: 'infiltratie' },
    actief: { text: 'Actieve waterinsijpeling onder het dak betekent dat water nu de constructie bereikt. Bescherm wat eronder ligt en laat de instroomroute zo snel mogelijk opsporen.', concept: 'infiltratie' },
  },
  Q19: {
    verstopt: { text: 'Verstopte goten laten regenwater overlopen langs de gevel of de dakrand. Regelmatige reiniging voorkomt dat water op plaatsen terechtkomt waar het niet hoort.' },
    lekkend: { text: 'Lekkende goten brengen water geconcentreerd op dezelfde plek van gevel of dakrand, wat daar vochtschade kan veroorzaken.' },
    overstromend: { text: 'Een overstromende regenafvoer wijst op een te kleine capaciteit of een verstopping verder in de afvoer. Het water belast dan gevel, funderingszone of kelder.' },
  },
  DI01: {
    beperkt: { text: 'Een beperkte of oudere dakisolatie houdt minder warmte binnen dan hedendaagse oplossingen. Via het dak gaat in veel woningen een groot deel van de warmte verloren, waardoor dakisolatie vaak een van de eerste verbeteringen is om te bekijken.', concept: 'warmteverlies' },
    gedeeltelijk: { text: 'Een gedeeltelijk geïsoleerd dak laat zones met een groot warmteverlies achter. Op de overgangen ontstaan koudere plekken, waar ook condensatie kan optreden. De opbouw van het bestaande dak bepaalt hoe de isolatie het best wordt aangevuld.', concept: 'warmteverlies' },
    niet: { text: 'Een niet-geïsoleerd dak is in de meeste woningen een van de grootste bronnen van warmteverlies en zomerse oververhitting. Dakisolatie behoort daardoor vaak tot de meest rendabele energetische ingrepen, zeker als ze gecombineerd wordt met eventuele dakwerken.', concept: 'warmteverlies' },
  },
  // ---------- Gevel en schrijnwerk ----------
  Q18: {
    verwering: { text: 'Plaatselijke verwering van de gevel is meestal een onderhoudspunt. Het loont om op te volgen of ze zich uitbreidt, omdat een aangetaste buitenlaag op termijn meer water kan opnemen.' },
    voegen: { text: 'Beschadigde voegen of gevelafwerking laten regenwater gemakkelijker in het metselwerk dringen. Dat kan vochtplekken binnen en vorstschade aan stenen geven; tijdig voegwerk beperkt die risico\'s.', concept: 'infiltratie' },
    infiltratie: { text: 'Waterinfiltratie via de gevel of de aansluitingen betekent dat de buitenschil haar beschermende functie plaatselijk niet meer vervult. Aansluitingen rond ramen, dorpels en dakranden zijn daarbij vaak de zwakke plek.', concept: 'infiltratie' },
  },
  MI01: {
    gedeeltelijk: { text: 'Gedeeltelijk geïsoleerde buitenmuren geven een ongelijk binnenklimaat: de niet-geïsoleerde zones blijven kouder en zijn gevoeliger voor condensatie. Welke aanvulling technisch past, hangt af van de muuropbouw.', concept: 'warmteverlies' },
    spouw: { text: 'Bij een spouwmuur bepaalt de toestand van de spouw of na-isolatie mogelijk is. Of er al isolatie in zit, is met een eenvoudige inspectie na te gaan.' },
    massief: { text: 'Een massieve muur kan alleen langs binnen of buiten geïsoleerd worden. Beide keuzes hebben gevolgen voor vochtgedrag, uitzicht en ruimte, en vragen een doordachte aanpak.' },
    niet: { text: 'Niet-geïsoleerde buitenmuren laten veel warmte door en houden de binnenzijde van de muur koel. Dat beïnvloedt het comfort en verhoogt de kans op condensatie in hoeken en achter meubels. De muuropbouw bepaalt welke isolatiemethode zinvol is.', concept: 'warmteverlies' },
  },
  G01: {
    enkel: { text: 'Enkel glas isoleert nauwelijks. Het voelt koud aan, veroorzaakt koudeval bij de ramen en is vaak de eerste plek waar condensatie zichtbaar wordt. Of de kaders behouden kunnen blijven, hangt af van hun technische staat.', concept: 'condens' },
    dubbel: { text: 'Ouder dubbel glas isoleert merkbaar minder dan hedendaagse hoogrendementsbeglazing. Het hoeft niet meteen vervangen te worden, maar is wel een aandachtspunt wanneer u later werken aan de ramen of aan de isolatie overweegt.' },
    'dubbel-recent': { text: 'Recent dubbel glas geeft al een redelijke isolatiewaarde. De aansluiting tussen kader en muur blijft wel bepalend voor tocht en koudebruggen.' },
    gemengd: { text: 'Verschillende soorten beglazing betekenen dat het comfort en het warmteverlies per ruimte verschillen. Het is nuttig om in kaart te brengen welke ramen het zwakst presteren.' },
  },
  Q20: {
    verouderd: { text: 'Verouderde ramen sluiten vaak minder goed af en hebben zwakkere dichtingen. Dat geeft warmteverlies en tocht, en op termijn ook een grotere kans op vocht langs de aansluitingen.', concept: 'warmteverlies' },
    tocht: { text: 'Tocht of sluitproblemen aan het schrijnwerk wijzen meestal op versleten dichtingen, een verkeerde afstelling of onvolledige aansluitingen tussen kader en muur. Dat zorgt voor warmteverlies en koudere zones in de buurt van de ramen. Vaak volstaat bijregelen of het vervangen van dichtingen; soms ligt de oorzaak in de aansluiting zelf.', point: 'Tocht langs het schrijnwerk geeft warmteverlies en koudere zones bij de ramen.', concept: 'warmteverlies' },
    beschadigd: { text: 'Beschadigd schrijnwerk kan water en lucht doorlaten. Afhankelijk van de schade is herstel nog mogelijk of is vervanging logischer; dat hangt af van materiaal, leeftijd en de toestand van de aansluitingen.' },
  },
  Q22: {
    beperkt: { text: 'Beperkte tocht langs gesloten ramen of deuren lijkt klein, maar koude luchtstromen verlagen het comfort en verhogen het energieverbruik.', brief: 'Ook de beperkte tocht die u voelt, past in dat beeld.' },
    duidelijk: { text: 'Duidelijke tocht langs gesloten ramen of deuren betekent dat er een aanzienlijke ongecontroleerde luchtstroom is, met merkbaar warmteverlies en koude zones.', concept: 'warmteverlies' },
  },
  Q21: { ja: { text: 'Condens tussen de glasplaten wijst erop dat de randafdichting van het dubbel glas niet meer luchtdicht is. Het glas isoleert dan minder; enkel het glaspakket vervangen volstaat meestal, het kader kan vaak blijven.' } },
  // ---------- Vocht ----------
  Q23: {
    soms: { text: 'Vochtplekken die soms na regen rond ramen of gevel verschijnen, wijzen op een mogelijke infiltratie via aansluitingen, dorpels of voegen. Het verband met regen is een belangrijke aanwijzing voor het onderzoek.', concept: 'infiltratie' },
    herhaaldelijk: { text: 'Herhaaldelijk vochtplekken na regen rond ramen of gevel maken een infiltratie via de buitenschil waarschijnlijker. Een gerichte controle van aansluitingen, dorpels en voegen kan de route bevestigen.', concept: 'infiltratie' },
  },
  AB02: {
    beperkt: { text: 'Beperkte vochtsporen of losse voegen in de badkamer zijn vaak een kwestie van kitvoegen en afwerking. Tijdig herstel voorkomt dat water achter tegels of in de vloer terechtkomt.' },
    duidelijk: { text: 'Duidelijke vochtschade of lekkage in de badkamer kan wijzen op een gebrekkige waterdichting onder de tegels of op een lekkende leiding. Gevolgschade kan zich uitbreiden naar onderliggende ruimtes, en bij een appartement ook naar de buren.' },
  },
  // ---------- Constructie ----------
  Q30: {
    haar: { text: 'Kleine scheurtjes ontstaan vaak door krimp, temperatuurwerking of beperkte zetting en blijven dan beperkt tot de afwerking. Of dat hier zo is, kan online niet beoordeeld worden: richting, breedte, plaats en evolutie bepalen de betekenis. Noteer de breedte en neem gedateerde foto\'s, zodat u kunt nagaan of ze toenemen.', point: 'Kleine scheuren zijn vaak afwerkingsgerelateerd, maar hun evolutie bepaalt de betekenis.' },
    groot: { text: 'Grote of toenemende scheuren kunnen wijzen op bewegingen in de constructie, bijvoorbeeld door zetting, belasting of waterproblemen in de ondergrond. Ze verdienen een beoordeling door een deskundige; een stabiliteitsstudie kan nodig zijn.' },
    verzakking: { text: 'Een zichtbare verzakking of vervorming wijst op een beweging van de draagstructuur of de fundering. Dat vraagt een deskundige beoordeling, eventueel aangevuld met een stabiliteitsstudie, voordat er herstel- of renovatiewerken gepland worden.' },
  },
  Q31: { groter: { text: 'Dat de scheuren duidelijk groter worden, maakt een actieve beweging waarschijnlijker. Leg de evolutie vast met foto\'s en metingen en laat dit prioritair beoordelen.' } },
  Q32: {
    licht: { text: 'Licht vervormde vloeren kunnen samenhangen met doorbuiging van balken, zetting of een oneffen dekvloer. De betekenis hangt af van het vloertype en de evolutie.' },
    duidelijk: { text: 'Duidelijk verzakte of vervormde vloeren kunnen wijzen op een probleem in de draagstructuur of de fundering en verdienen een deskundige beoordeling.' },
  },
  Q33: { ja: { text: 'Klemmende ramen of deuren zonder duidelijke oorzaak kunnen een gevolg zijn van vervormingen in de constructie, maar ook van vocht of een verkeerde afstelling. In combinatie met scheuren is dat een signaal om samen te bekijken.' } },
  // ---------- Energie ----------
  Q34: {
    aplus: { text: 'Een EPC-label A+ of A wijst op een zeer goede energieprestatie. Het label beschrijft het energiegebruik op basis van de opbouw en installaties, niet de bouwtechnische toestand of het onderhoud.' },
    b: { text: 'Een EPC-label B wijst op een goede energieprestatie. Het label zegt iets over isolatie en installaties, maar niets over de bouwtechnische toestand, vochtproblemen of onderhoud.' },
    c: { text: 'Met een EPC-label C is de energieprestatie gemiddeld voor recentere gebouwen: er zijn doorgaans gerichte verbeterpunten, zonder dat een ingrijpende energetische renovatie automatisch nodig is. Het volledige EPC-verslag toont welke maatregelen het meeste opleveren.' },
    d: { text: 'Een EPC-label D wijst op duidelijke energetische verbeterpunten, vaak in isolatie, beglazing of verwarming. Het EPC-verslag geeft aan welke maatregelen het meeste effect hebben.' },
    e: { text: 'Een EPC-label E wijst op een zwakke energieprestatie. Het EPC-verslag vormt een goed vertrekpunt om de nodige werken te plannen; de toelichting over regelgeving verderop geeft aan welke verplichtingen kunnen gelden.' },
    f: { text: 'Een EPC-label F wijst op een zeer zwakke energieprestatie. Isolatie, beglazing en verwarming worden dan best in samenhang bekeken.' },
  },
  Q37: {
    kamers: { text: 'Ruimtes die moeilijk warm te krijgen zijn, wijzen op een plaatselijk groter warmteverlies, een te kleine warmteafgifte of een ongelijke verdeling van de warmte.' },
    sterk: { text: 'Sterke koude of oververhitting wijst op een duidelijk tekort in isolatie, luchtdichtheid, zonwering of warmteafgifte. Het loont om eerst de oorzaak te bepalen voordat u in de verwarming investeert.' },
  },
  VL02: {
    gedeeltelijk: { text: 'Een gedeeltelijk geïsoleerde vloer laat koude zones achter, vooral boven onverwarmde kelders of kruipruimtes.' },
    nee: { text: 'Een niet-geïsoleerde vloer op het gelijkvloers geeft koude voeten en warmteverlies naar de grond of kelder. Bij vloerwerken is dat het logische moment om isolatie mee te nemen.' },
  },
};

/** Ventilation: system × functioning, grammatically composed. */
export function ventilationInsight(v?: string, q?: string, moisture = false): Insight | null {
  if (!v || v === 'onbekend') return null;
  const tie = moisture ? ' Omdat er ook vochtsignalen zijn, is dat extra relevant, zonder dat de ventilatie daarmee als oorzaak vaststaat.' : '';
  if (v === 'geen') {
    if (q === 'normaal') return { text: 'Er is geen duidelijk ventilatiesysteem, maar u ervaart geen problemen. Zonder voorzieningen hangt de luchtverversing af van het openen van ramen en van luchtlekken; bij latere isolatie- of raamwerken wordt ventilatie belangrijker.', concept: 'luchtdicht' };
    return { text: `Er is geen duidelijk ventilatiesysteem${q === 'defect' || q === 'beperkt' ? ' en de luchtverversing lijkt onvoldoende' : ''}. Goede ventilatie voert vocht, geurtjes en verontreinigde lucht af en is nodig voor een gezond binnenklimaat.${tie} Het is zinvol om na te gaan welke ventilatievoorzieningen technisch mogelijk zijn.`, point: 'Zonder duidelijk ventilatiesysteem wordt vocht minder goed afgevoerd.', concept: 'luchtdicht' };
  }
  const sys = v === 'mechanisch' ? 'mechanische ventilatie' : 'natuurlijke ventilatie';
  if (q === 'normaal') return { text: `De ${sys} werkt volgens u zonder problemen. Regelmatig onderhoud, zoals het reinigen van ventielen${v === 'mechanisch' ? ' en filters' : ''}, houdt dat zo.` };
  if (q === 'beperkt') return { text: `Een goed functionerend ventilatiesysteem helpt om overtollig vocht af te voeren en draagt bij aan een gezond binnenklimaat. Omdat de werking van uw ${sys} beperkt of onduidelijk lijkt, is het zinvol om ${v === 'mechanisch' ? 'het luchtdebiet, de afzuigpunten, de filters en de onderhoudstoestand' : 'de toevoeropeningen, de afvoerkanalen en de luchtdoorgangen tussen de ruimtes'} te controleren.${tie}`, point: `De ${sys} lijkt beperkt te werken; dat beïnvloedt de afvoer van vocht.`, concept: 'luchtdicht' };
  if (q === 'defect') return { text: `De ${sys} is volgens u defect of duidelijk onvoldoende. Dan wordt vocht uit douche, keuken en ademhaling onvoldoende afgevoerd, wat de kans op condensatie en schimmel verhoogt en de binnenluchtkwaliteit vermindert. Herstel of bijregeling is hier de eerste stap.${tie}`, point: `De ${sys} werkt onvoldoende; vocht wordt slecht afgevoerd.`, concept: 'luchtdicht' };
  if (q === 'onbekend') return null;
  return null;
}

/** Unknown answers translated into concrete research points (question → point). */
export const RESEARCH: Record<string, string> = {
  Q14: 'de toestand van het dak; een visuele controle van bedekking, goten en aansluitingen geeft een eerste beeld',
  DI01: 'de opbouw van de dakisolatie; materiaal, dikte en uitvoering bepalen of bijkomende isolatie zinvol is',
  MI01: 'de opbouw en isolatie van de buitenmuren, die bepalen welke isolatiemethode mogelijk is',
  G01: 'het type beglazing, dat veel zegt over comfort en warmteverlies aan de ramen',
  Q18: 'de toestand van de gevel en de voegen',
  Q20: 'de toestand en afstelling van de ramen',
  Q26: 'hoe vaak de vochtplekken optreden; de frequentie helpt om een eenmalig incident van een structureel probleem te onderscheiden',
  Q27: 'wanneer het vocht vooral optreedt; een verband met regen, koude of douchen geeft een belangrijke aanwijzing over de oorsprong van het vocht',
  M01: 'of er daadwerkelijk water binnenkomt; binnenkomend water onderscheidt een infiltratie van condensatie of een lekkende leiding',
  Q29: 'of er zichtbare schimmel aanwezig is',
  Q30: 'eventuele scheuren of vervormingen',
  Q35: 'de ouderdom van het EPC; een ouder EPC geeft de huidige toestand mogelijk niet meer correct weer',
  Q44: 'de onderhoudshistoriek van de verwarming; recente onderhoudsattesten tonen of de installatie regelmatig nagekeken werd',
  H02: 'de ouderdom van de verwarmingsinstallatie, die richting geeft aan de verwachte resterende levensduur',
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
  AS01: 'de aanwezigheid van mogelijk asbesthoudende materialen, die belangrijk is vóór werken',
};
export const RESEARCH_DOMAIN: Record<string, 'B' | 'V' | 'E' | 'T' | 'S' | 'H'> = {
  Q14: 'B', Q18: 'B', Q20: 'B', DI01: 'E', MI01: 'E', G01: 'E', Q35: 'E', Q26: 'V', Q27: 'V', M01: 'V', Q29: 'V', Q30: 'S',
  Q44: 'T', H02: 'T', Q42: 'T', Q41: 'T', Q40: 'T', V01: 'T', Q39: 'T', SL01: 'T', Q45: 'T', R01: 'H', Q04: 'H', Q04A: 'H', AS01: 'H',
};

/** Central closing section; dynamic per context. Meaning of all removed in-text disclaimers is preserved here. */
export function aboutReport(o: { apartment: boolean; product: string | null; legal: boolean }): string {
  const parts = [
    'De DIMAC Quickscan biedt een eerste, richtinggevende analyse van uw woning op basis van de door u verstrekte informatie. De analyse is bedoeld om u inzicht te geven in mogelijke aandachtspunten, bouwtechnische verbanden en relevante vervolgstappen.',
    'Er heeft geen technische inspectie ter plaatse plaatsgevonden. De bevindingen vormen geen officiële keuring, technische diagnose, attest of garantie. Niet-gemelde of verborgen gebreken kunnen niet worden uitgesloten. De renovatiebarometer is een richtinggevende indicator en geen gevalideerde technische meting.',
  ];
  if (o.apartment) parts.push('Bij appartementen worden privatieve en gemeenschappelijke aandachtspunten afzonderlijk behandeld. De basisakte en relevante documenten bepalen de afbakening en verantwoordelijkheden binnen de mede-eigendom; de Quickscan bepaalt niet wie verantwoordelijk is.');
  parts.push(`Ontbrekende of onbekende informatie betekent niet noodzakelijk dat documenten of voorzieningen ontbreken.${o.legal ? ' Regelgeving, renovatieverplichtingen, premievoorwaarden en financiële mogelijkheden dienen steeds bij de bevoegde instanties geverifieerd te worden; dit rapport is geen individueel juridisch advies en bevestigt geen premiegeschiktheid.' : ''} Vermelde bedragen, prijzen en voorwaarden zijn onderhevig aan de toepasselijke voorwaarden en kunnen wijzigen.`);
  parts.push('Een deskundige beoordeling ter plaatse kan bijkomend inzicht bieden in de technische toestand en de mogelijke noodzaak van onderhoud, herstellingen of renovatiewerken.');
  if (o.product) parts.push('Een Woningscan ter plaatse omvat een visuele, niet-destructieve beoordeling binnen de omschreven dienstverlening en vervangt geen wettelijke keuring, destructief onderzoek of stabiliteitsstudie.');
  return parts.join(' ');
}

/** Generic in-text disclaimers that move to the closing section (exact sentences only). */
export const CENTRALIZED_SENTENCES = [
  'Onbekende informatie betekent niet dat een onderdeel defect is.',
  'Niet alle onderdelen zijn daarmee onderzocht.',
  'Een ingevulde vraag betekent niet dat het onderdeel onderzocht is.',
  'Dit is een indicatie en geen technische diagnose.',
  'Dit is geen keuring.',
  'Een EPC is geen bouwkundige keuring.',
  'Niet gekend of niet geselecteerd betekent niet automatisch onbestaand.',
];
