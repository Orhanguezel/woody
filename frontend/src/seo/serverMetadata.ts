// =============================================================
// FILE: src/seo/serverMetadata.ts
// – Server Metadata Builder (DB-driven locales/default)
//   - Active locales: site_settings.app_locales (DB)
//   - Default locale: getDefaultLocale() (DB)
//   - Canonical + hreflang SSR tek kaynak (alternates)
//   - GLOBAL defaults (locale='*') first-class
//   - NO hardcoded locale unions
// =============================================================
import 'server-only';
import { collapseRepeatedTitleSuffix } from '@/lib/seo-integrity';

import type { Metadata } from 'next';
import { headers } from 'next/headers';
import {
  getWoodySeoPageDefinition,
  normalizeWoodyPageSeoConfig,
} from '@shared/shared-types/woody-seo-catalog';

import { fetchSetting, fetchActiveLocales, getDefaultLocale, type JsonLike } from '@/i18n/server';

import {
  FALLBACK_LOCALE,
  absUrlJoin,
  asBool,
  asObj,
  asStr,
  asStrArr,
  localizedPath,
  normLocaleShort,
  normPath,
  normalizeLocalhostOrigin,
  stripTrailingSlash,
  uniq,
} from '@/integrations/shared';
import { getLocaleDescriptionFallback, getPublicAppName, isUnsafePublicOrigin, getPublicSiteOrigin } from '@/lib/site-config';

const WOODY_CANONICAL_LOCALES = ['tr', 'en', 'de', 'ar', 'fr', 'ru', 'es', 'it', 'nl', 'pt-br'] as const;

/**
 * ✅ Server runtime base URL (proxy-safe).
 * Öncelik:
 *  1) NEXT_PUBLIC_SITE_URL (varsa sabit)
 *  2) x-forwarded-proto + x-forwarded-host
 *  3) host + https (fallback)
 */
