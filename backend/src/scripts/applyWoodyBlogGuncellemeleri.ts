/**
 * 2026-12-19 · Onaylı Türkçe blog metin güncellemeleri (BRİF 1, 2, 4, 5; veri: woodyBlogGuncellemeleri.ts).
 * Varsayılan dry-run (JSON plan yazar); uygulama:
 *   cd backend && bun src/scripts/applyWoodyBlogGuncellemeleri.ts --apply
 * Önceki başlık/meta/içerik ../backups altına yazılır. Bir slug hata verirse (çapa yok ya da tekil değil)
 * hiçbir şey yazılmaz. Tekrar çalıştırmada değişiklik yoksa hiçbir şey yazılmaz.
 */
import 'dotenv/config';

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

import { GUNCELLEMELER, planRow } from './woodyBlogGuncellemeleri';
import type { BlogFields, RowPlan } from './woodyBlogGuncellemeleri';

const APPLY = process.argv.includes('--apply');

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

interface BlogRow extends mysql.RowDataPacket, BlogFields {
  blog_post_id: string;
  slug: string;
}

async function main() {
  const db = await mysql.createConnection(databaseConfig());
  try {
    const slugs = GUNCELLEMELER.map((u) => u.slug);
    const [rows] = await db.query<BlogRow[]>(
      "SELECT blog_post_id, slug, title, meta_title, meta_description, content FROM blog_posts_i18n WHERE locale='tr' AND slug IN (?)",
      [slugs],
    );
    const bySlug = new Map<string, BlogRow>();
    for (const row of rows) {
      if (bySlug.has(row.slug)) throw new Error(`tr kaydı tekil değil: ${row.slug}`);
      bySlug.set(row.slug, row);
    }

    // Önce hepsini hesapla; herhangi biri fırlatırsa hiçbir şey yazılmaz.
    const plans: Array<{ row: BlogRow; plan: RowPlan }> = [];
    for (const update of GUNCELLEMELER) {
      const row = bySlug.get(update.slug);
      if (!row) throw new Error(`tr kaydı yok: ${update.slug}`);
      plans.push({ row, plan: planRow(row, update) });
    }

    console.log(
      JSON.stringify({
        event: 'woody_blog_guncellemeleri',
        mode: APPLY ? 'apply' : 'dry-run',
        plan: plans.map(({ plan }) => ({
          slug: plan.slug,
          changedFields: plan.changedFields,
          applied: plan.applied,
          skipped: plan.skipped,
        })),
      }),
    );

    const changed = plans.filter(({ plan }) => plan.changedFields.length > 0);
    if (!APPLY || changed.length === 0) return;

    const backupDir = resolve(process.cwd(), '../backups');
    mkdirSync(backupDir, { recursive: true });
    const backupPath = resolve(backupDir, `woody-blog-guncellemeleri-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    writeFileSync(
      backupPath,
      JSON.stringify(
        changed.map(({ row }) => ({
          blog_post_id: row.blog_post_id,
          slug: row.slug,
          title: row.title,
          meta_title: row.meta_title,
          meta_description: row.meta_description,
          content: row.content,
        })),
        null,
        2,
      ),
      { flag: 'wx', mode: 0o600 },
    );
    console.log(`Backup written: ${backupPath}`);

    await db.beginTransaction();
    try {
      for (const { plan } of changed) {
        await db.query(
          "UPDATE blog_posts_i18n SET title=?, meta_title=?, meta_description=?, content=?, updated_at=NOW(3) WHERE locale='tr' AND slug=?",
          [plan.next.title, plan.next.meta_title, plan.next.meta_description, plan.next.content, plan.slug],
        );
      }
      await db.commit();
      console.log(`Applied: ${changed.length} kayıt`);
    } catch (err) {
      await db.rollback();
      throw err;
    }
  } finally {
    await db.end();
  }
}

if (process.argv[1]?.endsWith('applyWoodyBlogGuncellemeleri.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
