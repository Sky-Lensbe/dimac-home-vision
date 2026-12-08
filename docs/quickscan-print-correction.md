# Gerichte printcorrectie Quickscan 2.3.7

## Wijziging

De knop heet nu **PDF openen en afdrukken**. Download en openen gebruiken dezelfde functie `buildReportPdf` met hetzelfde opgeslagen snapshot en dezelfde rapportmetadata. De bestaande versiedispatch en alle PDF-renderers blijven ongewijzigd. Geen `window.print`, verborgen iframe of HTML-printactie meer via deze knop.

Bij aantoonbaar beschikbare PDF-viewer wordt tijdens de oorspronkelijke klik één zichtbaar tabblad gereserveerd; pas na generatie navigeert dit naar de PDF. Bij geblokkeerde pop-up, ontbrekende/onbekende viewer, gesloten tabblad of mislukte navigatie volgt één download. Een gedeelde blokkering voorkomt herhaalde generatie en conflicterende download/open-acties. De Blob-URL blijft beschikbaar zolang het PDF-tabblad open is; bij sluiting wordt deze vrijgegeven. Bij sluiten van de oorspronkelijke website ruimt de browser diens object-URL's op.

## Gewijzigde bestanden

- `src/frontend/elements/quickscan.ts`: gedeelde PDF-actie, status, knoppen en herhaalde-klikblokkering.
- `src/lib/openReportPdf.ts`: zichtbaar openen, downloadfallback en URL-levensduur.
- `test/quickscan-print.test.js`: zeven concrete regels voor openen/fallback/vrijgave/foutafhandeling.
- `test/quickscan-download.test.js`: bestaande componenttest aangepast voor de statusverversing.
- `test/browser/quickscan-print.py`: herbruikbare synthetische browsercontrole.
- `docs/quickscan-print-restore-point.md`, dit verslag en `roadmap.md`: herstelpunt en verificatiegrenzen.

Herstelpunt: `4ce1c6a`; aanvaarde 2.3.7-uitrol: `14af864`. De correctiecommit is terug te vinden met dit verslag in de repositorygeschiedenis.

## Testresultaten

- Volledige regressiesuite: **135 tests; 134 geslaagd, 0 mislukt, 1 bestaande opt-in browsertest overgeslagen**.
- Nieuwste automatische compilatiecontrole: **build OK**, inclusief typencontrole.
- Browserbronproef: **96 controles** in Chromium, Firefox en WebKit, op 1280 en 390 px. Per combinatie 14 snapshots (TC01–TC05, SAFE-02, gecombineerde acute meldingen en zeven historische snapshots) plus twee fallbackstanden.
- Download versus openen: identieke geëxtraheerde tekst, linkbestemmingen en exacte gedecodeerde PDF-tekenstreams per pagina. Alleen generatiemetadata zoals tijd/document-ID is geen byte-identiteitscontract.
- TC01: **zeven pagina's** bij beide acties. TC02–TC05 en historische snapshots houden hun bestaande paginaverdeling.
- Herhaalde klikken inclusief gelijktijdige downloadpoging leveren één Blob en maximaal één openingsactie; geblokkeerde pop-up en ontbrekende viewer leveren één download.
- Geen extra formulierinzendingen, databaseverzoeken of functieaanroepen; geen leads of mails aangemaakt.
- Acute varianten bevatten geen commerciële Woningscan-linkannotaties; opgeslagen snapshots zijn ongewijzigd.
- Mobiele schermafbeelding gecontroleerd: duidelijke knop en status zonder overlap.

## Productiebevestiging — 8 december 2026

**De productiepublicatie is bevestigd op dimac.be.** Commit `0eeb882875421a3404d7b01fd8f89d11e25d9201` is gesynchroniseerd en de werkelijk geladen Quickscan-bundle is `/frontend/quickscan-MMpREu_o.js` met SHA-256 `bc6affcc5fa3587a181f8f278a06666f6bcdd579fe619dd62d03453392370c3b`. Die bundle bevat `PDF openen en afdrukken`, `openReportPdf`, `pdfViewerEnabled` en `qs-report-2.3.7`; `Rapport printen` en `window.print` ontbreken. De gedeelde PDF-dispatch blijft `/frontend/quickscanPdf-DxOYFO1g.js`, met ondersteuning voor 2.3.4, 2.3.5, 2.3.6 en 2.3.7 en ongewijzigde uitvoerbare code ten opzichte van de aanvaarde build.

De live proef gebruikte de echte productiebestanden zonder bronmodules te vervangen. **96 controles** zijn geslaagd: 84 download-/openvergelijkingen en 12 fallbackproeven in Chromium, Firefox en WebKit, op 1280 en 390 px. De veertien synthetische snapshots omvatten TC01–TC05, SAFE-02, gecombineerde acute veiligheid en historische versies 2.3, 2.3.1, 2.3.2, 2.3.3, 2.3.4, 2.3.5 en 2.3.6.

- Bij een beschikbare PDF-viewer veroorzaakte één klik exact één `window.open`-actie; herhaalde gelijktijdige klikken op TC01 bleven door de gedeelde blokkering beperkt tot één Blob en één openingsactie.
- Download en openen leverden per rapport identieke geëxtraheerde tekst, linkbestemmingen en exacte gedecodeerde PDF-tekenstreams per pagina. TC01–TC05 behielden respectievelijk 7, 8, 9, 8 en 6 pagina's.
- Geblokkeerde pop-ups en ontbrekende PDF-viewers leverden in elke browser en beide breedtes telkens één downloadfallback.
- Historische rapporten behielden hun opgeslagen versie en presentatie. De acute TC05-, SAFE-02- en gecombineerde SAFE-01/SAFE-02-varianten bevatten geen commerciële Woningscan-linkannotaties.
- Alle functie- en databaseverzoeken waren geblokkeerd en er waren geen serviceaanroepen. Er zijn geen formulieren ingediend, leads aangemaakt of mails verzonden.
- Dertig gerichte print-, download- en 2.3.7-regressietests slaagden opnieuw.

Geen native afdrukdialoog, printer of fysieke afdruk getest. Headless browserautomatisering bewijst de PDF-generatie/openingsactie en downloadfallback, niet de interactie met de echte browser-PDF-viewer of het besturingssysteem. Ontbrekende viewer en geblokkeerde pop-ups zijn in de live frontend gesimuleerd; onbekende viewer wordt conservatief als download behandeld. David test de native afdrukdialoog manueel vanuit bestaand rapport `QS-20261208-825B955D`.

Rapportversie **qs-report-2.3.7**, vragenversie **qs-questions-2.3.5** en regelversie **qs-rules-2.3.4** blijven behouden. Geen wijzigingen aan advies, PDF-renderers of -opmaak, scores, prijzen, routering, veiligheidslogica, rate limit, database of mailinstellingen. `quickscan-submit` is niet opnieuw uitgerold. Indexering en de bestaande GitHub-publicatieworkflow zijn ongemoeid. Overige onderdelen van werkpakket 5 vallen buiten deze correctie.