async function getRuntimeBaseUrl(): Promise<string> {
  // 1) env (deterministic)
  const env = stripTrailingSlash(String(process.env.NEXT_PUBLIC_SITE_URL || '').trim());
  if (env && !isUnsafePublicOrigin(env)) return normalizeLocalhostOrigin(env);

  // 2) DB (site_settings.public_base_url, locale='*')
  const publicBase = await fetchSetting('public_base_url', '*', { revalidate: 600 });
  const fromDb = stripTrailingSlash(String(publicBase?.value || '').trim());
  if (fromDb && /^https?:\/\//i.test(fromDb) && !isUnsafePublicOrigin(fromDb)) return normalizeLocalhostOrigin(fromDb);

  // 3) site-defaults.json originFallback — production'da localhost'a dusmeden once sabit kaynak
  const fromDefaults = stripTrailingSlash(getPublicSiteOrigin());
  if (fromDefaults && !isUnsafePublicOrigin(fromDefaults)) return fromDefaults;

  const h = await headers();

  const xfProto = String(h.get('x-forwarded-proto') || '')
    .split(',')[0]
    ?.trim();
  const xfHost = String(h.get('x-forwarded-host') || '')
    .split(',')[0]
    ?.trim();

  const host = xfHost || String(h.get('host') || '').trim();
  const proto = (xfProto || 'https').trim();

  if (host) return normalizeLocalhostOrigin(stripTrailingSlash(`${proto}://${host}`));

  return 'http://localhost:3000';
}

/**
 * OpenGraph locale formatına çevir:
 * - "pt-br" -> "pt_BR"
 * - "de"    -> "tr_TR" (region yoksa LANG_LANG)
 */
function toOgLocale(l: string): string {
  const raw = String(l || '').trim();
  if (!raw) return `${FALLBACK_LOCALE}_${FALLBACK_LOCALE.toUpperCase()}`;

  const normalized = raw.replace('_', '-').toLowerCase();
  const [langRaw, regionRaw] = normalized.split('-');

  const lang = (langRaw || FALLBACK_LOCALE).toLowerCase().slice(0, 2);
  const region = (regionRaw || '').toUpperCase();

  return `${lang}_${region || lang.toUpperCase()}`;
}

/** Path normalizasyonu: başında / olsun; kök dışı ise sonda / olmasın */
// normPath imported from helpers

// localizedPath + absUrlJoin imported from helpers (App Router: always "/{locale}/...")

/* -------------------- SEO fetch (GLOBAL '*' aware, deterministic) -------------------- */

async function resolveActiveLocales(provided?: string[]) {
  const list = provided && provided.length ? provided : await fetchActiveLocales();
  const normalized = uniq(list.map((l) => normLocaleShort(l, FALLBACK_LOCALE))).filter(Boolean);
  // An explicit page-level restriction is not an incomplete site locale list.
  // In particular, TR-only guides must not advertise nonexistent translations.
  if (provided?.length && normalized.length) return normalized;
  if (normalized.length < WOODY_CANONICAL_LOCALES.length) {
    return [...WOODY_CANONICAL_LOCALES];
  }
  if (!normalized.length) normalized.push(FALLBACK_LOCALE);
  return normalized;
}

/**
 * NEW STANDARD: seo/site_seo için fallback kuralı
 * Öncelik:
 *  1) requested locale
 *  2) global '*'   (kritik: başka locale'a düşmeden önce!)
 *  3) default locale
 *  4) (opsiyonel) diğer active locale'ler
 */
function buildSeoLocaleTryOrder(args: {
  requestedLocale: string;
  defaultLocale: string;
  activeLocales: string[];
}): string[] {
  const req = normLocaleShort(args.requestedLocale, FALLBACK_LOCALE);
  const def = normLocaleShort(args.defaultLocale, FALLBACK_LOCALE);

  const act = uniq((args.activeLocales || []).map((l) => normLocaleShort(l, def))).filter(Boolean);

  // requested -> '*' -> default -> others -> fallback
  return uniq([req, '*', def, ...act, FALLBACK_LOCALE].filter(Boolean));
}

async function fetchSeoRowWithFallback(locale: string, providedActiveLocales?: string[]) {
  const loc = normLocaleShort(locale, FALLBACK_LOCALE);

  // key priority: seo -> site_seo
  const tryKeys = ['seo', 'site_seo'] as const;

  const defaultLocale = await getDefaultLocale();
  const activeLocales = await resolveActiveLocales(providedActiveLocales);

  const tryLocales = buildSeoLocaleTryOrder({
    requestedLocale: loc,
    defaultLocale,
    activeLocales,
  });

  // ✅ Key önce (seo > site_seo), locale sonra
  for (const k of tryKeys) {
    for (const l of tryLocales) {
      const row = await fetchSetting(k, l, { revalidate: 600 });
      if (row?.value != null) return row;
    }
  }

  return null;
}

export async function fetchSeoObject(
  locale: string,
  providedActiveLocales?: string[],
): Promise<Record<string, any>> {
  const row = await fetchSeoRowWithFallback(locale, providedActiveLocales);
  const v = row?.value as JsonLike;
  const obj = asObj(v);
  return obj ?? {};
}

export async function fetchSeoPageObject(
  locale: string,
  pageKey: string,
): Promise<Record<string, any>> {
  const key = String(pageKey || '').trim();
  if (!key) return {};

  const defaultLocale = await getDefaultLocale();
  const activeLocales = await resolveActiveLocales();
  const tryLocales = buildSeoLocaleTryOrder({
    requestedLocale: locale,
    defaultLocale,
    activeLocales,
  });

  // Yalnız istenen dile ait satır kullanılır. Backend başka dile düşerse (eskiden
  // pt-br → tr) veya dil satırı yoksa {} döner; buildPageMetadata o zaman sayfanın
  // kendi dilindeki içerik yedeğini kullanır. Türkçe meta başka dilde basılmaz.
  const wanted = String(locale || '').trim().toLowerCase();
  for (const l of tryLocales) {
    if (String(l).trim().toLowerCase() !== wanted) continue;
    const row = await fetchSetting('seo_pages', l, { revalidate: 600 });
    const rowLocale = String((row as { locale?: unknown } | null)?.locale ?? '').trim().toLowerCase();
    if (rowLocale && rowLocale !== wanted) continue;
    const pages = asObj(row?.value);
    const page = asObj(pages?.[key]);
    if (page) return page;
  }

  return {};
}

export function mergeSeoPageIntoSeo(
  seo: Record<string, any>,
  pageSeo: Record<string, any>,
): Record<string, any> {
  const title = asStr(pageSeo.title);
  const description = asStr(pageSeo.description);
  const ogImage = asStr(pageSeo.og_image);
  const ogAlt = asStr(pageSeo.og_alt);
  const keywords = asStr(pageSeo.keywords);
  const noIndex = asBool(pageSeo.no_index);

  const openGraph = asObj(seo.open_graph) || {};
  const robots = asObj(seo.robots) || {};

  return {
    ...seo,
    ...(title ? { title_default: title } : {}),
    ...(description ? { description } : {}),
    ...(keywords ? { keywords } : {}),
    open_graph: {
      ...openGraph,
      ...(ogImage ? { images: [ogImage] } : {}),
      ...(ogAlt ? { image_alt: ogAlt } : {}),
    },
    robots: {
      ...robots,
      ...(typeof noIndex === 'boolean' ? { noindex: noIndex } : {}),
    },
  };
}

function normalizeSeoTitle(value: string, siteName: string): string {
  let title = value.trim();
  if (!title) return '';

  // A stale DB row may repeat the brand suffix. Collapse that before template logic.
  title = title
    .replace(/\b(Woody\s+and\s+Friends)\s+and\s+Friends\b/gi, '$1');

  const escapedSite = siteName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const brandSuffix = new RegExp(
    String.raw`\s*\|\s*(?:${escapedSite}|Woody\s+and\s+Friends)\s*$`,
    'i',
  );

  return title.replace(brandSuffix, '').trim();
}

function titleContainsBrand(value: string, siteName: string): boolean {
  const normalized = value.toLowerCase();
  return normalized.includes(siteName.toLowerCase())
    || /\bwoody\s+and\s+friends\b/i.test(value);
}

/* -------------------- DRY one-liner helper (FAZ 27 SEO refactor) -------------------- */

/**
 * Tek satırla full Metadata üretir — `seo_pages.{pageKey}` overlay + global `site_seo` fallback.
 *
 * **Kullanım** (her sayfanın `generateMetadata` içinde):
 * ```ts
 * export async function generateMetadata({ params }): Promise<Metadata> {
 *   const { locale } = await params;
 *   return buildPageMetadata({
 *     locale,
 *     pageKey: 'terms',
 *     pathname: '/terms',
 *     fallback: { title: 'Pricing', description: '...' }, // DB boşsa kullanılır
 *   });
 * }
 * ```
 *
 * Önceki 4 satır (fetchSeoObject + fetchSeoPageObject + merge + build) → 1 satır.
 *
 * **Öncelik sırası:**
 * 1. `seo_pages.{pageKey}` (admin'den DB'de doldurulan)
 * 2. `args.fallback` (sayfanın hardcoded baseline metni)
 * 3. global `site_seo` (genel default)
 * 4. siteName + default boilerplate (en son fallback)
 */
export async function buildPageMetadata(args: {
  locale: string;
  pageKey: string;
  pathname?: string;
  activeLocales?: string[];
  localizedPaths?: Record<string, string>;
  fallback?: { title?: string; description?: string; ogImage?: string };
}): Promise<Metadata> {
  const [seo, pageSeoRaw] = await Promise.all([
    fetchSeoObject(args.locale, args.activeLocales),
    fetchSeoPageObject(args.locale, args.pageKey),
  ]);
  const definition = getWoodySeoPageDefinition(args.pageKey);
  const normalized = definition
    ? normalizeWoodyPageSeoConfig(pageSeoRaw, definition)
    : null;
  const interpolate = (value: string, fallback: string) => {
    if (!definition?.dynamic) return value || fallback;
    return (value || fallback)
      .replace(/\{\{\s*title\s*\}\}|\{\s*title\s*\}/gi, args.fallback?.title || '')
      .replace(
        /\{\{\s*description\s*\}\}|\{\s*description\s*\}/gi,
        args.fallback?.description || '',
      )
      .trim();
  };
  const generatedOgPath = `/og/${encodeURIComponent(args.locale)}/${encodeURIComponent(args.pageKey)}`;
  const selectedOgImage = normalized
    ? normalized.og.mode === 'custom'
      ? normalized.og.custom_image
      : normalized.og.mode === 'content'
        ? args.fallback?.ogImage || generatedOgPath
        : normalized.og.generated_image || generatedOgPath
    : asStr(pageSeoRaw.og_image) || args.fallback?.ogImage || '';

  // DB'de boş olan alanları sayfanın hardcoded fallback'iyle doldur
  const pageSeo: Record<string, any> = {
    ...pageSeoRaw,
    title: normalized
      ? interpolate(normalized.title, args.fallback?.title || '')
      : asStr(pageSeoRaw.title) || args.fallback?.title || '',
    description:
      normalized
        ? interpolate(normalized.description, args.fallback?.description || '')
        : asStr(pageSeoRaw.description) || args.fallback?.description || '',
    keywords: normalized?.keywords || asStr(pageSeoRaw.keywords),
    canonical_path: normalized?.canonical_path || asStr(pageSeoRaw.canonical_path),
    no_index: normalized?.no_index ?? asBool(pageSeoRaw.no_index),
    og_image: selectedOgImage,
    og_alt: normalized
      ? interpolate(normalized.og.alt || normalized.og.title || normalized.title, args.fallback?.title || '')
      : '',
  };

  return buildMetadataFromSeo(mergeSeoPageIntoSeo(seo, pageSeo), {
    locale: args.locale,
    pathname: asStr(pageSeo.canonical_path) || args.pathname,
    activeLocales: args.activeLocales,
    localizedPaths: args.localizedPaths,
  });
}

/* -------------------- Metadata builder -------------------- */

type BuildMetadataArgs = {
  locale: string;
  pathname?: string; // locale-prefixsiz path: "/" veya "/blog"
  activeLocales?: string[];
  // Per-locale path override (locale -> "/blog/<o-dilin-slug'i>"). Cevrili slug'li
  // sayfalar (blog) icin: hreflang/canonical her dilin KENDI slug'ini kullanir.
  // Verildiginde hreflang yalniz bu map'teki diller icin uretilir.
  localizedPaths?: Record<string, string>;
};

export async function buildMetadataFromSeo(
  seo: Record<string, any>,
  args: BuildMetadataArgs,
): Promise<Metadata> {
  const baseUrl = await getRuntimeBaseUrl();

  // Google/Bing Search Console dogrulama meta etiketleri (DB site_settings, locale '*')
  const googleSiteVerification = String(
    (await fetchSetting('google_site_verification', '*', { revalidate: 600 }))?.value || '',
  ).trim();
  const bingSiteVerification = String(
    (await fetchSetting('bing_site_verification', '*', { revalidate: 600 }))?.value || '',
  ).trim();

  const active = await resolveActiveLocales(args.activeLocales);
  const defaultLocale = await getDefaultLocale();
  const locale = normLocaleShort(args.locale, FALLBACK_LOCALE);

  // Defaults (DB-driven)
  const siteName = asStr(seo.site_name) || getPublicAppName();
  const titleDefault = normalizeSeoTitle(asStr(seo.title_default) || siteName, siteName) || siteName;
  const hasBrandInTitle = titleContainsBrand(titleDefault, siteName);
  const titleTemplate = asStr(seo.title_template) || `%s | ${siteName}`;
  const finalTitle = collapseRepeatedTitleSuffix(hasBrandInTitle ? titleDefault : titleTemplate.replace('%s', titleDefault));
  const rawDescription =
    asStr(seo.description) ||
    asStr(seo.description_default) ||
    asStr(seo.site_description) ||
    '';

  const description = rawDescription || getLocaleDescriptionFallback(locale);
  const keywords = asStr(seo.keywords);

  // Open Graph
  const og = asObj(seo.open_graph) || {};
  const ogType = (asStr(og.type) || 'website') as any;
  const ogImageAlt = asStr(og.image_alt);

  // ✅ SINGLE SOURCE: og.images[]
  // Legacy support: og.image varsa images[0] gibi davran
  const legacyOne = asStr(og?.image);
  const ogImages = uniq([...(legacyOne ? [legacyOne] : []), ...asStrArr(og?.images)])
    .map((u) => absUrlJoin(baseUrl, u))
    .filter(Boolean);

  // Twitter
  const tw = asObj(seo.twitter) || {};
  const twitterCard = (asStr(tw.card) || 'summary_large_image') as any;
  const twitterSite = asStr(tw.site);
  const twitterCreator = asStr(tw.creator);

  // Robots
  const rb = asObj(seo.robots) || {};
  const robotsNoindex = asBool(rb.noindex) ?? false;
  const robotsIndex = asBool(rb.index) ?? true;
  const robotsFollow = asBool(rb.follow) ?? true;

  const pathname = normPath(args.pathname);
  // Per-locale path (cevrili slug) override; yoksa generic pathname (locale-swap).
  const lp = args.localizedPaths;
  const pathFor = (l: string) => normPath(lp?.[l] ?? args.pathname);

  // ✅ canonical SSR tek kaynak — mevcut dilin KENDI slug'i
  const canonical = absUrlJoin(baseUrl, localizedPath(locale, pathFor(locale), defaultLocale));

  // ✅ hreflang SSR tek kaynak — her dil kendi slug'iyla; override varsa yalniz
  // ceviri bulunan diller (yoksa olmayan slug'a hreflang uretmeyelim).
  const hreflangLocales = lp ? active.filter((l) => lp[l]) : active;
  const languages: Record<string, string> = {};
  for (const l of hreflangLocales) {
    languages[l] = absUrlJoin(baseUrl, localizedPath(l, pathFor(l), defaultLocale));
  }
  const xDefaultLocale = lp ? (lp[defaultLocale] ? defaultLocale : hreflangLocales[0]) : defaultLocale;
  if (xDefaultLocale) {
    languages['x-default'] = absUrlJoin(baseUrl, localizedPath(xDefaultLocale, pathFor(xDefaultLocale), defaultLocale));
  }

  const ogLocale = toOgLocale(locale);
  const ogAltLocales = hreflangLocales
    .filter((l) => normLocaleShort(l, FALLBACK_LOCALE) !== normLocaleShort(locale, FALLBACK_LOCALE))
    .map((l) => toOgLocale(l));

  const metadata: Metadata = {
    metadataBase: new URL(baseUrl),

    title: { absolute: finalTitle },
    ...(description ? { description } : {}),
    ...(keywords ? { keywords: keywords.split(',').map((item) => item.trim()).filter(Boolean) } : {}),

    alternates: {
      canonical,
      languages,
    },

    // ✅ og:url = canonical (SSR)
    openGraph: {
      type: ogType,
      siteName,
      url: canonical,
      title: finalTitle,
      ...(description ? { description } : {}),
      locale: ogLocale,
      ...(ogAltLocales.length ? { alternateLocale: ogAltLocales } : {}),
      ...(ogImages.length
        ? { images: ogImages.map((url) => ({ url, ...(ogImageAlt ? { alt: ogImageAlt } : {}) })) }
        : {}),
    },

    twitter: {
      card: twitterCard,
      title: finalTitle,
      ...(twitterSite ? { site: twitterSite } : {}),
      ...(twitterCreator ? { creator: twitterCreator } : {}),
      ...(ogImages[0] ? { images: [ogImages[0]] } : {}),
    },

    // index+follow varsayılandır, etiket basılmaz: 404'te Next'in noindex'i ile çelişen ikinci
    // "index, follow" etiketi oluşmasın (2026-12-19: /fr/lokal iki robots etiketi verdi).
    ...(robotsNoindex
      ? { robots: { index: false, follow: false } }
      : robotsIndex && robotsFollow ? {} : { robots: { index: robotsIndex, follow: robotsFollow } }),

    // Search Console dogrulama (deger DB'de varsa <meta name="google-site-verification"> basilir)
    ...(googleSiteVerification || bingSiteVerification
      ? {
          verification: {
            ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
            ...(bingSiteVerification ? { other: { 'msvalidate.01': bingSiteVerification } } : {}),
          },
        }
      : {}),
  };

  return metadata;
}
