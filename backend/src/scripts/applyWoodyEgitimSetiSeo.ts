/**
 * 2026-12-19 · İki ana sorgu ("anaokulu / okul öncesi İngilizce eğitim seti") ve set ailesi için
 * Türkçe sayfa metinleri. Varsayılan dry-run; uygulama:
 *   cd backend && bun src/scripts/applyWoodyEgitimSetiSeo.ts --apply
 * Değişen yalnız TR: seo_pages.preschool + seo_pages.home, page_preschool (hero/seo/description),
 * set rehberinin ve ders planı rehberinin blog_posts_i18n kaydı (ders planında H1 korunur, yalnız
 * arama sonucu başlığı/açıklaması: "ingilizce ders programı nasıl yazılır" poz 2,85, 143 gösterim 0 tık). Kanıt: GSC 19.11–16.12 — "eğitim seti" ailesi rehberde poz 10–12,
 * "eğitim sistemi" sorgusu gösterim almıyor. Önceki değerler ../backups altına yazılır.
 */
import 'dotenv/config';

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

const APPLY = process.argv.includes('--apply');
const GUIDE_SLUG = 'anaokulu-ingilizce-egitim-seti-nasil-secilir';

export const GUIDE = {
  title: 'Anaokulu ve Okul Öncesi İngilizce Eğitim Seti Nasıl Seçilir?',
  meta_title: 'Okul Öncesi İngilizce Eğitim Seti: 3-6 Yaş Seçim Rehberi',
  meta_description:
    'Anaokulu ve okul öncesi İngilizce eğitim seti seçerken 5 ölçüt: yaş kademesi, öğretmen planı, şarkı-hikâye-oyun, dijital tekrar ve toplam maliyet.',
};
export const PRESCHOOL_TITLE = 'Anaokulu İngilizce Eğitim Seti';
const PLAN_SLUG = 'anaokulu-ingilizce-ders-plani-nasil-hazirlanir';
export const PLAN = {
  meta_title: 'İngilizce Ders Programı Nasıl Yazılır? Anaokulu Örnek Plan',
  meta_description:
    'Anaokulu İngilizce ders programı nasıl yazılır? 3-6 yaş için haftalık örnek plan, 20-25 dakikalık ders akışı ve oyun, şarkı, hikâye adımları.',
};
export const HOME = {
  title: 'Okul Öncesi İngilizce Eğitim Setleri | Woody and Friends',
  description:
    '3-6 yaş için oyun temelli okul öncesi İngilizce eğitim setleri: kitaplar, oyuncaklar, şarkı ve hikâyeli dijital içerikler; anaokulu, atölye ve ev için.',
};
const BRAND_SUFFIX = ' | Woody and Friends';

type Json = Record<string, any>;

/** "eğitim sistemi" → "eğitim seti" yalnız ürün tanımında; diğer metin aynen kalır. */
export function toSet(text: string): string {
  return text
    .replace(/İngilizce eğitim sistemidir/g, 'İngilizce eğitim setidir')
    .replace(/İngilizce eğitim sistemi\b/g, 'İngilizce eğitim seti')
    .replace(/İngilizce Eğitim Sistemi/g, 'İngilizce Eğitim Seti');
}

export function nextPreschoolPage(page: Json): Json {
  const next = structuredClone(page);
  if (!next.hero || typeof next.hero !== 'object') throw new Error('page_preschool.hero yok');
  next.hero.title = PRESCHOOL_TITLE;
  if (typeof next.hero.description === 'string') next.hero.description = toSet(next.hero.description);
  if (typeof next.description === 'string') next.description = toSet(next.description);
  if (next.seo && typeof next.seo === 'object') {
    next.seo.title = PRESCHOOL_TITLE;
    if (typeof next.seo.description === 'string') next.seo.description = toSet(next.seo.description);
    if (typeof next.seo.keywords === 'string' && !next.seo.keywords.includes('anaokulu İngilizce eğitim seti')) {
      next.seo.keywords = `anaokulu İngilizce eğitim seti, ${next.seo.keywords}`;
    }
  }
  return next;
}

