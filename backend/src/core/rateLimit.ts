import type { FastifyRequest } from 'fastify';

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * Site sunucusunun kendi istekleri (SSR) dakikalık kotaya girmez.
 * nginx dış isteklere her zaman X-Forwarded-For ekler; başlıksız ve yerel soketten
 * gelen istek yalnız aynı makinedeki sunucudan olabilir. `req.ip` kullanılmaz:
 * trustProxy açıkken istemci o değeri başlıkla uydurabilir.
 */
export function isInternalRequest(request: Pick<FastifyRequest, 'headers' | 'socket'>): boolean {
  return !request.headers['x-forwarded-for'] && LOOPBACK.has(request.socket.remoteAddress ?? '');
}
