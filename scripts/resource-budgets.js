/**
 * Permanente resourcebudgetten (zie docs/asset-resource-standaard.md).
 * Eén bron voor test/resource-budgets.test.js (bronbestanden) en
 * scripts/check-dist-budgets.js (build-uitvoer). Een budget verhogen is een
 * bewuste beslissing: pas het hier aan en motiveer het in de commit.
 */
const KB = 1000;

/** Eerste passende regel bepaalt de categorie; een bestand zonder regel laat de test falen. */
export const IMAGE_RULES = [
  { category: "PDF 5.1 omslag", match: /^public\/qs5\/qs-cover\.jpg$/, maxBytes: 65 * KB, maxWidth: 720, maxHeight: 640, alpha: false },
  { category: "PDF 5.1 detail", match: /^public\/qs5\/qs-[a-z]+\.jpg$/, maxBytes: 55 * KB, maxWidth: 380, maxHeight: 324, alpha: false },
  { category: "PDF 5.1 logo", match: /^public\/qs5\/dimac-qs\.png$/, maxBytes: 15 * KB, maxWidth: 280, maxHeight: 180, alpha: true },
  { category: "hero (AVIF/WebP)", match: /^src\/assets\/hero-[a-z0-9-]+\.(avif|webp)$/, maxBytes: 200 * KB, maxWidth: 1920, maxHeight: 1280, alpha: false },
  { category: "hero (JPEG-terugval)", match: /^src\/assets\/hero-living\.jpg$/, maxBytes: 350 * KB, maxWidth: 1920, maxHeight: 1280, alpha: false },
  { category: "projectkaart 640 px", match: /^src\/assets\/[a-z0-9-]+-640\.webp$/, maxBytes: 130 * KB, maxWidth: 640, maxHeight: 960, alpha: false },
  { category: "webfoto", match: /^src\/assets\/[a-z0-9-]+\.webp$/, maxBytes: 320 * KB, maxWidth: 1600, maxHeight: 1600, alpha: false },
  { category: "PDF-illustratie", match: /^src\/assets\/dimac-(gebouw|woning)\.png$/, maxBytes: 180 * KB, maxWidth: 806, maxHeight: 700, alpha: true },
  // V14.1-ontwerp: eigen map (src/media/v14) met eigen regels; de bestaande regels en plafonds blijven ongewijzigd.
  { category: "V14 keuzebeeld (ook textuur van de voorbeeldwoning)", match: /^src\/media\/v14\/keuze-[a-z]+\.webp$/, maxBytes: 340 * KB, maxWidth: 1122, maxHeight: 1402, alpha: false },
  { category: "V14 sfeerbeeld", match: /^src\/media\/v14\/sfeer-[a-z]+\.webp$/, maxBytes: 320 * KB, maxWidth: 1536, maxHeight: 1024, alpha: false },
  { category: "V14 stapbeeld", match: /^src\/media\/v14\/stap-[a-z]+\.webp$/, maxBytes: 150 * KB, maxWidth: 1536, maxHeight: 1024, alpha: false },
  { category: "V14 dienstbeeld", match: /^src\/media\/v14\/dienst-\d{2}\.webp$/, maxBytes: 95 * KB, maxWidth: 496, maxHeight: 496, alpha: false },
  { category: "V14 detailbeeld", match: /^src\/media\/v14\/beeld-[a-z]+\.webp$/, maxBytes: 60 * KB, maxWidth: 502, maxHeight: 502, alpha: false },
  { category: "V14 portret", match: /^src\/media\/v14\/portret-[a-z]+\.webp$/, maxBytes: 200 * KB, maxWidth: 1000, maxHeight: 1500, alpha: false },
  // De opening van de lus en de metalen haak moeten transparant blijven op Ons verhaal.
  { category: "V14 nekkoord", match: /^src\/media\/v14\/nekkoord-zwart\.webp$/, maxBytes: 65 * KB, maxWidth: 1000, maxHeight: 1000, alpha: true },
  // Deelbeeld per pagina (linkvoorbeelden): vast formaat 1200 × 630.
  { category: "deelbeeld per pagina", match: /^public\/og\/[a-z0-9-]+\.jpg$/, maxBytes: 150 * KB, maxWidth: 1200, maxHeight: 630, alpha: false },
  { category: "favicon", match: /^public\/favicon\.png$/, maxBytes: 10 * KB, maxWidth: 64, maxHeight: 64, alpha: true },
  { category: "e-maillogo (oude berichten)", match: /^public\/logo-dimac\.png$/, maxBytes: 40 * KB, maxWidth: 256, maxHeight: 256, alpha: true },
  { category: "deelafbeelding (Open Graph)", match: /^public\/og-dimac\.jpg$/, maxBytes: 150 * KB, maxWidth: 1200, maxHeight: 900, alpha: false },
];

