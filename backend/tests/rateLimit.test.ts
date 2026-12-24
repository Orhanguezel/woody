import { describe, expect, it } from 'bun:test';
import rateLimit from '@fastify/rate-limit';
import fastify from 'fastify';

import { isInternalRequest } from '../src/core/rateLimit';

async function statuses(headers: Record<string, string>, remoteAddress: string) {
  const app = fastify({ trustProxy: true });
  await app.register(rateLimit, { max: 2, timeWindow: '1 minute', allowList: isInternalRequest });
  app.get('/', async () => 'ok');
  const out: number[] = [];
  for (let i = 0; i < 4; i += 1) out.push((await app.inject({ url: '/', headers, remoteAddress })).statusCode);
  await app.close();
  return out;
}

describe('site içi istekler ve kota', () => {
  it('sunucunun kendi SSR isteği sınıra takılmaz', async () => {
    expect(await statuses({}, '127.0.0.1')).toEqual([200, 200, 200, 200]);
  });
  it('nginx üzerinden gelen ziyaretçi sınırlanır', async () => {
    expect(await statuses({ 'x-forwarded-for': '203.0.113.7' }, '127.0.0.1')).toEqual([200, 200, 429, 429]);
  });
  it('başlıkla yerel adres uyduran ya da doğrudan dışarıdan gelen sınırlanır', async () => {
    expect(await statuses({ 'x-forwarded-for': '127.0.0.1' }, '127.0.0.1')).toEqual([200, 200, 429, 429]);
    expect(await statuses({}, '203.0.113.7')).toEqual([200, 200, 429, 429]);
  });
});
