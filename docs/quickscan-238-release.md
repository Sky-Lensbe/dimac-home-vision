# DIMAC Quickscan — Correctierelease 2.3.8: implementatierapport

## A. Versies
- Uitgangscommit en herstelpunt: `7530ac0` (docs/quickscan-238-restore-point.md)
- Vragenversie: `qs-questions-2.3.6` · Regelversie: `qs-rules-2.3.4` (ongewijzigd) · Rapportversie: `qs-report-2.3.8`
- Effectieve frontendversie: nog 2.3.7 tot publicatie via de bestaande GitHub-main-workflow. Effectieve backendversie: ongewijzigd (2.3.7); niet uitgerold.

## B. Vraagvolgorde
Oud (relevante verschuivingen): K01/B01/ST01/FL01/FL02 stonden na de renovatiehistoriek; RI01 in stap 2; AK01/AB01/AB02 in stap 4 (na de plannen); V01 alleen bij vocht, eerdere of geplande isolatie-/raamwerken.
Nieuw: 1) Q01–O02, K01, B01, ST01, FL01–FL02 · 2) R01, Q04–Q12 · 3) dak/zolder/gevel/isolatie/ramen/vloer · 4) vocht en stabiliteit, asbest · 5) EPC en comfort · 6) verwarming, elektriciteit, **V01 (altijd)**, Q39, SL01, RI01, Q45, AK01, AB01, AB02 · 7) VME · 8) plannen Q46/Q46A, VL03, Q47, Q48, Q49 · 9) Q50 drone.
- Ventilatievoorwaarde vóór: `vocht || renovatie isolatie/ramen || geplande isolatie`. Na: altijd. Q39 ongewijzigd (bij natuurlijk/mechanisch/geen; niet bij onbekend).
- V01 voor appartement: "Hoe wordt het appartement geventileerd?" met hulptekst over collectieve systemen (zelfde opties).
- Vraag-ID's, antwoordopties, groepsvolgordes en budgetten ongewijzigd. Stappen lopen strikt oplopend.
- Resterend: SL01, RI01, AK01 en AB01 kunnen nog via geplande werken (Q46) geactiveerd worden; die voorwaarden zijn niet verwijderd (alleen ventilatie mocht). Ze verschijnen dan na Q46 via de bestaande inhaalstap.
- Bestaande sessies: V01 wordt na hervatten gevraagd via de bestaande inhaallogica. Server: `isSubmittable` aanvaardt een inzending waarin uitsluitend V01 ontbreekt (oude vragenlijst in een open tabblad); niets wordt ingevuld.

## C. Redactionele wijzigingen
Volledige gewijzigde-tekstinventaris per testcase: `tekstwijzigingen.csv` en `tekstvergelijking-TC01-TC05.md`.
Bronlocatie van alle nieuwe teksten: `supabase/functions/_shared/quickscan/content238.ts`
- Grammaticale antwoordfragmenten: `FRAG` (per vraag-ID en antwoord-ID; o.a. Q14, Q15, Q16, Q18, Q19, Q20, Q21, Q22, DI01, MI01, G01, VL02, Q23, M01, Q28, AB02, Q30–Q33, Q34, Q37, SL01, Q45).
- Dynamische templates: `reported()` (één signaal: "U vermeldt X."; meerdere: "U vermeldt het volgende over {onderwerp}: …"), `moisture238()`, `heatingItem()`, `electricItem()`, `sanitaryItem()`, `ventilationItem()`, `composeItems()` ("U vermeldt …" eenmaal, daarna "Voor de verwarming vermeldt u …").
- Vaste teksten: kortere aandachtspunten (`shortFor`), actietitels (`ACTION_TITLE`), conclusieonderwerpen, productmotivaties met onderwerpen (PLUS-COMPLEX-TECH, PLUS-BUYER-RENOVATION, WS-TECH-OWNER), syndicusactie verwijst naar het VME-onderdeel, nieuwe actie ACT-VERSTOPPING, documentstatus "Belangrijke inbreuken gemeld"/"Beperkte opmerkingen gemeld", exacte isolatiepunten in het energieblok.
- Niet gewijzigd: veiligheidsinstructies (SAFE-01/02 en acute zinnen letterlijk behouden), juridische teksten, premie-intro van 2.3.6, renovatiefasen, verbandteksten (al exact; alleen PDF-kader hersteld), drone-motivatie, afbakening/disclaimers, historische modules.
- Nog niet geoptimaliseerd (bewust): legacy-rapportvelden die de 2.3.x-weergave niet toont (POINTS-teksten, summary), verbandteksten die al correct waren, en de documenttekst "Het verslag bevat de isolatiegegevens…".