/** Gemiddeld budget over alle webfoto's samen: houdt de reeks als geheel licht. */
export const WEB_PHOTO_TOTAL_MAX_BYTES = 3_200 * KB;

/** Alle beelden van het V14.1-ontwerp samen (keuze-, sfeer-, stap-, dienst- en detailbeelden en het portret). */
export const V14_MEDIA_TOTAL_MAX_BYTES = 3_300 * KB;
/** Alle deelbeelden samen. */
export const SHARE_IMAGES_TOTAL_MAX_BYTES = 2_600 * KB;

/** Exacte lijst: een nieuw of vervangen lettertype vraagt een bewuste budgetkeuze. */
export const FONT_BUDGETS = {
  "Manrope-460.ttf": 36 * KB,
  "Manrope-555.ttf": 36 * KB,
  "Manrope-685.ttf": 36 * KB,
  "Newsreader-416.ttf": 62 * KB,
  "DimacDisplay-Medium-latin.woff2": 30 * KB,
  "Inter-Medium-cta-latin.woff2": 55 * KB,
  "Inter-Regular-latin.woff2": 30 * KB,
  "Inter-SemiBold-latin.woff2": 30 * KB,
  "PlayfairDisplay-Regular-latin.woff2": 30 * KB,
  "PlayfairDisplay-SemiBold-latin.woff2": 30 * KB,
  "Inter-Regular.woff2": 110 * KB,
  "Inter-SemiBold.woff2": 110 * KB,
  "PlayfairDisplay-Regular.woff2": 50 * KB,
  "PlayfairDisplay-SemiBold.woff2": 50 * KB,
  // V14.1-ontwerp (variabele lettertypen, src/media/v14/fonts).
  "Manrope-Variable.woff2": 30 * KB,
  "Newsreader-Italic-Variable.woff2": 70 * KB,
  // PDF-lettertypen (browserdownload en mailbijlage): bevroren, niet vervangen zonder PDF-vergelijking.
  "Inter-Regular.ttf": 330 * KB,
  "Inter-SemiBold.ttf": 330 * KB,
  "PlayfairDisplay-Regular.ttf": 130 * KB,
  "PlayfairDisplay-SemiBold.ttf": 130 * KB,
};

/** Bestanden zonder verwijzing in de code die toch bewust in productie blijven. */
export const UNREFERENCED_ALLOWED = new Set([
  "public/favicon.ico", // browsers vragen /favicon.ico zelf op
  "public/logo-dimac.png", // eerder verzonden e-mails verwijzen naar dit adres
]);

/** Merkassets op het CDN (pointerbestanden in supabase/functions/_shared/brand). */
export const BRAND_BUDGETS = {
  web: { maxBytes: 35 * KB, type: "image/webp" },
  pdf: { maxBytes: 200 * KB, type: "image/png", maxWidth: 512, maxHeight: 512 },
  icon192: { maxBytes: 30 * KB, type: "image/png" },
  icon512: { maxBytes: 160 * KB, type: "image/png" },
  maskable: { maxBytes: 160 * KB, type: "image/png" },
};

/** PDF-generatie op de server: begrensde CPU-tijd en geheugen per aanvraag. */
export const PDF_BUDGETS = {
  inputBytes: 1_500 * KB, // logo + illustraties + vier lettertypen
  decodedPixelBytes: 5_000 * KB, // breedte × hoogte × 4 over alle PDF-afbeeldingen
  outputBytes: 1_000 * KB, // zwaarste referentierapport
  cpuMs: 6_000, // ruime marge voor trage CI; lokaal ± 1 s
  heapGrowthBytes: 150_000 * KB, // gelijk aan het geheugenplafond van de server
};

/** Build-uitvoer (dist), gecontroleerd na `npm run build`. */
export const DIST_BUDGETS = {
  assetsDirBytes: 6_000 * KB,
  /** dist/media: beelden en lettertypen van het V14.1-ontwerp, per pagina en uitgesteld geladen. */
  mediaDirBytes: 3_500 * KB,
  /** De geoptimaliseerde V14.1-reeks gebruikt hetzelfde plafond; de hoofdcontrole leest deze sleutel. */
  v14MediaDirBytes: 3_500 * KB,
  maxSingleFileBytes: 1_000 * KB, // geen enkel gepubliceerd bestand (bronkaarten uitgezonderd)
  cssFileBytes: 45 * KB,
  htmlFileBytes: 30 * KB,
  /** Eerste JavaScript per pagina (startbestand + voorgeladen modules), ongecomprimeerd. */
  pageJsBytes: { default: 150 * KB, admin: 1_150 * KB },
  /** Deze modules mogen nooit bij het openen van een pagina geladen worden. */
  lazyOnlyChunks: [/^quickscanPdf-/],
};
