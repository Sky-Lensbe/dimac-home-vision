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
- Een niet-conform keuringsverslag bij een eigenaar die zelf geen elektrische problemen meldt, werd in 2.3.6 niet
  gevraagd: het staat uitdrukkelijk in het rapport, maar weegt niet mee in de barometer.
- Onderhoud van een installatie van 0–5 jaar en het EPC-jaar bij niet-kopers: gevraagd en getoond, niet gewogen.

## Activeren (pas na afzonderlijke goedkeuring)

1. Frontend: de normale route de bank 2.3.7 laten gebruiken en `qs-questions-2.3.7` laten meesturen; open sessies via
   `upgradeFrom236`. Eerst publiceren en op dimac.be verifiëren.
2. Server: `patch -p1 < docs/quickscan-2.3.7-activering.patch`, hashes-fixture bijwerken, tests draaien,
   daarna `quickscan-submit` uitrollen. De gepatchte functie blijft 2.3.6-inzendingen ongewijzigd verwerken.
3. Dashboard en mail gebruiken dan `render241`; het vrije veld "Andere" hoort alleen in de bestaande betalende intake.

Niet in deze stap: publicatie, uitrol, databankwijzigingen, echte inzendingen of mail.
