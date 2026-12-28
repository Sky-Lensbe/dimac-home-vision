# DIMAC V11 · Fase 1 · Herstelpunt bestaande broncode

Opgemaakt op 28 december 2026 in de afzonderlijke Lovable-draft `drft_01mayh9hq1fzfrvd1cr3ykgndg`.
Dit document is het enige resultaat van fase 1. Er is niets gepubliceerd, samengevoegd, uitgerold of geactiveerd, en er is geen enkel ander bestand gewijzigd. Het bevat geen broncode, geen klantgegevens, geen sleutels en geen inhoud van `.env`.

## 1. Vaste bronversie

| Gegeven | Waarde |
| --- | --- |
| Basiscommit | `30427a52dd12b09c98e0f95ec275a38e42909d14` ("Added footer and verified footer") |
| Boom (tree) van die commit | `a3343763cfa9fe73f99efbf25823753cd5727147` |
| Voorgaande commits | `1bffff9`, `eadc744`, `72e9147`, `8029f85`, `c9a5381`, `b0f74d2`, `8cbd54f` |
| Werkboom bij de controle | schoon (0 gewijzigde bestanden), HEAD = basiscommit |
| Node-versie bij de controle | v24.24.0 (project vraagt ≥ 22) |

Alle bronbestanden blijven via deze commit beschikbaar; dit document bewaart er bewust geen kopie van.

## 2. Normale Quickscan-route en standaardversie

**Normale route:** `/woningscan/quickscan` (pagina `src/frontend/pages/quickscan.ts`, element `dimac-quickscan`).

| Onderdeel | Standaard in deze commit | Bron |
| --- | --- | --- |
| Vragenlijst | `qs-questions-2.3.6` | `engine.ts` (`QUESTION_VERSION`), via `LIVE_QUESTIONNAIRE` in `src/lib/questionnaire.ts` |
| Regels | `qs-rules-2.3.4` | `engine.ts` (`RULE_VERSION`) |
| Rapport bij inzending | `qs-report-2.3.9` | `quickscan-submit/index.ts` gebruikt `composeReport239` uit `report239.ts` (bovenop 2.3.8 in `report.ts`) |
| Sessiesleutel browser | `dimac-quickscan-v2.3.4` | `src/lib/quickscanSessionKey.ts` |
| Mailmodus in de bron | `production` (codeconstante) | `mail-policy.ts` |
| Inzending | functie `quickscan-submit`, opslag via `quickscan_register` | `persist.ts` |

Opmerking: in `quickscan-submit/index.ts` staat bij de 2.3.9-import de aantekening dat deze versie "voorbereid voor goedkeuring" is. Of de functie die werkelijk draait 2.3.9 of een eerdere versie gebruikt, is in fase 1 niet nagegaan (geen extern verkeer).

**Testvariant (niet de standaard):** `/woningscan/quickscan/?versie=nieuw`

| Onderdeel | Testvariant |
| --- | --- |
| Vragenlijst | `qs-questions-2.3.7` (`v237/questions237.ts`) |
| Regels | `qs-rules-2.3.5` (`v237/rules235.ts`) |
| Rapport | `qs-report-2.4.1` (`v237/report241.ts`, `pdf/render241.ts`, `src/frontend/quickscan-report241.ts`) |
| Sessiesleutel | `dimac-quickscan-testversie-2.3.7` |
| Gedrag | banner "Testversie", volledig lokaal, geen persoonsgegevens, geen inzending, geen opslag, geen mail |
| Server | inactief: adapter `v237/submit237.ts` en `docs/quickscan-2.3.7-activering.patch` staan buiten de actieve keten |

Oudere rapporten (2.3.3 t/m 2.3.9 en ouder) worden als onveranderlijke momentopnamen getoond met de renderer van hun eigen versie; zij worden nooit herberekend.

## 3. Kernbestanden

