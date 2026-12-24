import 'server-only';

import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import Banner from '@/layout/banner/Breadcrum';
import { getServerApiBase } from '@/i18n/apiBase.server';
import { getPublicAppName } from '@/lib/site-config';
import { downgradeH1ToH2, extractHtmlFromAny } from '@/integrations/shared/common';
import { CMS_FALLBACK_CSS } from '@/integrations/shared/legal';
import { buildPageMetadata } from '@/seo/serverMetadata';
import { LEGAL_CONTENT_SECTION_CLASS } from '@/components/containers/legal/legalLayout';
import { selectPublishedLegalRecord, type LegalRecord } from './legal-record';

type LegalRoute = {
  locale: string;
  moduleKey: string;
  pathname: string;
  fallbackTitle: string;
};

const loadByLocale = cache(async (moduleKey: string, locale: string): Promise<LegalRecord | null> => {
  const params = new URLSearchParams({ module_key: moduleKey, locale, limit: '10', sort: 'created_at', orderDir: 'asc' });
  const response = await fetch(`${getServerApiBase()}/custom-pages?${params}`, {
    next: { revalidate: 60, tags: ['custom_pages', `legal_${moduleKey}`] },
  });
  if (!response.ok) throw new Error(`Legal CMS fetch failed: ${moduleKey} ${locale} (${response.status})`);
  const payload: unknown = await response.json();
  return selectPublishedLegalRecord(payload);
});

export const loadLegalRecord = cache(async (moduleKey: string, locale: string) => {
  const localized = await loadByLocale(moduleKey, locale);
  if (localized) return { record: localized, contentLocale: locale };
  const fallback = locale === 'tr' ? null : await loadByLocale(moduleKey, 'tr');
  return { record: fallback, contentLocale: fallback ? 'tr' : locale };
});

export async function legalMetadata({ locale, moduleKey, pathname, fallbackTitle }: LegalRoute): Promise<Metadata> {
  const { record, contentLocale } = await loadLegalRecord(moduleKey, locale);
  if (!record) notFound();
  const contentTitle = record.title?.trim() || fallbackTitle;
  const rawTitle = record.meta_title?.trim() || contentTitle;
  const title = rawTitle === contentTitle ? `${rawTitle} | ${getPublicAppName()}` : rawTitle;
  const description = record.meta_description?.trim() || record.summary?.trim() || '';
  const metadata = await buildPageMetadata({
    locale,
    pageKey: pathname.replace(/^\//, ''),
    pathname,
    fallback: { title, description },
  });
  metadata.title = { absolute: title };
  if (description) metadata.description = description;
  metadata.openGraph = { ...metadata.openGraph, title, ...(description ? { description } : {}) };
  metadata.twitter = { ...metadata.twitter, title, ...(description ? { description } : {}) };
  if (contentLocale !== locale) metadata.robots = { index: false, follow: true };
  return metadata;
}

export default async function LegalCmsRoute({ locale, moduleKey, fallbackTitle }: Omit<LegalRoute, 'pathname'>) {
  const { record, contentLocale } = await loadLegalRecord(moduleKey, locale);
  if (!record) notFound();
  const html = downgradeH1ToH2(extractHtmlFromAny(record));
  if (!html.trim()) notFound();
  const title = record.title?.trim() || fallbackTitle;

  return (
    <>
      <Banner title={title} variant="legal" />
      <main className="min-h-screen bg-(--gm-bg)">
        <section className={LEGAL_CONTENT_SECTION_CLASS}>
          <div className="container relative z-10 mx-auto px-6">
            <div className="mx-auto max-w-4xl">
              <style>{CMS_FALLBACK_CSS}</style>
              <article
                className="cms-html prose prose-stone prose-lg max-w-none rounded-[2rem] border border-(--gm-border-soft) bg-(--gm-surface) p-8 leading-relaxed text-(--gm-text-dim) shadow-card md:p-16"
                lang={contentLocale}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
