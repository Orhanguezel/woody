import Image from 'next/image';
import Link from 'next/link';
import guideCopy from '@/config/pages/tr/guide-links.json';

import { tUi } from '@/i18n/staticUi';

import type { WoodyPageContent } from '../content-loader.server';
import { CERTIFICATE_IMAGES } from './home-copy';

export default function CertificationSection({
  content,
  locale,
}: {
  content?: WoodyPageContent | null;
  locale: string;
}) {
  const guide = locale === 'tr' ? guideCopy.links.find((item) => item.key === 'cambridge') : undefined;
  const heading =
    content?.title ||
    (tUi(locale, 'Transition to the Cambridge English Certificate System with Woody'));
  const subtitle =
    content?.description ||
    (tUi(locale, 'A structured, play-based learning model that introduces children to international-standard English education early.'));
  return (
    <section className="w-full bg-white pb-0 pt-6">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col items-center justify-center text-center">
          <h2 className="max-w-[800px] text-section-title font-bold leading-tight text-text-secondary">
            {heading}
          </h2>
          <p className="mt-3 max-w-[650px] text-base leading-relaxed text-gray-600">
            {subtitle}
          </p>
          {guide ? (
            <Link
              href={guide.href}
              prefetch={false}
              className="mt-3 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-gray-700 underline decoration-orange-300 underline-offset-4 transition-colors hover:text-gray-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-600"
            >
              {guide.homeLabel}
              <span aria-hidden="true">→</span>
            </Link>
          ) : null}
          <div className="mt-6 flex flex-nowrap items-center justify-center gap-5">
            {CERTIFICATE_IMAGES.map((image) => (
              <div key={image.src} className="relative h-[120px] w-[96px] md:h-[180px] md:w-[144px] lg:h-[240px] lg:w-[192px]">
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  sizes="(max-width: 768px) 96px, (max-width: 1024px) 144px, 192px"
                  className="object-contain opacity-90 transition-opacity hover:opacity-100"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
