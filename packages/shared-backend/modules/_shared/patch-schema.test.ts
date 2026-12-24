import { expect, test } from 'bun:test';
import Fastify from 'fastify';
import { z } from 'zod';
import { signupBody } from '../auth/validation';
import { patchOf } from './patch-schema';
import { fromZodSchema } from './swagger';

test('kısmi güncelleme gönderilmeyen alanı varsayılanla doldurmaz', () => {
  const schema = patchOf(z.object({ name: z.string().min(1), currency: z.enum(['TRY', 'USD']).default('USD'), city: z.string().nullable().default('Bonn') }).strict());
  expect(schema.parse({})).toEqual({});
  expect(schema.parse({ name: 'A' })).toEqual({ name: 'A' });
  expect(schema.parse({ city: null })).toEqual({ city: null });
  expect(schema.safeParse({ currency: 'XXX' }).success).toBe(false);
  expect(schema.safeParse({ unknown: 1 }).success).toBe(false);
});

test('dönüşümden önceki varsayılan ve kural kısmi güncellemede de doğru çalışır', () => {
  const schema = patchOf(z.object({
    ids: z.array(z.string()).default([]).transform((list) => list.map((id) => ({ id }))),
    note: z.string().default('yok').refine((value) => value !== 'yasak'),
  }));
  expect(schema.parse({})).toEqual({});
  expect(schema.parse({ ids: ['a'] })).toEqual({ ids: [{ id: 'a' }] });
  expect(schema.safeParse({ note: 'yasak' }).success).toBe(false);
});

test('zod gövdesi Fastify doğrulamasında çalışır', async () => {
  const app = Fastify();
  app.post('/signup', { schema: { body: fromZodSchema(signupBody, 'SignupBody') } }, async () => ({ ok: true }));
  const send = (payload: object) => app.inject({ method: 'POST', url: '/signup', payload }).then((r) => r.statusCode);
  expect(await send({ email: 'a@example.com', password: 'unit-test-1', rules_accepted: true })).toBe(200);
  expect(await send({ password: 'unit-test-1', rules_accepted: true })).toBe(400);
  await app.close();
});
