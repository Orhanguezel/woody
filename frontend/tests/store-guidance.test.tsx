import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ProductPractice from '../src/components/woody/store/ProductPractice';
import { homeProduct, canVisitBlock } from '../src/components/woody/level-finder/selection';
import type { StoreProduct } from '../src/components/woody/store/types';

const home: StoreProduct = { id: 'a', title: 'Set', slug: 'set', price: 99, currency: 'TRY', purchaseMode: 'online',
  categorySlug: 'ev-ozel-ders-serisi', seriesSlug: 'ogrenci', levelSlug: 'basic' };
test('etkinlikler düzeye ve kullanım ortamına bağlı, yaş garantisi yok', () => {
  const examples = new Set<string>();
  for (const [categorySlug, seriesSlug] of [['ev-ozel-ders-serisi','ogrenci'],['atolye-serisi','ogretmen'],['atolye-serisi','ogrenci']]) {
    for (const levelSlug of ['basic','junior','senior']) {
      const html = renderToStaticMarkup(<ProductPractice product={{ ...home, categorySlug, seriesSlug, levelSlug }} />);
      expect(html).toContain('/tr/level-finder');
      expect(html).toContain('İkinci turda ne değişir?');
      expect(html).toContain('Gözlem örneği');
      expect(html).toContain('Bir sonraki deneme');
      expect(html).not.toMatch(/\d+ yaş/);
      examples.add(html);
    }
  }
  expect(examples.size).toBe(9);
  expect(renderToStaticMarkup(<ProductPractice product={{ ...home, levelSlug: undefined }} />)).toBe('');
  expect(renderToStaticMarkup(<ProductPractice product={{ ...home, categorySlug: 'unknown' }} />)).toBe('');
});
test('seviye sonucu doğru ve satın alınabilir ev setiyle eşleşir', () => {
  expect(homeProduct([{ ...home, categorySlug: 'atolye-serisi' },home],'basic')).toBe(home);
  expect(homeProduct([home],'senior')).toBeUndefined();
  expect(homeProduct([{ ...home, stock_quantity: 0 },{ ...home, purchaseMode: 'quote' }],'basic')).toBeUndefined();
});
test('cevaplar değişince ileri bloklara geçiş yeniden denetlenir', () => {
  expect(canVisitBlock('C', {})).toBe(false);
  const a = {1:true,2:true,3:true,4:true,5:false,6:false};
  expect(canVisitBlock('B', a)).toBe(true);
  expect(canVisitBlock('C', a)).toBe(false);
  expect(canVisitBlock('B', {...a,1:false})).toBe(false);
});
