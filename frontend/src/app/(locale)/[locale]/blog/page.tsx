import type { Metadata } from 'next';

import { tUi } from '@/i18n/staticUi';

import WoodyBlogIndexClient from '@/components/woody/WoodyBlogIndexClient';
import JsonLd from '@/seo/JsonLd';
import { blogListing } from '@/components/woody/blog-schema.server';
import { breadcrumbSchema, graph, itemList } from '@/seo/jsonld';
import { buildPageMetadata } from '@/seo/serverMetadata';
import { getPublicAppName, getPublicSiteOrigin } from '@/lib/site-config';
import { loadFallbackBlogPosts } from '@/components/woody/blog-loader.server';
import { loadAllDbBlogPosts } from '@/components/woody/blog-db-loader.server';
import { loadPageContent } from '@/config/pages/loader';
import type { WoodyBlogFaqItem } from '@/components/woody/WoodyBlogIndexClient';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata({
    locale,
    pageKey: 'blog',
    pathname: '/blog',
    fallback: {
      title: tUi(locale, 'Blog – Çocuklar İçin İngilizce Rehberi'),
      description:
        tUi(locale, 'Woody and Friends blog posts on children English and digital learning.'),
    },
  });
}

export default async function BlogPage({ params }: Props) {
  const { locale } = await params;
  const [dbResult, faq] = await Promise.all([
    loadAllDbBlogPosts(locale),
    loadPageContent<{ items?: WoodyBlogFaqItem[] }>('faq', locale),
  ]);
  const posts = dbResult.posts.length > 0 ? dbResult.posts : await loadFallbackBlogPosts(locale);
  const siteUrl = getPublicSiteOrigin();
  const listing = blogListing(posts, locale, siteUrl);
  const app = getPublicAppName();
  const pageUrl = `${siteUrl}/${locale}/blog`;

  return (
    <>
      <JsonLd
        id="woody-blog-list"
        data={graph([
          breadcrumbSchema([
            { name: app, item: `${siteUrl}/${locale}` },
            { name: 'Blog', item: pageUrl },
          ]),
          itemList({
            itemType: 'BlogPosting',
            url: pageUrl,
            name: 'Blog',
            items: listing.items,
          }),
        ])}
      />
      <WoodyBlogIndexClient initialPosts={listing.posts} faqItems={faq?.items ?? []} />
    </>
  );
}
