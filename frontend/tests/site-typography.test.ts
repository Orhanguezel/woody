import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { SITE_FONTS, normalizeSiteTypography, resolveSiteFont, siteTypeSize } from '@shared/shared-types/site-typography';

test('legacy Cambridge heading chooses Baloo, not a fallback; all roles converge', () => {
  const result = normalizeSiteTypography({ font_display: 'var(--font-baloo), var(--font-fredoka)', font_sans: 'Georgia', base_size: '18px' });
  assert.equal(result.font_family, 'baloo');
  assert.equal(result.base_size, '18px');
  for (const role of ['font_display', 'font_sans', 'font_serif', 'font_mono'] as const) assert.equal(result[role], result.font_display);
});

test('each admin option overrides legacy roles and round trips without drift', () => {
  for (const font of SITE_FONTS) {
    const result = normalizeSiteTypography({ font_family: font.id, font_display: 'var(--font-baloo)' });
    assert.equal(resolveSiteFont(result).id, font.id);
    assert.ok(result.font_display.startsWith(`var(${font.variable})`));
    assert.deepEqual(normalizeSiteTypography(JSON.parse(JSON.stringify(result))), result);
  }
});

test('unknown IDs / CSS injection fall back, script fallbacks stay explicit', () => {
  const result = normalizeSiteTypography({ font_family: 'evil;}', font_display: 'url(javascript:x)', base_size: '</style>' });
  assert.equal(result.font_family, 'baloo');
  assert.equal(result.base_size, '18px');
  assert.match(result.font_display, /var\(--font-inter\), var\(--font-arabic\)/);
});

test('readable type scale follows admin size without resizing the layout', () => {
  assert.equal(siteTypeSize('base'), '18px');
  assert.equal(siteTypeSize('sm'), '16px');
  assert.equal(siteTypeSize('xs'), '14px');
  assert.equal(siteTypeSize('4xl'), '36px');
  assert.equal(siteTypeSize('4xl', '20px'), '40px');
  assert.equal(siteTypeSize('base', '16px'), '16px');
  const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
  assert.match(css, /font-size: 100%;/);
  assert.doesNotMatch(css, /html\s*\{[^}]*font-size: var\(--gm-font-base-size/);
});

test('every frontend font utility aliases the runtime site setting', () => {
  const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
  for (const role of ['sans', 'serif', 'display', 'mono', 'quicksand-stack', 'series']) {
    assert.ok(css.includes(`--font-${role}: var(--gm-font-family);`), role);
  }
});

test('UI source cannot reintroduce next/font loaders or literal font families', () => {
  const root = new URL('../src', import.meta.url).pathname;
  function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]);
  }
  for (const path of walk(root).filter((p) => /\.(tsx|css)$/.test(p))) {
    const source = readFileSync(path, 'utf8');
    assert.doesNotMatch(source, /from ['"]next\/font\//, path);
    assert.doesNotMatch(source, /text-\[(?:\d+(?:\.\d+)?(?:px|rem)|clamp\([^\]]+)\]/, path);
    assert.doesNotMatch(source, /font-size:\s*\d+(?:\.\d+)?(?:px|rem)/, path);
    for (const match of source.matchAll(/fontFamily:\s*['"]([^'"]+)['"]/g)) assert.match(match[1], /^var\(--/, path);
  }
});

test('font assets are pinned, licensed WOFF2; no Google dependency at build/runtime', () => {
  const root = new URL('../../packages/shared-ui/public/lib/', import.meta.url);
  const css = readFileSync(new URL('site-fonts.css', root), 'utf8');
  const manifest = JSON.parse(readFileSync(new URL('site-font-assets/provenance.json', root), 'utf8')) as { files: { file: string; sha256: string; bytes: number }[] };
  assert.doesNotMatch(css, /url\(https?:/);
  for (const font of [...SITE_FONTS, { id: 'arabic', label: 'Noto Sans Arabic', variable: '--font-arabic' }]) {
    assert.ok(css.includes(`${font.variable}: 'Site ${font.label}'`));
    assert.match(readFileSync(new URL(`site-font-assets/${font.id}-OFL.txt`, root), 'utf8'), /SIL OPEN FONT LICENSE/);
  }
  for (const asset of manifest.files) {
    const file = readFileSync(new URL('site-font-assets/' + asset.file, root));
    assert.equal(file.subarray(0, 4).toString(), 'wOF2');
    assert.equal(createHash('sha256').update(file).digest('hex'), asset.sha256);
    assert.ok(css.includes(asset.file));
  }
});
