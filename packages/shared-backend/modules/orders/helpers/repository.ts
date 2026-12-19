// src/modules/orders/helpers/repository.ts
import { and, asc, desc, eq, gte, isNull, like, lte, or, sql, type SQL } from 'drizzle-orm';
import { orders, type OrderPaymentStatus, type OrderStatus } from '../schema';

/* ---- List params type ---- */
export type OrderListParams = {
  dealer_id?: string;
  seller_id?: string;
  status?: OrderStatus;
  payment_status?: OrderPaymentStatus;
  q?: string;
  shipping_pending?: boolean;
  date_from?: string;
  date_to?: string;
};

/* ---- Where builder ---- */
export function buildOrdersWhere(params: OrderListParams): SQL | undefined {
  const conds: SQL[] = [];

  if (params.dealer_id) {
    conds.push(eq(orders.dealer_id, params.dealer_id));
  }
  if (params.seller_id) {
    conds.push(eq(orders.seller_id, params.seller_id));
  }
  if (params.status) {
    conds.push(eq(orders.status, params.status));
  }
  if (params.payment_status) {
    conds.push(eq(orders.payment_status, params.payment_status));
  }
  if (params.q) {
    const term = `%${params.q}%`;
    conds.push(
      or(
        like(orders.id, term),
        like(orders.payment_ref, term),
        like(orders.shipping_name, term),
        like(orders.shipping_phone, term),
      )!,
    );
  }
  if (params.shipping_pending) {
    conds.push(eq(orders.payment_status, 'paid'));
    conds.push(isNull(orders.shipped_at));
    conds.push(sql`EXISTS (
      SELECT 1
        FROM order_items oi
        JOIN product_contents pc ON pc.product_id = oi.product_id
       WHERE oi.order_id = ${orders.id}
         AND pc.kind = 'physical'
       LIMIT 1
    )`);
  }
  if (params.date_from) {
    conds.push(gte(orders.created_at, new Date(params.date_from)));
  }
  if (params.date_to) {
    conds.push(lte(orders.created_at, new Date(params.date_to)));
  }

  return conds.length > 0 ? and(...conds) : undefined;
}

/* ---- Order-by builder ---- */
type SortField = 'created_at' | 'total' | 'status';
type SortDirection = 'asc' | 'desc';

const SORT_MAP = {
  created_at: orders.created_at,
  total: orders.total,
  status: orders.status,
} as const;

export function getOrdersOrder(
  sort: SortField = 'created_at',
  direction: SortDirection = 'desc',
) {
  const col = SORT_MAP[sort] ?? SORT_MAP.created_at;
  return direction === 'asc' ? asc(col) : desc(col);
}
