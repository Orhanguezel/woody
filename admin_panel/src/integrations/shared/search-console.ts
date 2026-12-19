export const SEARCH_CONSOLE_ADMIN_BASE = "/admin/search-console";

export type GscIndexCategory = "indexed" | "not_indexed" | "issue" | "unknown";
export type GscEntityIndexCategory = GscIndexCategory | "unchecked";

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

export type GscStatusResp = { connected: boolean; site: string };
export type GscEntityIndexArgs = { type: "blog" | "product"; locale: string };
export type GscEntityInspectArgs = GscEntityIndexArgs & { slug: string };
export type GscEntityIndexResp = GscEntityIndexArgs & {
  items: Record<string, GscIndexItem>;
  summary: Record<GscEntityIndexCategory, number>;
};

export const GSC_CATEGORY_META: Record<GscEntityIndexCategory, { label: string; tone: string }> = {
  indexed: { label: "İndeksli", tone: "bg-gm-success/10 text-gm-success border-gm-success/20" },
  not_indexed: { label: "İndeks dışı", tone: "bg-gm-gold/10 text-gm-gold border-gm-gold/20" },
  issue: { label: "Sorun", tone: "bg-gm-error/10 text-gm-error border-gm-error/20" },
  unknown: { label: "Bilinmiyor", tone: "bg-gm-muted/10 text-gm-muted border-gm-border-soft" },
  unchecked: { label: "Denetlenmedi", tone: "bg-gm-muted/5 text-gm-muted/60 border-gm-border-soft" },
};

export const GSC_VERDICT_LABELS: Record<string, string> = {
  PASS: "İndeksli",
  PARTIAL: "Kısmi",
  FAIL: "Sorunlu",
  NEUTRAL: "Nötr",
  VERDICT_UNSPECIFIED: "Bilinmiyor",
};

// ---------------- Search Console sayfasi ----------------

export const GSC_RANGES = ["LAST_7_DAYS", "LAST_28_DAYS", "LAST_3_MONTHS"] as const;
export type GscRange = (typeof GSC_RANGES)[number];
export const GSC_SEARCH_TYPES = ["web", "image", "video", "news"] as const;
export type GscSearchType = (typeof GSC_SEARCH_TYPES)[number];

export const GSC_RANGE_LABELS: Record<GscRange, string> = {
  LAST_7_DAYS: "Son 7 gün",
  LAST_28_DAYS: "Son 28 gün",
  LAST_3_MONTHS: "Son 3 ay",
};
export const GSC_SEARCH_TYPE_LABELS: Record<GscSearchType, string> = {
  web: "Web",
  image: "Görsel",
  video: "Video",
  news: "Haber",
};

export type GscStatusDetail = GscStatusResp & {
  auth_mode: "service_account" | "oauth" | null;
  service_account_email: string | null;
  has_client: boolean;
  connected_at: string | null;
  error: string | null;
};
export type GscTotals = { clicks: number; impressions: number; ctr: number; position: number };
export type GscRow = GscTotals & { key: string };
export type GscDateRow = GscRow & { date: string };
export type GscBreakdownRow = GscRow & { label: string };
export type GscQueryArgs = { range?: GscRange; type?: GscSearchType; site_url?: string };
export type GscSitesResp = { items: Array<{ site_url: string; permission: string }> };
export type GscAnalyticsResp = {
  site: string;
  range: GscRange;
  type: GscSearchType;
  totals: GscTotals;
  previous: GscTotals;
  delta: GscTotals;
  series: GscDateRow[];
  devices: GscBreakdownRow[];
  countries: GscBreakdownRow[];
  queries: GscRow[];
  pages: GscRow[];
};
export type GscPageQueriesResp = { site: string; page: string; items: GscRow[] };
export type GscSitemap = {
  path: string;
  last_submitted: string;
  last_downloaded: string;
  is_pending: boolean;
  warnings: number;
  errors: number;
  submitted: number;
};
export type GscSitemapsResp = { site: string; items: GscSitemap[] };
export type GscSitemapArgs = { feedpath: string; site_url?: string };
export type GscInspectResp = {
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

export type GscPageType = "home" | "blog" | "blog_category" | "product" | "store" | "local" | "legal" | "page";
export type GscReportItem = {
  url: string;
  path: string;
  locale: string;
  type: GscPageType;
  type_label: string;
  in_sitemap: boolean;
  category: GscEntityIndexCategory;
  label: string;
  verdict: string;
  coverage_state: string;
  recommendation: string;
  last_crawl: string | null;
  checked_at: string | null;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};
export type GscRefreshJob = {
  running: boolean;
  trigger: "manual" | "schedule" | null;
  total: number;
  checked: number;
  failed: number;
  started_at: string | null;
  finished_at: string | null;
  last_error: string | null;
};
export type GscIndexReportResp = {
  site: string;
  origin: string;
  connected: boolean;
  sitemap_size: number;
  sitemap_error: string | null;
  metrics_error: string | null;
  last_checked: string | null;
  summary: Record<GscEntityIndexCategory, number>;
  type_labels: Record<GscPageType, string>;
  items: GscReportItem[];
  job: GscRefreshJob;
};
export type GscRefreshArgs = { limit?: number; stale_days?: number; force?: boolean; urls?: string[] };
export type GscRefreshResp = { started: boolean; reason: string | null; job: GscRefreshJob };
export type GscClientResp = {
  service_account_email: string;
  client_id: string;
  client_secret_preview: string;
  site: string;
  callback_uri: string;
};
export type GscClientArgs = { client_id?: string; client_secret?: string; site?: string; service_account_json?: string };

export function formatGscCtr(ctr: number): string {
  return `%${(ctr * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`;
}
export function formatGscPosition(pos: number): string {
  return pos ? pos.toLocaleString("tr-TR", { maximumFractionDigits: 1 }) : "—";
}
export function formatGscNumber(v: number): string {
  return v.toLocaleString("tr-TR");
}

/** Google'in Ingilizce hata mesajlarini panelde anlasilir yap. */
export function gscErrorText(message: string | null | undefined): string {
  const m = String(message || "");
  if (!m) return "";
  if (/client_missing/.test(m)) return "Google OAuth istemcisi (Client ID / Secret) girilmemiş.";
  if (/not_connected|oauth_missing/.test(m)) return "Google hesabı bağlı değil.";
  if (/deleted_client|client was deleted/i.test(m)) return "Kayıtlı Google OAuth istemcisi silinmiş; yeni istemci girip yeniden bağlanın.";
  if (/invalid_grant|expired or revoked/i.test(m)) return "Google yetkisi süresi dolmuş veya geri alınmış; yeniden bağlanın.";
  if (/state_mismatch/.test(m)) return "Bağlantı oturumu zaman aşımına uğradı; “Google’a bağlan”a yeniden tıklayın.";
  if (/redirect_uri_mismatch/i.test(m)) return "Geri dönüş adresi Google Cloud’da kayıtlı değil.";
  if (/site_permission_missing/.test(m)) return "Hesap Search Console mülküne eklenmemiş: GSC → Ayarlar → Kullanıcılar ve izinler → Kullanıcı ekle (Tam).";
  if (/service_account_invalid/.test(m)) return "Servis hesabı JSON’u geçersiz (client_email ve private_key olmalı).";
  if (/permission|sufficient/i.test(m)) return "Bu Google hesabının Search Console mülküne yetkisi yok.";
  if (/quota/i.test(m)) return "Google günlük denetim kotası doldu; yarın otomatik devam eder.";
  return m;
}
