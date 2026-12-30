import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import RelatedGuides from '../src/components/woody/RelatedGuides';

test('help cards are rendered on the server in Turkish only', () => {
  for (const group of ['contact', 'digital', 'music'] as const) {
    const html = renderToStaticMarkup(<RelatedGuides locale="tr" group={group} />);
    expect(html.match(/<h2/g)).toHaveLength(1);
    expect(html.match(/href="\/tr\//g)).toHaveLength(2);
    expect(renderToStaticMarkup(<RelatedGuides locale="de" group={group} />)).toBe('');
  }
});

test('early learning and home practice have distinct, crawlable links', () => {
  const digital = renderToStaticMarkup(<RelatedGuides locale="tr" group="digital" />);
  const music = renderToStaticMarkup(<RelatedGuides locale="tr" group="music" />);
  expect(digital).toContain('/tr/blog/evde-cocuga-ingilizce-nasil-ogretilir');
  expect(music).toContain('/tr/blog/3-yas-ingilizce-egitimi');
  expect(music).toContain('hareket');
  expect(digital).not.toContain('3-yas-ingilizce-egitimi');
});

test('existing editorial links retain their exclusion rule', () => {
  expect(renderToStaticMarkup(<RelatedGuides locale="tr" keys={['school']} excludeHref="/tr/preschool" />)).toBe('');
});
