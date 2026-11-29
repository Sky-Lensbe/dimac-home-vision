# Dimac

De DIMAC-site gebruikt HTML, CSS, TypeScript, `@vandeurenglenn/lite` en Rollup.

## Ontwikkeling

Node.js 22 of nieuwer en npm zijn vereist.

De build leest `.env` met Node.js. `SUPABASE_URL` en
`SUPABASE_PUBLISHABLE_KEY` configureren de browserclient;
omgevingsvariabelen hebben voorrang op `.env`. Gebruik uitsluitend een
publieke publishable key: deze waarden komen in de website terecht.
Servergeheimen horen niet in dit bestand.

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

De SQL-migraties blijven bewaard, maar migratietools worden niet standaard
geïnstalleerd. Databasemigraties vereisen afzonderlijke voorbereiding en
goedkeuring.

De Rollup-build ontdekt paginacomponenten en maakt voor elke route een
HTML-pagina en paginamodule. Rechtstreekse bezoeken en herladen laden de
betreffende pagina; interne navigatie haalt die lazy op zonder de shell te
vervangen. Bestaande HTML-sjablonen staan in `src/index.html` en
`src/pages-html/`.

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
De gedeelde projectweergave staat in `src/lite/project-shared.ts`. De build
maakt automatisch projectpagina's en een sitemap.
De Woningscan-pagina krijgt breadcrumb-structured-data voor haar zichtbare
kruimelpad; bij interne navigatie wordt deze metadata mee bijgewerkt.

Voeg een nieuw component toe aan `src/lite/pages/`, bijvoorbeeld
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
standaard `/<bestandsnaam>`; `title` en `description` zijn verplicht wanneer
er geen bestaand HTML-sjabloon is. De metadata bevat uitsluitend vaste
tekstwaarden en booleans. Voor formulieren kan `needsForms: true` worden
toegevoegd; `noindex: true` sluit een pagina uit van indexering en de sitemap.
Na een build is de pagina bereikbaar zonder registratie elders. Voeg eventueel
zelf een link toe aan de navigatie; die wordt niet automatisch gewijzigd.
