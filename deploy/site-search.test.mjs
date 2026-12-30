import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = file => readFileSync(new URL('../frontend/'+file,import.meta.url),'utf8');

test('offline shell and icon sources avoid missing legacy public assets',()=>{
  for (const file of ['public/sw.js','src/app/root-shell.tsx','src/app/manifest.ts','src/layout/Layout.tsx']) {
    assert.doesNotMatch(read(file), /['"]\/favicon[/.]/);
  }
  assert.match(read('src/app/manifest.ts'), /site_app_icon_512/);
  assert.match(read('src/app/manifest.ts'), /site_favicon/);
});

test('article links and author use legible text, footer starts at a section heading',()=>{
  const blog=read('src/app/(locale)/[locale]/blog/[slug]/page.tsx');
  assert.match(read('src/app/globals.css'),/\.blog-rich-content a\s*\{[^}]*color: var\(--gm-text\)/);
  assert.doesNotMatch(blog,/text-\(--gm-gold\)/);
  assert.match(blog,/rel="author" className="[^"]*underline/);
  assert.doesNotMatch(read('src/components/containers/blog/BlogDetails.tsx'),/prose-a:text-brand-primary/);
  assert.doesNotMatch(read('src/layout/footer/Footer.tsx'),/<h4\b/);
});

