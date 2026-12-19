import LegalCmsRoute, { legalMetadata } from '@/components/woody/legal/LegalCmsRoute.server';

type Props = { params: Promise<{ locale: string }> };

const moduleKey = 'preliminary_info';
const pathname = '/on-bilgilendirme';
const fallbackTitle = 'Ön Bilgilendirme Formu';

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return legalMetadata({ locale, moduleKey, pathname, fallbackTitle });
}

export default async function LegalPage({ params }: Props) {
  const { locale } = await params;
  return <LegalCmsRoute locale={locale} moduleKey={moduleKey} fallbackTitle={fallbackTitle} />;
}
