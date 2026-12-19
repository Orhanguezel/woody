// modules/analytics/admin.routes.ts
// Admin analytics routes. Guards are applied by the host app's admin group.
// Per-project behaviour (intent paths, funnel steps) comes from AnalyticsOptions.

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { repoGetAnalyticsOverview } from './repo-overview';
import {
  repoGetAdsAttribution,
  repoGetAdsDaily,
  repoGetDeviceDaily,
  repoGetFunnel,
  repoGetHeatmap,
  repoGetRetention,
} from './repo-extra';
import type { AnalyticsOptions } from './types';

function rangeOf(req: FastifyRequest): string | undefined {
  return (req.query as { range?: string }).range;
}

export async function registerAnalyticsAdmin(adminApi: FastifyInstance, options: AnalyticsOptions = {}) {
  adminApi.get('/analytics/overview', async (req: FastifyRequest, reply: FastifyReply) =>
    reply.send(await repoGetAnalyticsOverview(options, rangeOf(req))),
  );

  adminApi.get('/analytics/ads-attribution', async (req: FastifyRequest, reply: FastifyReply) =>
    reply.send(await repoGetAdsAttribution(rangeOf(req))),
  );

  adminApi.get('/analytics/ads-daily', async (req: FastifyRequest, reply: FastifyReply) =>
    reply.send(await repoGetAdsDaily(rangeOf(req))),
  );

  adminApi.get('/analytics/device-daily', async (req: FastifyRequest, reply: FastifyReply) =>
    reply.send(await repoGetDeviceDaily(rangeOf(req))),
  );

  adminApi.get('/analytics/funnel', async (req: FastifyRequest, reply: FastifyReply) =>
    reply.send(await repoGetFunnel(options, rangeOf(req))),
  );

  adminApi.get('/analytics/retention', async (req: FastifyRequest, reply: FastifyReply) =>
    reply.send(await repoGetRetention(rangeOf(req))),
  );

  adminApi.get('/analytics/heatmap', async (req: FastifyRequest, reply: FastifyReply) =>
    reply.send(await repoGetHeatmap(rangeOf(req))),
  );
}
