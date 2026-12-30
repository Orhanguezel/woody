/// <reference types="bun-types" />
import { expect, test } from 'bun:test';
import { lessonLinks } from './rich-content';

const weekly = '<h2>Örnek haftalık ders planı</h2>';
const lesson = '<h2>Sınıf içi örnek akış</h2>';

test('örnekler için yalnız mevcut tekil başlıklara bağlantı verir', () => {
  const result = lessonLinks(lesson + weekly);
  expect(result.links.map(link => link.id)).toEqual(['haftalik-ders-plani', 'sinif-ici-akis']);
  for (const link of result.links) expect(result.html.split('id="' + link.id + '"')).toHaveLength(2);
  expect(lessonLinks(weekly).links).toHaveLength(1);
});

test('mevcut hedef, tekrarlı başlık ve ilgisiz içerik korunur', () => {
  for (const html of ['', weekly + weekly, '<div id="haftalik-ders-plani"></div>' + weekly, '<h2>Summary</h2>']) {
    expect(lessonLinks(html)).toEqual({ html, links: [] });
  }
});