## D/E. Inhoud en scores
Zie `tekstvergelijking-TC01-TC05.md` en `scorevergelijking.csv`. Bij identieke invoer zijn score, domeinscores, informatiedekking, categorie, safety-ID's, product-ID, reasoncode, drone, alternatief en prijs identiek (TC01–TC05: 41/8/51/80/22). Aanvullende variant TC02 + V01 natuurlijk + Q39 beperkt: T 1→3, score 8→12, categorie Beperkt en NONE-VME behouden — volledig verklaard door het nieuwe ventilatie-antwoord (Q39 beperkt = 3). Originele TC02 blijft afzonderlijke referentie.

## F/G. Visueel en PDF
Oorzaak diagramoverflow (PDF): in render237 werd het kader getekend met hoogte titel + pictogrammen + bijschriften, terwijl de verklarende tekst daarná onder het kader werd geschreven. render238 rekent de volledige tekst mee, met ±6 mm binnenmarge; zeer lange kaarten vloeien gecontroleerd door. Online: tekst stond al in normale flow; 2.3.8 voegt `padding-bottom: 24px`, `height:auto`, `overflow:visible` toe.
Pagina's (oud → nieuw): TC01 7→7, TC02 8→8, TC03 9→9, TC04 8→8, TC05 6→6, SAFE-02 8→8, SAFE beide 8→9 (langere technische analyse naast de volledige veiligheidstekst). Coverlabel "Gemeente of postcode". PDF's in `pdf/`, voor/na-beelden in `screenshots/`.
Beperking: de paginaverdeling is niet ingrijpend gecomprimeerd; TC03 pagina 3 behoudt witruimte omdat het verbandenblok samen met zijn eerste kaart naar de volgende pagina gaat.

## H. Tests
- Node-regressies: 215 tests, 214 geslaagd, 0 mislukt, 1 bestaande opt-in overgeslagen. Nieuw: `test/quickscan-238.test.js` (besliscontract voor alle 15 fixtures, TC02-ventilatievariant, isolatie, inbreuken, verstopping, condens, VME-conclusie, kort/acuut, PDF-linkcontrole SAFE) en ventilatie/navigatie in `test/quickscan-navigation.test.js`.
- Aangepaste tests: vragenversie 2.3.6 voor verse composities; historische snapshotvergelijkingen negeren alleen de versiestempel; releasegate-test; bronhash van engine.ts bijgewerkt (bewust gewijzigd), render237/presentation237/quickscan-report237 toegevoegd als bevroren.
- Browser: diagramgeometrie 2.3.8 in Chromium, Firefox, WebKit op 320/390/768/1280 px: 132 verbandkaarten, minimale binnenruimte onder de laatste regel 29 px, geen horizontale overflow, geen `overflow:hidden`. Bestaande presentatiesuite: zie resultaat onderaan.
- Build: OK. Typecheck: via automatische buildcontrole.
- Alles hierboven is lokaal/synthetisch; geen echte inzending, mail of dashboard-login.

