import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRAND } from '../supabase/functions/_shared/brand/assets.js';

// De server maakt de bijlage binnen een begrensd CPU- en geheugenbudget.
// Een compacte, transparante PNG voorkomt dat beelddecodering de inzending onderbreekt.
test('PDF-logo blijft een compacte PNG binnen het serverbudget', () => {
  assert.equal(BRAND.pdf.content_type, 'image/png');
  assert.match(BRAND.pdf.original_filename, /dimac-liquid-glass-pdf\.png$/);
  assert.ok(BRAND.pdf.size > 0, 'de asset bevat een echte afbeelding');
  assert.ok(BRAND.pdf.size <= 200_000, `PDF-logo is ${BRAND.pdf.size} bytes; maximaal 200.000 bytes toegestaan`);
});
