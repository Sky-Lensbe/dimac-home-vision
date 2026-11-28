# Dimac

De DIMAC-site gebruikt HTML, CSS, TypeScript, `@vandeurenglenn/lite` en Rollup.

## Ontwikkeling

Node.js 22 of nieuwer en npm zijn vereist.

```sh
npm install
npm run dev
```

`npm run build` bouwt de site in `dist/`; `npm run preview` serveert de build
lokaal. De tests gebruiken de ingebouwde Node.js-testmodules:

```sh
npm test
```

De SQL-migraties en Drizzle-configuratie blijven bewaard, maar de migratietools
worden niet standaard geïnstalleerd. Databasemigraties vereisen afzonderlijke
voorbereiding en goedkeuring.

De HTML-bronnen staan in `src/index.html` en `src/pages-html/`, met
paginaspecifieke ingangen in `src/lite/entries/`. Rechtstreekse bezoeken en
herladen laden de betreffende HTML-pagina. Zodra de shell geladen is, haalt
interne navigatie de bestemmings-HTML en paginamodule lazy op zonder de shell
te vervangen.

Elke pagina is een `LiteElement` met een eigen shadow root en gedeelde stijlen.
Rollup dedupliceert gedeelde code; stijlen laden vóór de pagina wordt getoond.
Componenten gebruiken Lite-decorators; Rollup compileert de moderne
decoratorsyntax. De shell wordt pas geregistreerd nadat de stijlen zijn geladen.

Voeg nieuwe pagina's toe aan `rollup.config.js` en
`scripts/copy-lite-site.mjs`. Projectdetailpagina's worden gegenereerd uit
`src/data/developments.ts`.
