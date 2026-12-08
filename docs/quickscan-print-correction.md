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

## Productie en verificatiegrenzen

**De productiepublicatie is nog niet bevestigd.** Tijdens deze beurt laden zowel de preview als dimac.be nog de oude `quickscan-CvPpllxp.js` met `Rapport printen` en `window.print`. De automatische compilatie meldt OK, maar de custom Rollup-previewbestanden zijn nog niet vernieuwd. Daarom zijn de 96 controles expliciet een **bronproef**: uitsluitend de gewijzigde printcomponent en helper zijn tijdelijk in de browserrespons verwerkt, met dezelfde bestaande gedeelde frontendcode en ongewijzigde PDF-renderers. Dit is geen bewijs van daadwerkelijk gepubliceerde correctie.

De bestaande GitHub-workflow blijft ongewijzigd en publiceert na platformsynchronisatie van de commit. Die synchronisatie gebeurt pas na het sluiten van deze beurt; daarna moet de werkelijk geladen productiebundle nog worden gecontroleerd op `PDF openen en afdrukken`, de gedeelde blokkering en de afwezigheid van `window.print` in de rapportactie. Geen handmatige publicatie of workflowwijziging uitgevoerd.

Geen native afdrukdialoog, printer of fysieke afdruk getest. Headless browserautomatisering bewijst de PDF-generatie/openingsactie en downloadfallback, niet de interactie met de echte browser-PDF-viewer of het besturingssysteem. Ontbrekende viewer en geblokkeerde pop-ups zijn gecontroleerd gesimuleerd; onbekende viewer wordt conservatief als download behandeld.

Rapportversie **qs-report-2.3.7**, vragenversie **qs-questions-2.3.5** en regelversie **qs-rules-2.3.4** blijven behouden. Geen wijzigingen aan advies, PDF-opmaak, scores, prijzen, routering, veiligheidslogica, rate limit, database of mailinstellingen. `quickscan-submit` is niet opnieuw uitgerold. Indexering en publicatieworkflow zijn ongemoeid. Overige onderdelen van werkpakket 5 vallen buiten deze correctie.