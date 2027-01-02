import { existsSync } from "node:fs";
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sendsToBackend, assertSendsToBackend, PRODUCTION_HOSTS } from '../src/lib/environment.ts';
import { ACTIVE_QUICKSCAN } from '../src/lib/quickscanActivation.ts';
import { submitQuickscan } from '../src/lib/quickscanSubmit.ts';
import { modeId, STORE_NAMES } from '../src/frontend/v14/quickscan-mode.js';
import { NOT_FOUND, PACKAGE_IDS, hrefOf, keyOf, pageMeta, services, sitePages } from '../src/frontend/v14/paths.js';
import { PRODUCTS, PHYSICAL_PRODUCTS } from '../supabase/functions/_shared/quickscan/catalog.ts';
import { QUESTION_VERSION } from '../supabase/functions/_shared/quickscan/engine.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = (file) => readFile(path.join(root, file), 'utf8');

test('alleen dimac.be verstuurt naar de server; staging, voorvertoning en lokale builds niet', () => {
  const host={ protocol: 'https:', hostname: 'dimac.be', port: '', published: true };
  for (const hostname of PRODUCTION_HOSTS) assert.equal(sendsToBackend({...host,hostname}), true, hostname);
  for (const variant of [{protocol:'http:'},{port:'8080'},{published:false}, ...['staging.dimac.be','sky-lensbe.github.io','dimac-home-vision.lovable.app','id-preview--x.lovable.app','dimac.be.example.org','localhost','127.0.0.1',''].map(hostname=>({hostname}))]) {
    const attempt={...host,...variant,localFlag:'aan'};
    assert.equal(sendsToBackend(attempt), false);
    assert.throws(() => assertSendsToBackend(attempt), /testomgeving/);
  }
});

