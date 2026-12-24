import { expect, test } from 'bun:test';

import { storeProductMetaDescription } from '../src/lib/store-product-meta';

const base = { locale: 'tr', title: 'Basic Öğrenci Seti', description: 'Başlangıç seviyesi öğrenci seti.' };

test('online satılan üründe teklif istenmez, nokta yinelenmez', () => {
  expect(storeProductMetaDescription({ ...base, purchasable: true })).toBe(
    'Basic Öğrenci Seti: Başlangıç seviyesi öğrenci seti. Fiyatı ve teslimat bilgisini inceleyin, online sipariş verin.',
  );
});

test('teklifle satılan üründe teklif çağrısı kalır', () => {
  expect(storeProductMetaDescription({ ...base, purchasable: false })).toContain('teklif isteyin.');
  expect(storeProductMetaDescription({ ...base, locale: 'de', purchasable: false })).toContain('request a quote');
});

test('yeterli uzunluktaki özel açıklama aynen kullanılır', () => {
  const metaDescription = 'a'.repeat(90);
  expect(storeProductMetaDescription({ ...base, metaDescription, purchasable: true })).toBe(metaDescription);
});
