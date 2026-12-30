import { loadDbStoreProducts } from '@/components/woody/store/load-store-products.server';
import type { Metadata } from 'next';

import { loadContactDetails } from '../contact/contact-details.server';
import { toE164TR } from '@/lib/contact-details';
import LevelFinderClient from '@/components/woody/level-finder/LevelFinderClient';
import { buildPageMetadata } from '@/seo/serverMetadata';
import { getPublicAppName } from '@/lib/site-config';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const appName = getPublicAppName();
  return buildPageMetadata({
    locale, pageKey: 'level-finder', pathname: '/level-finder',
    fallback: {
      title: locale === 'tr' ? 'Seviye Bulucu' : 'Level Finder',
      description: `${appName} Level Finder ile öğrencinin İngilizce becerilerine göre başlangıç düzeyini değerlendirin.`,
    },
  });
}

export default async function LevelFinderPage({params}: Props) {
  const {locale} = await params;
  const [products, contact] = await Promise.all([loadDbStoreProducts(locale), loadContactDetails(locale)]);
  return <LevelFinderClient locale={locale} products={products} phone={toE164TR(contact.whatsapp)} app={getPublicAppName()} />;
}
