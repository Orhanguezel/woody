/** Read-only production acceptance for the Woody purchase measurement repair. */
import { env } from '../src/core/env';
import { pool } from '../src/db/client';

try {
  const [rows] = await pool.query<any[]>(
    `SELECT order_id FROM commerce_measurement_outbox
      WHERE destination='ga4' AND status='sent' AND event_name='purchase'
      ORDER BY sent_at DESC LIMIT 1`,
  );
  if (!rows[0]?.order_id) throw new Error('sent_purchase_missing');
  const response = await fetch(`http://127.0.0.1:${env.PORT}/api/v1/checkout/orders/${encodeURIComponent(rows[0].order_id)}/measurement`);
  const body = await response.json() as any;
  console.log(JSON.stringify({
    serverMeasurementConfigured: Boolean(env.GA4_MEASUREMENT_ID && env.GA4_API_SECRET),
    status: response.status,
    ready: body.ready === true,
    delivery: body.delivery,
    valuePresent: typeof body.purchase?.value === 'number',
    itemCount: Array.isArray(body.purchase?.items) ? body.purchase.items.length : null,
  }));
} finally {
  await pool.end();
}
