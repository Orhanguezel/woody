import { redirect } from 'next/navigation';
import { ACCOUNT_PATH } from '@/lib/account-routes';

export default async function OrdersRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}${ACCOUNT_PATH}`);
}
