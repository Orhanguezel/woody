import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { WOODY_SEO_PAGE_CATALOG } from '@shared/shared-types/woody-seo-catalog';
import { woodyOgArtwork, WOODY_OG_ARTWORK } from '../src/lib/og/woody-og-artwork';

test('every SEO page maps to a safe local raster master', () => {
  for (const page of WOODY_SEO_PAGE_CATALOG) {
    assert.match(woodyOgArtwork(page.key, page.ogTemplate), /^[a-z-]+-v2\.png$/);
  }
  assert.equal(woodyOgArtwork('home-tutor', 'education'), 'home-learning-v2.png');
  assert.equal(woodyOgArtwork('home-tutor', 'academy'), 'academy-v2.png');
  assert.equal(woodyOgArtwork('about', 'corporate'), 'classroom-v2.png');
});

test('all photographic OG masters are opaque 1200x630 PNGs', async () => {
  for (const file of new Set(Object.values(WOODY_OG_ARTWORK))) {
    const buffer = await readFile(new URL(`../public/assets/woody/og/${file}`, import.meta.url));
    assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(buffer.readUInt32BE(16), 1200);
    assert.equal(buffer.readUInt32BE(20), 630);
    assert.equal(buffer[25], 2, `${file}: RGB without transparent edges`);
  }
});
