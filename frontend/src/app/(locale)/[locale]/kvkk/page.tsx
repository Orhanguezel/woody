import LegalCmsRoute, { legalMetadata } from '@/components/woody/legal/LegalCmsRoute.server';

type Props = { params: Promise<{ locale: string }> };

const moduleKey = 'kvkk';
const pathname = '/kvkk';
const fallbackTitle = 'KVKK Aydınlatma Metni';

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const metadata = await legalMetadata({ locale, moduleKey, pathname, fallbackTitle });
  const robots = typeof metadata.robots === 'object' ? metadata.robots : null;
  return { ...metadata, robots: { ...robots, index: false } };
}

export default async function LegalPage({ params }: Props) {
  const { locale } = await params;
  return <LegalCmsRoute locale={locale} moduleKey={moduleKey} fallbackTitle={fallbackTitle} />;
}
