// =============================================================
// Search Console — sayfa bazli indeks + performans raporu.
//
// Kaynaklar: canli sitemap.xml (hangi adresler olmali) + gsc_url_index
// (URL Denetimi onbellegi: Google ne diyor) + 28 gunluk sayfa performansi.
// URL Denetimi yavas ve kotali (gunde 2.000/mulk) oldugu icin yenileme
// arka planda calisir; panel ilerlemeyi status ucundan okur.
// =============================================================
import type { FastifyInstance } from 'fastify';
import type { RowDataPacket } from 'mysql2';

import { pool } from '@/db/client';

import { getPageMetrics, inspectUrl } from './api';
import { getGoogleConfig, getGscStatus } from './google';
import { classify, ensureGscSchema, type GscIndexCategory } from './service';

export type ReportCategory = GscIndexCategory | 'unchecked';
export type PageType = 'home' | 'blog' | 'blog_category' | 'product' | 'store' | 'local' | 'legal' | 'page';

const TYPE_LABELS: Record<PageType, string> = {
  home: 'Ana sayfa',
  blog: 'Blog yazısı',
  blog_category: 'Blog kategorisi',
  product: 'Ürün',
  store: 'Mağaza',
  local: 'Lokal sayfa',
  legal: 'Yasal sayfa',
  page: 'Diğer sayfa',
};

const LEGAL = /^(kvkk|privacy|cookies|terms|gizlilik|cerez|kullanim|mesafeli|on-bilgilendirme|iptal|teslimat)/;

type CacheRow = RowDataPacket & {
  url: string;
  verdict: string | null;
  coverage_state: string | null;
  last_crawl: Date | string | null;
  checked_at: Date | string | null;
};

const norm = (url: string) => url.replace(/\/+$/, '');

function iso(value: Date | string | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value).replace(' ', 'T') + (String(value).includes('Z') ? '' : 'Z'));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function pageType(path: string): { type: PageType; locale: string } {
  const parts = path.split('/').filter(Boolean);
  const locale = parts[0] ?? '';
  const rest = parts.slice(1);
  if (rest.length === 0) return { type: 'home', locale };
  if (rest[0] === 'blog') {
    if (rest[1] === 'category') return { type: 'blog_category', locale };
    return { type: rest.length > 1 ? 'blog' : 'page', locale };
  }
  if (rest[0] === 'store') return { type: rest.length > 1 ? 'product' : 'store', locale };
  if (rest[0] === 'lokal') return { type: 'local', locale };
  if (LEGAL.test(rest[0] ?? '')) return { type: 'legal', locale };
  return { type: 'page', locale };
}

async function sitemapUrls(origin: string): Promise<string[]> {
  const response = await fetch(`${origin}/sitemap.xml`, { headers: { 'user-agent': 'gsc-report' } });
  if (!response.ok) throw new Error(`sitemap_${response.status}`);
  const xml = await response.text();
  const locs = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1] ?? '');
  // Sitemap index ise alt sitemap'leri de topla (tek seviye).
  if (/<sitemapindex/i.test(xml)) {
    const nested = await Promise.all(locs.map(async (loc) => {
      const r = await fetch(loc).catch(() => null);
      if (!r?.ok) return [] as string[];
      return [...(await r.text()).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1] ?? '');
    }));
    return [...new Set(nested.flat().filter((u) => u.startsWith('http')))];
  }
  return [...new Set(locs.filter((u) => u.startsWith('http')))];
}

let sitemapCache: { origin: string; expiresAt: number; urls: string[] } | null = null;

async function cachedSitemap(origin: string, fresh = false) {
  if (!fresh && sitemapCache && sitemapCache.origin === origin && sitemapCache.expiresAt > Date.now()) return sitemapCache.urls;
  const urls = await sitemapUrls(origin);
  sitemapCache = { origin, expiresAt: Date.now() + 10 * 60_000, urls };
  return urls;
}