test('elke verzending loopt langs de afscherming, vóór de verbinding met de server wordt geladen', async () => {
  for (const file of ['src/lib/requestSubmission.ts', 'src/lib/quickscanSubmit.ts']) {
    const text = await source(file);
    assert.ok(text.indexOf('assertSendsToBackend()') > 0 && text.indexOf('assertSendsToBackend()') < text.indexOf('integrations/supabase/client'), file);
    assert.doesNotMatch(text, /^import .*integrations\/supabase\/client/m, `${file}: de verbinding wordt pas na de controle geladen`);
  }
  // Geen ander schermbestand praat rechtstreeks met de server.
  for (const file of await readdir(path.join(root, 'src/frontend/v14'))) {
    assert.doesNotMatch(await source(`src/frontend/v14/${file}`), /integrations\/supabase|functions\.invoke|fetch\(/, file);
  }
});

test('de Quickscan geeft alleen de werkelijke uitkomst van de server door', async () => {
  const lead = { firstName: 'Test', lastName: 'Test', email: 't@example.test', municipality: '3290 Diest', answers: {}, marketingConsent: false, startedAt: 1, questionVersion: QUESTION_VERSION };
  const sent = [];
  const ok = await submitQuickscan(lead, async (name, options) => { sent.push([name, options.body]); return { data: { ok: true, report: { meta: { reportNumber: 'QS-1' } }, deliveryStatus: 'accepted' }, error: null }; });
  assert.deepEqual(sent.map(([name]) => name), ['quickscan-submit']);
  assert.equal(sent[0][1].website, '', 'het onzichtbare controleveld gaat leeg mee');
  assert.equal(ok.ok, true);
  assert.equal(ok.deliveryStatus, 'accepted');
  const answer = (status, body) => async () => ({ data: null, error: { context: { status, json: async () => body } } });
  assert.deepEqual(await submitQuickscan(lead, answer(409, { code: 'ACUTE_SAFETY_BLOCK' })), { ok: false, reason: 'safety' });
  const refused = await submitQuickscan(lead, answer(400, { error: 'Controleer uw antwoorden.' }));
  assert.deepEqual(refused, { ok: false, reason: 'error', message: 'Controleer uw antwoorden.' });
  assert.equal((await submitQuickscan(lead, answer(429, {}))).ok, false);
  const offline = await submitQuickscan(lead, async () => { throw new Error('offline'); });
  assert.equal(offline.ok, false);
  const empty = await submitQuickscan(lead, async () => ({ data: {}, error: null }));
  assert.equal(empty.ok, false, 'een antwoord zonder rapport is geen succes');
});

test('de gewone route blijft op de live vragenlijst tot de ene activeringswijziging', async () => {
  assert.ok(['live-2.3.6','next-2.3.7'].includes(ACTIVE_QUICKSCAN));
  if (!existsSync(path.join(root,"supabase/functions/_shared/quickscan/v237/extras141.ts"))) assert.equal(ACTIVE_QUICKSCAN,"live-2.3.6");
  assert.equal(modeId(''),ACTIVE_QUICKSCAN==='live-2.3.6'?'live':'next');
  assert.equal(modeId('', 'live-2.3.6'), 'live');
  assert.equal(modeId('', 'next-2.3.7'), 'next');
  for (const active of ['live-2.3.6', 'next-2.3.7']) assert.equal(modeId('?versie=nieuw', active), 'test');
  assert.equal(new Set(Object.values(STORE_NAMES)).size, 3, 'elke versie bewaart haar eigen sessie, zodat antwoorden nooit tussen vragenlijsten verschuiven');
  const users = [];
  for (const dir of ['src/frontend', 'src/frontend/v14', 'src/frontend/elements', 'src/lib']) {
    for (const file of await readdir(path.join(root, dir))) {
      if (/\.(ts|js)$/.test(file) && /ACTIVE_QUICKSCAN/.test(await source(`${dir}/${file}`))) users.push(`${dir}/${file}`);
    }
  }
  assert.deepEqual(users.sort(), ['src/frontend/v14/quickscan-mode.js', 'src/lib/quickscanActivation.ts'], 'één schakelaar, op één plaats gelezen');
});

test('elk adres is een eigen pagina met eigen titel, beschrijving en deelbeeld; oude adressen blijven geldig', () => {
  const pages = sitePages();
  assert.equal(new Set(pages.map((page) => page.url)).size, pages.length);
  assert.equal(new Set(pages.filter((page) => !page.canonical).map((page) => page.title)).size, pages.filter((page) => !page.canonical).length, 'unieke titels');
  for (const page of pages) {
    assert.ok(page.title.length > 10 && page.description.length > 40 && page.image.startsWith('/og/'), page.url);
    assert.notEqual(keyOf(page.url), NOT_FOUND, page.url);
  }
  assert.equal(services.length, 38);
  for (const service of services) assert.ok(pages.some((page) => page.url === `/renovaties/${service.slug}`), service.slug);
  for (const old of ['/', '/renovaties', '/woningscan', '/woningscan/quickscan', '/woningscan/aanvraag', '/projecten', '/totaalrenovaties', '/over', '/contact', '/privacy', '/cookies', '/algemene-voorwaarden']) {
    assert.notEqual(keyOf(old), NOT_FOUND, old);
  }
  assert.equal(keyOf('/bestaat-niet'), NOT_FOUND);
  assert.equal(keyOf('/renovaties/bestaat-niet'), NOT_FOUND);
  assert.ok(hrefOf('quickscan').startsWith('/woningscan/quickscan'));
  for (const id of PACKAGE_IDS) assert.ok(pageMeta(`pakket-${id}`).title.length > 10, id);
});

test('prijzen en pakketten komen uit de catalogus; geen demonstratiedelen, voorbeelddossiers of ingesloten bundel', async () => {
  assert.deepEqual(PACKAGE_IDS, PHYSICAL_PRODUCTS.map((product) => product.id));
  const files = (await readdir(path.join(root, 'src/frontend/v14'))).filter((file) => file.endsWith('.js'));
  for (const file of files) {
    const text = await source(`src/frontend/v14/${file}`);
    assert.doesNotMatch(text, /data:(image|font|application)\/[a-z0-9.+-]+;base64/i, `${file}: geen ingesloten bestanden`);
    assert.doesNotMatch(text, /demo12|desk12|dossier12|Jan Peeters|type="file"/i, `${file}: geen demonstratiedelen of upload`);
    assert.doesNotMatch(text, /addEventListener\(['"]hashchange/, `${file}: echte adressen, geen hash-router`);
    for (const product of PRODUCTS) {
      if (!product.price) continue;
      assert.doesNotMatch(text, new RegExp(`€\\s?${product.price}(?!\\d)`), `${file}: prijs van ${product.id} staat alleen in de catalogus`);
    }
  }
  const site = await source('src/frontend/v14/site.js');
  assert.match(site, /import \{[^}]*PRODUCTS[^}]*\} from ['"][^'"]*data\/woningscan['"]/);
});

test('juridische pagina’s tonen geen interne publicatienotities en activeren geen voorgestelde vergoeding', async () => {
  const { LEGAL_PAGES } = await import('../src/data/legal-pages.ts');
  const { LEGAL_POLICY } = await import('../src/data/legal.ts');
  const site = await source('src/frontend/v14/site.js');
  assert.equal(LEGAL_PAGES.length, 3);
  assert.doesNotMatch(site, /lawNote14|LEGAL_NOTICE|concept in preview/i);
  for (const page of LEGAL_PAGES) {
    assert.doesNotMatch(JSON.stringify(page), /concept in preview|conceptclausule|vóór publieke (lancering|publicatie)|nog niet definitief juridisch/i);
  }
  const section = (title) => LEGAL_PAGES.flatMap(p => p.sections).find(([heading]) => heading === title)[1];
  if (LEGAL_POLICY.cancellationRequiresLegalApproval) {
    assert.match(section('Annulering en afspraakwijzigingen'), /voorgestelde vergoeding[^.]*niet van toepassing/);
  }
  if (!LEGAL_POLICY.automaticRetentionVerified) {
    assert.match(section('Bewaartermijnen'), /nog niet bevestigd[^.]*automatisch/);
  }
});

test('cookiebeleid en privacy tonen de actieve keuzes, werkende verwijzingen en een eigen revisie', async () => {
  const { LEGAL_PAGES, LEGAL_LINKS, legalAnchor } = await import('../src/data/legal-pages.ts');
  const { default: analytics } = await import('../src/data/analytics.json', { with: { type: 'json' } });
  const [privacy, cookies, terms] = LEGAL_PAGES;
  assert.ok(cookies.revision?.version && privacy.revision?.updated);
  assert.equal(terms.revision, undefined);
  const text = cookies.sections.map(([, body]) => body).join(' ');
  for (const token of ['dimac-statistics-v1', 'dimac-internal', 'dimac-quickscan-v14-237',
    '_ga_' + analytics.measurementId.slice(2), '180 dagen', 'Weigeren', 'Toestaan', 'Cookiekeuze']) {
    assert.ok(text.includes(token), token);
  }
  for (const [page, heading, links] of LEGAL_LINKS) {
    assert.ok(LEGAL_PAGES[page].sections.some(([title]) => title === heading), heading);
    for (const [, href] of links) {
      if (!href.startsWith('/privacy/#')) continue;
      assert.ok(privacy.sections.some(([title]) => legalAnchor(title) === href.split('#')[1]), href);
    }
  }
});
