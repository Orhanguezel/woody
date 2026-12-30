import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ProductComparison from '../src/components/woody/store/ProductComparison';
import type { StoreProduct } from '../src/components/woody/store/types';

const product: StoreProduct = {
  id: 'a', title: 'Öğrenci seti', slug: 'set-a', categoryName: 'Grup', price: 2500,
  purchaseMode: 'online', minQuantity: 3, currency: 'TRY',
};
const quote = { ...product, id: 'b', slug: 'set-b', purchaseMode: 'quote' as const, price: 9999 };
test('tek ürün ve boş liste için karşılaştırma açılmaz', () => {
  for (const products of [[], [product]]) expect(renderToStaticMarkup(<ProductComparison products={products} />)).toBe('');
});
test('minimum ürün toplamını gösterir, teklif fiyatını ve kayıtsız süreyi gizler', () => {
  const html = renderToStaticMarkup(<ProductComparison products={[product, quote]} />);
  expect(html).toContain('7.500');
  expect(html).toContain('/tr/store/set-a');
  expect(html).not.toContain('9.999');
  expect(html).not.toContain('gün');
  expect(html).toContain('/tr/preschool#quote-form');
});
