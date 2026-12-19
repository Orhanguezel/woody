/**
 * 2026-12-19 · "3 yaş İngilizce eğitimi" taslağını yayına alır (CEO onayı 19.12) ve ona bağlı iki iç bağlantıyı kurar:
 *  - "Anaokulu İngilizce nedir" SSS'inde 3-6 yaş rehberine verilen geçici bağlantı yeni yazıya çevrilir ve
 *    metne sızan editör notu ("3 yaş yazısı yayına girdiğinde ...") kaldırılır.
 *  - 3-6 yaş rehberinin "Yaşa göre ayrıntılı uygulama rehberleri" listesine 3 yaş yazısı eklenir (brif 4.5).
 * Önkoşul: applyWoodyBlogGuncellemeleri uygulanmış olmalı; aksi hâlde bul-değiştir eşleşmez ve betik yazmadan durur.
 * Varsayılan dry-run; uygulama: cd backend && bun src/scripts/publishWoodyUcYasBlog.ts --apply (yedekli, tek işlem).
 */
import 'dotenv/config';

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

import { applyOps, type BlogOp } from './woodyBlogGuncellemeleri';

const APPLY = process.argv.includes('--apply');
export const SLUG = '3-yas-ingilizce-egitimi';

export const LINK_OPS: { slug: string; ops: BlogOp[] }[] = [
  {
    slug: 'anaokulu-ingilizce-egitim-sistemi-nedir',
    ops: [{
      id: 'uc-yas-sss',
      kind: 'replace',
      find: '<a href="/tr/blog/3-6-yas-ingilizce-egitimi-nasil-olmali">3-6 yaş İngilizce eğitimi</a> rehberinde yer alır (3 yaş yazısı yayına girdiğinde bu bağlantı ona çevrilir).',
      replace: `<a href="/tr/blog/${SLUG}">3 yaş İngilizce eğitimi</a> rehberinde yer alır.`,
    }],
  },
  {
    slug: '3-6-yas-ingilizce-egitimi-nasil-olmali',
    ops: [{
      id: 'uc-yas-rehber-listesi',
      kind: 'replace',
      find: 'Karşılaştırmadan doğrudan sınıf planına geçmek için <a href="/tr/blog/4-yas-ingilizce-etkinlikleri">',
      replace: `Karşılaştırmadan doğrudan sınıf planına geçmek için <a href="/tr/blog/${SLUG}">3 yaş İngilizce eğitimi rehberini</a>, <a href="/tr/blog/4-yas-ingilizce-etkinlikleri">`,
    }],
  },
];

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

type Row = mysql.RowDataPacket & { id: string; status: string; published_at: Date | null; image_url: string | null };
type ContentRow = mysql.RowDataPacket & { slug: string; content: string };

async function main() {
  const db = await mysql.createConnection(databaseConfig());
  try {
    const [posts] = await db.query<Row[]>(
      "SELECT p.id, p.status, p.published_at, p.image_url FROM blog_posts p JOIN blog_posts_i18n i ON i.blog_post_id=p.id AND i.locale='tr' WHERE i.slug=?",
      [SLUG],
    );
    if (posts.length !== 1) throw new Error(`3 yaş kaydı tekil değil: ${posts.length}`);
    const post = posts[0]!;
    if (post.image_url !== `/assets/woody/blog/${SLUG}.webp`) throw new Error('Kapak bağlanmamış: önce applyWoodyBlogKapaklari');
    const [rows] = await db.query<ContentRow[]>(
      "SELECT slug, content FROM blog_posts_i18n WHERE locale='tr' AND slug IN (?)", [LINK_OPS.map((x) => x.slug)]);
    const plans = LINK_OPS.map(({ slug, ops }) => {
      const row = rows.find((r) => r.slug === slug);
      if (!row) throw new Error(`kayıt yok: ${slug}`);
      return { slug, old: row.content, ...applyOps(row.content, ops) };
    });
    const publish = post.status !== 'published';
    console.log(JSON.stringify({ event: 'woody_uc_yas_yayin', mode: APPLY ? 'apply' : 'dry-run', status: post.status, publish,
      links: plans.map((p) => ({ slug: p.slug, applied: p.applied, skipped: p.skipped })) }));
    const changed = plans.filter((p) => p.applied.length);
    if (!APPLY || (!publish && !changed.length)) return;

    const backupDir = resolve(process.cwd(), '../backups');
    mkdirSync(backupDir, { recursive: true });
    const backupPath = resolve(backupDir, `woody-uc-yas-yayin-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    writeFileSync(backupPath, JSON.stringify({ post: { id: post.id, status: post.status, published_at: post.published_at },
      contents: changed.map((p) => ({ slug: p.slug, content: p.old })) }, null, 2), { flag: 'wx', mode: 0o600 });
    console.log(`Backup written: ${backupPath}`);

    await db.beginTransaction();
    try {
      for (const p of changed) {
        await db.query("UPDATE blog_posts_i18n SET content=?, updated_at=NOW(3) WHERE locale='tr' AND slug=?", [p.html, p.slug]);
      }
      if (publish) {
        await db.query("UPDATE blog_posts SET status='published', published_at=COALESCE(published_at, NOW(3)), updated_at=NOW(3) WHERE id=?", [post.id]);
      }
      await db.commit();
      console.log('Applied');
    } catch (err) {
      await db.rollback();
      throw err;
    }
  } finally {
    await db.end();
  }
}

if (process.argv[1]?.endsWith('publishWoodyUcYasBlog.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
