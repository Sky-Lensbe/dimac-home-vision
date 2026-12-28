import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renovationRoutes } from '../scripts/rollup-frontend-site.js';
import { composeOfferRequest, OTHER_WORK } from '../src/lib/renovationOffer.ts';
import { validateContact } from '../supabase/functions/contact-submit/validation.ts';

// V11-integratie: adressen, beelden, de offerteaanvraag via de bestaande verwerking en de afscherming van de nieuwe pagina's.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const catalog = await json('src/data/renovaties.json');
const details = await json('src/frontend/v11/service-pages.json');
const media = await json('src/data/v11-media.json');
const homeMedia = await json('src/data/v11-home-media.json');
const projects = await json('src/projects.json');
const services = catalog.categories.flatMap((category) => category.services);
const allowed = new Map(services.map((service) => [service.slug, service.title]));
const person = { name: 'Test Proefpersoon', phone: '0470 00 00 00', email: 'test@example.test', postcode: '3290', town: 'Diest', description: '' };
const envelope = (request) => ({ ...request, id: '00000000-0000-4000-8000-000000000000', startedAt: 1, website: '' });

test('zes categorieën en 38 diensten krijgen elk een eigen adres met titel en beschrijving', () => {
  assert.equal(catalog.categories.length, 6);
  assert.equal(services.length, 38);
  const routes = renovationRoutes(catalog);
  assert.equal(routes.length, 44);
  assert.equal(new Set(routes.map((route) => route.slug)).size, 44);
  for (const route of routes) {
    assert.match(route.slug, /^[a-z]+(?:-[a-z]+)*$/);
    assert.match(route.title, / \| DIMAC$/);
    assert.ok(route.description.length > 40, route.slug);
  }
  assert.throws(() => renovationRoutes({ categories: [catalog.categories[0], catalog.categories[0]] }), /duplicate renovation slug/);
});

test('elke dienst heeft uitgewerkte teksten met geldige verwijzingen; alleen de badkamer heeft een eigen opbouw', () => {
  assert.deepEqual(services.filter((service) => !details[service.slug]).map((service) => service.slug), ['badkamerrenovatie']);
  assert.equal(Object.keys(details).length, 37);
  for (const [slug, detail] of Object.entries(details)) {
    assert.ok(allowed.has(slug), slug);
    assert.equal(detail.items.length, 4, slug);
    assert.equal(detail.faq.length, 2, slug);
    for (const related of detail.related) assert.ok(allowed.has(related) && related !== slug, `${slug} → ${related}`);
    assert.ok(detail.title.includes('*') && detail.section.includes('*') && detail.note[0].includes('*'), slug);
  }
});

test('elk beeld van het ontwerp bestaat: een V11-beeld of een foto van een bevestigd project', async () => {
  const projectKeys = new Set(projects.flatMap((project) => [project.cover, ...(project.gallery ?? []).map((image) => image.src)].filter(Boolean))
    .map((src) => path.basename(src).replace(/\.[a-z]+$/, '')));
  const used = new Set([
    'reno', 'scan', 'living', 'schaffen-gevel', '6', '7', '8', 'schulen-woonruimte', 'schulen-keuken-2', 'schaffen-badkamer',
    ...catalog.categories.map((category) => category.image), ...services.map((service) => service.image), ...Object.values(details).map((detail) => detail.second),
  ]);
  for (const key of used) assert.ok(media[key] || projectKeys.has(key), `onbekend beeld: ${key}`);
  for (const url of Object.values(media)) {
    assert.match(url, /^\/media\/v11\/[a-z0-9-]+\.webp$/);
    assert.ok((await stat(path.join(root, 'src', url))).size > 0, url);
  }
  // Geen ongebruikte V11-beelden in productie.
  const files = (await readdir(path.join(root, 'src/media/v11'))).filter((file) => file.endsWith('.webp'));
  assert.deepEqual(files.sort(), [...Object.values(media), homeMedia.renoSmall, homeMedia.scanSmall].map((url) => path.basename(url)).sort());
  for (const key of Object.keys(media)) assert.ok(used.has(key), `beeld zonder gebruik: ${key}`);
});