export function nextSeoPages(pages: Json): Json {
  const next = structuredClone(pages);
  const p = next.preschool;
  if (!p || typeof p !== 'object') throw new Error('seo_pages.preschool yok');
  const title = `${PRESCHOOL_TITLE}${BRAND_SUFFIX}`;
  p.title = title;
  const h = next.home;
  if (!h || typeof h !== 'object') throw new Error('seo_pages.home yok');
  h.title = HOME.title;
  h.description = HOME.description;
  if (h.og && typeof h.og === 'object') { h.og.title = HOME.title; h.og.alt = HOME.title; h.og.description = HOME.description; }
  if (typeof p.description === 'string') p.description = toSet(p.description);
  if (p.og && typeof p.og === 'object') {
    p.og.title = title;
    p.og.alt = title;
    if (typeof p.og.description === 'string') p.og.description = toSet(p.og.description);
  }
  return next;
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

type Row = mysql.RowDataPacket & Json;

async function main() {
  const db = await mysql.createConnection(databaseConfig());
  try {
    const [settings] = await db.query<Row[]>(
      "SELECT id, `key`, value FROM site_settings WHERE locale='tr' AND `key` IN ('seo_pages','page_preschool')",
    );
    const byKey = new Map(settings.map((row) => [row.key as string, row]));
    for (const key of ['seo_pages', 'page_preschool']) if (!byKey.has(key)) throw new Error(`tr ${key} yok`);
    const [guides] = await db.query<Row[]>(
      "SELECT blog_post_id, title, meta_title, meta_description FROM blog_posts_i18n WHERE locale='tr' AND slug=?",
      [GUIDE_SLUG],
    );
    if (guides.length !== 1) throw new Error(`rehber kaydı tekil değil: ${guides.length}`);
    const [plans] = await db.query<Row[]>(
      "SELECT meta_title, meta_description FROM blog_posts_i18n WHERE locale='tr' AND slug=?", [PLAN_SLUG]);
    if (plans.length !== 1) throw new Error(`ders planı kaydı tekil değil: ${plans.length}`);
    const plan0 = plans[0]!;

    const seoOld = byKey.get('seo_pages')!.value as string;
    const pageOld = byKey.get('page_preschool')!.value as string;
    const seoNew = JSON.stringify(nextSeoPages(JSON.parse(seoOld)));
    const pageNew = JSON.stringify(nextPreschoolPage(JSON.parse(pageOld)));
    const guide = guides[0]!;
    const plan = {
      seo_pages: seoNew !== seoOld,
      page_preschool: pageNew !== pageOld,
      guide: guide.title !== GUIDE.title || guide.meta_title !== GUIDE.meta_title || guide.meta_description !== GUIDE.meta_description,
      plan: plan0.meta_title !== PLAN.meta_title || plan0.meta_description !== PLAN.meta_description,
    };
    console.log(JSON.stringify({ event: 'woody_egitim_seti_seo', mode: APPLY ? 'apply' : 'dry-run', plan,
      preschool: { title: `${PRESCHOOL_TITLE}${BRAND_SUFFIX}`, h1: PRESCHOOL_TITLE }, guide: GUIDE,
      guideBefore: { title: guide.title, meta_title: guide.meta_title } }));
    if (!APPLY || !Object.values(plan).some(Boolean)) return;

    const backupDir = resolve(process.cwd(), '../backups');
    mkdirSync(backupDir, { recursive: true });
    const backupPath = resolve(backupDir, `woody-egitim-seti-seo-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    writeFileSync(backupPath, JSON.stringify({ seo_pages: JSON.parse(seoOld), page_preschool: JSON.parse(pageOld),
      guide: { title: guide.title, meta_title: guide.meta_title, meta_description: guide.meta_description },
      plan: { meta_title: plan0.meta_title, meta_description: plan0.meta_description } }, null, 2),
      { flag: 'wx', mode: 0o600 });
    console.log(`Backup written: ${backupPath}`);

    await db.beginTransaction();
    try {
      if (plan.seo_pages) await db.query('UPDATE site_settings SET value=? WHERE id=?', [seoNew, byKey.get('seo_pages')!.id]);
      if (plan.page_preschool) await db.query('UPDATE site_settings SET value=? WHERE id=?', [pageNew, byKey.get('page_preschool')!.id]);
      if (plan.guide) {
        await db.query(
          "UPDATE blog_posts_i18n SET title=?, meta_title=?, meta_description=?, updated_at=NOW(3) WHERE locale='tr' AND slug=?",
          [GUIDE.title, GUIDE.meta_title, GUIDE.meta_description, GUIDE_SLUG],
        );
      }
      if (plan.plan) {
        await db.query(
          "UPDATE blog_posts_i18n SET meta_title=?, meta_description=?, updated_at=NOW(3) WHERE locale='tr' AND slug=?",
          [PLAN.meta_title, PLAN.meta_description, PLAN_SLUG],
        );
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

if (process.argv[1]?.endsWith('applyWoodyEgitimSetiSeo.ts')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
