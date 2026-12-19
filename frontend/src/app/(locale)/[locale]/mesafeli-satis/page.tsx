import LegalCmsRoute, { legalMetadata } from '@/components/woody/legal/LegalCmsRoute.server';

type Props = { params: Promise<{ locale: string }> };

const moduleKey = 'distance_sales';
const pathname = '/mesafeli-satis';
const fallbackTitle = 'Mesafeli Satış Sözleşmesi';

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return legalMetadata({ locale, moduleKey, pathname, fallbackTitle });
}

export default async function LegalPage({ params }: Props) {
  const { locale } = await params;
  return <LegalCmsRoute locale={locale} moduleKey={moduleKey} fallbackTitle={fallbackTitle} />;
}
