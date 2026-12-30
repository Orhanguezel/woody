import React from 'react';
import RelatedGuides from '@/components/woody/RelatedGuides';
import guideLinks from '@/config/pages/tr/guide-links.json';
import { articleDates } from '@/lib/seo-integrity';
import { notFound, permanentRedirect } from 'next/navigation';

import type { Metadata } from 'next';
import BlogDetails from '@/components/containers/blog/BlogDetails';
import { safeStr, titleFromSlug, excerpt } from '@/integrations/shared';
import { normPath, absUrlJoin } from '@/integrations/shared';
import { buildPageMetadata, fetchCustomPagePublicBySlug } from '@/seo/server';
import JsonLd from '@/seo/JsonLd';
import { articleSchema, breadcrumbSchema, faqSchema, graph } from '@/seo/jsonld';
import { extractVisibleFaq } from '@/lib/blog-faq';
import { getPublicAppName, getPublicSiteOrigin } from '@/lib/site-config';
import { resolveBlogAuthor } from '@/components/woody/blog-schema.server';
import { findFallbackBlogPost, loadFallbackBlogPosts } from '@/components/woody/blog-loader.server';
import { loadDbBlogPost, loadDbBlogPosts } from '@/components/woody/blog-db-loader.server';
import WoodyBlogFallbackDetail from '@/components/woody/WoodyBlogFallbackDetail';
import { WOODY_LOCALES } from '@/components/woody/routes';

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateStaticParams() {
  // GSC cift-indeks fix (2026-08-30): her locale YALNIZ KENDI slug'lariyla prerender edilir.
  // Eski hali tr slug'larini 10 locale'e carpiyordu -> /fr/blog/<tr-slug> gibi ~10x kopya
  // sayfa 200 + self-canonical donuyordu (1527 index / 765 degil tablosunun ana kaynagi).
  const perLocale = await Promise.all(
    WOODY_LOCALES.map(async (locale) => {
      const rows = await loadDbBlogPosts(locale);
      // Fallback icerik Turkce — yalniz tr'de slug kaynagi olabilir
      const posts = rows.length > 0 ? rows : locale === 'tr' ? await loadFallbackBlogPosts('tr') : [];
      return posts.map((post) => ({ locale, slug: post.slug }));
    }),
  );
  return perLocale.flat();
}

/**
 * Yanlis-locale slug cozumu: slug istenen dilde yoksa dogru URL'ye 308.
 * - Baska dilde DB'de varsa: istenen dilin kendi slug'i (alternates) varsa ona,
 *   yoksa yazinin gercek locale URL'ine yonlendir.
 * - Hicbir dilde yoksa ama tr fallback listesindeyse /tr'ye yonlendir.
 * - Hicbir yerde yoksa notFound() (eski davranis: her slug'a 200 -> soft-404 fabrikasi).
 */
