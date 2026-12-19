import Image from 'next/image';
import { tUi } from '@/i18n/staticUi';

import Link from 'next/link';

import { FOCUS_RING } from '@/lib/a11y';

import type { WoodyCard, WoodySection } from '../content-loader.server';
import { SET_SERIES_MEDIA, localizeHomeHref } from '../home/home-copy';

function ctaFor(index: number, locale: string) {
  if (locale === 'tr') {
    return ['Okul Serisini İncele', 'Mini School Serisini İncele', 'Ev Serisini İncele'][index] || 'İncele';
  }
  return ['Explore School Series', 'Explore Mini School Series', 'Explore Home Series'][index] || 'Explore';
}

export default function WoodySetZigzag({
  cards,
  intro,
  locale,
}: {
  cards: WoodyCard[];
  intro?: WoodySection;
  locale: string;
}) {
  if (!cards.length) return null;
  const introTitle =
    intro?.title ||
    (tUi(locale, 'Which Woody Set Is Right for You?'));
  const introDescription =
    intro?.description ||
    (tUi(locale, 'Choose the Woody set that best fits your institution or use case. Each set is structured for a different learning context.'));
  const clickLabel = tUi(locale, 'CLICK');

  return (
    <section className="bg-white py-12 lg:py-20">
      <div className="mx-auto max-w-[1100px] px-6 md:px-12 lg:px-20">
        <div className="mb-14 pt-10 text-center">
          <h2 className="font-series text-3xl font-bold leading-tight text-text-secondary md:text-4xl lg:text-5xl">
            {introTitle}
          </h2>
          <div className="mx-auto mt-5 h-[3px] w-20 bg-brand-primary-light" />
          <p className="mx-auto mt-5 max-w-[700px] text-base leading-relaxed text-gray-600 md:text-base">
            {introDescription}
          </p>
        </div>

        <div className="space-y-14">
          {cards.map((card, index) => {
            const meta = SET_SERIES_MEDIA[index % SET_SERIES_MEDIA.length];
            const image = card.image || meta.image;
            const reverse = index % 2 === 1;
            const ribbonText =
              tUi(locale, meta.ribbonEn);
            return (
              <Link
                key={`${card.title}-${index}`}
                href={localizeHomeHref(locale, card.href || '/preschool')}
                className={`group relative flex cursor-pointer flex-col items-center gap-10 no-underline lg:gap-16 ${
                  reverse ? 'lg:flex-row-reverse' : 'lg:flex-row'
                } ${FOCUS_RING}`}
              >
                <div className={`relative w-full lg:w-1/2 ${reverse ? 'pr-8 lg:pr-0' : 'pl-8 lg:pl-0'}`}>
                  <div
                    className={`absolute top-1/2 z-0 -translate-y-1/2 ${
                      reverse ? 'right-0 lg:-right-8' : 'left-0 lg:-left-8'
                    }`}
                  >
                    <div
                      className="flex min-h-[280px] min-w-[45px] flex-col items-center justify-center rounded-lg px-3 py-10 font-bold text-white shadow-2xl md:px-4 md:py-12"
                      style={{
                        backgroundColor: meta.accent,
                        color: index % SET_SERIES_MEDIA.length < 2 ? '#172033' : '#ffffff',
                        writingMode: 'vertical-rl',
                        transform: reverse ? 'none' : 'rotate(180deg)',
                      }}
                    >
                      <span className="mb-3 text-xs tracking-[0.3em] md:text-sm">{clickLabel}</span>
                      <span className="my-2 h-[2px] w-8 bg-white/60" />
                      <span className="font-series mt-3 whitespace-nowrap text-sm font-black tracking-[0.2em] md:text-base">
                        {ribbonText}
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 overflow-hidden rounded-xl shadow-lg">
                    <Image
                      src={image}
                      alt={card.title}
                      width={760}
                      height={560}
                      sizes="(max-width: 768px) calc(100vw - 80px), (max-width: 1024px) calc(100vw - 128px), 440px"
                      className="h-auto w-full transition duration-500 ease-out group-hover:scale-105"
                    />
                  </div>
                </div>
                <div className="w-full lg:w-1/2">
                  {card.badge ? (
                    <span
                      className="inline-block rounded-full px-4 py-1.5 text-sm font-semibold text-white transition duration-300 group-hover:scale-105"
                      style={{ backgroundColor: meta.accent, color: index % SET_SERIES_MEDIA.length < 2 ? '#172033' : '#ffffff' }}
                    >
                      {card.badge}
                    </span>
                  ) : null}
                  <h3 className="font-series mt-5 text-2xl font-light leading-tight text-black transition-colors duration-300 group-hover:text-gray-700 md:text-4xl lg:text-4xl">
                    {card.title}
                  </h3>
                  <div
                    className="mt-5 h-[3px] w-16 transition-all duration-300 group-hover:w-24"
                    style={{ backgroundColor: meta.accent }}
                  />
                  {card.description ? (
                    <p className="mt-6 text-base leading-[1.8] text-gray-600 transition-colors duration-300 group-hover:text-gray-800 md:text-base">
                      {card.description}
                    </p>
                  ) : null}
                  <span className="sr-only">{intro?.items?.[index]?.cta || ctaFor(index, locale)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
