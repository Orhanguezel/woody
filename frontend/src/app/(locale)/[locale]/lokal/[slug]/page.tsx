import { notFound } from 'next/navigation';

import JsonLd from '@/seo/JsonLd';
import LocalIstanbulGuide from '@/components/woody/local/LocalIstanbulGuide';
import LocalCityNavigation from '@/components/woody/local/LocalCityNavigation';
import type { LocalGuideContent } from '@/components/woody/local/LocalIstanbulGuide';
import { woodyMetadata, woodyPageGraph } from '@/components/woody/seo';
import { loadPageContent } from '@/config/pages/loader';
import type { WoodyPageContent } from '@/components/woody/content-loader.server';

type Props = { params: Promise<{ locale: string; slug: string }> };

const LOCAL_CITY_ROUTES: Record<string, { city: string; locality: string }> = {
  'ankara-anaokulu-ingilizce-egitimi': { city: 'Ankara', locality: 'Ankara' },
  'izmir-anaokulu-ingilizce-egitimi': { city: 'İzmir', locality: 'Izmir' },
  'bursa-anaokulu-ingilizce-egitimi': { city: 'Bursa', locality: 'Bursa' },
};

type CityGuide = LocalGuideContent & Pick<WoodyPageContent, 'seo'>;

function asPageContent(key: string, raw: CityGuide): WoodyPageContent {
  return {
    key,
    title: raw.title,
    description: raw.description,
    hero: raw.hero
      ? {
          title: raw.hero.title,
          description: raw.hero.description,
          eyebrow: raw.hero.eyebrow,
        }
      : undefined,
    faq: raw.faq,
    seo: raw.seo,
    raw: raw as unknown as Record<string, unknown>,
  };
}

export function generateStaticParams() {
  return Object.keys(LOCAL_CITY_ROUTES).map((slug) => ({ locale: 'tr', slug }));
}

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const route = LOCAL_CITY_ROUTES[slug];
  if (locale !== 'tr' || !Object.hasOwn(LOCAL_CITY_ROUTES, slug) || !route) notFound();
  const raw = await loadPageContent<CityGuide>(`local-${route.locality.toLowerCase()}`, 'tr');
  if (!raw) return {};
  const content = asPageContent(`local-${route.locality.toLowerCase()}`, raw);
  return woodyMetadata({ locale, pageKey: content.key, pathname: `/lokal/${slug}`, content });
}

export default async function LocalCityPage({ params }: Props) {
  const { locale, slug } = await params;
  const route = LOCAL_CITY_ROUTES[slug];
  if (locale !== 'tr' || !Object.hasOwn(LOCAL_CITY_ROUTES, slug) || !route) notFound();
  const raw = await loadPageContent<CityGuide>(`local-${route.locality.toLowerCase()}`, 'tr');
  if (!raw) notFound();
  const content = asPageContent(`local-${route.locality.toLowerCase()}`, raw);
  const pathname = `/lokal/${slug}`;

  return (
    <>
      <JsonLd id={`woody-local-${route.locality.toLowerCase()}`} data={woodyPageGraph({ locale, pathname, content })} />
      <LocalIstanbulGuide content={raw} />
      <LocalCityNavigation currentSlug={slug} />
    </>
  );
}
