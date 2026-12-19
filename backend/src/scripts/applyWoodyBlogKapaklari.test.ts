import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

import { coverSlugs, coverUrl, loadManifest } from './applyWoodyBlogKapaklari';

const publicDir = resolve(import.meta.dir, '../../../frontend/public');
const blogList = readFileSync(resolve(import.meta.dir, 'data/woody-blog-liste-20261219.tsv'), 'utf8')
  .trim().split('\n').map((l) => l.split('\t')[0]);

describe('blog kapakları', () => {
  const manifest = loadManifest();
  const slugs = coverSlugs(manifest);

  test('yayındaki 30 yazı + 3 yaş taslağı için tek kapak', () => {
    expect(slugs.length).toBe(31);
    expect(new Set(slugs)).toEqual(new Set([...blogList, '3-yas-ingilizce-egitimi']));
  });

  test('her kapak dosyası var, WebP ve ≤250 KB; LinkedIn ≤1 MB', () => {
    for (const s of slugs) {
      const f = resolve(publicDir, coverUrl(s).slice(1));
      expect(existsSync(f)).toBe(true);
      expect(statSync(f).size).toBeLessThanOrEqual(250_000);
      expect(readFileSync(f).subarray(8, 12).toString()).toBe('WEBP');
    }
    for (const r of manifest.filter((x) => x.tur === 'linkedin')) {
      const f = resolve(publicDir, r.dosya.replace(/^\//, ''));
      expect(statSync(f).size).toBeLessThanOrEqual(1_000_000);
    }
  });

  test('alt metin dolu ve ≤125 karakter; 4 LinkedIn görseli', () => {
    for (const r of manifest) expect(r.alt_tr.length > 0 && r.alt_tr.length <= 125).toBe(true);
    expect(manifest.filter((r) => r.tur === 'linkedin').length).toBe(4);
  });

  test('geçersiz slug reddedilir', () => {
    expect(() => coverUrl('../x')).toThrow();
  });
});
