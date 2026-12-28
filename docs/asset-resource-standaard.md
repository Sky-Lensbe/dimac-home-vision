# Asset- en resourcestandaard (permanent)

Geldt voor alle huidige en toekomstige ontwikkelingen van dimac.be, Woningscan en Quickscan.
Aanleiding: op 10 december 2026 legde een logo van 1920 × 1920 px (929 kB PNG) de PDF-verzending
stil (`WORKER_RESOURCE_LIMIT`). Een wijziging aan een afbeelding, logo of lettertype is daarom
een technische wijziging en doorloopt dezelfde controles als code.

## Principes

1. Nooit een bronbestand rechtstreeks in productie. Originelen staan in `masters/`; productie krijgt een versie op maat.
2. Resolutie, compressie en formaat per toepassing (tabel hieronder).
3. Transparantie alleen waar ze functioneel nodig is (logo's, iconen, PDF-illustraties). Foto's nooit als PNG.
4. Geen weesbestanden in `src/assets` of `public`: alles daar wordt gepubliceerd.
5. Het eerste zichtbare beeld laadt direct; alle andere afbeeldingen laden uitgesteld (`loading="lazy"`).
6. Zware code (PDF-generator) laadt alleen op aanvraag, nooit bij het openen van een pagina.
7. Eén aanvraag per gegeven: geen dubbele downloads, databank- of API-aanroepen.
8. Visuele kwaliteit, toegankelijkheid (alt-teksten) en SEO (titels, beschrijvingen, deelafbeelding) blijven behouden.

## Categorieën en budgetten

De bindende waarden staan in `scripts/resource-budgets.js`.

| Categorie | Plaats | Formaat | Max. afmeting | Max. grootte |
|---|---|---|---|---|
| Masterbestand | `masters/` | origineel | — | — (nooit gepubliceerd) |
| Startbeeld (hero) | `src/assets/hero-*` | AVIF/WebP, JPEG als terugval | 1920 × 1280 | 200 kB (JPEG 350 kB) |
| Webfoto | `src/assets/*.webp` | WebP, zonder transparantie | 1600 px | 320 kB, streefwaarde ≤ 150 kB |
| Mobiel V11-keuzebeeld | `src/media/v11/keuze-*-840.webp` | WebP, zonder transparantie | 840 × 1050 | 110 kB |
| V11-keuzebeeld op volledige resolutie | `src/media/v11/keuze-*.webp` | WebP, zonder transparantie | 1122 × 1402 | 200 kB |
| Projectkaart | `src/assets/*-640.webp` | WebP | 640 px breed | 130 kB |
| Weblogo | CDN-pointer `brand/web` | WebP met transparantie | 512 × 512 | 35 kB |
| PDF-logo | CDN-pointer `brand/logoPdf` | PNG met transparantie | 512 × 512 | 200 kB |
| PDF-illustratie | `src/assets/dimac-*.png` | PNG met transparantie | 806 × 700 | 180 kB |
| E-mail | logo via HTTPS-adres, nooit ingesloten | WebP/PNG | 512 × 512 | 35 kB |
| Deelafbeelding | `public/og-dimac.jpg` | JPEG | 1200 × 900 | 150 kB |
| Weblettertype | `src/assets/fonts/*.woff2` | WOFF2, Latijnse subset eerst | — | 30–55 kB (volledig 110 kB) |
| PDF-lettertype | `src/assets/fonts/*.ttf` | TTF (bevroren) | — | 330 kB per stuk |

PDF-generatie (zwaarste referentierapport): invoer ≤ 1,5 MB, gedecodeerde beelden ≤ 5 MB,
PDF ≤ 1 MB, CPU ≤ 6 s in CI (lokaal ± 0,8 s), geheugen ≤ 150 MB.

Build-uitvoer: `dist/assets` ≤ 6 MB, geen bestand > 1 MB, CSS ≤ 45 kB per bestand,
eerste JavaScript ≤ 150 kB per pagina (Quickscan ≤ 1,3 MB, dashboard ≤ 1,15 MB).
De twee mobiele V11-varianten en de geoptimaliseerde volledige keuzebeelden blijven
samen binnen het bestaande V11-beeldbudget van 3,3 MB en `dist/media` van 3,5 MB.
De volledige resolutie blijft beschikbaar voor scherpere schermen en de woningtextuur.
De best beschikbare referenties voor deze bestaande V11-beelden staan in `masters/web/v11/`;
de oorspronkelijke bronfoto's zijn niet beschikbaar.

## Werkwijze voor een nieuwe of vervangen afbeelding

1. Bewaar het origineel in `masters/web/`.
2. Maak de productieversie, bijvoorbeeld:
   - foto: `cwebp -q 82 -m 6 -resize 1200 0 masters/web/foto.jpg -o src/assets/foto.webp` (detailrijke gevels: `-q 75`)
   - projectcover, extra: `cwebp -q 75 -m 6 -resize 640 0 masters/web/foto.jpg -o src/assets/foto-640.webp`
   - beeld dat altijd in 4:5 getoond wordt: eerst bijsnijden tot 4:5, dan 960 × 1200.
3. Vergelijk origineel en resultaat visueel op desktop en mobiel.
4. Vervang je het PDF-logo: nieuwe pointer én nieuwe kopie in `test/fixtures/brand/`, daarna de PDF's van de referentiecases vergelijken.
5. Voer `npm test`, `npm run build` en `npm run check:budgets` uit.

## Bewaking (verplichte releasevoorwaarden)

- `test/resource-budgets.test.js` (in `npm test`): categorie, grootte, resolutie, formaat en transparantie van elke afbeelding;
  lettertypen; weesbestanden en verbroken verwijzingen; uitgesteld laden; CDN-merkassets; PDF-assets en het
  CPU-, geheugen- en groottebudget van een echte PDF-generatie.
- `scripts/check-dist-budgets.js` (`npm run check:budgets`, na de build): groottes van de gepubliceerde bestanden en
  het eerste JavaScript per pagina; de PDF-generator mag nergens vooraf geladen worden.
- GitHub: workflow "Quality gate" draait beide bij elke wijziging; de publicatieworkflow voert ze uit vóór de
  publicatie en stopt bij een overschrijding.

Een budget verhogen kan alleen bewust: pas `scripts/resource-budgets.js` aan en motiveer het in de commit.
