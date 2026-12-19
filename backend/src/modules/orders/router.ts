import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { requireAuth, type JwtUser } from '@shared/shared-backend/middleware/auth';
import { pool } from '@/db/client';
import {
  canCustomerEditOrder,
  customerOrderPatches,
  customerOrderUpdateSchema,
  customerOrderQuerySchema,
} from './customerOrderPolicy';

const ORDER_STATUSES = new Set(['pending', 'confirmed', 'shipped', 'completed', 'cancelled']);
const PAYMENT_STATUSES = new Set(['unpaid', 'pending', 'paid', 'failed', 'refunded']);

type OrderUpdateBody = {
  status?: string;
  payment_status?: string;
  admin_note?: string | null;
  shipping_name?: string | null;
  shipping_phone?: string | null;
  shipping_address?: string | null;
  shipping_city?: string | null;
  shipping_district?: string | null;
  shipping_postal_code?: string | null;
  shipping_country?: string | null;
  shipping_carrier?: string | null;
  shipping_tracking_no?: string | null;
  shipped_at?: string | null;
};

function badRequest(reply: FastifyReply, message: string) {
  return reply.code(400).send({ error: { message } });
}

function nullable(value: unknown) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed || null;
}

function requireUserId(req: FastifyRequest): string {
  const user = (req as FastifyRequest & { user?: JwtUser }).user;
  const id = typeof user?.sub === 'string' ? user.sub.trim() : '';
  if (!id) {
    const error = new Error('missing_user_id');
    (error as Error & { statusCode: number }).statusCode = 401;
    throw error;
  }
  return id;
}

const ACCOUNT_ORDER_SELECT = `
  SELECT o.id, o.status, o.total, o.payment_method, o.payment_status,
         o.shipping_name, o.shipping_phone, o.shipping_address, o.shipping_city,
         o.shipping_district, o.shipping_postal_code, o.shipping_country,
         o.shipping_carrier, o.shipping_tracking_no, o.shipped_at,
         o.created_at, o.updated_at
    FROM orders o
`;

async function accountOrderItems(orderIds: string[], locale: string) {
  if (!orderIds.length) return new Map<string, RowDataPacket[]>();
  const placeholders = orderIds.map(() => '?').join(', ');
  const [rows] = await pool.execute<RowDataPacket[]>(
    `
      SELECT oi.id, oi.order_id, oi.product_id, oi.quantity, oi.unit_price, oi.total_price,
             p.image_url,
             COALESCE(NULLIF(pi.title, ''), NULLIF(tr.title, ''), p.product_code) AS product_title,
             COALESCE(NULLIF(pi.slug, ''), NULLIF(tr.slug, '')) AS product_slug
        FROM order_items oi
        INNER JOIN products p ON p.id = oi.product_id
        LEFT JOIN product_i18n pi ON pi.product_id = p.id AND pi.locale = ?
        LEFT JOIN product_i18n tr ON tr.product_id = p.id AND tr.locale = 'tr'
       WHERE oi.order_id IN (${placeholders})
       ORDER BY oi.created_at ASC
    `,
    [locale, ...orderIds],
  );
  const byOrder = new Map<string, RowDataPacket[]>();
  for (const row of rows) {
    const orderId = String(row.order_id);
    byOrder.set(orderId, [...(byOrder.get(orderId) || []), row]);
  }
  return byOrder;
}

