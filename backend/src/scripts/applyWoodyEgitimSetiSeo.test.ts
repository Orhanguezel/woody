import { expect, test } from 'bun:test';
import { GUIDE, HOME, PLAN, nextPreschoolPage, nextSeoPages, toSet } from './applyWoodyEgitimSetiSeo';

test('ürün tanımı sistem → set, diğer metin korunur', () => {
  expect(toSet('bir anaokulu İngilizce eğitim sistemidir.')).toBe('bir anaokulu İngilizce eğitim setidir.');
  expect(toSet('Sistemi Yakından İnceleyin')).toBe('Sistemi Yakından İnceleyin');
});

test('önsöz sayfası H1 ve seo başlığı set; bölümler değişmez', () => {
  const page = { hero: { title: 'Anaokulu İngilizce Eğitim Sistemi', description: 'x bir anaokulu İngilizce eğitim sistemidir.' },
    seo: { title: 'Anaokulu İngilizce Eğitim Sistemi', keywords: 'a, b' }, sections: [{ title: 'Sistemi Yakından İnceleyin' }] };
  const next = nextPreschoolPage(page);
  expect(next.hero.title).toBe('Anaokulu İngilizce Eğitim Seti');
  expect(next.seo.title).toBe('Anaokulu İngilizce Eğitim Seti');
  expect(next.seo.keywords.startsWith('anaokulu İngilizce eğitim seti, ')).toBe(true);
  expect(next.sections[0].title).toBe('Sistemi Yakından İnceleyin');
  expect(nextPreschoolPage(next)).toEqual(next); // tekrar çalıştırma aynı sonuç
});

test('seo_pages başlığı ve og eşit; başlık ve açıklama uzunluk sınırında', () => {
  const next = nextSeoPages({ preschool: { title: 'x', description: 'İngilizce eğitim sistemi', og: { title: 'x', alt: 'x' } }, home: { title: 'h', og: { title: 'h' } }, store: { title: 's' } });
  expect(next.home.title).toBe(HOME.title);
  expect(next.home.og.title).toBe(HOME.title);
  expect(HOME.title.length).toBeLessThanOrEqual(60);
  expect(HOME.description.length).toBeLessThanOrEqual(160);
  expect(PLAN.meta_title.length).toBeLessThanOrEqual(60);
  expect(PLAN.meta_description.length).toBeLessThanOrEqual(160);
  for (const w of ['3-6 yaş', 'oyun temelli', 'kitaplar', 'oyuncaklar', 'dijital']) expect(HOME.description).toContain(w);
  expect(next.preschool.title).toBe('Anaokulu İngilizce Eğitim Seti | Woody and Friends');
  expect(next.preschool.og.title).toBe(next.preschool.title);
  expect(next.store.title).toBe('s');
  expect(GUIDE.meta_title.length).toBeLessThanOrEqual(60);
  expect(GUIDE.meta_description.length).toBeLessThanOrEqual(160);
});
