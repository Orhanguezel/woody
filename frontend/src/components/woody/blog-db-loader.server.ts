import 'server-only';

import { getPublicApiBaseUrl } from '@/lib/site-config';
import type { WoodyFallbackBlogPost } from './blog-loader.server';

type ApiBlogPost = {
  id?: string;
  title?: string;
  slug?: string;
  excerpt?: string | null;
  content?: string | null;
  image_url?: string | null;
  author?: string | null;
  category?: string | null;
  published_at?: string | Date | null;
  created_at?: string | Date | null;
  updated_at?: string | Date | null;
  meta_title?: string | null;
  meta_description?: string | null;
};

export type WoodyDbBlogPost = WoodyFallbackBlogPost & {
  published_at?: string;
  meta_title?: string;
  meta_description?: string;
  // Per-locale slug alternatifleri (hreflang/canonical dogru per-locale slug icin)
  alternates?: Array<{ locale: string; slug: string }>;
};

function apiBase() {
  return getPublicApiBaseUrl().replace(/\/+$/, '');
}

function asIsoString(value: unknown): string {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString();
  const str = String(value).trim();
  if (!str) return '';
  const date = new Date(str);
  return Number.isNaN(date.getTime()) ? str : date.toISOString();
}

function normalizeBlogPost(row: unknown): WoodyDbBlogPost | null {
  const post = row as ApiBlogPost;
  const id = String(post.id || '').trim();
  const title = String(post.title || '').trim();
  const slug = String(post.slug || '').trim();
  if (!id || !title || !slug) return null;

  const publishedAt = asIsoString(post.published_at) || asIsoString(post.created_at);

  return {
    id,
    title,
    slug,
    summary: String(post.excerpt || '').trim(),
    featured_image: post.image_url || undefined,
    featured_image_alt: title,
    created_at: publishedAt,
    updated_at: asIsoString(post.updated_at) || undefined,
    content_html: post.content || undefined,
    author: post.author || undefined,
    category: post.category || undefined,
    published_at: publishedAt || undefined,
    meta_title: post.meta_title || undefined,
    meta_description: post.meta_description || undefined,
    alternates: Array.isArray((post as { alternates?: unknown }).alternates)
      ? ((post as { alternates: Array<{ locale?: unknown; slug?: unknown }> }).alternates
          .map((a) => ({ locale: String(a?.locale || '').trim(), slug: String(a?.slug || '').trim() }))
          .filter((a) => a.locale && a.slug))
      : undefined,
  };
}

export async function loadDbBlogPosts(
  locale: string,
  category?: string,
  limit = 12,
): Promise<WoodyDbBlogPost[]> {
  try {
    const params = new URLSearchParams({ locale, limit: String(limit) });
    if (category) params.set('category', category);
    const res = await fetch(`${apiBase()}/blog?${params.toString()}`, {
      next: { revalidate: 60, tags: ['blog_posts'] },
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as { data?: unknown };
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    return rows.map(normalizeBlogPost).filter((item): item is WoodyDbBlogPost => Boolean(item));
  } catch {
    return [];
  }
}

// Public API sozlesmesi (shared-backend blog validation/controller):
// page >= 1, limit <= 50, offset = (page - 1) * limit, yanit { data, total, page, limit }.
export const BLOG_API_MAX_LIMIT = 50;
// Sonsuz donguye karsi sabit tavan: 50 x 40 = dil basina 2000 yazi.
export const BLOG_API_MAX_PAGES = 40;

export type BlogApiPage = { rows: unknown[]; total: number | null; limit: number | null };
export type BlogApiPageFetcher = (page: number, limit: number) => Promise<BlogApiPage>;

export type PagedBlogPosts = {
  posts: WoodyDbBlogPost[];
  total: number | null;
  pagesFetched: number;
  complete: boolean;
  issues: string[];
};

function toCount(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/** Saf sayfalama dongusu; fetch hatalari firlatilir ve issues'a yazilir, sessizce yutulmaz. */
export async function collectPagedBlogPosts(
  fetchPage: BlogApiPageFetcher,
  { limit = BLOG_API_MAX_LIMIT, maxPages = BLOG_API_MAX_PAGES } = {},
): Promise<PagedBlogPosts> {
  const issues: string[] = [];
  const byId = new Map<string, WoodyDbBlogPost>();
  let total: number | null = null;
  let rawCount = 0;
  let invalid = 0;
  let duplicates = 0;
  let pagesFetched = 0;
  let exhausted = false;

  for (let page = 1; page <= maxPages; page += 1) {
    let result: BlogApiPage;
    try {
      result = await fetchPage(page, limit);
    } catch (err) {
      issues.push(`page ${page} failed: ${err instanceof Error ? err.message : String(err)}`);
      break;
    }
    pagesFetched = page;
    if (result.total !== null) {
      if (total !== null && total !== result.total) {
        issues.push(`total changed during paging (${total} -> ${result.total})`);
      }
      total = result.total;
    }
    rawCount += result.rows.length;
    for (const row of result.rows) {
      const post = normalizeBlogPost(row);
      if (!post) {
        invalid += 1;
        continue;
      }
      if (byId.has(post.id)) duplicates += 1;
      else byId.set(post.id, post);
    }
    const pageLimit = result.limit && result.limit > 0 ? result.limit : limit;
    if (result.rows.length < pageLimit || (total !== null && rawCount >= total)) {
      exhausted = true;
      break;
    }
  }

  if (!exhausted && issues.length === 0) {
    issues.push(`page cap reached (${maxPages} pages x ${limit}); remaining posts not loaded`);
  }
  if (total === null && exhausted) {
    issues.push('API response has no total; completeness unverified');
  }
  if (total !== null && rawCount !== total) {
    issues.push(`API total=${total} but received ${rawCount} rows`);
  }
  if (invalid > 0) issues.push(`${invalid} rows missing id/title/slug were skipped`);
  if (duplicates > 0) issues.push(`${duplicates} duplicate rows across pages (offset shift?)`);

  return { posts: Array.from(byId.values()), total, pagesFetched, complete: issues.length === 0, issues };
}

/** Bir dildeki tum yayinlanmis yazilar (sitemap icin); eksiklik `issues` ile raporlanir. */
export async function loadAllDbBlogPosts(locale: string): Promise<PagedBlogPosts> {
  return collectPagedBlogPosts(async (page, limit) => {
    const params = new URLSearchParams({ locale, page: String(page), limit: String(limit) });
    const res = await fetch(`${apiBase()}/blog?${params.toString()}`, {
      next: { revalidate: 60, tags: ['blog_posts'] },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as { data?: unknown; total?: unknown; limit?: unknown };
    if (!Array.isArray(payload?.data)) throw new Error('response has no data array');
    return { rows: payload.data, total: toCount(payload.total), limit: toCount(payload.limit) };
  });
}

export async function loadDbBlogPost(slug: string, locale: string): Promise<WoodyDbBlogPost | null> {
  try {
    const res = await fetch(
      `${apiBase()}/blog/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
      { next: { revalidate: 60, tags: ['blog_posts', `blog_post_${slug}`] } },
    );
    if (!res.ok) return null;
    return normalizeBlogPost(await res.json());
  } catch {
    return null;
  }
}
