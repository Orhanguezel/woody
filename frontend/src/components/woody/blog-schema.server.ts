import 'server-only';

import { absUrlJoin } from '@/integrations/shared';
import { articleDates } from '@/lib/seo-integrity';
import { getEditorialTeamName, getSiteAuthor } from '@/lib/site-config';
import type { WoodyFallbackBlogPost } from './blog-loader.server';

export function resolveBlogAuthor(rawAuthor: string | undefined, locale: string, siteUrl: string) {
  const siteAuthor = getSiteAuthor(locale);
  const recordedName = rawAuthor?.trim() || '';
  const normalized = recordedName.toLowerCase();
  const isSiteAuthor = !normalized ||
    normalized === siteAuthor.name.trim().toLowerCase() ||
    normalized === getEditorialTeamName().trim().toLowerCase() ||
    /edit(o|ö)r|editorial|ekib|ekip|team|takım/i.test(normalized);
  const aboutUrl = `${siteUrl}/${locale}/about`;
  const articleAuthor = isSiteAuthor
    ? {
        id: `${aboutUrl}#author`,
        name: siteAuthor.name,
        url: aboutUrl,
        jobTitle: siteAuthor.jobTitle,
        ...(siteAuthor.image ? { image: siteAuthor.image } : {}),
        ...(siteAuthor.sameAs.length ? { sameAs: siteAuthor.sameAs } : {}),
      }
    : { name: recordedName };
  return { isSiteAuthor, siteAuthor, articleAuthor };
}

export function blogListing(posts: WoodyFallbackBlogPost[], locale: string, siteUrl: string) {
  const rows = posts.filter((post) => post?.slug && post?.title).map((post, index) => {
    const { articleAuthor: author } = resolveBlogAuthor(post.author, locale, siteUrl);
    const { datePublished } = articleDates(post.created_at);
    return {
      post: { ...post, author: author.name, created_at: datePublished || '' },
      item: {
        name: post.title,
        url: `${siteUrl}/${locale}/blog/${encodeURIComponent(post.slug)}`,
        image: post.featured_image ? absUrlJoin(siteUrl, post.featured_image) : undefined,
        position: index + 1,
        article: { author, datePublished },
      },
    };
  });
  return { posts: rows.map((row) => row.post), items: rows.map((row) => row.item) };
}
