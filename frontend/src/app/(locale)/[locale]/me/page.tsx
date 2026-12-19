import CustomerOrdersClient from '@/components/woody/account/CustomerOrdersClient';

export const metadata = { title: 'Hesabım' };
export const dynamic = 'force-dynamic';

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <CustomerOrdersClient locale={locale} />;
}