## I. Productie-uitrol
Nog niet uitgevoerd in deze stap: de frontend wordt via de bestaande GitHub-main-workflow gepubliceerd na deze commit. De serverfunctie blijft bewust op 2.3.7 (`composeReport237`) tot de live 2.3.8-bestanden op dimac.be geverifieerd zijn; daarna omschakelen naar `composeReport` en uitrollen. Tijdens de overgang aanvaardt de huidige server de nieuwe frontendinzendingen (V01-antwoorden worden daar genegeerd wanneer ze onder de oude regels niet van toepassing zijn).

## J. Status per bevinding
F01 afgerond · F02 afgerond · F03 afgerond (resterende plan-afhankelijke activering SL01/RI01/AK01/AB01 gemeld) · F04 afgerond (PDF-oorzaak hersteld; online geometrisch bevestigd) · F05 afgerond · F06 grotendeels afgerond (zie C, niet-geoptimaliseerde teksten) · F07 afgerond · F08 afgerond (analyse = toestand, acties = handeling) · F09 afgerond · F10 afgerond · F11 afgerond · F12 afgerond · F13 afgerond · F14 afgerond · F15 beperkt (geen paginabesparing in de referentiecases) · F16 afgerond · F17 behouden (printcode ongewijzigd; unit-tests geslaagd; live te verifiëren).
Resterende verificatie: live frontend, serveruitrol, native afdrukdialoog, manuele acceptatie door David.
- Bestaande presentatiesuite met 2.3.8-snapshots en historische versies: 96 rapportweergaven, 15 pictogramcontracten, gemockte inzending en lange bijschriften geslaagd.

---
# Laatste correcties en overgang (8 december 2026)

## Vaststelling bij start
De platformpush had de 2.3.8-code (vragen 2.3.6 + renderer 2.3.8) al op dimac.be gezet (`presentation238-DnWeewwR.js`, `quickscan-Bg57LkyF.js`) terwijl `quickscan-submit` nog de oude engine draaide; die zou V01 negeren wanneer de oude voorwaarde niet gold. Databankcontrole (read-only): sinds 09:00 UTC geen enkele Quickscan-inzending, dus geen verloren invoer.

## Overgangsvolgorde
1. 10:5x UTC — `quickscan-submit` uitgerold met de nieuwe engine, `isSubmittable`, rapportcompositie 2.3.7 (release gate) en `responses.ts`: elke genormaliseerde antwoordwaarde wordt opgeslagen, V01 inbegrepen; vragenversie per inzending 2.3.5 (zichtbare V01 ontbreekt) of 2.3.6.
2. Na de volgende publicatie: verifiëren dat de live bundle de gecorrigeerde 2.3.8-renderer bevat.
3. Pas daarna: gate naar `composeReport` (2.3.8) en opnieuw uitrollen.

Compatibiliteitsmatrix (bewezen in `test/quickscan-transition.test.js`): oude sessie 2.3.5 zonder V01 → inzendbaar, geen fictief antwoord, score ongewijzigd; nieuwe sessie 2.3.6 → V01/Q39 in score en opgeslagen rijen, zowel met 2.3.7- als 2.3.8-compositie; onvolledige sessies blijven geweigerd. De live frontend rendert 2.3.7- en 2.3.8-snapshots.

## Vraagafhankelijkheden SL01, RI01, AK01, AB01
Alle vier vragen betreffen de huidige toestand (ouderdom leidingen, afvoer van afvalwater, ouderdom keuken, ouderdom badkamer). Ze blijven ook door geplande werken (Q46/Q46A) activeerbaar omdat ze dan voor de planning relevant zijn bij nieuwere woningen. Ongewijzigd gelaten: SL01 en RI01 bepalen de zichtbaarheid van Q45 (scorend), AB01 die van AB02 (scorend); wijzigen zou scores verschuiven.

