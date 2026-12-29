# Roadmap

## DIMAC V14.1 — volledige omzetting in de draft — 29 december 2026
- [x] Alle openbare pagina's in V14.1 op eigen adressen (61 pagina's), beelden en lettertypen los, oude adressen geldig
- [x] Interactieve Quickscan V14.1 op de echte vragenbank (2.3.6 live-compatibel; 2.3.7/2.4.1 voorbereid en als testversie)
- [x] Formulieren op de bestaande aanvraagverwerking met werkelijke status; testverkeer buiten dimac.be afgeschermd
- [x] Tests, typecheck, build, budgetten; Chromium desktop en mobiel met nagebootste server
- [ ] Server: kort formulier (familienaam facultatief), rapport 2.4.1 en mail/PDF in de stijl — afzonderlijke uitrol door David (`docs/v14-activering.md`)
- [ ] Daarna de ene frontendwijziging `ACTIVE_QUICKSCAN = "next-2.3.7"` — pas na backendcontrole
- [ ] Firefox, WebKit en fysieke toestellen op de nieuwe schermen — nog niet gedraaid
- [ ] Publicatie op dimac.be — coördineert David

## Quickscan verbeterpunten zaakvoerster — 23 december 2026
- [x] Vragenlijst `qs-questions-2.3.7` (17 thema's) als geïsoleerde module; normalisatie naar het bevroren 2.3.6-model
- [x] Rapport `qs-report-2.4.1` online en als PDF op basis van de voorbereide 2.4.0, met contextlaag
- [x] Testversie op `/woningscan/quickscan/?versie=nieuw` (lokaal, geen persoonsgegevens, aparte sessie)
- [x] Inactieve serveradapter en toepasbare activeringspatch, getest op een kopie; actieve importketen bewaakt met hashes
- [x] Redactionele presentatielaag voor de Quickscan-kaart op de pakketpagina (prijzen blijven in de catalogus)
- [x] Tests, typecheck, build, budgetten; Chromium, Firefox en WebKit, desktop en mobiel
- [x] Tweede ronde: oorspronkelijke 2.3.7-tests hersteld, EPC-jaar, afmetingen bijgebouw, stedenbouwopties, redactie, rapportteksten 2.4.1, "Andere documenten" in de betaalde aanvraag, activeringsvolgorde gecorrigeerd
- [x] Correctieronde 2.4.1 (acceptatierapport, 21 testgevallen): lekkage en keuringsinbreuken tellen op elke route, documentenkaarten, schimmel naast vochtplekken, hervatten na herladen, PDF-overgangen, optionele browsertest
- [ ] Contrast van witte tekst op de oranje knoppen (3,7 tegenover 4,5 in de optionele browsertest) — David koos: voorlopig zo laten
- [ ] Finale correctieronde (goedgekeurd 23-12-2026): schimmelomvang (Q29), onderhoud verwarming (Q44) en vloerisolatie (VL02) inhoudelijk verwerken in de testversie
- [ ] Vorig eindrapport corrigeren: 4 gewijzigd op beslissing en tekst, 9 alleen tekstueel, 8 ongewijzigd
- [ ] Matrix van alle 115 vragen (CSV) met werkelijke verwerking en resterende afwijkingen
- [ ] Regressietests, 880+ routes, servertest op kopie, browsers en PDF per onderdeel met eigen log
- [ ] Oplevering: eindrapport, vragenmatrix, voor/na, acceptatiematrix 17 thema's, backlog
- [ ] Inhoudelijke goedkeuring van de testversie door de zaakvoerster — wacht op David
- [ ] Normale route omschakelen, publiceren en `quickscan-submit` uitrollen — pas na afzonderlijke goedkeuring

## Asset- en resourcestandaard — 16 december 2026
- [x] Herstelpunt `a189491` vóór wijzigingen
- [x] Zware afbeeldingen geoptimaliseerd (WebP/AVIF), weesbestanden uit productie, originelen in `masters/`
- [x] `test/resource-budgets.test.js` en `npm run check:budgets`; verplicht in beide GitHub-workflows
- [x] Standaard vastgelegd in `docs/asset-resource-standaard.md`
- [x] 287 tests geslaagd (één bestaande opt-in overgeslagen), typecheck, build, 16 pagina's desktop/mobiel, Quickscan-PDF TC01/TC03
- [ ] Publicatie op dimac.be — wacht op David: workflow "Deploy static content to Pages" handmatig starten in GitHub
- [ ] Productiecontrole na publicatie (en rollback bij kritieke regressie) — volgt zodra de publicatie gestart is

## Quickscan WORKER_RESOURCE_LIMIT — 16 december 2026
- [x] Productiefout en logs onderzoeken; mislukte aanvraag is opgeslagen met leveringsstatus `pending`
- [x] Groot transparant PDF-logo (1920 × 1920) als resourcebelasting reproduceren met een synthetisch rapport
- [x] Pixelidentieke transparante PNG van 512 × 512 lokaal testen: zelfde zeven pagina's, kleinere PDF en lagere rekentijd
- [x] Centrale PDF-asset vervangen en regressietest toevoegen
- [x] Herstelde functie uitgerold met uitdrukkelijke goedkeuring van David op 16 december 2026
- [x] Bestaande mislukte rapportmail exact één keer opnieuw verstuurd met uitdrukkelijke goedkeuring; maildienst aanvaardde de bijlage
- [x] Begrensde duplicaatherstelling getest: geen tweede lead/rapport en geen nieuwe interne melding
- [x] Werkelijke browserschermcontrole: bestaand rapport en aanvaarde verzendstatus zichtbaar, HTTP 200, geen paginafouten

## Correctierelease 2.3.8 — 8 december 2026
- [x] Herstelpunt `7530ac0`
- [x] Vragen 2.3.6: ventilatie standaard, vraagvolgorde volgens hoofdstructuur, overgangsregel voor oude sessies
- [x] Rapport 2.3.8: redactionele compositie, kortere aandachtspunten, verstoppingsactie, exacte isolatie en inbreuken, VME-afbakening
- [x] PDF 2.3.8: verbandkaarten omvatten hun tekst, coverlabel "Gemeente of postcode", premielinks gegroepeerd
- [x] Lokale tests, PDF's en browsercontroles
- [x] Backend compatibel met oude en nieuwe sessies (rapport 2.3.7)
- [x] Live 2.3.8-frontend op dimac.be geverifieerd
- [x] `quickscan-submit` op qs-report-2.3.8 uitgerold

## Gerichte printcorrectie 2.3.7 — 8 december 2026
- [x] Herstelpunt vastleggen vóór wijzigingen
- [x] Printactie vervangen door dezelfde versiegebonden snapshot-PDF, met downloadfallback en dubbelklikblokkering
- [x] Regressies: 134 geslaagd, één bestaande opt-in test overgeslagen; automatische build OK
- [x] 96 bronproefcontroles met bestaande PDF-renderers: vijf referentiecases, veiligheidsvarianten en historie; drie browsers desktop/mobiel
- [x] Werkelijk geladen productiecode op dimac.be bevestigd: commit `0eeb882`, `quickscan-MMpREu_o.js` en ongewijzigde gedeelde PDF-dispatch; 96 live controles in drie browsers geslaagd
- [x] Oplevering met productiebewijs en resterende beperking van de manueel te testen native afdrukdialoog

## Online Quickscan — visueel herstel 7 december 2026
- [x] Herstelpunt vóór wijzigingen vastleggen; toestemming voor mogelijke automatische main-publicatie ontvangen
- [x] SVG, diagrammen, CTA-contrast, prijs en mobiele opmaak uitsluitend online herstellen
- [x] Vijftien varianten op 320/390/768/1280 px; regressies en functionele invariantie controleren
- [x] Bestaande tests (35/35) en automatische buildcontrole; screenshots en oplevering
- [x] Effectieve live versie na automatische synchronisatie controleren — bewezen tijdens 2.3.5/2.3.6-uitrol

## Supabase-typen na verbindingswijziging
- [x] Bestaand applicatieschema herstellen voor getypeerde dashboardqueries, zonder verbindings- of databasewijzigingen
- [ ] Tabellen in de nieuw gekoppelde database beschikbaar maken — geblokkeerd: database is leeg; bestaande migraties vereisen afzonderlijk akkoord

## GitHub-afbeeldingen en lettertypen
- [x] Originele bestanden toevoegen en website/PDF-imports omzetten
- [x] Foto’s op vijf pagina’s en vijf PDF-versies lokaal gecontroleerd; 41 bestaande tests geslaagd
- [ ] CDN-pointerbestanden verwijderen — geblokkeerd: verwijderen wist ook bestanden voor eerdere previews en server-PDF’s

## Automatische verzending
- [x] Alle afzenders lokaal omzetten naar info@dimac.be; Sky-Lens-kopieën behouden
- [ ] DIMAC-afzender activeren — verificatie van dimac.be bij bestaande maildienst vereist
- [x] Voorlopige extra kopieën van alle aanvragen en Quickscan-PDF's naar info@sky-lens.be; bestaande ontvangers behouden, getest en uitgerold
- [x] Quickscan PDF naar aanvrager en interne melding naar DIMAC activeren
- [x] Contact-, renovatie- en Woningscan-aanvragen automatisch verzenden
- [x] Beveiligde bewaarkopie van aanvragen, met status bij mailproblemen
- [x] Tests en echte formulierinzendingen controleren; niets publiceren

## Juridische frontend en launchaudit
- [x] Audit bedrijfsgegevens, mailmodus, opslag, tracking en retentie
- [x] Vier juridische pagina’s, herroepingsmodel en footerlinks
- [x] Quickscan-, Woningscan- en contactteksten zonder verplichte marketing/privacytoestemming
- [x] Regeltests, browsercontrole desktop/mobiel en oplevering launchblokkades
- [ ] Juridische goedkeuring en bewaarbeleid activeren — afzonderlijk akkoord en contractuele controle nodig

## Finale rapportoptimalisatie 2.3.4
- [x] Gedeelde presentatie zonder wijzigingen aan scores, veiligheid, routing of snapshots
- [x] Originele tekeningen online; compacte A4-cover en inhoudsgestuurde paginering
- [x] Eén afsluitend voorbehoud, contextuele waarschuwingen behouden, duidelijke premielinks
- [x] Vijf rapportlengtes lokaal genereren en elke pagina inspecteren; desktop/mobiel en download controleren
- [x] Voorbeeld-PDF, screenshots en vergelijking opleveren
- [x] Serveruitrol van deze presentatiecorrecties — meegenomen bij goedgekeurde activering van rapportmail

## Quickscan 2.3.4 (lokale implementatie — afgerond)
- [x] Engine: G01 "Recent dubbel glas" (E2), H01 meerkeuze + H01B hoofdverwarming (dynamische opties), H03 warmteverdeling, VL03 vloerverwarming, Q30/Q37-teksten, legacy H01-normalisatie vóór resolver
- [x] Rapportlaag: comfortadvies (verwarming nooit automatisch oorzaak), COM-11 vloerverwarming, premiesectie met vier officiële bronnen, extensie v234
- [x] Sessiemigratie 2.3.3 → 2.3.4 (H01 string → array, hervat in vragenlijst)
- [x] PDF: nieuwe renderer render234 (premium A4-cover met DIMAC-tekeningen, diagonale vlakken, gradientzone, slagzin, premiesectie); dispatch per opgeslagen versie; 2.3.3 en ouder ongemoeid
- [x] Server (send-report): dispatch 2.3.4 → render234 met art-assets; allowlist/testmodus ongewijzigd
- [x] Testen: 356/356 groen (incl. 26 nieuwe 2.3.4-testen, score-invariantie vijf cases), typecheck schoon
- [x] Lokale strenge PDF-controle (Deno, strict assets): 2.3.4-PDF gegenereerd, cover visueel gecontroleerd

## Open — wacht op afzonderlijk akkoord van de gebruiker
- [x] Eerdere 2.3.4-serveruitrol en vijf synthetische servertests (zoals bevestigd in vorige oplevering); niet herhaald voor deze correctieronde
- [ ] Publicatie — geblokkeerd: nooit zonder expliciete toestemming

## Werkpakket 3 — rapport 2.3.6
- [x] Herstelpunt en actuele lokale/live versies vastleggen
- [x] Alle contextafhankelijke adviesteksten versiegebonden implementeren; historische inhoud bevriezen
- [x] Online/PDF/print/servermail/dashboard-dispatch toegevoegd; productie-download/print/dashboard nog te bevestigen
- [x] Exacte TC01–TC05 en aanvullende varianten: 105 tests geslaagd; browserbronproef 288 weergaven; vijf PDF’s gecontroleerd
- [x] Frontend live 2.3.6 bevestigd, import naar composeReport omgeschakeld en quickscan-submit uitgerold
- [x] Implementatierapport met voorbeelden, versies en verificatiegrenzen opleveren
- [ ] Afwijkende TC05-productievariant controleren — exacte invoer ontbreekt; door gebruiker uitgesloten als uitrolblokkade

## Productie-uitrol werkpakket 3 — 7 december 2026
- [x] Werkelijk geladen livebestanden en TC01–TC05, veiligheidsvarianten, historie, PDF en rate-limit gecontroleerd zonder echte inzending
- [x] Na succesvolle frontendcontrole release-import omgeschakeld en uitsluitend quickscan-submit uitgerold
- [x] Productieversies, ketencompatibiliteit en oude/nieuwe adviezen opgeleverd; afwijkende TC05 zonder exacte invoer uitgesloten

## Werkpakket 4 — versiegebonden presentatie 2.3.7
- [x] Herstelpunt f1188eb en TC02/TC03/TC05-inhoudelijke verificatie vastleggen
- [x] Afzonderlijke 2.3.7 online/PDF-presentatie met dynamisch grid, veiligheidsindeling en vloeiende paginering; 2.3.6 bevriezen
- [x] TC01–TC05, inhoud/links, lang/VME/veiligheid/producten en historische invariantie; volledige browserreeks en PDF-pariteit controleren
- [x] Live 2.3.7 verifiëren — 480 rapportweergaven, vijf PDF-/dashboarddownloads en onderschepte mailbijlagen; historische presentatie behouden
- [x] Uitsluitend quickscan-submit uitgerold na geslaagde frontendverificatie; GET 405/lege POST 400 en bronversies vastgelegd
- [x] Live keten na uitrol herhaald; uitrolrapport met PDF-pariteit en verificatiegrenzen opgeleverd; manuele acceptatie blijft bij David
- [x] Vergelijking screenshots/pagina’s, bewijs en resterende grenzen opleveren; werkpakket 5 niet starten

## Liquid Glass-merkidentiteit — 10 december 2026
- [x] Centrale transparante website- en PDF-logo’s, herbruikbare weergave en subtiele reflectie
- [x] Favicon, versiegebonden manifest en veilige maskable-iconen
- [x] Desktop/mobiel, homeknop, manifest, 15 synthetische PDF’s en transparantie gecontroleerd; referentiepaginering 7/8/9/8/6; Chromium/Firefox PDF-proeven, volledige driebrowserreeks tijdslimiet
- [x] 157 gerichte tests geslaagd, één bestaande opt-in overgeslagen; automatische build OK; geen publicatietool, serveruitrol of mails

## Quickscan 2.3.9 — veiligheidsblokkade en Liquid Glass UI
- [ ] WP1 centrale acute veiligheidsresolver, harde vragenblokkade en weigering vóór rapport/opslag/mail
- [ ] WP1 kritieke veiligheids- en sessietests vóór WP2
- [ ] WP2 centrale materiaal-, interactie- en toegankelijkheidstokens; bestaande pagina-indeling behouden
- [ ] WP3 volledige regressies, desktop/mobiel, PDF en validatierapport
- [ ] Publicatie en serveruitrol — wachten op expliciete goedkeuring; niet uitvoeren
- [ ] Overige backlogauditpunten — buiten deze opdracht, behouden

## Masterprompt inhoudelijke rapporttransformatie
- [x] Fase 1: volledige tekstinventaris (/mnt/documents/quickscan-tekstinventaris/fase1-tekstinventaris.md)
- [x] Fase 2–9: kennisbibliotheek en rapportversie qs-report-2.4.0 (inhoud); hoofdstukindeling 01–09 nog open (vraagt eigen layoutversie)
- [x] Regressies, tekstbibliotheek en voorbeeldrapporten (/mnt/documents/quickscan-2.4.0)
- [ ] Inhoudelijke goedkeuring David; daarna mailbijlage (send-report) en server naar 2.4.0
- [x] TC06 als vaste fixture uit QS-20261210-D025300C
