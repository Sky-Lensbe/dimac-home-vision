# Quickscan — vragenlijst 2.3.7 en rapport 2.4.1 (voorbereid, niet actief)

Stand 23 december 2026. Bron: verbeterpunten van de zaakvoerster (17 thema's).

## Wat staat waar

| Onderdeel | Bestand | Status |
| --- | --- | --- |
| Vragenlijst `qs-questions-2.3.7` | `supabase/functions/_shared/quickscan/v237/questions237.ts` | Geïsoleerd; alleen de testversie laadt ze |
| Generieke vraagresolver | `v237/resolver.ts` | Zelfde fixpoint-algoritme als de bevroren engine |
| Normalisatie naar het 2.3.6-model en overgang van open 2.3.6-sessies | `v237/normalize237.ts` | Zuiver, getest |
| Feiten met bron en controledatum (cv-onderhoud, Waterinfo) | `v237/legal237.ts` | Gecontroleerd op 23-12-2026 |
| Contextlaag van het rapport | `v237/context237.ts` | Alleen rapporttekst, nooit score |
| Rapport `qs-report-2.4.1` | `v237/report241.ts`, `pdf/render241.ts`, `src/frontend/quickscan-report241.ts` | Bouwt op de voorbereide 2.4.0 |
| Inactieve serveradapter | `v237/submit237.ts` | Niet geïmporteerd door een uitgerolde functie |
| Activeringspatch | `docs/quickscan-2.3.7-activering.patch` | Toepasbaar; getest op een kopie |
| Testversie | `/woningscan/quickscan/?versie=nieuw` | Lokaal in de browser, geen opslag, geen mail |

## Waarom de actieve server niet verandert

Lovable rolt een Edge Function uit zodra een bestand uit haar importketen wijzigt. De volledige keten van
`quickscan-submit` en `contact-submit` (40 bestanden, waaronder engine, catalog, legal, mail en report) staat met een
SHA-256 in `test/fixtures/quickscan-active-chain-hashes.json`. De test faalt bij elke wijziging of nieuwe import.
De productiescores blijven die van `qs-rules-2.3.4`; de normale route stuurt `qs-questions-2.3.6` en krijgt rapport 2.3.9.

## Hoe scores gelijk blijven

De nieuwe antwoorden worden geprojecteerd op de antwoorden van 2.3.6 (`toLegacy`). De bevroren engine en de voorbereide
2.4.0-compositie rekenen op die projectie. Wat 2.3.6 niet kan uitdrukken, krijgt geen score maar wel tekst in
"Aanvullende gegevens uit uw antwoorden". Elk antwoord is dus ofwel gewogen, ofwel beschreven, ofwel opgelijst.

Bewuste keuzes waar geen exact equivalent bestaat (alle zonder nieuwe score):

- Bouwperiode zonder exact jaar of verduidelijking: 1962–1978 → oud model "1945–1969"; 1979–2000 → "1991–2010, vóór 2001";
  2001–2020 → "1991–2010, vanaf 2001". Het rapport toont altijd de nieuwe periode of het exacte jaar.
- Gevel, ramen, vocht, tijdstip en comfortzones zijn meerkeuze; het oude model krijgt het zwaarste bestaande signaal,
  de volledige keuze staat in het rapport.
- "Ja, ook wanneer het niet regent" (M01) telt als bestaande actieve waterinsijpeling (veiligheidsprioriteit behouden).
- Barsten in de gevel en vochtplekken op de gevel tellen als plaatselijke verwering; scheuren worden bij Q30 beoordeeld.
- "Vervanging aangeraden" (verwarming) telt als "verouderd"; "ander ventilatiesysteem" als "geen duidelijk systeem".
- IBA, gesloten opvangput en lozing in gracht tellen als "niet aangesloten op de openbare riolering".
- Alle binnenafwerkingen samen tellen als één bestaand werk "interieur"; badkamer als "sanitair". Werken zonder
  equivalent (bv. tuin, zonnepanelen, uitbreiding) beïnvloeden de aanbeveling niet.
- Een keuringsverslag dat bestaat (conform of niet conform) telt op elke route mee met de bestaande waarden (0, 4 of 8),
  ook wanneer de bezoeker zelf geen elektrische problemen meldt (correctieronde 23-12-2026, zie verder). "Geen verslag"
  of "weet ik niet" op een route waar 2.3.6 de vraag niet stelde, blijft context en wordt geen ontbrekende informatie.
- Onderhoud van een installatie van 0–5 jaar en het EPC-jaar bij niet-kopers: gevraagd en getoond, niet gewogen.
- EPC-jaar (Q35): het jaartal zelf staat in de antwoorden en in het rapport. Het oude model krijgt alleen de bestaande
  schatting; de twee grensjaren vallen in "5 tot 10 jaar" en "ouder dan 10 jaar" wordt alleen gebruikt als dat zeker is.
  Toekomstige jaren worden geweigerd, ook voor het bouwjaar en het jaar van een bijgebouw.
- Renovatie: eerst "is de woning gerenoveerd?" (R00), daarna "wanneer grondig?" (R01). Alleen afzonderlijke werken of
  geen renovatie komt overeen met het oude "nooit grondig gerenoveerd"; de afzonderlijke werken (Q04) blijven bereikbaar.
- Afmetingen van een bijgebouw (lengte of diepte, breedte, in meter), de aard van een stedenbouwkundige twijfel en een
  weggenomen muur of geplaatste steunbalk zijn context: getoond, nooit gewogen en nooit een oordeel.
- "Ja, recent" en "gekende isolatie" (dak) tellen zoals het oude "recent of aantoonbaar degelijk"; het rapport schrijft
  ze als verklaring van de bezoeker, niet als bewezen kwaliteit.
- Pelletkachel en centrale pelletketel tellen beide als het oude "hout of pellets"; de onderhoudsregel voor vaste
  brandstof staat alleen bij de centrale ketel.
- "Ik verlucht alleen door ramen of deuren te openen" telt als het oude "geen duidelijk systeem".

## Correctieronde 23 december 2026 (acceptatierapport, 21 testgevallen)

Oorzaak van L1/L2, E1/E2 en A1: de bevroren compositie bepaalt opnieuw welke vragen van toepassing zijn, met de
voorwaarden van 2.3.6. Een antwoord dat 2.3.7 op een nieuwe route vroeg, viel daardoor weg vóór de beoordeling.

- `v237/visibility241.ts` houdt precies die antwoorden zichtbaar tijdens één synchrone compositie en herstelt de
  bevroren vragen daarna (ook bij een fout): Q40 wanneer er een verslag is, Q45, RI01, AS01 en AS02. `engine.ts` blijft
  ongewijzigd; gewichten, drempels en productregels zijn dezelfde (`qs-rules-2.3.4`).
- Gevolg: een actieve lekkage geeft op elke route SAFE-04, technieken 9 en het aandachtspunt sanitair; een niet-conform
  verslag telt met 4 (beperkte opmerkingen) of 8 (belangrijke inbreuken), nooit als acute blokkade.
- Bewust niet gewogen (vraagt een inhoudelijke beslissing): Q29 naast vochtplekken, Q44 bij een installatie van 0–5 jaar
  en VL02 buiten de oude voorwaarden. Schimmel naast vochtplekken staat wel in de tekst van het bouwdeel Vocht en in de
  prioriteit, zonder tweede aandachtspunt.
- Documentenkaarten (`v237/personal241.ts`): beschikbaar verslag met onbekend resultaat wordt nagelezen, niet opgevraagd;
  tegenstrijdige EPC- of asbestantwoorden worden "Nog te verifiëren"; bij het asbestattest staan beschikbaarheid, gemelde
  inhoud en "DIMAC heeft dit attest niet ingezien" naast elkaar.
- Hervatten: de inhaalstand wordt bewaard (`src/lib/quickscanSession.ts`), zodat herladen tijdens de extra afvoervragen
  de al beantwoorde vragen niet opnieuw toont.
- PDF: `render241.ts` zet `keepHeadings` aan in de 2.4.0-opmaak. Een titel, de adviestitel en de prijs staan alleen op een
  pagina wanneer het werkelijk gemeten eerste blok eronder past. Zonder die optie is de 2.4.0-uitvoer byte-identiek.
- Tests: `test/quickscan-241-corrections.test.js` met `test/fixtures/quickscan-241-cases.json`.

## Tekstcorrecties in rapport 2.4.1 (`v237/content241.ts`)

Alleen zichtbare zinnen, na de bevroren 2.4.0-compositie; scores, veiligheids-ID's, product, reden, prijs en links
blijven ongewijzigd. Rapporten 2.4.0 en ouder gebruiken dit bestand niet.

- Actieve lekkage aan sanitair of afvoer wordt overal zo genoemd (niet langer "terugkerende problemen").
- Water dat ook zonder regen binnenkomt behoudt de veiligheidsprioriteit, maar wordt niet beschreven als water dat nu
  binnenloopt; "er komt nu water binnen" blijft de actieve formulering.
- "Vakbekwaam elektricien" voor herstellingen; "erkend controleorganisme" voor de keuring.
- "De buitenmuren zijn geïsoleerd."

## "Andere documenten" in de betaalde aanvraag

Het optionele vak staat alleen in de aanvraag voor Woningscan en Woningscan Plus (`src/frontend/elements/request-form.ts`,
`src/lib/requestMessage.ts`). De tekst wordt met het label "Andere beschikbare documenten:" aan de bestaande toelichting
toegevoegd, binnen de bestaande limiet van 4000 tekens; te lang wordt geweigerd met een melding, nooit ingekort.
Geen upload, geen nieuw serverveld, geen nieuwe tabel, niets naar analytics.

## Tests

- `test/quickscan-237.test.js`: de oorspronkelijke tests van rapport 2.3.7, byte-identiek hersteld uit commit `62c9cfe`.
- `test/quickscan-questions-237.test.js`: vragenlijst 2.3.7, rapport 2.4.1, serveradapter, patch en aanvraagformulier.

## Activeren (pas na afzonderlijke goedkeuring) — nu is niets geactiveerd

Zet nooit een nieuwe vragenversie aan tegen de oude server: die weigert de nieuwe antwoorden en zou bezoekers aan het
einde van de vragenlijst laten vastlopen. De volgorde is daarom vast, en elke stap wordt eerst geverifieerd.

1. **Ondersteuning voor rapport 2.4.1, met nog de oude standaardvragen.** De website publiceren met de weergave en de
   PDF voor rapport 2.4.1 (staan al in de code), terwijl de normale route `qs-questions-2.3.6` blijft sturen. Op
   dimac.be nagaan dat de geladen code een 2.4.1-rapport online en als PDF toont en dat een gewone Quickscan
   ongewijzigd rapport 2.3.9 geeft.
2. **Compatibele server.** `patch -p1 < docs/quickscan-2.3.7-activering.patch`, de hashes in
   `test/fixtures/quickscan-active-chain-hashes.json` bijwerken, alle tests draaien, daarna `quickscan-submit`
   uitrollen. De gepatchte functie verwerkt 2.3.6-inzendingen ongewijzigd en aanvaardt daarnaast 2.3.7. Verifiëren met
   de nog steeds oude standaardvragen: inzending, rapport 2.3.9, opslag en mail zoals voorheen.
3. **Pas na die verificatie: nieuwe standaardvragen.** De normale route de bank 2.3.7 laten gebruiken en
   `qs-questions-2.3.7` laten meesturen; open 2.3.6-sessies gaan verder via `upgradeFrom236`. Publiceren en op dimac.be
   één volledige inzending controleren (rapport 2.4.1, PDF in de mail, dashboard).

Terugdraaien kan in omgekeerde volgorde: eerst de standaardvragen terug naar 2.3.6; de compatibele server mag blijven
staan omdat hij beide versies aanvaardt.

Niet in deze stap: publicatie, uitrol, databankwijzigingen, echte inzendingen of mail.

## Rapport 2.4.1: documentenkaart, conclusie en actieplan uit de echte antwoorden (23-12-2026)

Aanleiding: bij een eigenaar met een conform keuringsverslag en zonder elektrische klachten liet het oude antwoordmodel het verslag vallen, waardoor de documentenkaart "Nog te verifiëren" toonde terwijl het contextblok het verslag bevestigde. Geplande werken zonder oud equivalent (bv. asbestverwijdering, zonnepanelen, zolderinrichting) verdwenen uit de conclusie en het actieplan.

- `v237/personal241.ts` schrijft na de bevroren compositie drie onderdelen uit de werkelijke 2.3.7-antwoorden: de kaarten "Keuringsverslag elektrische installatie" en "EPC" (in `v23`, `v232` en `v233`), de zin over geplande werken in `v233.conclusion`, en de toekomstige fasen (`v232.phases` en `v240.plan.future`). Online en PDF lezen dezelfde snapshot.
- Keuringsverslag: beschikbaar en conform, niet conform met belangrijke inbreuken, met beperkte opmerkingen of met onbekende ernst, beschikbaar met onbekend resultaat, niet beschikbaar en onbekend zijn zeven verschillende kaarten, ook bij algemene interesse. Het rapport zegt nooit dat DIMAC een verslag heeft ingezien.
- EPC: een gekend label is geen gekend verslag; "Inhoud gekend" verdwijnt uit het nieuwe rapport.
- Geplande werken: tot vier werken worden bij naam genoemd, meer worden per thema gegroepeerd; de volgorde is onderzoek, buitenschil, technieken, binnenafwerking, buitenaanleg. Elke gekozen keuze staat één keer in het plan; "Geen plannen" en "Nog te bepalen" geven geen plan.
- `v237/content241.ts`: het gekozen ventilatiesysteem A, B, C, C+ of D wordt als dat systeem benoemd, zonder veronderstelling over filters; de titel wordt "Scheuren en verzakkingen"; een bestaand verslag wordt niet meer "opgevraagd" alsof het ontbreekt.
- De zin over het aantal gekozen werken is uit het contextblok geschrapt.
- Ongewijzigd: scores, categorie, veiligheid, product, reasoncode, prijs, drone, prioriteiten, advies, VME-blok en oudere rapportversies. Getest in `test/quickscan-questions-237.test.js` (vijf nieuwe tests, met de werkelijk getekende PDF-tekst en een controle op tekst buiten de pagina).
