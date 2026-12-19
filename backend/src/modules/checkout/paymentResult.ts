import { randomUUID } from 'crypto';
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { env } from '@/core/env';
import { pool } from '@/db/client';

export function chooseCommerceMeasurementDestination(
  attribution: {consent_state?: unknown;ga_client_id?: unknown} | undefined,
  serverConfigured: boolean,
): 'ga4' | 'ga4_browser' {
  if (!serverConfigured) return 'ga4_browser';
  return attribution?.consent_state === 'granted' && String(attribution.ga_client_id || '').trim()
    ? 'ga4'
    : 'ga4_browser';
}

async function measurementDestination(connection: PoolConnection, orderId: string): Promise<'ga4' | 'ga4_browser'> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT consent_state,ga_client_id FROM order_attribution WHERE order_id=? LIMIT 1`,
    [orderId],
  );
  return chooseCommerceMeasurementDestination(
    rows[0] as {consent_state?: unknown;ga_client_id?: unknown} | undefined,
    Boolean(env.GA4_API_SECRET && env.GA4_MEASUREMENT_ID),
  );
}

export async function markPaymentResult(
  orderId: string,
  paymentRef: string,
  paid: boolean,
  callbackPayload: unknown,
): Promise<boolean> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute<ResultSetHeader>(
      `
        UPDATE orders
           SET payment_status = ?, status = ?, updated_at = CURRENT_TIMESTAMP(3)
         WHERE id = ? AND payment_ref = ? AND payment_status IN ('pending','failed','unpaid')
      `,
      [paid ? 'paid' : 'failed', paid ? 'confirmed' : 'pending', orderId, paymentRef],
    );
    const newlyPaid = paid && result.affectedRows === 1;
    if (result.affectedRows === 0) {
      await connection.commit();
      return false;
    }
    await connection.execute(
      `
        UPDATE payment_attempts
           SET status = ?, callback_payload = ?, updated_at = CURRENT_TIMESTAMP(3)
         WHERE payment_ref = ?
      `,
      [paid ? 'succeeded' : 'failed', JSON.stringify(callbackPayload), paymentRef],
    );
    if (newlyPaid) {
      const destination = await measurementDestination(connection, orderId);
      await connection.execute(
        `
          INSERT IGNORE INTO commerce_measurement_outbox
            (id, order_id, destination, event_name, status, next_attempt_at)
          VALUES (?, ?, ?, 'purchase', 'pending', CURRENT_TIMESTAMP(3))
        `,
        [randomUUID(), orderId, destination],
      );
    }
    await connection.commit();
    return newlyPaid;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
