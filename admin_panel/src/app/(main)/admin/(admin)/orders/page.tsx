import AdminOrdersClient from './_components/admin-orders-client';
import type { PaymentStatus } from '@/integrations/shared';

const PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'pending', 'paid', 'failed', 'refunded'];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ payment_status?: string; order?: string }>;
}) {
  const query = await searchParams;
  const initialPaymentStatus = PAYMENT_STATUSES.includes(query.payment_status as PaymentStatus)
    ? query.payment_status as PaymentStatus
    : 'all';
  const initialOrderId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query.order ?? '')
    ? query.order
    : null;
  return <AdminOrdersClient initialPaymentStatus={initialPaymentStatus} initialOrderId={initialOrderId} />;
}