**Beschermde serverketen (40 bestanden)** — exacte lijst en waarden in `test/fixtures/quickscan-active-chain-hashes.json`:
`supabase/functions/quickscan-submit/` (index, responses, validation), `contact-submit/` (index, validation), `_shared/validation.ts`, `_shared/mail.ts`, `_shared/brand/` (6 bestanden) en in `_shared/quickscan/`: `engine.ts`, `catalog.ts`, `legal.ts`, `report.ts`, `report239.ts`, `persist.ts`, `mail-policy.ts`, `delivery.ts`, `send-report.ts`, `safety235.ts`, `safety239.ts`, `content236.ts`, `content238.ts`, `presentation234–238.ts` en `pdf/` (`art.ts`, `historical-frozen.ts`, `render233–239.ts`).
Een wijziging aan één van deze bestanden kan ertoe leiden dat de functie opnieuw wordt uitgerold.

**Voorkant Quickscan:** `src/frontend/elements/quickscan.ts`, `src/frontend/pages/quickscan.ts`, `src/frontend/quickscan.css`, `src/frontend/quickscan-report*.ts`, `src/frontend/safety.ts`, `src/lib/questionnaire.ts`, `src/lib/quickscan.ts`, `src/lib/quickscanSession.ts`, `src/lib/quickscanSessionKey.ts`, `src/lib/quickscanSnapshot.ts`, `src/lib/quickscanPdf23.ts`, `src/lib/quickscanReport.ts`.

**Alleen testvariant:** `supabase/functions/_shared/quickscan/v237/` (11 modules), `src/lib/quickscanTest237.ts`, `src/frontend/quickscan-report241.ts`.

**Site en opbouw:** `src/frontend/navigation.ts`, `src/frontend/start-page.ts`, `src/frontend/elements/request-form.ts`, `src/data/woningscan.ts`, `src/manifest.json`, `src/projects.json`, `rollup.config.js`, `package.json`, `package-lock.json`, `.github/workflows/ci.yml`, `.github/workflows/static.yml`.

## 4. Controlewaarden (SHA-256, lokaal berekend op 28 december 2026)

**Beschermde keten:** alle 40 bestanden komen overeen met de fixture (opnamedatum in de fixture: 2026-12-23). 40 van 40 gelijk, 0 afwijkend, 0 ontbrekend.
Controlewaarde van de fixture zelf: `f4c66e30aa41fac1d761c367647334fd43033a91a4e573ac52dddacec822b8f9`

**Voorkant en opbouw:**

