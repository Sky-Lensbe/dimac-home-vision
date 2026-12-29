import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jsPDF } from 'jspdf';
import { imageInfo } from './lib/image-info.js';
import {
  BRAND_BUDGETS, FONT_BUDGETS, IMAGE_RULES, PDF_BUDGETS, SHARE_IMAGES_TOTAL_MAX_BYTES, UNREFERENCED_ALLOWED, V14_MEDIA_TOTAL_MAX_BYTES, WEB_PHOTO_TOTAL_MAX_BYTES,
} from '../scripts/resource-budgets.js';
import { BRAND } from '../supabase/functions/_shared/brand/assets.js';
import { PACKAGE_IDS, pageMeta, sitePages } from '../src/frontend/v14/paths.js';
import { composeReport } from '../supabase/functions/_shared/quickscan/report.ts';
import { renderSnapshotPdf as render238 } from '../supabase/functions/_shared/quickscan/pdf/render238.ts';

// Permanente bewaking van de asset- en resourcestandaard (docs/asset-resource-standaard.md).
// Een zwaar of verkeerd geformatteerd bestand is een technische regressie: deze tests
// blokkeren de release voordat het de site, de PDF of de mailverzending kan vertragen.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (file) => path.relative(root, file).split(path.sep).join('/');
const kb = (bytes) => `${Math.round(bytes / 1000)} kB`;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(path.join(root, dir), { withFileTypes: true })) {
    const child = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...await walk(child));
    else out.push(child);
  }
  return out;
}

// src/media bevat de beelden en lettertypen van het V14.1-ontwerp; ze vallen onder dezelfde bewaking.
const productionFiles = [...await walk('src/assets'), ...await walk('src/media'), ...await walk('public')];
// Het favicon is het enige vectorbestand; het heeft een eigen, vaste controle verderop.
const imageFiles = productionFiles.filter((file) => /\.(png|jpe?g|webp|avif|gif|svg|bmp|tiff?)$/i.test(file) && file !== 'public/favicon.svg');
const shareImages = new Set([...sitePages().map((page) => page.image), ...PACKAGE_IDS.map((id) => pageMeta(`pakket-${id}`).image)].map((image) => `public${image}`));
const sourceFiles = [
  ...(await walk('src')).filter((file) => /\.(ts|js|json|css)$/.test(file) && !file.endsWith('.asset.json')),
  ...(await walk('scripts')).filter((file) => /\.(ts|js)$/.test(file) && !file.endsWith('resource-budgets.js')),
  ...(await walk('supabase/functions')).filter((file) => /\.(ts|js)$/.test(file)),
];
const sources = new Map(await Promise.all(sourceFiles.map(async (file) => [file, await readFile(path.join(root, file), 'utf8')])));
const allSource = [...sources.values()].join('\n');
const projects = JSON.parse(sources.get('src/projects.json'));

test('elke afbeelding valt in een categorie en blijft binnen grootte, resolutie en formaat', async () => {
  let photoTotal = 0, v14Total = 0, shareTotal = 0;
  for (const file of imageFiles) {
    const rule = IMAGE_RULES.find((item) => item.match.test(file));
    assert.ok(rule, `${file}: geen categorie in scripts/resource-budgets.js. Optimaliseer het bestand en wijs een budget toe.`);
    const bytes = await readFile(path.join(root, file));
    const info = imageInfo(bytes);
    assert.ok(bytes.length <= rule.maxBytes, `${file} (${rule.category}): ${kb(bytes.length)}, maximaal ${kb(rule.maxBytes)}`);
    assert.ok(info.width <= rule.maxWidth && info.height <= rule.maxHeight,
      `${file} (${rule.category}): ${info.width}×${info.height}, maximaal ${rule.maxWidth}×${rule.maxHeight}`);
    const extension = path.extname(file).slice(1).replace('jpg', 'jpeg');
    assert.equal(info.format, extension, `${file}: inhoud is ${info.format}, extensie zegt ${extension}`);
    if (rule.alpha) assert.ok(info.alpha, `${file}: PNG zonder transparantie; gebruik WebP of JPEG`);
    else assert.equal(info.alpha, false, `${file}: transparantie is hier niet functioneel nodig`);
    if (rule.category === 'webfoto' || rule.category === 'projectkaart 640 px') photoTotal += bytes.length;
    if (rule.category.startsWith('V14 ')) v14Total += bytes.length;
    if (rule.category === 'deelbeeld per pagina') shareTotal += bytes.length;
  }
  assert.ok(photoTotal <= WEB_PHOTO_TOTAL_MAX_BYTES, `alle webfoto's samen: ${kb(photoTotal)}, maximaal ${kb(WEB_PHOTO_TOTAL_MAX_BYTES)}`);
  assert.ok(v14Total <= V14_MEDIA_TOTAL_MAX_BYTES, `alle V14-beelden samen: ${kb(v14Total)}, maximaal ${kb(V14_MEDIA_TOTAL_MAX_BYTES)}`);
  assert.ok(shareTotal <= SHARE_IMAGES_TOTAL_MAX_BYTES, `alle deelbeelden samen: ${kb(shareTotal)}, maximaal ${kb(SHARE_IMAGES_TOTAL_MAX_BYTES)}`);
  const favicon = await readFile(path.join(root, 'public/favicon.svg'), 'utf8');
  assert.ok(favicon.length <= 8_000 && favicon.startsWith('<svg') && !/<script|<image|href=/i.test(favicon), 'public/favicon.svg: klein vectorbestand zonder script of ingesloten beeld');
});

