// =============================================================
// Search Console — Google API cagrilari (arama analizi, sitemap,
// URL Denetimi). hepsihal searchConsole modulunden uyarlandi.
// =============================================================
import { pool } from '@/db/client';

import { getGoogleAccessToken, getGoogleConfig } from './google';
import { ensureGscSchema, toMysqlDateTime } from './service';

const GSC_BASE = 'https://searchconsole.googleapis.com';
const WMX_BASE = 'https://www.googleapis.com/webmasters/v3';

export type GscRange = 'LAST_7_DAYS' | 'LAST_28_DAYS' | 'LAST_3_MONTHS';
export type GscSearchType = 'web' | 'image' | 'video' | 'news';
export type GscTotals = { clicks: number; impressions: number; ctr: number; position: number };
export type GscRow = GscTotals & { key: string };
type RawRow = Record<string, unknown>;

function num(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function fmt(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function getGscDateRange(range: GscRange) {
  const days = range === 'LAST_7_DAYS' ? 7 : range === 'LAST_28_DAYS' ? 28 : 90;
  const end = new Date(Date.now() - 2 * 86400000); // GSC verisi ~2 gun gecikir
  const start = new Date(end.getTime() - (days - 1) * 86400000); // iki uc da dahil
  return { startDate: fmt(start), endDate: fmt(end), days };
}

function previousRange(range: GscRange) {
  const { startDate, days } = getGscDateRange(range);
  const end = new Date(new Date(startDate).getTime() - 86400000);
  const start = new Date(end.getTime() - (days - 1) * 86400000);
  return { startDate: fmt(start), endDate: fmt(end) };
}

async function authHeaders() {
  return { Authorization: `Bearer ${await getGoogleAccessToken()}`, 'Content-Type': 'application/json' };
}

async function googleError(response: Response, fallback: string): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  return new Error(body?.error?.message || fallback);
}

export async function resolveSite(siteUrl?: string): Promise<string> {
  if (siteUrl?.trim()) return siteUrl.trim();
  return (await getGoogleConfig()).site;
}

async function queryGsc(site: string, body: Record<string, unknown>): Promise<RawRow[]> {
  const response = await fetch(`${WMX_BASE}/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await googleError(response, 'gsc_query_failed');
  const data = (await response.json().catch(() => null)) as { rows?: RawRow[] } | null;
  return data?.rows ?? [];
}

function rowKey(row: RawRow) {
  return String((row.keys as string[] | undefined)?.[0] ?? '');
}

function toRow(row: RawRow): GscRow {
  return { key: rowKey(row), clicks: num(row.clicks), impressions: num(row.impressions), ctr: num(row.ctr), position: num(row.position) };
}

function toTotals(row: RawRow | undefined): GscTotals {
  return { clicks: num(row?.clicks), impressions: num(row?.impressions), ctr: num(row?.ctr), position: num(row?.position) };
}

function withType(base: Record<string, unknown>, type: GscSearchType) {
  return type === 'web' ? base : { ...base, type };
}

function pct(current: number, previous: number) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export async function listSites() {
  const response = await fetch(`${WMX_BASE}/sites`, { headers: await authHeaders() });
  if (!response.ok) throw await googleError(response, 'gsc_sites_failed');
  const data = (await response.json().catch(() => null)) as { siteEntry?: RawRow[] } | null;
  return {
    items: (data?.siteEntry ?? []).map((s) => ({ site_url: String(s.siteUrl ?? ''), permission: String(s.permissionLevel ?? '') })),
  };
}

export async function getAnalytics(range: GscRange, type: GscSearchType, siteUrl?: string) {
  const site = await resolveSite(siteUrl);
  const current = getGscDateRange(range);
  const base = withType({ startDate: current.startDate, endDate: current.endDate }, type);
  const [totalRows, prevRows, seriesRows, deviceRows, countryRows, queryRows, pageRows] = await Promise.all([
    queryGsc(site, base),
    queryGsc(site, withType(previousRange(range), type)),
    queryGsc(site, { ...base, dimensions: ['date'], rowLimit: current.days + 3 }),
    queryGsc(site, { ...base, dimensions: ['device'], rowLimit: 10 }),
    queryGsc(site, { ...base, dimensions: ['country'], rowLimit: 25 }),
    queryGsc(site, { ...base, dimensions: ['query'], rowLimit: 100 }),
    queryGsc(site, { ...base, dimensions: ['page'], rowLimit: 100 }),
  ]);
  const totals = toTotals(totalRows[0]);
  const previous = toTotals(prevRows[0]);
  return {
    site,
    range,
    type,
    totals,
    previous,
    delta: {
      clicks: pct(totals.clicks, previous.clicks),
      impressions: pct(totals.impressions, previous.impressions),
      ctr: pct(totals.ctr, previous.ctr),
      // Ortalama konumda kucuk sayi iyidir; artis = iyilesme.
      position: pct(previous.position, totals.position),
    },
    series: seriesRows.map((r) => ({ ...toRow(r), date: rowKey(r) })),
    devices: deviceRows.map((r) => ({ ...toRow(r), label: rowKey(r) })),
    countries: countryRows.map((r) => ({ ...toRow(r), label: rowKey(r) })),
    queries: queryRows.map(toRow),
    pages: pageRows.map(toRow),
  };
}

export async function getPageQueries(range: GscRange, type: GscSearchType, page: string, siteUrl?: string) {
  const site = await resolveSite(siteUrl);
  const { startDate, endDate } = getGscDateRange(range);
  const rows = await queryGsc(site, withType({
    startDate,
    endDate,
    dimensions: ['query'],
    rowLimit: 50,
    dimensionFilterGroups: [{ filters: [{ dimension: 'page', operator: 'equals', expression: page }] }],
  }, type));
  return { site, page, items: rows.map(toRow) };
}

// Sayfa bazli 28 gunluk performans; indeks raporu her acilista Google'a gitmesin diye 1 saat onbellek.
let pageMetricsCache: { site: string; expiresAt: number; rows: Map<string, GscTotals> } | null = null;

export async function getPageMetrics(siteUrl?: string): Promise<Map<string, GscTotals>> {
  const site = await resolveSite(siteUrl);
  if (pageMetricsCache && pageMetricsCache.site === site && pageMetricsCache.expiresAt > Date.now()) {
    return pageMetricsCache.rows;
  }
  const { startDate, endDate } = getGscDateRange('LAST_28_DAYS');
  const rows = await queryGsc(site, { startDate, endDate, dimensions: ['page'], rowLimit: 25000 });
  const map = new Map(rows.map((r) => [rowKey(r).replace(/\/+$/, ''), toTotals(r)]));
  pageMetricsCache = { site, expiresAt: Date.now() + 60 * 60_000, rows: map };
  return map;
}

export async function listSitemaps(siteUrl?: string) {
  const site = await resolveSite(siteUrl);
  const response = await fetch(`${WMX_BASE}/sites/${encodeURIComponent(site)}/sitemaps`, { headers: await authHeaders() });
  if (!response.ok) throw await googleError(response, 'gsc_sitemaps_failed');
  const data = (await response.json().catch(() => null)) as { sitemap?: RawRow[] } | null;
  return {
    site,
    items: (data?.sitemap ?? []).map((s) => {
      const contents = (s.contents as Array<{ submitted?: string; indexed?: string }> | undefined) ?? [];
      return {
        path: String(s.path ?? ''),
        last_submitted: String(s.lastSubmitted ?? ''),
        last_downloaded: String(s.lastDownloaded ?? ''),
        is_pending: Boolean(s.isPending),
        warnings: num(s.warnings),
        errors: num(s.errors),
        submitted: contents.reduce((sum, c) => sum + num(c.submitted), 0),
      };
    }),
  };
}

export async function submitSitemap(feedpath: string, siteUrl?: string) {
  const site = await resolveSite(siteUrl);
  const response = await fetch(`${WMX_BASE}/sites/${encodeURIComponent(site)}/sitemaps/${encodeURIComponent(feedpath)}`, {
    method: 'PUT',
    headers: await authHeaders(),
  });
  if (!response.ok) throw await googleError(response, 'gsc_sitemap_submit_failed');
  return { ok: true as const, site, feedpath };
}

export async function deleteSitemap(feedpath: string, siteUrl?: string) {
  const site = await resolveSite(siteUrl);
  const response = await fetch(`${WMX_BASE}/sites/${encodeURIComponent(site)}/sitemaps/${encodeURIComponent(feedpath)}`, {
    method: 'DELETE',
    headers: await authHeaders(),
  });
  if (!response.ok) throw await googleError(response, 'gsc_sitemap_delete_failed');
  return { ok: true as const, site, feedpath };
}

export type GscInspection = {
  verdict: string;
  coverage: string;
  indexing: string;
  last_crawl: string;
  robots: string;
  google_canonical: string;
  user_canonical: string;
  rich_results_verdict: string;
  rich_result_types: string[];
};

/** Canli URL Denetimi; sonucu gsc_url_index onbellegine de yazar. */
export async function inspectUrl(url: string, siteUrl?: string): Promise<GscInspection> {
  const site = await resolveSite(siteUrl);
  const response = await fetch(`${GSC_BASE}/v1/urlInspection/index:inspect`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({ inspectionUrl: url, siteUrl: site }),
  });
  if (!response.ok) throw await googleError(response, 'gsc_inspect_failed');
  const data = (await response.json().catch(() => null)) as {
    inspectionResult?: {
      indexStatusResult?: RawRow;
      richResultsResult?: { verdict?: unknown; detectedItems?: Array<{ richResultType?: unknown }> };
    };
  } | null;
  const r = data?.inspectionResult?.indexStatusResult ?? {};
  const rich = data?.inspectionResult?.richResultsResult;
  const result: GscInspection = {
    verdict: String(r.verdict ?? ''),
    coverage: String(r.coverageState ?? ''),
    indexing: String(r.indexingState ?? ''),
    last_crawl: String(r.lastCrawlTime ?? ''),
    robots: String(r.robotsTxtState ?? ''),
    google_canonical: String(r.googleCanonical ?? ''),
    user_canonical: String(r.userCanonical ?? ''),
    rich_results_verdict: String(rich?.verdict ?? ''),
    rich_result_types: [...new Set((rich?.detectedItems ?? []).map((i) => String(i.richResultType ?? '').trim()).filter(Boolean))],
  };
  await ensureGscSchema();
  await pool.execute(
    `INSERT INTO gsc_url_index (url, verdict, coverage_state, last_crawl, checked_at)
     VALUES (?, ?, ?, ?, NOW(3))
     ON DUPLICATE KEY UPDATE verdict = VALUES(verdict), coverage_state = VALUES(coverage_state),
       last_crawl = VALUES(last_crawl), checked_at = VALUES(checked_at)`,
    [url, result.verdict, result.coverage, toMysqlDateTime(result.last_crawl)],
  );
  return result;
}