export async function registerOrdersProjectPublic(app: FastifyInstance) {
  app.get('/me/orders', { preHandler: [requireAuth] }, async (req, reply) => {
    const userId = requireUserId(req);
    reply.header('Cache-Control', 'private, no-store');
    const parsed = customerOrderQuerySchema.safeParse(req.query);
    if (!parsed.success) return badRequest(reply, 'invalid_query');
    const { page, limit, status, locale } = parsed.data;
    const offset = (page - 1) * limit;
    if (status && !ORDER_STATUSES.has(status)) return badRequest(reply, 'invalid_status');

    const where = status ? 'WHERE o.dealer_id = ? AND o.status = ?' : 'WHERE o.dealer_id = ?';
    const params = status ? [userId, status] : [userId];
    const [ordersResult, countResult] = await Promise.all([
      pool.execute<RowDataPacket[]>(
        `${ACCOUNT_ORDER_SELECT} ${where} ORDER BY o.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
        params,
      ),
      pool.execute<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM orders o ${where}`, params),
    ]);
    const orders = ordersResult[0];
    const itemMap = await accountOrderItems(orders.map((order) => String(order.id)), locale);

    return {
      data: orders.map((order) => ({
        ...order,
        can_edit: canCustomerEditOrder(String(order.status), String(order.payment_status)),
        items: itemMap.get(String(order.id)) || [],
      })),
      total: Number(countResult[0][0]?.total || 0),
      page,
      limit,
    };
  });

  app.get('/me/orders/:id', { preHandler: [requireAuth] }, async (req, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const userId = requireUserId(req);
    const { id } = req.params as { id: string };
    const query = (req.query || {}) as { locale?: string };
    const locale = typeof query.locale === 'string' ? query.locale.trim().slice(0, 8) || 'tr' : 'tr';
    const [rows] = await pool.execute<RowDataPacket[]>(
      `${ACCOUNT_ORDER_SELECT} WHERE o.id = ? AND o.dealer_id = ? LIMIT 1`,
      [id, userId],
    );
    const order = rows[0];
    if (!order) return reply.code(404).send({ error: { message: 'not_found' } });
    const itemMap = await accountOrderItems([id], locale);
    return {
      ...order,
      can_edit: canCustomerEditOrder(String(order.status), String(order.payment_status)),
      items: itemMap.get(id) || [],
    };
  });

  app.patch('/me/orders/:id', { preHandler: [requireAuth] }, async (req, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    const userId = requireUserId(req);
    const { id } = req.params as { id: string };
    const parsed = customerOrderUpdateSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(reply, 'invalid_update');
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT id, status, payment_status FROM orders WHERE id = ? AND dealer_id = ? LIMIT 1',
      [id, userId],
    );
    const order = rows[0];
    if (!order) return reply.code(404).send({ error: { message: 'not_found' } });
    if (!canCustomerEditOrder(String(order.status), String(order.payment_status))) {
      return reply.code(409).send({ error: { message: 'order_not_editable' } });
    }

    const { patches, values } = customerOrderPatches(parsed.data);
    if (!patches.length) return badRequest(reply, 'empty_update');
    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE orders SET ${patches.join(', ')}, updated_at = CURRENT_TIMESTAMP(3)
        WHERE id = ? AND dealer_id = ? AND status IN ('pending','confirmed') AND payment_status <> 'refunded'`,
      [...values, id, userId],
    );
    if (!result.affectedRows) return reply.code(409).send({ error: { message: 'order_not_editable' } });
    return { ok: true };
  });
}

export async function registerOrdersProjectAdmin(app: FastifyInstance) {
  app.get('/orders/summary', async () => {
    const [rows] = await pool.execute(
      `SELECT
         COUNT(*) AS orders_total,
         SUM(payment_status = 'paid') AS orders_paid,
         SUM(payment_status = 'refunded') AS orders_refunded,
         SUM(payment_status IN ('unpaid', 'pending')) AS orders_pending,
         SUM(payment_status = 'failed') AS orders_failed,
         COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total ELSE 0 END), 0) AS paid_amount,
         COALESCE(SUM(CASE WHEN payment_status = 'refunded' THEN total ELSE 0 END), 0) AS refund_amount
       FROM orders`,
    );
    const [row] = rows as Array<Record<string, unknown>>;
    return {
      orders_total: Number(row?.orders_total || 0),
      orders_paid: Number(row?.orders_paid || 0),
      orders_refunded: Number(row?.orders_refunded || 0),
      orders_pending: Number(row?.orders_pending || 0),
      orders_failed: Number(row?.orders_failed || 0),
      paid_amount: Number(row?.paid_amount || 0),
      refund_amount: Number(row?.refund_amount || 0),
    };
  });

  app.patch('/orders/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as OrderUpdateBody;
    const patches: string[] = [];
    const values: Array<string | null> = [];

    if (body.status !== undefined) {
      if (!ORDER_STATUSES.has(body.status)) return badRequest(reply, 'invalid_status');
      patches.push('status = ?');
      values.push(body.status);
    }

    if (body.payment_status !== undefined) {
      if (!PAYMENT_STATUSES.has(body.payment_status)) {
        return badRequest(reply, 'invalid_payment_status');
      }
      patches.push('payment_status = ?');
      values.push(body.payment_status);
    }

    if (body.admin_note !== undefined) {
      patches.push('notes = ?');
      values.push(nullable(body.admin_note));
    }

    const shippingFields = [
      'shipping_name',
      'shipping_phone',
      'shipping_address',
      'shipping_city',
      'shipping_district',
      'shipping_postal_code',
      'shipping_country',
      'shipping_carrier',
      'shipping_tracking_no',
      'shipped_at',
    ] as const;
    for (const field of shippingFields) {
      if (body[field] !== undefined) {
        patches.push(`${field} = ?`);
        values.push(nullable(body[field]));
      }
    }

    if (patches.length === 0) return badRequest(reply, 'empty_update');

    values.push(id);
    await pool.execute(
      `UPDATE orders SET ${patches.join(', ')}, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
      values,
    );

    const [rows] = await pool.execute(
      `
        SELECT o.id, o.dealer_id, u.full_name AS dealer_name, o.seller_id,
               su.full_name AS seller_name, o.status, o.total, o.notes, o.payment_method,
               o.payment_status, o.payment_ref,
               o.shipping_name, o.shipping_phone, o.shipping_address, o.shipping_city,
               o.shipping_district, o.shipping_postal_code, o.shipping_country,
               o.shipping_carrier, o.shipping_tracking_no, o.shipped_at,
               o.created_at, o.updated_at
          FROM orders o
          LEFT JOIN users u ON u.id = o.dealer_id
          LEFT JOIN users su ON su.id = o.seller_id
         WHERE o.id = ?
         LIMIT 1
      `,
      [id],
    );

    const [order] = rows as Record<string, unknown>[];
    if (!order) return reply.code(404).send({ error: { message: 'not_found' } });
    return order;
  });
}
