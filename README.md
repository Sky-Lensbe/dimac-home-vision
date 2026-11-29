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

`npm run build` bouwt de site in `dist/`; `npm run preview` serveert de build
lokaal. De tests gebruiken de ingebouwde Node.js-testmodules:

```sh
npm test
npm run typecheck
```

De GitHub Pages-deploy voert beide controles uit vóór de build en publiceert
niet als een controle of de build mislukt.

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

De Quickscan bundelt gerelateerde vragen over renovaties, documenten, ramen,
verwarming en keuken/badkamer in één scherm per onderwerp. Leeftijden kunnen
samen worden ingevuld en daarna per onderdeel via “Apart aanpassen” gewijzigd.
Bij meerdere verwarmingssystemen blijft de leeftijd gekoppeld aan het toestel
als de hoofdverwarming verandert. Alleen de leeftijd van de hoofdverwarming
telt mee in de bestaande score; leeftijden van nevensystemen zijn optionele
context. Veiligheidsvragen blijven verplicht. Het antwoordoverzicht laat
gerichte wijzigingen toe en vraagt nieuw toepasselijke ontbrekende antwoorden
voordat een resultaat wordt getoond.

Publiceer deze vragenlijstwijziging samen met de Supabase Edge Function
`quickscan-submit`: browser en server delen vragenversie `qs-questions-2.3.6`.
De bestaande JSON-antwoorden en rapport-snapshots vereisen geen
databasemigratie. Bestaande opgeslagen rapporten worden niet herberekend.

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
