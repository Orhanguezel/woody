import RelatedGuides from '@/components/woody/RelatedGuides';
import Image from 'next/image';
import Link from 'next/link';
import { permanentRedirect } from 'next/navigation';

import {
  WOODY_DIGITAL_APP_URL,
  WOODY_DIGITAL_LOCALE,
  WOODY_DIGITAL_PATH,
  woodyDigitalLandingDefault,
} from '@shared/shared-types/woody-digital-landing';

import { loadWoodyPageContent } from '@/components/woody/content-loader.server';
import { localizedWoodyPath } from '@/components/woody/routes';
import { buildPageMetadata } from '@/seo/serverMetadata';

type Props = { params: Promise<{ locale: string }> };
const CONTENT_KEY = 'digital_landing';
const LOGO = '/assets/woody/woody-digital-logo.png';
const DEFAULT = woodyDigitalLandingDefault;

function publicLink(href?: string) {
  if (!href || !/^\/[a-z0-9][a-z0-9/_-]*(?:#[a-z0-9_-]+)?$/i.test(href)) return null;
  return localizedWoodyPath(WOODY_DIGITAL_LOCALE, href);
}

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (locale !== WOODY_DIGITAL_LOCALE) return {};
  const content = await loadWoodyPageContent(CONTENT_KEY, locale);
  return buildPageMetadata({
    locale,
    pageKey: 'digital-content',
    pathname: WOODY_DIGITAL_PATH,
    activeLocales: [WOODY_DIGITAL_LOCALE],
    fallback: {
      title: content?.seo?.title || DEFAULT.seo.title,
      description: content?.seo?.description || DEFAULT.seo.description,
      ogImage: LOGO,
    },
  });
}

export default async function DigitalContentPage({ params }: Props) {
  const { locale } = await params;
  if (locale !== WOODY_DIGITAL_LOCALE) permanentRedirect(WOODY_DIGITAL_APP_URL);
  const content = await loadWoodyPageContent(CONTENT_KEY, locale);

  return (
    <div className="bg-white text-slate-950">
      <section className="bg-violet-50">
        <div className="container mx-auto grid max-w-6xl items-center gap-8 px-5 pb-12 pt-28 md:grid-cols-[1.4fr_1fr] md:gap-14 md:pb-20 md:pt-32">
          <div>
            <h1 className="font-display text-4xl font-black tracking-tight sm:text-5xl">
              {content?.title || DEFAULT.title}
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-700">
              {content?.description || DEFAULT.description}
            </p>
            <a
              className="mt-6 inline-flex min-h-12 items-center rounded-full bg-violet-800 px-6 py-3 font-semibold text-white hover:bg-violet-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-800"
              href={WOODY_DIGITAL_APP_URL}
            >
              {content?.hero?.primaryCTA || DEFAULT.hero.primaryCTA}
            </a>
          </div>
          <Image
            className="mx-auto h-auto w-full max-w-[320px] rounded-3xl"
            src={LOGO}
            alt=""
            width={954}
            height={623}
            loading="eager"
            sizes="(max-width: 640px) 90vw, 320px"
          />
        </div>
      </section>

      <div className="container mx-auto max-w-6xl px-5 py-12 md:py-16">
        <section aria-label="Dijital içerik bölümleri" className="grid gap-5 md:grid-cols-3">
          {(content?.cards?.length ? content.cards : DEFAULT.cards).map((card) => {
            const href = publicLink(card.href);
            return (
              <article key={card.slug || card.title} className="rounded-3xl border border-slate-200 p-6">
                <h2 className="font-display text-2xl font-bold text-violet-900">{card.title}</h2>
                <p className="mt-3 leading-relaxed text-slate-700">{card.description}</p>
                {card.level && <p className="mt-3 text-sm font-semibold text-slate-700">{card.level}</p>}
                {card.features?.length ? (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
                    {card.features.map((example) => <li key={example}>{example}</li>)}
                  </ul>
                ) : null}
                {href && (
                  <Link className="mt-4 inline-block font-semibold text-violet-900 underline" href={href}>
                    {card.cta || `${card.title} içeriğini inceleyin`}
                  </Link>
                )}
              </article>
            );
          })}
        </section>

        {(content?.sections?.length ? content.sections : DEFAULT.sections).map((section) => (
          <section key={section.title} className="mt-10 rounded-3xl bg-slate-50 p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold">{section.title}</h2>
            <p className="mt-2 text-slate-700">{section.description}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {section.items?.map((item) => {
                const href = publicLink(item.href);
                return href ? (
                  <Link key={href} href={href} className="rounded-full border border-violet-200 px-4 py-2 font-semibold text-violet-900 hover:bg-violet-50">
                    {item.title}
                  </Link>
                ) : null;
              })}
            </div>
          </section>
        ))}
      </div>
      <RelatedGuides locale={locale} group="digital" />
    </div>
  );
}