export async function getIndexReport() {
  await ensureGscSchema();
  const config = await getGoogleConfig();
  const status = await getGscStatus();
  const origin = config.origin;

  let sitemap: string[] = [];
  let sitemapError: string | null = null;
  try {
    sitemap = await cachedSitemap(origin);
  } catch (err) {
    sitemapError = err instanceof Error ? err.message : 'sitemap_failed';
  }

  const [rows] = await pool.query<CacheRow[]>('SELECT url, verdict, coverage_state, last_crawl, checked_at FROM gsc_url_index');
  const cache = new Map(rows.map((r) => [norm(r.url), r]));

  let metrics = new Map<string, { clicks: number; impressions: number; ctr: number; position: number }>();
  let metricsError: string | null = null;
  if (status.connected) {
    try {
      metrics = await getPageMetrics(config.site);
    } catch (err) {
      metricsError = err instanceof Error ? err.message : 'gsc_metrics_failed';
    }
  }

  const inSitemap = new Set(sitemap.map(norm));
  // Sitemap disinda kalan ama onbellekte olan adresler (eski/kaldirilmis sayfalar) da gosterilir.
  const allUrls = [...sitemap, ...rows.map((r) => r.url).filter((u) => !inSitemap.has(norm(u)) && u.startsWith(origin))];

  const items = allUrls.map((url) => {
    const key = norm(url);
    const path = key.slice(origin.length) || '/';
    const { type, locale } = pageType(path);
    const row = cache.get(key);
    const m = metrics.get(key);
    const verdict = row?.verdict ?? '';
    const coverage = row?.coverage_state ?? '';
    const cls = row
      ? classify(verdict, coverage)
      : {
          category: 'unchecked' as const,
          label: 'Henüz denetlenmedi',
          recommendation: status.connected ? '“Denetimi başlat” ile Google’a sorulur.' : 'Önce Google bağlantısını kurun.',
        };
    let recommendation = cls.recommendation;
    // Performans firsati: gosteriliyor ama tiklanmiyor.
    if (cls.category === 'indexed' && m && m.impressions >= 100 && m.ctr < 0.01) {
      recommendation = `Çok gösterim alıyor ama az tıklanıyor (%${(m.ctr * 100).toFixed(1)}): başlık ve açıklamayı daha çekici yazın.`;
    } else if (cls.category === 'indexed' && m && m.position > 10 && m.impressions >= 30) {
      recommendation = `Ortalama ${m.position.toFixed(1)}. sırada (2. sayfa+): içeriği güçlendirip iç link vererek ilk sayfaya taşıyın.`;
    }
    return {
      url,
      path,
      locale,
      type,
      type_label: TYPE_LABELS[type],
      in_sitemap: inSitemap.has(key),
      category: cls.category as ReportCategory,
      label: cls.label,
      verdict,
      coverage_state: coverage,
      recommendation,
      last_crawl: iso(row?.last_crawl ?? null),
      checked_at: iso(row?.checked_at ?? null),
      clicks: m?.clicks ?? 0,
      impressions: m?.impressions ?? 0,
      ctr: m?.ctr ?? 0,
      position: m?.position ?? 0,
    };
  });

  const summary: Record<ReportCategory, number> = { indexed: 0, not_indexed: 0, issue: 0, unknown: 0, unchecked: 0 };
  for (const item of items) if (item.in_sitemap) summary[item.category] += 1;

  const lastChecked = rows.reduce<string | null>((max, r) => {
    const v = iso(r.checked_at);
    return v && (!max || v > max) ? v : max;
  }, null);

  return {
    site: config.site,
    origin,
    connected: status.connected,
    sitemap_size: sitemap.length,
    sitemap_error: sitemapError,
    metrics_error: metricsError,
    last_checked: lastChecked,
    summary,
    type_labels: TYPE_LABELS,
    items,
    job: getRefreshJob(),
  };
}

// ---------------- Arka plan denetimi ----------------

type RefreshJob = {
  running: boolean;
  trigger: 'manual' | 'schedule' | null;
  total: number;
  checked: number;
  failed: number;
  started_at: string | null;
  finished_at: string | null;
  last_error: string | null;
};

const job: RefreshJob = {
  running: false,
  trigger: null,
  total: 0,
  checked: 0,
  failed: 0,
  started_at: null,
  finished_at: null,
  last_error: null,
};

export function getRefreshJob(): RefreshJob {
  return { ...job };
}