async function redirectOrNotFound(slug: string, locale: string): Promise<never> {
  for (const other of WOODY_LOCALES) {
    if (other === locale) continue;
    const post = await loadDbBlogPost(slug, other);
    if (post) {
      const alt = post.alternates?.find((a) => a.locale === locale && a.slug);
      permanentRedirect(alt ? `/${locale}/blog/${alt.slug}` : `/${other}/blog/${slug}`);
    }
  }
  if (locale !== 'tr' && (await findFallbackBlogPost(slug, 'tr'))) {
    permanentRedirect(`/tr/blog/${slug}`);
  }
  notFound();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const p = (await params) as { locale: string; slug: string };
  const locale = safeStr(p?.locale) || 'de';
  const slug = safeStr(p?.slug);

  const pathname = normPath(`/blog/${slug || ''}`);

  const dbPost = slug ? await loadDbBlogPost(slug, locale) : null;
  const page = dbPost ? null : await fetchCustomPagePublicBySlug({ slug, locale });
  // Fallback icerik Turkce — diger dillerde metadata uretme (sayfa zaten 308/404 verir)
  const fallbackPost =
    dbPost || page || locale !== 'tr' ? null : await findFallbackBlogPost(slug, locale);

  // 308/404 karari BURADA verilmeli: sayfa govdesi stream'e basladiktan sonra status
  // degistirilemez (page icindeki notFound() 200 + not-found govdesi uretiyordu).
  // generateMetadata head'den once beklenir -> status kodu dogru cikar.
  if (!dbPost && !page && !fallbackPost && slug) {
    await redirectOrNotFound(slug, locale);
  }

  // Blog slug'lari dile gore CEVRILI -> hreflang/canonical her dilin KENDI slug'ini
  // kullanmali. dbPost.alternates (backend'den) -> per-locale path map. Yoksa generic.
  const localizedPaths = dbPost?.alternates?.length
    ? Object.fromEntries(dbPost.alternates.map((a) => [a.locale, `/blog/${a.slug}`]))
    : undefined;

  const pageTitle =
    safeStr(dbPost?.meta_title) ||
    safeStr(dbPost?.title) ||
    safeStr(page?.meta_title) ||
    safeStr(page?.title) ||
    safeStr(fallbackPost?.meta_title) ||
    fallbackPost?.title ||
    titleFromSlug(slug, 'Blog Detail');

  const rawDesc =
    safeStr(page?.meta_description) ||
    safeStr(page?.summary) ||
    safeStr(page?.content_html) ||
    safeStr((page as any)?.content) ||
    safeStr(dbPost?.meta_description) ||
    safeStr(dbPost?.summary) ||
    safeStr(dbPost?.content_html) ||
    safeStr(fallbackPost?.meta_description) ||
    safeStr(fallbackPost?.summary) ||
    '';
  const pageDescription = rawDesc ? excerpt(rawDesc, 180) : '';

  const imageRaw =
    safeStr(page?.featured_image) ||
    safeStr(dbPost?.featured_image) ||
    safeStr(fallbackPost?.featured_image) ||
    (Array.isArray((page as any)?.images) ? safeStr((page as any).images[0]) : '');

  const metadata = await buildPageMetadata({
    locale,
    pageKey: 'blog-post',
    pathname,
    fallback: {
      title: pageTitle,
      description: pageDescription,
      ogImage: imageRaw,
    },
  });
  // Blog kaydinin SEO basligi kendi basina tamamdir. Genel site baslik sablonu
  // yeniden marka eki basarsa 60+ karaktere uzuyor; sosyal basliklarla ayni tut.
  if (pageTitle) {
    const contentTitle = safeStr(dbPost?.title) || safeStr(page?.title) || safeStr(fallbackPost?.title);
    const seoTitle = contentTitle && pageTitle === contentTitle ? `${pageTitle} | ${getPublicAppName()}` : pageTitle;
    metadata.title = { absolute: seoTitle };
    metadata.openGraph = { ...metadata.openGraph, title: seoTitle };
    metadata.twitter = { ...metadata.twitter, title: seoTitle };
  }
  if (localizedPaths) {
    const siteUrl = metadata.metadataBase?.toString().replace(/\/+$/, '') || getPublicSiteOrigin();
    const defaultLocale = localizedPaths.tr ? 'tr' : Object.keys(localizedPaths)[0];
    metadata.alternates = {
      ...metadata.alternates,
      canonical: absUrlJoin(siteUrl, `/${locale}${localizedPaths[locale] || pathname}`),
      languages: {
        ...Object.fromEntries(
          Object.entries(localizedPaths).map(([code, path]) => [
            code,
            absUrlJoin(siteUrl, `/${code}${path}`),
          ]),
        ),
        ...(defaultLocale
          ? { 'x-default': absUrlJoin(siteUrl, `/${defaultLocale}${localizedPaths[defaultLocale]}`) }
          : {}),
      },
    };
  }
  return metadata;
}

