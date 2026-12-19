import { MetadataRoute } from 'next';
import { WOODY_DIGITAL_PATH } from '@shared/shared-types/woody-digital-landing';
import { getPublicSiteOrigin } from '@/lib/site-config';
import {
  WOODY_DEFAULT_LOCALE,
  WOODY_LOCALES,
  WOODY_PAGE_ROUTES,
} from '@/components/woody/routes';
import { loadAllDbBlogPosts } from '@/components/woody/blog-db-loader.server';
import { loadDbStoreProducts } from '@/components/woody/store/load-store-products.server';

// Sitemap blog verisini canli API'den (DB i18n) ceker; build aninda backend her zaman
// erisilebilir olmayabilir -> statik uretimde blog bos kalir. Runtime'da uret + 1s ISR cache.
export const dynamic = 'force-dynamic';
export const revalidate = 3600;

const BASE_URL = getPublicSiteOrigin();
type WoodyLocale = (typeof WOODY_LOCALES)[number];

const LEGACY_STATIC_PAGES = [
  // Yasal sayfalar — kanonik TR-slug'lar (EN-slug'lar /gizlilik vb.'ye 301 redirect).
  '/gizlilik',
  '/cerez-politikasi',
  '/kullanim-sartlari',
] as const;

// Ticari yasal metinler — icerik yalniz TR'de (Turk mevzuatina tabi, TRY satis).
// Diger dillerde sayfa erisilebilir ama sitemap'e girmez (ince/duplike icerik olmasin).
const COMMERCE_LEGAL_PAGES = [
  '/on-bilgilendirme',
  '/mesafeli-satis',
  '/iade-cayma',
  '/teslimat-ve-kargo',
] as const;

type SitemapRoute = {
  path: string;
  trOnly?: boolean;
  priority: number;
  lastModified?: Date | string;
  pathByLocale?: Partial<Record<WoodyLocale, string>>;
  // Ceviri-farkinda: verilirse URL + hreflang yalniz bu dillerde uretilir.
  // Verilmezse statik sayfa/urun gibi tum dillerde var sayilir (eski davranis).
  locales?: readonly WoodyLocale[];
};

function routeLocales(route: SitemapRoute): readonly WoodyLocale[] {
  if (route.locales) return route.locales;
  return route.trOnly ? [WOODY_DEFAULT_LOCALE] : WOODY_LOCALES;
}

function buildAlternates(route: SitemapRoute): { languages: Record<string, string> } {
  const languages: Record<string, string> = {};
  const locales = routeLocales(route);
  for (const loc of locales) {
    languages[loc] = `${BASE_URL}/${loc}${route.pathByLocale?.[loc] ?? route.path}`;
  }
  // x-default: varsa default (tr), yoksa mevcut ilk dil
  const xdef = locales.includes(WOODY_DEFAULT_LOCALE) ? WOODY_DEFAULT_LOCALE : locales[0];
  if (xdef) {
    languages['x-default'] = `${BASE_URL}/${xdef}${route.pathByLocale?.[xdef] ?? route.path}`;
  }
  return { languages };
}

