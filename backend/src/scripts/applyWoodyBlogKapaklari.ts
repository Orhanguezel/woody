/**
 * 2026-12-19 · Blog kapakları: her yazıya kendine özgü görsel (Antigravity üretimi, bağımsız görsel denetimi yapıldı).
 * blog_posts.image_url → /assets/woody/blog/<tr-slug>.webp. Dosyalar frontend/public/assets/woody/blog altında,
 * üretim kaydı (istem, alt metin, üretim sayısı) data/woody-gorsel-manifest-20261219.json.
 * Varsayılan dry-run; uygulama: cd backend && bun src/scripts/applyWoodyBlogKapaklari.ts --apply
 * Önceki değerler ../backups altına yazılır. Aynı değer varsa satır atlanır (idempotent).
 */
import 'dotenv/config';

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const APPLY = process.argv.includes('--apply');

type ManifestRow = { slug: string; tur: 'blog' | 'linkedin'; dosya: string; alt_tr: string };

export function coverSlugs(manifest: ManifestRow[]): string[] {
  const slugs = manifest.filter((r) => r.tur === 'blog').map((r) => r.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error('manifestte yinelenen blog slug');
  return slugs.sort();
}

export const coverUrl = (slug: string): string => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error(`geçersiz slug: ${slug}`);
  return `/assets/woody/blog/${slug}.webp`;
};

export function loadManifest(): ManifestRow[] {
  return JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'data/woody-gorsel-manifest-20261219.json'), 'utf8'));
}

function databaseConfig() {
  for (const key of ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']) {
    if (!String(process.env[key] || '').trim()) throw new Error(`Missing database environment: ${key}`);
  }
  return {
    host: process.env.DB_HOST as string,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER as string,
    password: process.env.DB_PASSWORD as string,
    database: process.env.DB_NAME as string,
    charset: 'utf8mb4',
  };
}

type Row = mysql.RowDataPacket & { id: string; slug: string; image_url: string | null };

async function main() {
  const slugs = coverSlugs(loadManifest());
  const db = await mysql.createConnection(databaseConfig());
  try {
    const [rows] = await db.query<Row[]>(
      "SELECT p.id, i.slug, p.image_url FROM blog_posts p JOIN blog_posts_i18n i ON i.blog_post_id=p.id AND i.locale='tr' WHERE i.slug IN (?)",
      [slugs],
    );
    const found = new Set(rows.map((r) => r.slug));
    const missing = slugs.filter((s) => !found.has(s));
    if (missing.length) throw new Error(`TR kaydı bulunamadı: ${missing.join(', ')}`);
    if (rows.length !== slugs.length) throw new Error(`slug başına tek kayıt bekleniyordu: ${rows.length}/${slugs.length}`);
    const changes = rows.filter((r) => r.image_url !== coverUrl(r.slug));
    console.log(JSON.stringify({ event: 'woody_blog_kapaklari', mode: APPLY ? 'apply' : 'dry-run', total: rows.length,
      changes: changes.map((r) => ({ slug: r.slug, from: r.image_url, to: coverUrl(r.slug) })) }));
    if (!APPLY || !changes.length) return;

    const backupDir = resolve(process.cwd(), '../backups');
    mkdirSync(backupDir, { recursive: true });
    const backupPath = resolve(backupDir, `woody-blog-kapaklari-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    writeFileSync(backupPath, JSON.stringify(changes.map((r) => ({ id: r.id, slug: r.slug, image_url: r.image_url })), null, 2),
      { flag: 'wx', mode: 0o600 });
    console.log(`Backup written: ${backupPath}`);

    await db.beginTransaction();
    try {
      for (const r of changes) {
        await db.query('UPDATE blog_posts SET image_url=?, updated_at=NOW(3) WHERE id=?', [coverUrl(r.slug), r.id]);
      }
      await db.commit();
      console.log(`Applied ${changes.length}`);
    } catch (err) {
      await db.rollback();
      throw err;
    }
  } finally {
    await db.end();
  }
}

if (process.argv[1]?.endsWith('applyWoodyBlogKapaklari.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
