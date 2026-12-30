import { expect, test } from 'bun:test';
import { publicSources } from '../src/lib/publicSources';

test('yalnız onaylı ve tarihli kurumsal kaynakları tek kez gösterir', () => {
  const valid = { title: 'Kitap kaydı', url: 'https://example.org/books', date: '2026-03-10', approved: true } as const;
  expect(publicSources({sources: [valid, valid, {...valid, url: 'javascript:alert(1)'}, {...valid,url:'https://test:secret@example.com/'},
    {...valid, url: 'https://example.org/draft', approved:false}, {...valid, url:'https://example.org/missing',date:'2026-02-31'},null]})).toEqual([valid]);
  expect(publicSources(null)).toEqual([]);
  expect(publicSources({sources: [{}]})).toEqual([]);
});