## Redactionele correcties (alleen `content238.ts` en de 2.3.8-renderers)
Geplande werken als "renovatiewerken aan het dak, de isolatie, …"; exact EPC-label in conclusie, titel en motivatie; EPC A/B als één zin; geen schimmeltautologie; "Beslissing hangt af van:" niet vóór een volledige zin; categorietekst "Uw antwoorden wijzen op meerdere of duidelijke renovatiesignalen."; ontbrekende technische gegevens in één zin; TC03-verwarmingsactie met vervangingsbehoefte, onderhoud volgens installatietype/vermogen/voorschriften en documenten; "vakbekwaam" in plaats van "erkend" buiten de officiële veiligheidstekst; acute eerste vervolgactie: "Gewone controle of onderhoud is geen oplossing voor het acute gevaar."; VME met privatief ventilatiesignaal benoemt het signaal en de afbakening (NONE-VME blijft).

## Verificatie
225 tests, 224 geslaagd, 1 bestaande opt-in overgeslagen; typecheck OK. Browser: 96 rapportweergaven, 132 verbandkaarten (min. 29 px), drie browsers. PDF's 7/8/9/8/6, SAFE-02 8, beide 9, TC02-ventilatie 9; acute PDF's zonder DIMAC-links.

---
# Laatste verificatie en vrijgave 2.3.8 (8 december 2026)

## Besliscontract "NEE" — oorzaak
De tekstvergelijking vergeleek het volledige `contract()`-object, waarin het categorie-object inclusief tekst zit. Bij TC01 en TC03 (categorie `verhoogd`) verschilt uitsluitend `category.text`: "U meldt meerdere of duidelijke signalen. …" → "Uw antwoorden wijzen op meerdere of duidelijke renovatiesignalen. …". Score, domeinscores, informatiedekking, categorie-id/-label, safety, product, reasoncode, drone, prijzen en alternatief zijn identiek. De rapportage meldt nu functionele velden en redactionele categorietekst apart; een nieuwe test vergelijkt het volledige 2.3.6-contract en staat alleen deze exacte tekstvervanging toe. Objectdiff: `besliscontract-objectdiff.md`.

## PDF: verweesde sectietitel
Oorzaak: `startSection` reserveerde een geschatte kaarthoogte (andere breedte, zonder alinea-opsplitsing, begrensd op 65 mm), terwijl `flowCard` tot 68 mm vraagt. render238 meet nu met `cardNeed()` exact wat de eerste domeinkaart vereist (`keepExact`). Gecontroleerd voor alle 12 2.3.8-fixtures + TC02-ventilatie: geen sectietitel meer onderaan een pagina zonder inhoud. Historische renderers ongewijzigd. Paginatelling ongewijzigd (TC03 blijft 9).

## Sessieclassificatie
`classifySubmission`: een volledige sessie is altijd geldig; een ontbrekende V01 wordt alleen aanvaard als de client geen vragenversie meestuurt én de sessie vóór 2026-12-08T10:20:56Z (commit van de eerste 2.3.6-frontend) gestart is. Nieuwe sessies zonder V01 en andere onvolledige sessies worden geweigerd. De frontend stuurt voortaan `questionVersion` mee (live na de volgende publicatie; tot dan geldt de tijdsregel).

## Risicovenster (read-only)
Laatste Quickscan-lead: 2026-12-06 10:08 UTC; vandaag 0 leads en 0 events. Rate-limitregistraties vandaag: 08:00 (1) en 09:00 (3), beide vóór de 2.3.6-frontend; geen registratie erna. Er ging geen klantinvoer verloren.

## Vrijgave
Live frontend: `quickscan-ChYBn15-.js`, `quickscanPdf-Cpyyox5P.js`, `presentation238-DnWeewwR.js` (11:03:31 UTC) met 2.3.8-weergave, -PDF en printfunctie. Live proeven: 96 rapportweergaven, 102 PDF-acties (open = download, één actie per klik, fallbacks, historisch en acuut). Daarna `quickscan-submit` uitgerold met `composeReport` (qs-report-2.3.8); GET 405, lege POST 400, onvolledige nieuwe sessie 400.