test('lettertypen: alleen de bekende, begrensde bestanden', async () => {
  const fonts = productionFiles.filter((file) => /\.(woff2?|ttf|otf|eot)$/i.test(file));
  assert.deepEqual(fonts.map((file) => path.basename(file)).sort(), Object.keys(FONT_BUDGETS).sort(),
    'nieuw of verwijderd lettertype: werk FONT_BUDGETS bij en controleer web en PDF');
  for (const file of fonts) {
    const { size } = await stat(path.join(root, file));
    const max = FONT_BUDGETS[path.basename(file)];
    assert.ok(size <= max, `${file}: ${kb(size)}, maximaal ${kb(max)}`);
  }
  // Latijnse subsets moeten als eerste keuze beschikbaar blijven via unicode-range.
  assert.match(sources.get('src/frontend/shared.css') ?? await readFile(path.join(root, 'src/frontend/shared.css'), 'utf8'), /unicode-range/);
});

test('geen weesbestanden in productie en geen verbroken verwijzingen', async () => {
  for (const file of productionFiles) {
    if (file.endsWith('.asset.json') || /\.(txt)$/.test(file) || UNREFERENCED_ALLOWED.has(file)) continue;
    // Een deelbeeld hoort bij een pagina uit de adressenlijst (src/frontend/v14/paths.js).
    assert.ok(allSource.includes(path.basename(file)) || coverVariants.has(file) || shareImages.has(file),
      `${file} wordt nergens gebruikt: verplaats het naar masters/orphans of verwijs ernaar`);
  }
  const existing = new Set(productionFiles);
  for (const image of shareImages) assert.ok(existing.has(image), `${image} ontbreekt: elke pagina heeft een deelbeeld nodig`);
  for (const [file, text] of sources) {
    if (file.startsWith('supabase/')) continue; // historische renderers verwijzen via CDN-pointers
    for (const [url] of text.matchAll(/\/assets\/[A-Za-z0-9_./-]+\.(?:webp|avif|jpe?g|png|svg|woff2|ttf)/g)) {
      assert.ok(existing.has(`src${url}`), `${file} verwijst naar ontbrekend bestand ${url}`);
    }
  }
  assert.doesNotMatch(allSource, /masters\//, 'masterbestanden mogen niet in productiecode gebruikt worden');
});

const coverVariants = new Set(projects.filter((p) => p.cover).map((p) => `src${p.cover.replace(/\.webp$/, '-640.webp')}`));

test('projectfoto\'s zijn WebP en elke cover heeft een lichte 640 px-variant', () => {
  for (const project of projects) {
    for (const src of [project.cover, ...(project.gallery ?? []).map((image) => image.src)].filter(Boolean)) {
      assert.match(src, /^\/assets\/[a-z0-9-]+\.webp$/, `${project.slug}: ${src} moet een geoptimaliseerde WebP zijn`);
    }
  }
  for (const variant of coverVariants) assert.ok(productionFiles.includes(variant), `${variant} ontbreekt`);
});

test('afbeeldingen onder de vouw laden uitgesteld; alleen de eerste beelden laden direct', () => {
  const eager = [];
  for (const [file, text] of sources) {
    if (!file.startsWith('src/frontend/') || /quickscan-report\d*\.ts$|brand\.ts$/.test(file)) continue;
    for (const [tag] of text.matchAll(/<img\b[^>]*>/gs)) if (!tag.includes('loading="lazy"')) eager.push(`${file}: ${tag.slice(0, 60)}`);
  }
  // Alleen het eerste zichtbare beeld van een pagina laadt direct: de twee fotokeuzes van het keuzescherm (shell.js; op
  // andere pagina's zet de build ze op uitgesteld laden) en de hoofdfoto van een pagina (lead14). Al het andere laadt uitgesteld.
  const expected = ['v14/shell.js', 'v14/shell.js', 'v14/site.js'];
  assert.equal(eager.length, expected.length, `onverwachte direct ladende afbeeldingen:\n${eager.join('\n')}`);
  for (const file of new Set(expected)) {
    assert.equal(eager.filter((item) => item.startsWith(`src/frontend/${file}:`)).length, expected.filter((item) => item === file).length, `direct ladende afbeeldingen in ${file}`);
  }
});

test('merkassets op het CDN blijven binnen hun budget', () => {
  for (const [name, budget] of Object.entries(BRAND_BUDGETS)) {
    const asset = BRAND[name];
    assert.equal(asset.content_type, budget.type, `${name}: formaat`);
    assert.ok(asset.size > 0 && asset.size <= budget.maxBytes, `${name}: ${kb(asset.size)}, maximaal ${kb(budget.maxBytes)}`);
  }
});

const pdfAssetFiles = {
  [BRAND.pdf.url]: 'test/fixtures/brand/dimac-liquid-glass-pdf.png',
  'PlayfairDisplay-Regular.ttf': 'src/assets/fonts/PlayfairDisplay-Regular.ttf',
  'PlayfairDisplay-SemiBold.ttf': 'src/assets/fonts/PlayfairDisplay-SemiBold.ttf',
  'Inter-Regular.ttf': 'src/assets/fonts/Inter-Regular.ttf',
  'Inter-SemiBold.ttf': 'src/assets/fonts/Inter-SemiBold.ttf',
  'dimac-gebouw.png': 'src/assets/dimac-gebouw.png',
  'dimac-woning.png': 'src/assets/dimac-woning.png',
};

test('PDF-assets: logo, illustraties en lettertypen passen in het servergeheugen', async () => {
  const logo = await readFile(path.join(root, pdfAssetFiles[BRAND.pdf.url]));
  // De lokale kopie is het bestand waarnaar de pointer verwijst: een nieuw logo vraagt een nieuwe kopie én controle.
  assert.equal(logo.length, BRAND.pdf.size, 'test/fixtures/brand bevat niet het actuele PDF-logo; vervang de kopie samen met de pointer');
  const info = imageInfo(logo);
  assert.equal(info.format, 'png');
  assert.ok(info.width <= BRAND_BUDGETS.pdf.maxWidth && info.height <= BRAND_BUDGETS.pdf.maxHeight,
    `PDF-logo is ${info.width}×${info.height}; maximaal ${BRAND_BUDGETS.pdf.maxWidth}×${BRAND_BUDGETS.pdf.maxHeight}`);
  let input = 0, decoded = 0;
  for (const file of Object.values(pdfAssetFiles)) {
    const bytes = await readFile(path.join(root, file));
    input += bytes.length;
    if (file.endsWith('.png')) { const image = imageInfo(bytes); decoded += image.width * image.height * 4; }
  }
  assert.ok(input <= PDF_BUDGETS.inputBytes, `PDF-invoer: ${kb(input)}, maximaal ${kb(PDF_BUDGETS.inputBytes)}`);
  assert.ok(decoded <= PDF_BUDGETS.decodedPixelBytes, `gedecodeerde PDF-beelden: ${kb(decoded)}, maximaal ${kb(PDF_BUDGETS.decodedPixelBytes)}`);
});

test('PDF-generatie van het zwaarste referentierapport blijft binnen CPU-, geheugen- en groottebudget', async () => {
  const fixtures = JSON.parse(await readFile(path.join(root, 'test/fixtures/quickscan-presentation.json'), 'utf8'));
  const deps = {
    jsPDF,
    categories: ['Beperkte renovatiesignalen', 'Enkele aandachtspunten', 'Verhoogde renovatiesignalen', 'Prioritaire beoordeling aanbevolen'].map((label) => ({ label })),
    assets: { logo: [BRAND.pdf.url], fonts: { serif: ['PlayfairDisplay-Regular.ttf', 'PlayfairDisplay-SemiBold.ttf'], sans: ['Inter-Regular.ttf', 'Inter-SemiBold.ttf'] }, art: { building: ['dimac-gebouw.png'], house: ['dimac-woning.png'] } },
    absoluteUrl: (p) => (/^https?:/.test(p) ? p : `https://www.dimac.be${p}`), withReportRef: (p) => p, formatEuro: (n) => `€${n}`, vatLabel: 'incl. 21% btw',
  };
  const load = async (name) => {
    const file = pdfAssetFiles[name];
    assert.ok(file, `onbekende PDF-asset gevraagd: ${name}`);
    return Uint8Array.from(await readFile(path.join(root, file))).buffer;
  };
  const report = composeReport(fixtures.TC03.answers);
  const heapBefore = process.memoryUsage().heapUsed, cpuBefore = process.cpuUsage();
  const pdf = new Uint8Array(await render238(report, fixtures.TC01.meta, deps, { arrayBuffer: true, strictAssets: true, load }));
  const cpu = process.cpuUsage(cpuBefore), cpuMs = (cpu.user + cpu.system) / 1000;
  const heapGrowth = process.memoryUsage().heapUsed - heapBefore;
  assert.ok(pdf.length > 100_000, 'de PDF bevat de echte lettertypen en beelden');
  assert.ok(pdf.length <= PDF_BUDGETS.outputBytes, `PDF is ${kb(pdf.length)}, maximaal ${kb(PDF_BUDGETS.outputBytes)}`);
  assert.ok(cpuMs <= PDF_BUDGETS.cpuMs, `PDF-generatie gebruikte ${Math.round(cpuMs)} ms CPU, maximaal ${PDF_BUDGETS.cpuMs} ms`);
  assert.ok(heapGrowth <= PDF_BUDGETS.heapGrowthBytes, `PDF-generatie hield ${kb(heapGrowth)} geheugen vast, maximaal ${kb(PDF_BUDGETS.heapGrowthBytes)}`);
  console.log(`PDF-budget: ${kb(pdf.length)}, ${Math.round(cpuMs)} ms CPU, ${kb(Math.max(0, heapGrowth))} heap`);
});
