import { expect, mock, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import WoodyStoreProductDetail from '../src/components/woody/store/WoodyStoreProductDetail';
import type { StoreProduct } from '../src/components/woody/store/types';
import catalog from '../src/config/pages/tr/store-products.json';

mock.module('../src/components/woody/store/AddToCartButton', () => ({ default: () => null }));
function render(overrides: Partial<StoreProduct>) {
  const product: StoreProduct = {
    id: 'item', slug: 'item', title: 'Set', price: 99.95, currency: 'TRY', purchaseMode: 'online',
    minQuantity: 3, ...overrides,
  };
  return renderToStaticMarkup(<WoodyStoreProductDetail product={product} locale="tr" ui={catalog.ui} />);
}

test('the preview waits for interaction and has a translated label', () => {
  const html = render({ videoUrl: '/media/demo.mp4' });
  expect(html).toContain(catalog.ui.productVideo);
  expect(html).toContain('aria-expanded="false"');
  expect(html).not.toContain('<video');
  for (const videoUrl of [undefined, '', '//invalid.example/demo.mp4', 'javascript:void(0)']) {
    expect(render({videoUrl})).not.toContain(catalog.ui.productVideo);
  }
});

test('minimum order total preserves cents and excludes individual, free and quote items', () => {
  expect(render({})).toContain('299,85');
  expect(render({})).toContain('99,95');
  expect(render({minQuantity: 1})).not.toContain('299,85');
  expect(render({isFree: true})).not.toContain('299,85');
  expect(render({purchaseMode: 'quote'})).not.toContain('299,85');
});
