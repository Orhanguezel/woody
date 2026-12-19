import Link from 'next/link';
import { notFound } from 'next/navigation';
import { buildPageMetadata } from '@/seo/serverMetadata';
import JsonLd from '@/seo/JsonLd';
import { breadcrumbSchema, graph, itemList } from '@/seo/jsonld';
import { WOODY_PAGE_ROUTES } from '@/components/woody/routes';
import RelatedGuides from '@/components/woody/RelatedGuides';
import { getPublicAppName, getPublicSiteOrigin } from '@/lib/site-config';
import copy from '@/config/pages/tr/local-index.json';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (locale !== 'tr') notFound();
  return buildPageMetadata({ locale, pageKey: 'local-index', pathname: '/lokal', activeLocales: ['tr'], fallback: copy });
}

export default async function LocalIndexPage({ params }: Props) {
  const { locale } = await params;
  if (locale !== 'tr') notFound();
  const routes = WOODY_PAGE_ROUTES.filter((route) => route.kind === 'local' && route.path.startsWith('/lokal/'));
  const labels: Record<string, string> = copy.cities;
  const cities = routes.map((route) => ({ href: `/tr${route.path}`, title: labels[route.key] }));
  const origin = getPublicSiteOrigin();
  const url = `${origin}/tr/lokal`;
  return (
    <>
      <JsonLd id="local-guides" data={graph([
        { '@type': 'CollectionPage', name: copy.title, description: copy.description, url, inLanguage: 'tr' },
        breadcrumbSchema([{ name: getPublicAppName(), item: `${origin}/tr` }, { name: copy.title, item: url }]),
        itemList({ url, name: copy.sectionTitle, itemType: 'WebPage', items: cities.map((city) => ({ name: city.title, url: `${origin}${city.href}` })) }),
      ])} />
      <div className="mx-auto max-w-5xl px-6 pb-10 pt-16 text-gray-900">
        <h1 className="text-3xl font-bold leading-tight md:text-5xl">{copy.title}</h1>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-gray-700">{copy.intro}</p>
        <h2 className="mt-10 text-2xl font-bold">{copy.sectionTitle}</h2>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {cities.map((city) => <li key={city.href} className="rounded-xl border border-gray-200 bg-white p-6">
            <Link href={city.href} prefetch={false} className="font-semibold text-blue-800 underline underline-offset-4">{city.title}</Link>
          </li>)}
        </ul>
        <h2 className="mt-10 text-2xl font-bold">{copy.stepsTitle}</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 leading-7">{copy.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <Link href="/tr/contact" className="mt-6 inline-block font-semibold text-blue-800 underline underline-offset-4">{copy.contactLabel}</Link>
      </div>
      <RelatedGuides locale={locale} keys={['plan', 'methods', 'cambridge']} />
    </>
  );
}
