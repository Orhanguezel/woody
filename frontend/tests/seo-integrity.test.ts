import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { articleDates, collapseRepeatedTitleSuffix } from '../src/lib/seo-integrity';
import { articleSchema, itemList } from '../src/seo/jsonld.js';
import guideLinks from '../src/config/pages/tr/guide-links.json';
import localGuide from '../src/config/pages/tr/local-istanbul.json';
import localIndex from '../src/config/pages/tr/local-index.json';

test('backdated source modification is omitted without changing publication', () => {
  assert.deepEqual(articleDates('2026-09-26T07:00:00Z', '2026-09-12T17:19:16Z'), {
    datePublished: '2026-09-26T07:00:00Z', dateModified: undefined,
  });
});
test('valid dates are preserved; missing or malformed dates are not fabricated', () => {
  assert.deepEqual(articleDates('2026-07-23', '2026-09-25'), { datePublished: '2026-07-23', dateModified: '2026-09-25' });
  assert.deepEqual(articleDates('invalid', '2026-09-25'), { datePublished: undefined, dateModified: undefined });
  assert.deepEqual(articleDates(), { datePublished: undefined, dateModified: undefined });
  assert.equal('datePublished' in articleSchema({ headline: 'Example', ...articleDates() }), false);
});
test('duplicate suffix is collapsed without truncating meaningful titles', () => {
  assert.equal(collapseRepeatedTitleSuffix('Plan 2026-2027 | Woody | Woody and Friends Blog'), 'Plan 2026-2027 | Woody and Friends Blog');
  assert.equal(collapseRepeatedTitleSuffix('Cambridge | Okul öncesinde anlamı | Site Blog'), 'Cambridge | Okul öncesinde anlamı | Site Blog');
  assert.equal(collapseRepeatedTitleSuffix('İletişim | Site'), 'İletişim | Site');
});
test('list schema uses the explicitly requested content type', () => {
  const schema = itemList({ url: 'https://example.com/blog', itemType: 'BlogPosting', items: [{ name: 'Guide', url: 'https://example.com/blog/guide' }] });
  const items = schema.itemListElement as Array<{ item: { '@type': string }; position: number }>;
  assert.equal(items[0].item['@type'], 'BlogPosting');
  assert.equal(items[0].position, 1);
  for (const file of ['blog/page.tsx', 'blog/category/[category]/page.tsx']) {
    const source = readFileSync(new URL(`../src/app/(locale)/[locale]/${file}`, import.meta.url), 'utf8');
    assert.match(source, /itemType: 'BlogPosting'/);
  }
});
test('local guides use canonical editorial targets, not old missing slugs', () => {
  const allowed = new Set(guideLinks.links.map((link) => link.href));
  allowed.add('/tr/blog/anaokulunda-ingilizce-nasil-ogretilir');
  assert.equal(localGuide.relatedBlogs.length, 4);
  for (const link of localGuide.relatedBlogs) assert.ok(allowed.has(`/tr/blog/${link.slug}`), link.slug);
});
test('local hub is TR-only, discoverable, and lists four named cities', () => {
  const route = readFileSync(new URL('../src/app/(locale)/[locale]/lokal/page.tsx', import.meta.url), 'utf8');
  assert.match(route, /if \(locale !== 'tr'\) notFound\(\)/);
  assert.match(route, /activeLocales: \['tr'\]/);
  const registry = readFileSync(new URL('../src/components/woody/routes.ts', import.meta.url), 'utf8');
  assert.match(registry, /path: '\/lokal', kind: 'local', trOnly: true/);
  assert.equal(Object.keys(localIndex.cities).length, 4);
  assert.ok(guideLinks.links.some((link) => link.href === '/tr/lokal'));
  const metadata = readFileSync(new URL('../src/seo/serverMetadata.ts', import.meta.url), 'utf8');
  assert.ok(metadata.indexOf('if (provided?.length && normalized.length) return normalized;') < metadata.indexOf('if (normalized.length < WOODY_CANONICAL_LOCALES.length)'));
});

test('Turkish preschool classroom example leads to a sample plan and school quote', () => {
  const page = readFileSync(new URL('../src/components/woody/preschool/PreschoolPageClient.tsx', import.meta.url), 'utf8');
  const section = page.split('id="preschool-materials"')[1]?.split('</section>')[0] ?? '';
  assert.match(section, /Anasınıfında[^<]+<\/h3>/);
  assert.match(section, /Show me red[\s\S]*href="\/tr\/blog\/5-yas-ingilizce-ders-programi"[\s\S]*href="#quote-form"/);
});
