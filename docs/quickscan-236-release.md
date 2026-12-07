# Werkpakket 3 — gecontroleerde release 2.3.6

Herstelpunt: `01bd4dc`. Nieuwe rapportcompositie: `qs-report-2.3.6`; vragen `qs-questions-2.3.5`, regels `qs-rules-2.3.4`.

## Release gate

`quickscan-submit` blijft bewust `composeReport235` importeren. GitHub-sync kan bij een externe Supabase-verbinding best-effort functies uitrollen vóór een frontendcontrole. Daardoor is niet alleen het uitstellen van een handmatige deployment voldoende: de import blijft op 2.3.5 tot effectieve publicatie bewezen is. Browser en server zijn voorbereid voor beide versies.

Na synchronisatie van dit verzoek:
1. Controleer dimac.be en de effectieve JS-bestanden op `qs-report-2.3.6`.
2. Controleer TC01–TC05 en historische snapshots op live frontend zonder formulierinzending; test echte PDF-download en printweergave.
3. Schakel pas dan in `quickscan-submit/index.ts` de import `composeReport235 as composeReport` om naar `composeReport`.
4. Deploy expliciet alleen `quickscan-submit` op het productieproject `pttqnrzglsslcdrktmqi` en controleer deployment, compatibiliteit en behoud van retryAt.
5. David voert afzonderlijke manuele productieacceptatie uit. Geen testleads of klantmails aanmaken.

## Verificatiegrenzen

105 automatische tests geslaagd, inclusief opt-in browserreeks (60 historische weergaven, Chromium). Afzonderlijke test-only bronmodule op dezelfde lit-runtime: 96 rapportweergaven per browser op 320/390/768/1280 px; Chromium, Firefox, WebKit geslaagd. Deze bronproef is geen bewijs dat de lokale dist of productie de nieuwe versie serveert. De lokale dist bleef aantoonbaar 2.3.5 ondanks automatische `build OK`-meldingen. Geen handmatige projectbuild of typecheck uitgevoerd volgens uitvoeringsbeperking.

Vijf PDF’s met originele fonts/logo/art gegenereerd en alle pagina’s geïnspecteerd; TC05 heeft officiële Fluvius/Antigifcentrum-linkannotaties en geen commerciële DIMAC-link. Historische renderers 2.3–2.3.5 ongewijzigd. Historische fixtures zijn synthetisch, geen echte klantdossiers. Mailprovider, databasepersisted 2.3.6, dashboard met echte sessie en daadwerkelijke nieuwe browserdownload niet end-to-end getest.

Livecontrole 2026-12-07: 2.3.5 aanwezig, 2.3.6 afwezig; onmiddellijke gas/CO-waarschuwing verschijnt bij risicoantwoord en verdwijnt na veilig antwoord; 2.3.4-prijs en 2.3.5-onderdrukking blijven correct. Nul formulierinzendingen, nul browserfouten. GET quickscan-submit geeft 405.

Read-only versieaggregatie via de beschikbare Supabase-tool leverde slechts één 2.3.4-rapport op; dit wijkt af van de aangeleverde productieacceptatiecontext. Het resultaat bewijst geen actuele backendversie of correct gekoppelde productiehistoriek. Verifieer de deploymenttarget bij de volgende uitrol; nooit databasehistoriek aanpassen om deze afwijking te corrigeren.

Werkpakket 4 (grafische herstructurering, keepWithNext, paginavulling, disclaimers) bewust uitgesloten. Daardoor blijft ook de bestaande ruime/ongelijkmatige paginavulling zichtbaar. Werkpakket 5 en de afwijkende aanvullende TC05 wachten op afzonderlijke acceptatie/exacte invoer.