| Bestand | SHA-256 |
| --- | --- |
| `src/frontend/elements/quickscan.ts` | `390e82d68fcc679ab0f05c33223f1f22f11350c6f06bc1e476ae22d75caacd1a` |
| `src/frontend/pages/quickscan.ts` | `787ab5bf679f06563835235cc7fbfb462b338a62ebfad6d1d3fe53c81dd9a1de` |
| `src/frontend/quickscan.css` | `f1d65fb0f261b162f75d436fe27e7b280d247a1a1fc10ebdcaa2d6ff2d426d34` |
| `src/frontend/quickscan-report.ts` | `d1bc0f5a6143204f3e9e9ab128676c82b78e90b2bdf2d6e9a0a6f1b5114ee42c` |
| `src/frontend/quickscan-report239.ts` | `23b15a5077e3ea4ff432a599a1a4c648a7247ed06ceb67407ce303fa0c5fe554` |
| `src/frontend/quickscan-report241.ts` | `aa7c38cc42a612453ee366b69e879f06903a2a7aef63ab511766adf4f76fd16e` |
| `src/frontend/safety.ts` | `c50eeb6b9c76a42e3a9e7913f03595bbe0ca8eb2f5a00af1ae03f1f4245672a9` |
| `src/frontend/navigation.ts` | `fb30528427b1648d083517933bb3df330e8f11d39b61f0d2a2ba69b61daaf234` |
| `src/frontend/start-page.ts` | `bf0013a7baea541924c712055f936ce97ef3b732d5442258b6822d68b7da1707` |
| `src/frontend/elements/request-form.ts` | `18f441d4659935460f6f6454752ae845af6e43077d37af51243db061e86cbda6` |
| `src/frontend/elements/footer.ts` | `2e656b3f44b2b719f4e3ddbd6aa1eec8439a0871ab1a5ec8894437f54c821faf` |
| `src/lib/questionnaire.ts` | `95efacf552356e9d02deea553835a67b86b8a8cef2fe9c1c1a929c3bced406e0` |
| `src/lib/quickscan.ts` | `10ea6174f075cf1a015179c8d456b8e2234e4f4127d73ddad2aeb95d6d3f8adc` |
| `src/lib/quickscanSession.ts` | `b8175ac32edd5579150008a7d18ba822ff050275db01c4ae56b70ff3d7379131` |
| `src/lib/quickscanSessionKey.ts` | `885a0ccbe1e8236d3056fdc349bdef6ac2b98f795b6d94429d164f5b526105dc` |
| `src/lib/quickscanSnapshot.ts` | `02552d1e402324f47dd862b1bbda08e0928a62537c73bbf9e8b559a43db620a0` |
| `src/lib/quickscanPdf23.ts` | `01e05d3b28d2df5fcb8dfb0c07c43a6dd3f42eb560c469ed858bc7d3a0621c0c` |
| `src/lib/quickscanReport.ts` | `bd8eed36a91ab078e7ee247da00fa7ec371479ce4e2cbceabbaa346b47280bd7` |
| `src/lib/quickscanTest237.ts` | `0a8ed68cd849c0d2d4b8787d2cae27543b35e994f8fb1df829afe2ccac9df05e` |
| `src/lib/requestSubmission.ts` | `e2c30c123788bb9bef42b561dbedb6bc79ffc8319b9971bef3be8a5e16538b56` |
| `src/data/woningscan.ts` | `7c1fb6abde93a59b90f61128abd1395518bfe28f256765fdc99921052ff41368` |
| `src/manifest.json` | `db82b3411193230a1d6fdfb5c725282b0df1842431be2da7ab2074a8a4fc7402` |
| `src/projects.json` | `9bbd059ada6cc4840151dd222b7ca98702f37c9f3507538a4021283cde13c1e2` |
| `rollup.config.js` | `e5c72f35e09590c45eb0702c896f5486ec0a717a228082e8798794bd7525213b` |
| `package.json` | `dca84a26f47bfcbecd5d481546046f1e74299c11d6a7810662d6e317fb2f337c` |
| `package-lock.json` | `26e3849ec97a308d55b564d6e0af871657023399c9df7075c8485ef1008c7081` |
| `.github/workflows/ci.yml` | `ed7bb7e30df88aa987457e9003bb4bb03dc9d1b835359e4bb179a6ff480fde55` |
| `.github/workflows/static.yml` | `a7157c2544bbda383005a8330f1ab4c6eb9fdb2dff36cbb4b68c278b2d35cae6` |
| `public/robots.txt` | `0c0acc0e6fff4f558324c085eabbbc1eb13340e0d12c0a6c95fc9922eb0e8899` |
| `docs/quickscan-2.3.7-activering.patch` | `7ed830de9dcd544d67446370e292b5bb5ec43ad69b726e64c272fa8533272cf0` |

Narekenen: `sha256sum <bestand>` in de projectmap; de keten met `npm test` (de test vergelijkt met de fixture).

## 5. Werkversie tegenover productie

| Punt | Werkversie (deze commit) | Productie |
| --- | --- | --- |
| Telefoonnummer | `013 33 53 35` (`src/manifest.json`, `tel:+3213335335`) | publiek nog `013 35 53 35` (opgave van de opdrachtgever; in fase 1 niet opgevraagd) |
| Exacte commit | `30427a52…` | **niet bevestigd** |
| Testvariant `?versie=nieuw` | aanwezig | onbekend of aanwezig |
| Serverfunctie | bron wijst naar rapport 2.3.9 | werkelijk draaiende versie niet nagegaan |
| Indexering | uit, tenzij `DIMAC_ALLOW_INDEXING=true` bij het bouwen | niet nagegaan |

Gevolg: deze commit is een vast herstelpunt voor de **bron**, niet een bewezen kopie van wat publiek staat. Een terugzetting naar deze commit herstelt dus niet noodzakelijk de huidige publieke site; het verschil in telefoonnummer toont dat de publieke versie ouder is of van een andere stand komt.

## 6. Publicatieprocedure volgens de bron (ter informatie, niet uitgevoerd)

