# Dimac

De DIMAC-site gebruikt HTML, CSS, TypeScript, `@vandeurenglenn/lite` en Rollup.

## Ontwikkeling

Node.js 22 of nieuwer en npm zijn vereist.

De build leest lokale `.env` met Node.js; kopieer `.env.example` en vul de
projectwaarden in. `.env` blijft lokaal en wordt door Git genegeerd.
`SUPABASE_URL` en `SUPABASE_PUBLISHABLE_KEY` configureren de browserclient;
omgevingsvariabelen hebben voorrang op `.env`. Alleen expliciet ingestelde
publieke browserwaarden worden in de frontendbundle opgenomen. Andere lokale
servergeheimen kunnen in `.env` staan, maar productiegeheimen horen in de
beveiligde server-/Supabase-omgeving en nooit in de browserbundle.
Vaste site- en bedrijfsgegevens staan in `src/manifest.json` en worden via
`src/lib/constants.ts` gedeeld. De build neemt deploymentwaarden in diezelfde
frontendconfiguratie op; HTML krijgt geen inline `__DIMAC_CONFIG__` meer.

```sh
npm install
npm run dev
```

Elke Rollup-build verwijdert eerst de volledige `dist/`-map en bouwt de site
opnieuw; bewaar daar dus geen eigen bestanden. `npm run preview` serveert de
build lokaal. De tests gebruiken de ingebouwde Node.js-testmodules:

```sh
npm test
npm run typecheck
```

De GitHub Pages-deploy voert beide controles uit vóór de build en publiceert
niet als een controle of de build mislukt.

### Lighthouse

De workflow **Lighthouse report** bouwt de site en meet bij elke push en pull
request, of na een handmatige start, de homepage, totaalrenovaties, Woningscan en
Quickscan. Elke pagina wordt driemaal gemeten met mobiele emulatie
(412 × 823 pixels). Download bij de GitHub Actions-run het artifact
`lighthouse-results` voor het visuele `lighthouse-overzicht.pdf`, een apart
PDF-rapport per pagina, het Markdown-overzicht en de volledige HTML- en
JSON-rapporten, zonder tijdelijke openbare opslag. De PDF's zijn geschikt om
te delen; de paginanummers volgen de volgorde in het overzicht. De samenvatting
en PDF's tonen ook het verschil met een eerdere
geslaagde run van dezelfde branch of pull request en gebeurtenis, als die
dezelfde meetinstellingen, Lighthouse-versie en Chrome-hoofdversie gebruikt.
De resultaten worden als Actions-cache bewaard; bij de eerste run of na het
vervallen van de cache is er nog geen vergelijking beschikbaar. Kleine
verschillen kunnen meetvariatie zijn.
Er gelden geen scoredrempels. De site staat standaard op `noindex`, wat de
SEO-score kan beïnvloeden.

### Staging

De workflow **Deploy staging** publiceert automatisch bij een push naar een
branch en kan ook handmatig worden gestart. Alle branches delen hetzelfde
stagingadres: na een geslaagde build vervangt de nieuwe versie de vorige. Een
nieuwe run annuleert een nog lopende stagingrun. Hij publiceert naar
`https://staging.dimac.be`, via een afzonderlijk Cloudflare Pages-project
`dimac-home-staging` (Direct Upload, productiebranch `main` binnen dat project).
Die Cloudflare-branch blijft `main`, ongeacht de GitHub-bronbranch, zodat alle
deploys op hetzelfde stagingadres terechtkomen. GitHub voert de workflow alleen
uit als de gepushte branch het workflowbestand bevat; werk bestaande branches
die dit bestand nog niet hebben eerst bij.
De productie-deploy blijft ongewijzigd. De staging-build gebruikt eigen canonieke
URL's, `noindex, nofollow` en een `X-Robots-Tag` op alle antwoorden. Dit is geen
toegangsbeveiliging; scherm de staginghost en Pages-alias zo nodig af met Cloudflare Access.
Staging gebruikt hetzelfde Supabase-project en dezelfde Edge Functions als productie.
Inzendingen worden dus echt opgeslagen en kunnen echte e-mails naar de aanvrager en
interne ontvangers versturen. Gebruik voor tests alleen gegevens en adressen van
ontvangers die hiermee instemmen.

Eenmalige inrichting:

1. Maak het Cloudflare Pages-project aan, koppel `staging.dimac.be` via **Custom
   domains** en laat Cloudflare de DNS-record en het certificaat activeren.
2. Maak in GitHub de environment `staging` en stel daarin de secrets
   `CLOUDFLARE_ACCOUNT_ID` en `CLOUDFLARE_API_TOKEN` in. Gebruik een token met
   uitsluitend de benodigde Cloudflare Pages-rechten. Sta alle branches toe die
   automatisch mogen deployen en vertrouw de schrijvers ervan: hun code krijgt
   toegang tot de productiebackend en draait in de deployworkflow. Een verplichte
   goedkeuring onderbreekt de automatische publicatie.
3. Controleer dat het bestaande Supabase-project en de Edge Functions operationeel
   zijn en dat hun `RESEND_API_KEY` echte verzending vanaf `info@dimac.be` toestaat.
   Zonder werkende mailprovider wordt de verzending als mislukt getoond.
