import { afterEach, expect, spyOn, test } from 'bun:test';
import Fastify from 'fastify';
import jwt from '@fastify/jwt';
import { randomBytes } from 'node:crypto';
import { pool } from '@/db/client';
import { registerOrdersProjectPublic } from './router';

afterEach(() => { executeSpy?.mockRestore(); });
let executeSpy: ReturnType<typeof spyOn> | undefined;

async function fixture() {
  const app = Fastify();
  await app.register(jwt, { secret: randomBytes(32).toString('hex') });
  await registerOrdersProjectPublic(app);
  return { app, headers: { authorization: `Bearer ${app.jwt.sign({ sub: 'customer-a' })}` } };
}

test('anonymous users cannot list, read or update orders', async () => {
  const { app } = await fixture();
  try {
    for (const method of ['GET', 'PATCH'] as const) {
      expect((await app.inject({ method, url: '/me/orders/order-b' })).statusCode).toBe(401);
    }
    expect((await app.inject({ url: '/me/orders' })).statusCode).toBe(401);
  } finally { await app.close(); }
});

test('foreign orders return 404 and all queries bind the authenticated owner', async () => {
  executeSpy = spyOn(pool, 'execute').mockResolvedValue([[], []]);
  const { app, headers } = await fixture();
  try {
    for (const method of ['GET', 'PATCH'] as const) {
      const response = await app.inject({ method, url: '/me/orders/order-b', headers,
        ...(method === 'PATCH' ? { payload: { shipping_city: 'Ankara' } } : {}) });
      expect(response.statusCode).toBe(404);
    }
    for (const [sql, params] of executeSpy.mock.calls) {
      expect(String(sql)).toContain('dealer_id = ?');
      expect(params).toEqual(['order-b', 'customer-a']);
    }
  } finally { await app.close(); }
});

test('concurrent shipping transition rejects the conditional address update', async () => {
  executeSpy = spyOn(pool, 'execute')
    .mockResolvedValueOnce([[{ id: 'order-a', status: 'confirmed', payment_status: 'paid' }], []])
    .mockResolvedValueOnce([{ affectedRows: 0 }, []]);
  const { app, headers } = await fixture();
  try {
    const response = await app.inject({ method: 'PATCH', url: '/me/orders/order-a', headers,
      payload: { shipping_city: 'Ankara' } });
    expect(response.statusCode).toBe(409);
    const [sql, params] = executeSpy.mock.calls[1];
    expect(sql).toContain("status IN ('pending','confirmed')");
    expect(sql).toContain("payment_status <> 'refunded'");
    expect(params).toEqual(['Ankara', 'order-a', 'customer-a']);
  } finally { await app.close(); }
});

test('valid customer edit succeeds without touching payment or internal notes', async () => {
  executeSpy = spyOn(pool, 'execute')
    .mockResolvedValueOnce([[{ id: 'order-a', status: 'confirmed', payment_status: 'paid' }], []])
    .mockResolvedValueOnce([{ affectedRows: 1 }, []]);
  const { app, headers } = await fixture();
  try {
    const response = await app.inject({ method: 'PATCH', url: '/me/orders/order-a', headers,
      payload: { shipping_city: 'Ankara' } });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    const setClause = String(executeSpy.mock.calls[1][0]).split('WHERE')[0];
    expect(setClause).not.toContain('notes');
    expect(setClause).not.toContain('payment');
    expect(setClause).not.toContain('total');
  } finally { await app.close(); }
});
