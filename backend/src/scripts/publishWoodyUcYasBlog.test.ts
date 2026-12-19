import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { LINK_OPS, SLUG } from './publishWoodyUcYasBlog';
import { applyOps, GUNCELLEMELER } from './woodyBlogGuncellemeleri';

const rows: { slug: string; content: string }[] = JSON.parse(
  readFileSync(resolve(import.meta.dir, 'data/woody-blog-tr-20261219.json'), 'utf8'));

// Canlıdaki durum: önce 19.12 güncellemeleri uygulanmış içerik.
const updated = (slug: string) => {
  const row = rows.find((r) => r.slug === slug)!;
  const u = GUNCELLEMELER.find((g) => g.slug === slug);
  return u ? applyOps(row.content, u.ops).html : row.content;
};

test('bağlantılar yeni yazıya gider, editör notu kalmaz, ikinci geçiş değişiklik üretmez', () => {
  for (const { slug, ops } of LINK_OPS) {
    const first = applyOps(updated(slug), ops);
    expect(first.applied.length).toBe(ops.length);
    expect(first.html).toContain(`href="/tr/blog/${SLUG}"`);
    expect(first.html).not.toContain('yayına girdiğinde');
    const second = applyOps(first.html, ops);
    expect(second.applied.length).toBe(0);
    expect(second.html).toBe(first.html);
  }
});

test('güncellemeler uygulanmadan çalışırsa yazmadan durur', () => {
  const op = LINK_OPS.find((x) => x.slug === 'anaokulu-ingilizce-egitim-sistemi-nedir')!;
  const raw = rows.find((r) => r.slug === op.slug)!.content;
  expect(() => applyOps(raw, op.ops)).toThrow();
});
