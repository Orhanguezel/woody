import { expect, test } from 'bun:test';
import { CONTENT_HTML, POST } from './createWoodyUcYasBlogDraft';

test('3 yaş taslağı: meta sınırları, tek H1 dışarıda, iç bağlantılar site içi', () => {
  expect(POST.meta_title.length).toBeLessThanOrEqual(60);
  expect(POST.meta_description.length).toBeLessThanOrEqual(155);
  expect(CONTENT_HTML).not.toContain('<h1');
  expect(CONTENT_HTML).not.toMatch(/\*\*|\]\(/);
  for (const href of CONTENT_HTML.match(/href="([^"]+)"/g) ?? []) expect(href).toMatch(/^href="\/tr\//);
});
