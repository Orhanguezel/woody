/**
 * Katalog 1.3 (07.10.2026) başlık düzeltmesi. Varsayılanı dry-run'dır.
 * Uygulama: cd backend && bun src/scripts/applyWoodySeoCatalogTitles.ts --apply
 * Yalnız seo_pages.blog-post.title (10 dil) ve tr contact.title değişir.
 */
import 'dotenv/config';

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

const LOCALES = ['tr', 'en', 'de', 'ar', 'fr', 'ru', 'es', 'it', 'nl', 'pt-br'] as const;
const CONTACT_TITLE = 'İletişim, Sipariş ve Teklif | Woody and Friends';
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

type SeoPages = Record<string, Record<string, unknown>>;
type SettingRow = mysql.RowDataPacket & { id: string; locale: string; value: string };

async function main() {
  const db = await mysql.createConnection(databaseConfig());
  try {
    const marks = LOCALES.map(() => '?').join(',');
    const [rows] = await db.query<SettingRow[]>(
      `SELECT id, locale, value FROM site_settings WHERE \`key\`='seo_pages' AND locale IN (${marks})`,
      [...LOCALES],
    );
    const byLocale = new Map(rows.map((row) => [row.locale, row]));
    const missing = LOCALES.filter((locale) => !byLocale.has(locale));
    if (missing.length) throw new Error(`seo_pages locale rows missing: ${missing.join(', ')}`);

    const edits: Array<{ id: string; locale: string; oldValue: string; newValue: string; fields: string[] }> = [];
    for (const locale of LOCALES) {
      const row = byLocale.get(locale)!;
      const pages = JSON.parse(row.value) as SeoPages;
      if (!pages || typeof pages !== 'object' || !pages['blog-post']) {
        throw new Error(`${locale}: blog-post config missing`);
      }
      const next = structuredClone(pages);
      const fields: string[] = [];
      if (next['blog-post'].title !== '{title}') {
        next['blog-post'].title = '{title}';
        fields.push('blog-post.title');
      }
      if (locale === 'tr') {
        if (!next.contact) throw new Error('tr: contact config missing');
        if (next.contact.title !== CONTACT_TITLE) {
          next.contact.title = CONTACT_TITLE;
          fields.push('contact.title');
        }
      }
      if (fields.length) edits.push({ id: row.id, locale, oldValue: row.value, newValue: JSON.stringify(next), fields });
      console.log(`${APPLY ? 'APPLY' : 'PLAN '} ${locale}: ${fields.join(', ') || 'unchanged'}`);
    }
    if (!APPLY || !edits.length) return;

    const backupDir = resolve(process.cwd(), '../backups');
    mkdirSync(backupDir, { recursive: true });
    const backupPath = resolve(backupDir, `seo-pages-catalog-titles-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    writeFileSync(
      backupPath,
      JSON.stringify(edits.map(({ locale, oldValue }) => ({ locale, value: JSON.parse(oldValue) })), null, 2),
      { flag: 'wx', mode: 0o600 },
    );
    console.log(`Backup written: ${backupPath}`);

    await db.beginTransaction();
    try {
      for (const edit of edits) {
        const [result] = await db.execute<mysql.ResultSetHeader>(
          'UPDATE site_settings SET value=? WHERE id=? AND value=?',
          [edit.newValue, edit.id, edit.oldValue],
        );
        if (result.affectedRows !== 1) throw new Error(`${edit.locale}: row changed after read; rollback`);
      }
      await db.commit();
    } catch (error) {
      await db.rollback();
      throw error;
    }
    console.log(`Updated ${edits.length} locale rows.`);
  } finally {
    await db.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