test('offerteaanvraag: gekozen werkzaamheden reizen mee in de bestaande toegelaten velden', () => {
  const result = composeOfferRequest({ ...person, description: '  Nieuwe keuken en vloer.  ', works: ['keukenrenovatie', 'vloer-en-tegelwerken', OTHER_WORK, 'keukenrenovatie'] }, allowed);
  assert.equal(result.ok, true);
  assert.deepEqual(result.request, {
    type: 'renovation', name: 'Test Proefpersoon', email: 'test@example.test', phone: '0470 00 00 00', location: '3290 Diest',
    renovationType: 'Keukenrenovatie, Vloer- en tegelwerken, Andere werkzaamheden',
    message: 'Gewenste werkzaamheden:\n- Keukenrenovatie\n- Vloer- en tegelwerken\n- Andere werkzaamheden\n\nOmschrijving:\nNieuwe keuken en vloer.',
  });
  // De echte servercontrole aanvaardt precies deze velden; een extra veld (bijvoorbeeld een bestand) zou geweigerd worden.
  assert.equal(validateContact(envelope(result.request)).success, true);
  assert.equal(validateContact({ ...envelope(result.request), works: ['keukenrenovatie'] }).success, false);
});

test('offerteaanvraag: alle 38 diensten samen passen, zonder iets in te korten', () => {
  const result = composeOfferRequest({ ...person, works: [...allowed.keys(), OTHER_WORK] }, allowed);
  assert.equal(result.ok, true);
  assert.equal(result.request.renovationType, 'Totaalrenovatie woning en 38 andere werkzaamheden');
  for (const title of allowed.values()) assert.ok(result.request.message.includes(`- ${title}`), title);
  assert.equal(validateContact(envelope(result.request)).success, true);
});

test('offerteaanvraag: inhoudscontrole weigert onbekende, lege of te lange invoer en verstuurt dan niets', () => {
  const refuse = (change, field) => {
    const result = composeOfferRequest({ ...person, works: ['domotica'], ...change }, allowed);
    assert.equal(result.ok, false);
    assert.equal(result.field, field);
  };
  refuse({ works: [] }, 'works');
  refuse({ works: ['bestaat-niet'] }, 'works');
  refuse({ works: ['domotica', '<script>'] }, 'works');
  refuse({ works: [42] }, 'works');
  refuse({ name: '   ' }, 'name');
  refuse({ phone: '12' }, 'phone');
  refuse({ email: 'geen-adres' }, 'email');
  refuse({ postcode: '0123' }, 'postcode');
  refuse({ postcode: '32900' }, 'postcode');
  refuse({ town: '' }, 'town');
  refuse({ description: 'x'.repeat(4000) }, 'description');
  const long = composeOfferRequest({ ...person, works: ['domotica'], description: 'x'.repeat(4000) }, allowed);
  assert.match(long.error, /er is niets verzonden/);
});

test('de V11-pagina\'s blijven op deze host en gebruiken de centrale gegevens', async () => {
  const files = [
    ...(await readdir(path.join(root, 'src/frontend/v11'))).filter((file) => /\.(ts|js)$/.test(file) && file !== 'house11.js').map((file) => `src/frontend/v11/${file}`),
    'src/frontend/pages/home.ts', 'src/frontend/pages/renovaties.ts', 'src/frontend/pages/woningscan.ts',
  ];
  for (const file of files) {
    const source = await readFile(path.join(root, file), 'utf8');
    assert.doesNotMatch(source, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/, `${file}: geen sprong naar een andere host`);
    assert.doesNotMatch(source, /013[ \d]{6,}|\+32\d/, `${file}: telefoonnummer komt uit de centrale configuratie`);
    assert.doesNotMatch(source, /€\s?\d/, `${file}: prijzen komen uit de catalogus`);
    assert.doesNotMatch(source, /type="file"|proefversie|Uw test is gelukt/, `${file}: geen bestandsveld en geen gesimuleerd succes`);
    assert.doesNotMatch(source, /innerHTML|document\.write|\beval\(/, `${file}: geen ruwe HTML-injectie`);
    assert.doesNotMatch(source, /medewerkers|showroom/i, file);
  }
  const scan = await readFile(path.join(root, 'src/frontend/pages/woningscan.ts'), 'utf8');
  assert.match(scan, /<dimac-request-form id="aanvraag" type="woningscan">/);
  assert.match(scan, /id="pakketten"/);
  assert.match(await readFile(path.join(root, 'src/frontend/v11/core.ts'), 'utf8'), /quickscan: "\/woningscan\/quickscan"/);
});

test('de voorbeeldwoning is letterlijk het model uit het goedgekeurde ontwerp', async () => {
  // Wijzigt dit bestand, dan wijzigt het 3D-model, de textuur of de CPU-terugval: vergelijk opnieuw met het ontwerp en werk de waarde bewust bij.
  const hash = createHash('sha256').update(await readFile(path.join(root, 'src/frontend/v11/house11.js'))).digest('hex');
  assert.equal(hash, 'e4a78829a16246ed0ed5545a4b3ddd92fd8466eed5b435d9ef1e3ecbbd47a330');
});
