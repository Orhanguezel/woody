import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import guide from '../src/config/pages/tr/local-istanbul.json';

test('local guides do not promise unmeasured outcomes or unsupported commercial terms', () => {
  const text = JSON.stringify(guide);
  for (const claim of ['%50', '50-100 kelime', '150-200 kelime', '300+ kelime', '500+ kelime', '15 günlük deneme', 'Ücretsiz demo', 'Minimum seviye: B1', '7-12 yaş', 'Güncelleme: Şubat 2026', 'Akademik Ekibi']) {
    assert.ok(!text.includes(claim), claim);
  }
  assert.ok(guide.hero.description.includes('sınıf vakası veya okul listesi değildir'));
  assert.equal(guide.sections.find(section => section.id === 'ideal-yas')?.table?.columns[3], 'Gözlem sorusu');
});
test('primary sources are explicit and do not imply endorsement', () => {
  assert.equal(guide.sources.items.length, 2);
  const hosts = guide.sources.items.map(item => new URL(item.url).hostname);
  assert.deepEqual(hosts, ['learnenglishkids.britishcouncil.org', 'www.cambridgeenglish.org']);
  assert.ok(guide.sources.description.includes('ürün onayı veya iş ortaklığı kanıtı olarak kullanılmaz'));
});
test('Istanbul FAQ schema uses the same content as the visible guide', () => {
  const source = readFileSync(new URL('../src/app/(locale)/[locale]/lokal/istanbul-anaokulu-ingilizce-egitimi/page.tsx', import.meta.url), 'utf8');
  assert.match(source, /faq: rawContent\?\.faq \?\? \[\]/);
  const city = readFileSync(new URL('../src/app/(locale)/[locale]/lokal/[slug]/page.tsx', import.meta.url), 'utf8');
  assert.ok(!city.includes('local-istanbul'));
  assert.ok(city.includes('faq: raw.faq'));
});

test('each local activity has distinct instructions and an official local reference', () => {
  const activities = new Set<string>();
  for (const [key, host] of [['ankara','muze.gov.tr'], ['izmir','www.izmir.bel.tr'], ['bursa','sehirtiyatrosu.bursa.bel.tr']]) {
    const data: typeof guide = JSON.parse(readFileSync(new URL('../src/config/pages/tr/local-' + key + '.json', import.meta.url), 'utf8'));
    assert.equal(new URL(data.sources.items[0].url).hostname, host);
    assert.ok(data.sources.description.includes('sınıf vakası veya okul listesi değildir'));
    assert.deepEqual(data.sections.map(s => s.id), data.tableOfContents.map(s => s.id));
    assert.ok(!JSON.stringify(data).includes('İstanbul'));
    activities.add(JSON.stringify(data.sections[0].paragraphs));
  }
  assert.equal(activities.size, 3);
});
