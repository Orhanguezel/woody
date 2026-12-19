import type { RowDataPacket } from 'mysql2';

import { pool } from '@/db/client';

import { inspectUrl } from './api';
import { getGoogleConfig } from './google';

export type GscEntityType = 'blog' | 'product';
export type GscIndexCategory = 'indexed' | 'not_indexed' | 'issue' | 'unknown';

export type GscIndexItem = {
  url: string;
  verdict: string;
  coverage_state: string;
  last_crawl: string | null;
  checked_at: string | null;
  category: GscIndexCategory;
  label: string;
  recommendation: string;
};

type SlugRow = RowDataPacket & { slug: string };
type IndexRow = RowDataPacket & {
  url: string;
  verdict: string | null;
  coverage_state: string | null;
  last_crawl: string | null;
  checked_at: string | null;
};

let schemaReady: Promise<void> | null = null;

export function ensureGscSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = pool
      .execute(
        `CREATE TABLE IF NOT EXISTS gsc_url_index (
          url VARCHAR(512) NOT NULL,
          verdict VARCHAR(64) DEFAULT NULL,
          coverage_state VARCHAR(255) DEFAULT NULL,
          last_crawl DATETIME(3) DEFAULT NULL,
          checked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          PRIMARY KEY (url),
          KEY gsc_url_index_checked_idx (checked_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      )
      .then(() => undefined)
      .catch((error) => {
        schemaReady = null;
        throw error;
      });
  }
  return schemaReady;
}

const COVERAGE_TR: Array<[RegExp, string, GscIndexCategory, string]> = [
  [/submitted and indexed/i, 'Gönderildi ve indexli', 'indexed', 'Düzenli güncelleme ve iç linklerle görünürlüğü koruyun.'],
  [/indexed, not submitted in sitemap/i, 'İndexli (sitemap’te değil)', 'indexed', 'Sayfa sitemap’te olmalıysa ekleyin; değilse sorun yok.'],
  [/crawled - currently not indexed/i, 'Tarandı, indexlenmedi', 'not_indexed', 'Google sayfayı gördü ama yetersiz buldu: içeriği derinleştirin, benzersiz değer ekleyin, güçlü sayfalardan iç link verin.'],
  [/discovered - currently not indexed/i, 'Keşfedildi, henüz taranmadı', 'not_indexed', 'Google adresi biliyor ama taramadı: iç link sayısını artırın, sitemap’in güncel olduğundan emin olun.'],
  [/url is unknown to google/i, 'Google bu adresi bilmiyor', 'not_indexed', 'Sitemap’e ekleyin, ilgili sayfalardan link verin ve Search Console’da dizine eklenmesini isteyin.'],
  [/page with redirect/i, 'Yönlendirmeli sayfa', 'issue', 'Sitemap’te yönlendiren adres değil, son (200) adres yer almalı.'],
  [/excluded by .?noindex.? tag/i, 'noindex ile hariç', 'issue', 'Sayfa aramada çıkmalıysa noindex etiketini kaldırın; çıkmamalıysa sitemap’ten çıkarın.'],
  [/blocked by robots\.txt/i, 'robots.txt ile engelli', 'issue', 'robots.txt kuralını kontrol edin.'],
  [/duplicate.*different canonical/i, 'Kopya: Google başka canonical seçti', 'issue', 'Canonical etiketini ve benzer içerikli sayfaları kontrol edin; gerekirse birleştirin.'],
  [/duplicate without user-selected canonical/i, 'Kopya: canonical yok', 'issue', 'Sayfaya kendi adresini gösteren canonical ekleyin, benzer sayfaları farklılaştırın.'],
  [/duplicate, submitted url not selected/i, 'Kopya: gönderilen adres seçilmedi', 'issue', 'Google başka bir adresi asıl kabul etti; canonical ve iç linkleri tek adrese toplayın.'],
  [/alternate page with proper canonical/i, 'Alternatif sayfa (doğru canonical)', 'indexed', 'Dil/varyant sayfası; asıl sayfa indexli olduğu sürece sorun yok.'],
  [/soft 404/i, 'Soft 404', 'issue', 'Sayfa boş/ince görünüyor: gerçek içerik ekleyin veya doğru 404/301 verin.'],
  [/not found \(404\)/i, 'Bulunamadı (404)', 'issue', 'Adresi sitemap’ten çıkarın ya da doğru sayfaya 301 verin.'],
  [/server error/i, 'Sunucu hatası (5xx)', 'issue', 'Sayfanın hata verip vermediğini kontrol edin; geçiciyse yeniden denetleyin.'],
  [/redirect error/i, 'Yönlendirme hatası', 'issue', 'Yönlendirme zincirini/döngüsünü düzeltin.'],
];

export function classify(verdict: string, coverage: string) {
  for (const [re, label, category, recommendation] of COVERAGE_TR) {
    if (re.test(coverage)) return { category, label, recommendation };
  }
  if (verdict === 'PASS') {
    return { category: 'indexed' as const, label: 'İndexli', recommendation: 'Düzenli içerik güncellemesi ve iç linklerle görünürlüğü koruyun.' };
  }
  if (/not indexed|unknown to google|discovered|crawled/i.test(coverage)) {
    return { category: 'not_indexed' as const, label: 'İndexsiz', recommendation: 'Sitemap’e ekleyin ve iç link verin; Search Console’da dizine eklenmesini isteyin.' };
  }
  if (/duplicate|noindex|soft 404|redirect|blocked|error/i.test(`${verdict} ${coverage}`)) {
    return { category: 'issue' as const, label: 'Sorun', recommendation: 'Canonical, robots/noindex, yönlendirme ve içerik kalitesini kontrol edin.' };
  }
  return {
    category: 'unknown' as const,
    label: coverage || verdict || 'Bilinmiyor',
    recommendation: 'URL Denetimi ayrıntısında canonical, robots ve tarama durumunu kontrol edin.',
  };
}

export function itemFromRow(row: IndexRow): GscIndexItem {
  const verdict = row.verdict || '';
  const coverage = row.coverage_state || '';
  return {
    url: row.url,
    verdict,
    coverage_state: coverage,
    last_crawl: row.last_crawl,
    checked_at: row.checked_at,
    ...classify(verdict, coverage),
  };
}

async function entitySlugs(type: GscEntityType, locale: string): Promise<string[]> {
  if (type === 'blog') {
    const [rows] = await pool.query<SlugRow[]>(
      `SELECT DISTINCT bi.slug
         FROM blog_posts_i18n bi
        WHERE bi.locale = ? AND bi.slug <> ''`,
      [locale],
    );
    return rows.map((row) => row.slug);
  }

  const [rows] = await pool.query<SlugRow[]>(
    `SELECT DISTINCT pi.slug
       FROM product_i18n pi
      WHERE pi.locale = ? AND pi.slug <> ''`,
    [locale],
  );
  return rows.map((row) => row.slug);
}

async function entityContext(type: GscEntityType, locale: string) {
  const config = await getGoogleConfig();
  const slugs = await entitySlugs(type, locale);
  const segment = type === 'product' ? 'store' : 'blog';
  const urls = new Map(slugs.map((slug) => [slug, `${config.origin}/${locale}/${segment}/${slug}`]));
  return { ...config, urls };
}

export async function listGscEntityIndex(type: GscEntityType, locale: string) {
  await ensureGscSchema();
  const context = await entityContext(type, locale);
  const [rows] = await pool.query<IndexRow[]>(
    'SELECT url, verdict, coverage_state, last_crawl, checked_at FROM gsc_url_index',
  );
  const byUrl = new Map(rows.map((row) => [row.url.replace(/\/+$/, ''), itemFromRow(row)]));
  const items: Record<string, GscIndexItem> = {};
  const summary = { indexed: 0, not_indexed: 0, issue: 0, unknown: 0, unchecked: 0 };

  for (const [slug, url] of context.urls) {
    const item = byUrl.get(url.replace(/\/+$/, ''));
    if (!item) {
      summary.unchecked += 1;
      continue;
    }
    items[slug] = item;
    summary[item.category] += 1;
  }

  return { type, locale, items, summary };
}

export function toMysqlDateTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

export async function inspectGscEntity(type: GscEntityType, locale: string, slug: string) {
  await ensureGscSchema();
  const context = await entityContext(type, locale);
  const url = context.urls.get(slug);
  if (!url) throw new Error('entity_not_found');

  await inspectUrl(url, context.site);
  const [rows] = await pool.query<IndexRow[]>(
    'SELECT url, verdict, coverage_state, last_crawl, checked_at FROM gsc_url_index WHERE url = ? LIMIT 1',
    [url],
  );
  if (!rows[0]) throw new Error('gsc_cache_write_failed');
  return itemFromRow(rows[0]);
}