const DAY = 86400000;

/**
 * Siradaki adresleri sec: hic denetlenmemisler once, sonra en eski denetim.
 * `staleDays` gecmemis adresler atlanir (force haric).
 */
async function pickUrls(opts: { limit: number; staleDays: number; force: boolean; urls?: string[] }) {
  const config = await getGoogleConfig();
  const candidates = opts.urls?.length ? opts.urls : await cachedSitemap(config.origin, true);
  const [rows] = await pool.query<CacheRow[]>('SELECT url, checked_at FROM gsc_url_index');
  const checked = new Map(rows.map((r) => [norm(r.url), iso(r.checked_at)]));
  const cutoff = Date.now() - opts.staleDays * DAY;
  return candidates
    .map((url) => ({ url, at: checked.get(norm(url)) ?? null }))
    .filter((c) => opts.force || !c.at || new Date(c.at).getTime() < cutoff)
    .sort((a, b) => (a.at ? new Date(a.at).getTime() : 0) - (b.at ? new Date(b.at).getTime() : 0))
    .slice(0, opts.limit)
    .map((c) => c.url);
}

export async function startRefresh(
  app: FastifyInstance,
  opts: { limit: number; staleDays: number; force: boolean; urls?: string[]; trigger: 'manual' | 'schedule' },
) {
  if (job.running) return { started: false, reason: 'already_running', job: getRefreshJob() };
  const status = await getGscStatus();
  if (!status.connected) throw new Error('google_not_connected');
  await ensureGscSchema();
  const urls = await pickUrls(opts);

  Object.assign(job, {
    running: urls.length > 0,
    trigger: opts.trigger,
    total: urls.length,
    checked: 0,
    failed: 0,
    started_at: new Date().toISOString(),
    finished_at: urls.length ? null : new Date().toISOString(),
    last_error: null,
  });
  if (!urls.length) return { started: false, reason: 'nothing_to_check', job: getRefreshJob() };

  void (async () => {
    const log = app.log.child({ event: 'gsc_index_refresh', trigger: opts.trigger });
    log.info({ event: 'gsc_index_refresh_started', total: urls.length }, 'gsc_index_refresh_started');
    for (const url of urls) {
      try {
        await inspectUrl(url, status.site);
        job.checked += 1;
      } catch (err) {
        job.failed += 1;
        job.last_error = err instanceof Error ? err.message : String(err);
        // Kota doldu / yetki gitti: kalanlari bosuna deneme.
        if (/quota|rate|permission|unauthori|invalid_grant|oauth/i.test(job.last_error)) {
          log.warn({ err, event: 'gsc_index_refresh_aborted', url }, 'gsc_index_refresh_aborted');
          break;
        }
      }
      // URL Denetimi: dakikada 600 sinirinin cok altinda kal.
      await new Promise((r) => setTimeout(r, 250));
    }
    job.running = false;
    job.finished_at = new Date().toISOString();
    log.info(
      { event: 'gsc_index_refresh_finished', checked: job.checked, failed: job.failed },
      'gsc_index_refresh_finished',
    );
  })();

  return { started: true, reason: null, job: getRefreshJob() };
}

/**
 * Gece denetimi: her gun ~03:00 (Istanbul) 7 gunden eski / hic denetlenmemis
 * en fazla 300 adres. Google bagli degilse sessizce atlar.
 */
export function startGscRefreshWorker(app: FastifyInstance) {
  let lastRunDay = '';
  const tick = async () => {
    const now = new Date();
    const local = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
    const day = local.toISOString().slice(0, 10);
    if (local.getHours() !== 3 || lastRunDay === day || job.running) return;
    lastRunDay = day;
    try {
      const status = await getGscStatus();
      if (!status.connected) return;
      await startRefresh(app, { limit: 300, staleDays: 7, force: false, trigger: 'schedule' });
    } catch (err) {
      app.log.warn({ err, event: 'gsc_index_schedule_failed' }, 'gsc_index_schedule_failed');
    }
  };
  const timer = setInterval(() => void tick(), 10 * 60_000);
  timer.unref();
  app.addHook('onClose', async () => clearInterval(timer));
}