export default async function BlogDetailsPage({ params }: PageProps) {
  const p = (await params) as { locale: string; slug: string };
  const locale = safeStr(p?.locale) || 'tr';
  const slug = safeStr(p?.slug);
  const dbPost = slug ? await loadDbBlogPost(slug, locale) : null;
  const page = dbPost ? null : slug ? await fetchCustomPagePublicBySlug({ slug, locale }) : null;
  // Fallback icerik Turkce — yalniz tr'de dogrudan render edilir (kopya-indeks fix)
  const fallbackPost =
    dbPost || page || locale !== 'tr' ? null : await findFallbackBlogPost(slug, locale);
  if (!dbPost && !page && !fallbackPost && slug) {
    await redirectOrNotFound(slug, locale);
  }
  const title = safeStr(dbPost?.title) || safeStr(page?.title) || fallbackPost?.title || titleFromSlug(slug, 'Blog Detail');
  const description = excerpt(
    safeStr(dbPost?.summary) ||
      safeStr(dbPost?.content_html) ||
      safeStr(page?.summary) ||
      safeStr(page?.content_html) ||
      safeStr(page?.content) ||
      safeStr(fallbackPost?.summary) ||
      title,
    180,
  );
  const app = getPublicAppName();
  const siteUrl = getPublicSiteOrigin();
  const postAuthorName = safeStr(dbPost?.author) || safeStr(fallbackPost?.author);
  const { isSiteAuthor, siteAuthor, articleAuthor } = resolveBlogAuthor(postAuthorName, locale, siteUrl);
  const displayAuthorName = articleAuthor.name;
  const pageUrl = `${siteUrl}/${locale}/blog/${encodeURIComponent(slug)}`;
  const image =
    safeStr(dbPost?.featured_image) ||
    safeStr(page?.featured_image) ||
    safeStr(fallbackPost?.featured_image) ||
    (Array.isArray(page?.images) ? safeStr(page.images[0]) : '');
  // Yalnız yazının görünür SSS bölümü işaretlenir; bölüm yoksa FAQPage basılmaz.
  const faqItems = extractVisibleFaq(
    safeStr(dbPost?.content_html) || safeStr(page?.content_html) || safeStr(page?.content),
  );
  const { datePublished, dateModified } = articleDates(
    dbPost?.created_at || page?.created_at || fallbackPost?.created_at,
    dbPost?.updated_at || page?.updated_at || fallbackPost?.updated_at,
  );
  const formatDate = (value: string) => {
    const d = new Date(value);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' });
  };
  const publishedLabel = datePublished ? formatDate(datePublished) : '';
  const modifiedLabel =
    dateModified && dateModified.slice(0, 10) !== datePublished?.slice(0, 10) ? formatDate(dateModified) : '';

  return (
    <>
      <JsonLd
        id="blog-article"
        data={graph([
          breadcrumbSchema([
            { name: app, item: `${siteUrl}/${locale}` },
            { name: 'Blog', item: `${siteUrl}/${locale}/blog` },
            { name: title, item: pageUrl },
          ]),
          articleSchema({
            headline: title,
            description,
            image: image ? absUrlJoin(siteUrl, image) : undefined,
            datePublished,
            dateModified,
            author: articleAuthor,
            publisherId: `${siteUrl}/#org`,
            url: pageUrl,
            speakableSelectors: ['h1'],
            inLanguage: locale,
          }),
          ...(faqItems.length ? [faqSchema(faqItems)] : []),
        ])}
      />
      {dbPost ? (
        <WoodyBlogFallbackDetail post={dbPost} locale={locale} />
      ) : page ? (
        <BlogDetails />
      ) : fallbackPost ? (
        <WoodyBlogFallbackDetail post={fallbackPost} locale={locale} />
      ) : (
        <BlogDetails />
      )}
      {guideLinks.links.some((link) => link.href === `/tr/blog/${slug}`) ? (
        <RelatedGuides locale={locale} keys={['set', 'school', 'plan', 'methods']} excludeHref={`/${locale}/blog/${slug}`} />
      ) : null}
      <section className="mx-auto max-w-3xl px-5 pb-14 pt-6 md:px-6 md:pb-16 md:pt-8">
        <div className="border-t border-[var(--gm-border-soft)] pt-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--gm-text)]">
            {locale === 'tr' ? 'Yazar' : 'Author'}
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-[var(--gm-text)]">
            {isSiteAuthor ? (
              <a href={`/${locale}/about#author`} rel="author" className="text-[var(--gm-text)] underline underline-offset-4">
                {displayAuthorName}
              </a>
            ) : (
              displayAuthorName
            )}
          </h2>
          {isSiteAuthor && siteAuthor.jobTitle ? (
            <p className="mt-1 text-sm font-medium text-[var(--gm-text)]">{siteAuthor.jobTitle}</p>
          ) : null}
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--gm-text-dim)] md:text-base">
            {isSiteAuthor && siteAuthor.bio
              ? siteAuthor.bio
              : locale === 'tr'
                ? `${app} editörleri içerikleri sade, sorumlu ve uygulanabilir bir dille hazırlar.`
                : `${app} editors prepare content in clear, responsible, and practical language.`}
          </p>
          {publishedLabel ? (
            <p className="mt-3 text-sm text-[var(--gm-text-dim)]">
              <time dateTime={datePublished}>
                {locale === 'tr' ? 'Yayın' : 'Published'}: {publishedLabel}
              </time>
              {modifiedLabel ? (
                <>
                  {' · '}
                  <time dateTime={dateModified}>
                    {locale === 'tr' ? 'Güncelleme' : 'Updated'}: {modifiedLabel}
                  </time>
                </>
              ) : null}
              {' · '}
              <a href={`/${locale}/about#editorial-policy`} className="text-[var(--gm-text)] underline">
                {locale === 'tr' ? 'Editoryal politika' : 'Editorial policy'}
              </a>
            </p>
          ) : null}
        </div>
      </section>
    </>
  );
}
