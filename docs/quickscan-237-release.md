# Productie-uitrol Quickscan 2.3.7 — 7 december 2026

- Releasefrontend `7e28d19` is effectief live op dimac.be; herstelpunt `f1188eb`.
- Werkelijk geladen: `quickscan-C2NQ-xDh.js`, `presentation237-BPbiZfIb.js`, `quickscanPdf-DxOYFO1g.js`, `downloadBlob-B4cg-SdO.js`, `admin-CiIznt6C.js`, `quickscan.css`, `admin.css`, `forms.css`.
- 40 synthetische snapshots × 4 breedtes × Chromium/Firefox/WebKit = 480 geslaagde live rapportweergaven. Geen testbronmodules geladen.
- Scores 41/8/51/80/22 behouden; alle besliscontracten en historische bronhashes getest. Rapport 2.3.7, vragen 2.3.5, regels 2.3.4.
- Vijf browser- en dashboarddownloads; acht lokaal onderschepte servermailbijlagen. Voor vijf nieuwe cases en drie historische steekproeven identieke tekst, links en paginatelling. TC01–TC05: 7/8/9/8/6 pagina's; alle 38 nieuwe pagina's gerasterd en geïnspecteerd.
- Historische 2.3–2.3.6 renderpaden live gecontroleerd; HTML (zonder willekeurige lit-markeringen) en tekst van 2.3.6 TC01, 2.3.5 TC05 en oorspronkelijke TC01 gelijk aan de lokale bevroren renderer.
- Echte Q41/Q42-risicoklikken geven onmiddellijk alert; commerciële acute blokken onderdrukt. Onderschepte 429 behoudt antwoorden en toont 15:00 Belgische tijd.
- Na deze verificatie uitsluitend import naar `composeReport` vrijgegeven en `quickscan-submit` succesvol uitgerold. Geaccepteerde pakket-SHA-256: `fa52abf1531792ac2969205745ff4bc4446a0136f000b0dacc02fc8c1b24636d`.
- Na uitrol: GET 405, lege POST 400; synthetische live PDF/dashboard/print/veiligheid/rate-limit opnieuw gecontroleerd. Geen geldige productie-inzending, leads of mails.
- Grens: geen nieuwe opgeslagen productie-2.3.7 teruggelezen; bronhash is deploymentbewijs, geen onafhankelijk live uitgelezen hash. Dashboardproef gebruikt synthetische lokale staat, geen bewijs van echte ingelogde toegang. Provider volledig onderschept en netwerktoegang tot Resend geweigerd.
- Printknop bereikt `window.print`; instrumentatie meet twee aanroepen per native klik, ook bij historisch 2.3.6 op live en lokaal. Geen nieuwe 2.3.7-regressie aangetoond; niet aangepast binnen deze uitsluitend-uitrolopdracht. Echte OS-printdialoog blijft manuele acceptatie.
- Afwijkende aanvullende TC05 zonder exacte invoer niet gereproduceerd; oorspronkelijke TC05 en veiligheidsvarianten slagen.
- Workflow, indexering (`Allow: /`), prijzen, vragenlijst, engine, historische renderers, database en ontvangersbeleid onveranderd. Werkpakket 5 niet gestart. Finale manuele acceptatie door David.