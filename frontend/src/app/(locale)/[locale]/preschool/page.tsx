import JsonLd from '@/seo/JsonLd';
import RelatedGuides from '@/components/woody/RelatedGuides';
import WoodyFallback from '@/components/woody/WoodyFallback';
import { loadWoodyPageContent } from '@/components/woody/content-loader.server';
import PreschoolPageClient from '@/components/woody/preschool/PreschoolPageClient';
import { woodyMetadata, woodyPageGraph } from '@/components/woody/seo';

const PAGE_KEY = 'preschool';
const PATHNAME = '/preschool';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const content = await loadWoodyPageContent(PAGE_KEY, locale);
  return woodyMetadata({ locale, pageKey: PAGE_KEY, pathname: PATHNAME, content });
}

export default async function PreschoolPage({ params }: Props) {
  const { locale } = await params;
  const content = await loadWoodyPageContent(PAGE_KEY, locale);
  if (!content) return <WoodyFallback pageKey={PAGE_KEY} />;
  return (
    <>
      <JsonLd id="woody-preschool" data={woodyPageGraph({ locale, pathname: PATHNAME, content, schemaType: 'EducationalOrganization' })} />
      <PreschoolPageClient content={content} locale={locale} />
      <RelatedGuides locale={locale} keys={['set', 'plan', 'methods', 'local']} />
    </>
  );
}
