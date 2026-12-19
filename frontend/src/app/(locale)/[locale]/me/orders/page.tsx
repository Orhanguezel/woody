import { redirect } from 'next/navigation';
import { ACCOUNT_PATH } from '@/lib/account-routes';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Siparişlerim', robots: { index: false, follow: false } };

type Props = { params: Promise<{ locale: string }> };

export const dynamic = 'force-dynamic';

export default async function CustomerOrdersPage({ params }: Props) {
  const { locale } = await params;
  redirect(`/${locale}${ACCOUNT_PATH}`);
}
