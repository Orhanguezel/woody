import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../db/client';
import { dealerProfiles, dealerTransactions } from '@shared/shared-backend/modules/dealerFinance';
import { orders } from '@shared/shared-backend/modules/orders';

/**
 * Odeme saglayicisi (PayTR/iyzico gibi) uzerinden iade yapan proje-ozel
 * islevi buraya kaydedilir. Paylasilan modul saglayici detayini BILMEZ;
 * proje kendi gecidini baslangicta enjekte eder.
 *
 * Kayitli degilse davranis eskisi gibi kalir: yalnizca dealer_credit
 * siparisleri iade edilebilir.
 */
export type GatewayRefundHandler = (params: {
  orderId: string;
  paymentMethod: string;
  adminUserId: string | null;
  reason?: string | null;
}) => Promise<void>;

let gatewayRefund: GatewayRefundHandler | null = null;

export function setGatewayRefundHandler(fn: GatewayRefundHandler | null): void {
  gatewayRefund = fn;
}

export class OrderRefundError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = 'OrderRefundError';
  }
}

export async function refundDealerCreditOrder(params: {
  orderId: string;
  adminUserId: string | null;
  reason?: string | null;
}) {
  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, params.orderId)).limit(1);
    if (!order) throw new OrderRefundError('order_not_found');
    if (order.payment_status === 'refunded') throw new OrderRefundError('already_refunded');
    if (order.payment_status !== 'paid') throw new OrderRefundError('order_not_paid');
    if (order.payment_method !== 'dealer_credit') {
      // Bayi cari hesabi disindaki odemeler (PayTR/iyzico...) proje tarafindan
      // kaydedilen gecide devredilir. Kayit yoksa eski hata korunur.
      if (!gatewayRefund) {
        throw new OrderRefundError('refund_not_supported_for_payment_method');
      }
      await gatewayRefund({
        orderId: params.orderId,
        paymentMethod: String(order.payment_method ?? ''),
        adminUserId: params.adminUserId,
        reason: params.reason ?? null,
      });
      return;
    }

    const [dealer] = await tx
      .select()
      .from(dealerProfiles)
      .where(eq(dealerProfiles.user_id, order.dealer_id))
      .limit(1);
    if (!dealer) throw new OrderRefundError('dealer_not_found');

    const orderTotal = parseFloat(String(order.total));
    const currentBalance = parseFloat(String(dealer.current_balance));
    const newBalance = currentBalance - orderTotal;

    await tx.insert(dealerTransactions).values({
      id: randomUUID(),
      dealer_id: dealer.id,
      order_id: order.id,
      type: 'refund',
      amount: String(-orderTotal),
      balance_after: String(newBalance),
      description: params.reason?.trim() || 'order_refund',
      due_date: null,
      created_by: params.adminUserId,
    });

    await tx
      .update(dealerProfiles)
      .set({ current_balance: String(newBalance) })
      .where(eq(dealerProfiles.id, dealer.id));

    await tx
      .update(orders)
      .set({
        payment_status: 'refunded',
        status: 'cancelled',
        updated_at: new Date(),
      })
      .where(eq(orders.id, order.id));
  });
}