1. **Kwaliteitscontrole** (`ci.yml`): typecheck, `npm test`, build en `check:budgets` bij elke wijziging; publiceert niets.
2. **Site** (`static.yml`, "Deploy static content to Pages"): start alleen handmatig; herhaalt dezelfde controles, bouwt met `DIMAC_ALLOW_INDEXING=true` en plaatst `dist/`. Automatisch publiceren bij een wijziging staat uit.
3. **Serverfuncties**: een wijziging in de beschermde keten kan een nieuwe uitrol van `quickscan-submit` of `contact-submit` veroorzaken; de fixture mag alleen samen met een goedgekeurde activering worden bijgewerkt.
4. **Volgorde voor de nieuwe Quickscan** (`docs/quickscan-2.3.7-voorbereiding.md`): eerst rapport 2.4.1, dan de compatibele server, dan pas de nieuwe vragen; nooit nieuwe vragen tegen de oude server.
5. Publicatie vraagt telkens uitdrukkelijke toestemming. Een eventuele publicatie via Lovable zelf en de koppeling van `dimac.be` vallen buiten de bronbestanden en zijn hier niet gecontroleerd.

## 7. Terugzetten vanuit deze bronversie (zonder te publiceren)

1. Bevestig het vertrekpunt: `git rev-parse HEAD` en `git status --porcelain`.
2. Bekijk wat afwijkt: `git diff --stat 30427a52dd12b09c98e0f95ec275a38e42909d14`.
3. Zet alleen de bedoelde bestanden terug: `git restore --source=30427a52dd12b09c98e0f95ec275a38e42909d14 -- <bestanden>`. Verwijder bestanden die na dit herstelpunt nieuw zijn toegevoegd afzonderlijk. Herschrijf geen geschiedenis.
4. Controleer: de 40 ketenwaarden tegen de fixture, de tabel in punt 4, daarna typecheck, `npm test`, build en `check:budgets`.
5. Raak bij een terugzetting de beschermde keten alleen aan als dat de bedoeling is; elke wijziging daar kan de serverfunctie opnieuw uitrollen.
6. Een terugzetting in een draft blijft in die draft tot ze wordt aanvaard; aanvaarden publiceert niet. Publiceren is een aparte stap met aparte toestemming.
7. Gegevens in de databank, verzonden mails en reeds bewaarde rapporten worden door een terugzetting van de bron niet teruggedraaid.

## 8. Uitgevoerde lokale controles (28 december 2026)

| Controle | Uitslag |
| --- | --- |
| Beschermde keten tegen fixture | 40 / 40 gelijk |
| Typecheck (`tsc --noEmit`) | geslaagd, 0 fouten |
| Volledige testreeks (`test/*.test.js`), netwerk volledig afgesloten | 377 tests: 376 geslaagd, 0 mislukt, 1 overgeslagen |
| Resourcebudgetten op de aanwezige build | geslaagd: totaal 5000 / 6000 kB, Quickscan 1112 / 1300 kB |
| Werkboom na de controles | schoon, geen bestanden gewijzigd |

Toelichting:
- De testreeks liep in een afgesloten netwerkomgeving; extern verkeer was technisch onmogelijk. Opslag en mail zijn in de tests nagebootst.
- De ene overgeslagen test is de optionele browsertest (15 varianten × 4 breedtes); die start alleen op uitdrukkelijk verzoek.
- Er is **geen nieuwe build** gemaakt; de budgetcontrole gebruikte de build die bij het starten van de voorvertoning uit deze commit is ontstaan.
- Niet uitgevoerd in fase 1: browsertests, vergelijking met de publieke site, controle van de draaiende serverfuncties, databank en mail.

## 9. Blokkers en open punten

- De exacte productiecommit is niet bevestigd; zonder die bevestiging is geen sluitende vergelijking bron–productie mogelijk.
- Het publieke telefoonnummer wijkt af van de bron (zie punt 5).
- Niet nagegaan welke versie van `quickscan-submit` werkelijk draait.
- Bekende, bewust opengelaten punten uit de roadmap blijven ongewijzigd (o.a. knopcontrast, oplevering finale correctieronde, goedkeuring testversie).
- In fase 1 is niets hersteld of aangepast, ook geen bekende afwijkingen.