async function blogRoutes(): Promise<SitemapRoute[]> {
  // DB i18n tabanli: her dil icin yalniz O DILDE cevirisi olan yazilar doner
  // (backend blog_posts_i18n inner-join). Boylece cevirisi olmayan dil sitemap'e girmez.
  // API limit ust siniri 50 -> page parametresiyle tum sayfalar cekilir (sabit sayfa tavani var).
  const postsByLocale = await Promise.all(
    WOODY_LOCALES.map(async (locale) => {
      const result = await loadAllDbBlogPosts(locale);
      if (!result.complete) {
        // Eksik kayit sessizce dusmesin: sunucu loguna dil + sayilarla yaz.
        console.error(
          `[sitemap] blog posts incomplete for locale=${locale}: ` +
            `got ${result.posts.length}, api total=${result.total ?? 'unknown'}, ` +
            `pages=${result.pagesFetched}; ${result.issues.join('; ')}`,
        );
      }
      return { locale, posts: result.posts };
    }),
  );
  const byId = new Map<string, SitemapRoute>();
  const categoryLocales = new Map<string, Set<WoodyLocale>>();

  for (const { locale, posts } of postsByLocale) {
    for (const post of posts) {
      const key = post.id || post.slug;
      if (!key || !post.slug) continue;
      const category = String(post.category || '').trim();
      if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category)) {
        const locales = categoryLocales.get(category) ?? new Set<WoodyLocale>();
        locales.add(locale);
        categoryLocales.set(category, locales);
      }
      const existing = byId.get(key) ?? {
        path: `/blog/${post.slug}`,
        priority: 0.65,
        lastModified: post.updated_at || post.created_at,
        pathByLocale: {},
        locales: [] as WoodyLocale[],
      };
      const modified = post.updated_at || post.created_at;
      if (modified && (!existing.lastModified || new Date(modified) > new Date(existing.lastModified))) {
        existing.lastModified = modified; // tüm dillerdeki en son içerik değişimi
      }
      existing.pathByLocale = {
        ...(existing.pathByLocale ?? {}),
        [locale]: `/blog/${post.slug}`,
      };
      existing.locales = [...((existing.locales as WoodyLocale[]) ?? []), locale];
      if (locale === WOODY_DEFAULT_LOCALE) existing.path = `/blog/${post.slug}`;
      byId.set(key, existing);
    }
  }

  // Kategori sayfalari yalniz gercek yayinlanmis yazisi olan dillerde beyan edilir.
  const categoryRoutes: SitemapRoute[] = Array.from(categoryLocales, ([category, locales]) => ({
    path: `/blog/category/${category}`,
    priority: 0.62,
    locales: Array.from(locales),
  }));

  return [...categoryRoutes, ...Array.from(byId.values())];
}

async function storeProductRoutes(): Promise<SitemapRoute[]> {
  // Her urun yalniz gercek product_i18n kaydi bulunan locale'lerde sitemap'e girer.
  // Turkce slug'i tum dillere carpmak, cevirisi olmayan urunlerde noindex/404 URL'ler
  // uretiyordu (GSC 2026-09-04: 19 noindex + 3 404).
  const productsByLocale = await Promise.all(
    WOODY_LOCALES.map(async (locale) => ({ locale, products: await loadDbStoreProducts(locale) })),
  );
  const byId = new Map<string, SitemapRoute>();

  for (const { locale, products } of productsByLocale) {
    for (const product of products) {
      if (!product.id || !product.slug || /^\d+$/.test(String(product.slug))) continue;
      const existing = byId.get(product.id) ?? {
        path: `/store/${product.slug}`,
        priority: 0.72,
        pathByLocale: {},
        locales: [] as WoodyLocale[],
      };
      existing.pathByLocale = { ...(existing.pathByLocale ?? {}), [locale]: `/store/${product.slug}` };
      existing.locales = [...((existing.locales as WoodyLocale[]) ?? []), locale];
      if (locale === WOODY_DEFAULT_LOCALE) existing.path = `/store/${product.slug}`;
      byId.set(product.id, existing);
    }
  }

  return Array.from(byId.values());
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: SitemapRoute[] = [
    ...WOODY_PAGE_ROUTES.map((route) => ({
      path: route.path === '/' ? '' : route.path,
      trOnly: Boolean(route.trOnly || route.path === WOODY_DIGITAL_PATH),
      priority: route.priority ?? 0.7,
    })),
    ...(await blogRoutes()),
    ...(await storeProductRoutes()),
    ...LEGACY_STATIC_PAGES.map((path) => ({ path, trOnly: false, priority: 0.55 })),
    ...COMMERCE_LEGAL_PAGES.map((path) => ({ path, trOnly: true, priority: 0.5 })),
  ];

  return routes.flatMap((route) =>
    routeLocales(route).map((locale) => ({
      url: `${BASE_URL}/${locale}${route.pathByLocale?.[locale] ?? route.path}`,
      // Tarihi bilinmeyen sayfaya istek anı yazılmaz: Google yalnız doğrulanabilir lastmod'u kullanır
      // (2026-12-19: 520 URL'nin 360'ı her taramada "bugün değişti" görünüyordu).
      ...(route.lastModified ? { lastModified: route.lastModified } : {}),
      changeFrequency: 'weekly' as const,
      priority: route.priority,
      alternates: buildAlternates(route),
    })),
  );
}