4. Push naar een branch met de workflow of start **Deploy staging** vanuit GitHub Actions en controleer
   de HTTPS-site, routes en testformulieren. Voor productie blijft afzonderlijke
   toestemming nodig.

De formulieren gebruiken momenteel Supabase Edge Functions, die in een
Deno-compatibele serveromgeving draaien. Een volledige overstap naar Node.js
vereist een afzonderlijk gehoste Node-server; GitHub Pages kan alleen statische
bestanden serveren.

De lokale PDF-controle gebruikt Node.js en een synthetische snapshot:

```sh
node --import ./test/register.js scripts/check-quickscan-server-pdf.ts <snapshot.json> <asset-directory> /tmp/report.pdf
```

Databasewijzigingen worden voortaan beheerd via de Supabase CLI en
`supabase/migrations/`. Drizzle wordt niet meer gebruikt.
`supabase/schema-baseline.sql` bewaart de op 2026-11-29 geëxporteerde structuur
van het publieke schema, inclusief rechten, RLS en applicatietriggers.
Deze referentie bevat geen tabelgegevens en staat bewust buiten de migratiemap:
voer ze niet opnieuw uit op de bestaande database. De beheerde Supabase-schema's
(zoals `auth`) worden niet mee geëxporteerd.
Er is nog geen geregistreerde migratiegeschiedenis; stem die vóór de eerste
nieuwe migratie af met de bestaande database. Databasemigraties vereisen
afzonderlijke voorbereiding en goedkeuring en draaien niet tijdens de site-build.

Het beheerdersdashboard toont naast de tellers grafieken voor opvolgstatus,
drone-advies en marketingtoestemming. Deze gebruiken dezelfde geladen leads,
los van de tabelfilters; ontbrekende rapporten worden apart weergegeven.

De Quickscan toont één vraag per scherm. Nieuw toepasselijke vragen worden
alsnog gesteld voordat het resultaat verschijnt. Publiceer wijzigingen in
de vragenlijst samen met de Supabase Edge Function `quickscan-submit`.
Bestaande opgeslagen rapporten worden niet herberekend.

De Rollup-build ontdekt paginacomponenten en maakt voor elke route een
HTML-pagina en paginamodule. Rechtstreekse bezoeken en herladen laden de
betreffende pagina; interne navigatie haalt die lazy op zonder de shell te
vervangen. Frontendcomponenten en stijlen staan in `src/frontend/`; de
gebouwde modules en route-stijlen komen in `dist/frontend/`.
Alle HTML-pagina's worden tijdens de build gegenereerd uit de paginametadata;
losse HTML-sjablonen zijn niet nodig.

Elke pagina is een `LiteElement` met een eigen shadow root en gedeelde stijlen.
Rollup dedupliceert gedeelde code; stijlen laden vóór de pagina wordt getoond.
Componenten gebruiken Lite-decorators; Rollup compileert de moderne
decoratorsyntax met TypeScript. JavaScript wordt niet geminimaliseerd. De shell
wordt pas geregistreerd nadat de stijlen zijn geladen.
PDF's gebruiken de teken- en afbeeldingsfuncties van jsPDF; de optionele
HTML- en SVG-importfuncties worden niet in de browserbundel opgenomen.

## Gegevens en pagina's aanpassen

Bedrijfsgegevens en de standaard site-URL staan in `src/manifest.json`.
`DIMAC_SITE_URL` kan de URL bij een build overschrijven. De gepubliceerde
tarieven blijven in de gedeelde Woningscan-catalogus staan. Bevestigde
vastgoedprojecten staan in `src/projects.json`; afbeeldingen en andere
beschrijvende velden zijn optioneel. Bij een afbeelding hoort een alt-tekst.
De gedeelde projectweergave staat in `src/frontend/project-shared.ts`. De build
maakt automatisch projectpagina's en een sitemap.
De Woningscan-pagina krijgt breadcrumb-structured-data voor haar zichtbare
kruimelpad; bij interne navigatie wordt deze metadata mee bijgewerkt.

Voeg een nieuw component toe aan `src/frontend/pages/`, bijvoorbeeld
`voorbeeld.ts`:

```ts
import { PublicElement, customElement, html } from "../shared";

export const page = {
  path: "/voorbeeld",
  title: "Voorbeeld | Dimac",
  description: "Beschrijving van deze pagina.",
};

@customElement("dimac-page-voorbeeld")
class Voorbeeld extends PublicElement {
  render() {
    return html`<h1>Voorbeeld</h1>`;
  }
}
```

Bestandsnaam en componentnaam moeten overeenkomen. `path` is optioneel en
standaard `/<bestandsnaam>`; `title` en `description` zijn verplicht.
Projectdetailpagina's halen deze waarden uit `src/projects.json`.
De metadata bevat uitsluitend vaste
tekstwaarden en booleans. Voor formulieren kan `needsForms: true` worden
toegevoegd; `noindex: true` sluit een pagina uit van indexering en de sitemap.
Na een build is de pagina bereikbaar zonder registratie elders. Voeg eventueel
zelf een link toe aan de navigatie; die wordt niet automatisch gewijzigd.
