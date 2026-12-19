import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import WoodyBlogIndexClient from '@/components/woody/WoodyBlogIndexClient';
import { loadFallbackBlogPostsByCategory } from '@/components/woody/blog-loader.server';
import { loadDbBlogPosts } from '@/components/woody/blog-db-loader.server';
import { getPublicAppName, getPublicSiteOrigin } from '@/lib/site-config';
import JsonLd from '@/seo/JsonLd';
import { blogListing } from '@/components/woody/blog-schema.server';
import { breadcrumbSchema, graph, itemList } from '@/seo/jsonld';
import { buildPageMetadata } from '@/seo/serverMetadata';
import { loadPageContent } from '@/config/pages/loader';
import type { WoodyBlogFaqItem } from '@/components/woody/WoodyBlogIndexClient';
import { tCategory } from '@/i18n/staticUi';

type Props = { params: Promise<{ category: string; locale: string }> };

// Blog index/detay gibi dinamik render: serverMetadata origin cozumleyici son care
// olarak headers() kullaniyor; bu sayfa generateStaticParams ile statik prerender
// edilirse headers() statik baglamda DYNAMIC_SERVER_USAGE atip 500 doner (9 kategori
// x 10 dil = 90 URL). force-dynamic ile headers() legal hale gelir.
export const dynamic = 'force-dynamic';

function decodeCategory(input: string) {
  try {
    return decodeURIComponent(input).trim();
  } catch {
    return input.trim();
  }
}

function isBlogCategory(category: string): boolean {
  return category.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: rawCategory, locale } = await params;
  const category = decodeCategory(rawCategory);
  if (!isBlogCategory(category)) return {};

  const title = tCategory(locale, category);
  const dbPosts = await loadDbBlogPosts(locale, category, 3);
  const posts = dbPosts.length ? dbPosts : await loadFallbackBlogPostsByCategory(locale, category);
  if (!posts.length) notFound();
  const firstArticleTitle = posts[0]?.title || title;
  const fullDescription = locale === 'tr'
    ? `${title} kategorisindeki yazılar: ${firstArticleTitle}. Woody and Friends blogunda ilgili rehberleri inceleyin.`
    : `${title} articles: ${firstArticleTitle}. Explore related Woody and Friends guides.`;
  const categoryDescription = fullDescription.length > 155
    ? `${fullDescription.slice(0, 154).trimEnd()}…`
    : fullDescription;
  const metadata = await buildPageMetadata({
    locale,
    pageKey: 'blog',
    pathname: `/blog/category/${category}`,
    fallback: {
      title: `${title} | Blog`,
      description: categoryDescription,
    },
  });
  // `seo_pages.blog` liste basligini tasir; kategori sayfasi kendi basligini korumali.
  const topicTitle = locale === 'tr' && category === 'dijital-icerik' ? `${title} Yazıları` : title;
  const categoryMetaTitle = `${topicTitle} | ${getPublicAppName()}`;
  metadata.title = { absolute: categoryMetaTitle };
  metadata.description = categoryDescription;
  metadata.openGraph = { ...metadata.openGraph, title: categoryMetaTitle, description: categoryDescription };
  metadata.twitter = { ...metadata.twitter, title: categoryMetaTitle, description: categoryDescription };
  return metadata;
}

export default async function BlogCategoryPage({ params }: Props) {
  const { category: rawCategory, locale } = await params;
  const category = decodeCategory(rawCategory);
  if (!isBlogCategory(category)) notFound();

  const [dbPosts, faq] = await Promise.all([
    loadDbBlogPosts(locale, category),
    loadPageContent<{ items?: WoodyBlogFaqItem[] }>('faq', locale),
  ]);
  const posts = dbPosts.length > 0 ? dbPosts : await loadFallbackBlogPostsByCategory(locale, category);
  if (!posts.length) notFound();
  const siteUrl = getPublicSiteOrigin();
  const listing = blogListing(posts, locale, siteUrl);
  const app = getPublicAppName();
  const title = tCategory(locale, category);
  const pageUrl = `${siteUrl}/${locale}/blog/category/${encodeURIComponent(category)}`;

  return (
    <>
      <JsonLd
        id="woody-blog-category-list"
        data={graph([
          breadcrumbSchema([
            { name: app, item: `${siteUrl}/${locale}` },
            { name: 'Blog', item: `${siteUrl}/${locale}/blog` },
            { name: title, item: pageUrl },
          ]),
          itemList({
            itemType: 'BlogPosting',
            url: pageUrl,
            name: `${title} | Blog`,
            items: listing.items,
          }),
        ])}
      />
      <WoodyBlogIndexClient
        activeCategory={category}
        bannerTitleOverride={`${title} | Blog`}
        forceInitialPosts
        initialPosts={listing.posts}
        faqItems={faq?.items ?? []}
      />
    </>
  );
}
