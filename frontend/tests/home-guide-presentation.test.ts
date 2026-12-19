import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import copy from '../src/config/pages/tr/guide-links.json';

test('homepage preserves the guide link without a standalone editorial card', () => {
  const source = readFileSync(new URL('../src/components/woody/home/CertificationSection.tsx', import.meta.url), 'utf8');
  assert.ok(!source.includes('RelatedGuides'));
  assert.ok(source.includes('href={guide.href}'));
  assert.ok(source.includes('{guide.homeLabel}'));
  assert.ok(source.includes("locale === 'tr'"));
  assert.ok(source.indexOf('href={guide.href}') < source.indexOf('CERTIFICATE_IMAGES.map'));
  const guide = copy.links.find(item => item.key === 'cambridge');
  assert.equal(guide?.href, '/tr/blog/cambridge-egitim-sistemi-nedir');
  assert.ok(guide?.homeLabel && guide.homeLabel.length < guide.title.length);
});
