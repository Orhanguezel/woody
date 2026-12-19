import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import {
  deleteSitemap,
  getAnalytics,
  getPageQueries,
  inspectUrl,
  listSitemaps,
  listSites,
  submitSitemap,
} from './api';
import {
  buildGoogleAuthUrl,
  disconnectGoogle,
  exchangeGoogleCode,
  getClientSummary,
  getGscStatus,
  updateGoogleClient,
} from './google';
import { getIndexReport, getRefreshJob, startRefresh } from './report';
import { inspectGscEntity, listGscEntityIndex } from './service';

const entityType = z.enum(['blog', 'product']);
const locale = z.string().trim().toLowerCase().regex(/^[a-z]{2}(?:-[a-z]{2})?$/).max(8);
const entityQuery = z.object({ type: entityType, locale });
const entityBody = entityQuery.extend({ slug: z.string().trim().min(1).max(255) });

const siteUrl = z.string().trim().max(255).optional();
const rangeQuery = z.object({
  range: z.enum(['LAST_7_DAYS', 'LAST_28_DAYS', 'LAST_3_MONTHS']).optional().default('LAST_28_DAYS'),
  type: z.enum(['web', 'image', 'video', 'news']).optional().default('web'),
  site_url: siteUrl,
});
const pageQuery = rangeQuery.extend({ page: z.string().url().max(1000) });
const siteQuery = z.object({ site_url: siteUrl });
const sitemapBody = z.object({ feedpath: z.string().trim().url().max(1000), site_url: siteUrl });
const inspectBody = z.object({ url: z.string().trim().url().max(1000), site_url: siteUrl });
const refreshBody = z.object({
  limit: z.number().int().min(1).max(1000).optional().default(200),
  stale_days: z.number().int().min(0).max(90).optional().default(1),
  force: z.boolean().optional().default(false),
  urls: z.array(z.string().url().max(1000)).max(50).optional(),
});
const clientBody = z
  .object({
    // Tarayici otomatik doldurmasi e-posta yazabiliyor; yalniz gercek OAuth istemci kimligi kabul.
    client_id: z
      .string()
      .trim()
      .max(200)
      .regex(/^$|\.apps\.googleusercontent\.com$/, 'client_id_invalid')
      .optional(),
    client_secret: z.string().trim().max(200).optional(),
    site: z.string().trim().max(255).optional(),
    service_account_json: z.string().max(10_000).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: 'at_least_one_field_required',
  });
const exchangeBody = z.object({
  code: z.string().trim().min(8).max(2000),
  state: z.string().trim().min(8).max(200),
});

const strict = { config: { rateLimit: { max: 10, timeWindow: '5 minutes' } } };

function invalid(reply: FastifyReply, detail: unknown) {
  return reply.code(400).send({ error: { message: 'invalid_gsc_request', detail } });
}

/** Google hatasini panelde okunur mesajla dondur; yetki/baglanti eksigi 409. */
function fail(req: FastifyRequest, reply: FastifyReply, error: unknown, event: string) {
  const message = error instanceof Error ? error.message : event;
  req.log.warn({ err: error, event }, event);
  const status = /google_oauth_missing|google_not_connected|google_oauth_client_missing|state_mismatch/.test(message) ? 409 : 502;
  return reply.code(status).send({ error: { message } });
}

export async function registerSearchConsoleAdmin(app: FastifyInstance) {
  app.get('/search-console/status', async (_req, reply) => reply.send(await getGscStatus()));

  app.get('/search-console/sites', async (req, reply) => {
    try {
      return reply.send(await listSites());
    } catch (error) {
      return fail(req, reply, error, 'gsc_sites_failed');
    }
  });

  app.get('/search-console/analytics', async (req, reply) => {
    const parsed = rangeQuery.safeParse(req.query || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    try {
      return reply.send(await getAnalytics(parsed.data.range, parsed.data.type, parsed.data.site_url));
    } catch (error) {
      return fail(req, reply, error, 'gsc_analytics_failed');
    }
  });

  app.get('/search-console/page-queries', async (req, reply) => {
    const parsed = pageQuery.safeParse(req.query || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    const q = parsed.data;
    try {
      return reply.send(await getPageQueries(q.range, q.type, q.page, q.site_url));
    } catch (error) {
      return fail(req, reply, error, 'gsc_page_queries_failed');
    }
  });

  app.get('/search-console/sitemaps', async (req, reply) => {
    const parsed = siteQuery.safeParse(req.query || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    try {
      return reply.send(await listSitemaps(parsed.data.site_url));
    } catch (error) {
      return fail(req, reply, error, 'gsc_sitemaps_failed');
    }
  });

  app.post('/search-console/sitemaps', strict, async (req, reply) => {
    const parsed = sitemapBody.safeParse(req.body || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    try {
      return reply.send(await submitSitemap(parsed.data.feedpath, parsed.data.site_url));
    } catch (error) {
      return fail(req, reply, error, 'gsc_sitemap_submit_failed');
    }
  });

  app.delete('/search-console/sitemaps', strict, async (req, reply) => {
    const parsed = sitemapBody.safeParse(req.body || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    try {
      return reply.send(await deleteSitemap(parsed.data.feedpath, parsed.data.site_url));
    } catch (error) {
      return fail(req, reply, error, 'gsc_sitemap_delete_failed');
    }
  });

  app.post('/search-console/inspect', async (req, reply) => {
    const parsed = inspectBody.safeParse(req.body || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    try {
      return reply.send(await inspectUrl(parsed.data.url, parsed.data.site_url));
    } catch (error) {
      return fail(req, reply, error, 'gsc_inspect_failed');
    }
  });

  app.get('/search-console/index-report', async (req, reply) => {
    try {
      return reply.send(await getIndexReport());
    } catch (error) {
      return fail(req, reply, error, 'gsc_index_report_failed');
    }
  });

  app.get('/search-console/index/job', async (_req, reply) => reply.send(getRefreshJob()));

  app.post('/search-console/index/refresh', strict, async (req, reply) => {
    const parsed = refreshBody.safeParse(req.body || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    const b = parsed.data;
    try {
      return reply.send(
        await startRefresh(app, { limit: b.limit, staleDays: b.stale_days, force: b.force, urls: b.urls, trigger: 'manual' }),
      );
    } catch (error) {
      return fail(req, reply, error, 'gsc_index_refresh_failed');
    }
  });

  app.get('/search-console/entity-index', async (req, reply) => {
    const parsed = entityQuery.safeParse(req.query || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    return reply.send(await listGscEntityIndex(parsed.data.type, parsed.data.locale));
  });

  app.post('/search-console/entity-inspect', async (req, reply) => {
    const parsed = entityBody.safeParse(req.body || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    try {
      return reply.send(await inspectGscEntity(parsed.data.type, parsed.data.locale, parsed.data.slug));
    } catch (error) {
      req.log.error({ err: error, event: 'gsc_entity_inspect_failed' }, 'gsc_entity_inspect_failed');
      const message = error instanceof Error ? error.message : 'gsc_entity_inspect_failed';
      const status = message === 'entity_not_found' ? 404 : 502;
      return reply.code(status).send({ error: { message } });
    }
  });

  // ---- Google baglantisi ----
  app.get('/search-console/google/client', async (_req, reply) => reply.send(await getClientSummary()));

  app.put('/search-console/google/client', strict, async (req, reply) => {
    const parsed = clientBody.safeParse(req.body || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    const b = parsed.data;
    try {
      return reply.send(
        await updateGoogleClient({
          clientId: b.client_id,
          clientSecret: b.client_secret,
          site: b.site,
          serviceAccountJson: b.service_account_json,
        }),
      );
    } catch (error) {
      return reply.code(400).send({ error: { message: error instanceof Error ? error.message : 'invalid_client' } });
    }
  });

  app.get('/search-console/google/auth-url', async (req, reply) => {
    try {
      return reply.send(await buildGoogleAuthUrl());
    } catch (error) {
      return fail(req, reply, error, 'gsc_google_auth_url_failed');
    }
  });

  app.post('/search-console/google/exchange', strict, async (req, reply) => {
    const parsed = exchangeBody.safeParse(req.body || {});
    if (!parsed.success) return invalid(reply, parsed.error.flatten());
    try {
      return reply.send(await exchangeGoogleCode(parsed.data.code, parsed.data.state));
    } catch (error) {
      return fail(req, reply, error, 'gsc_google_exchange_failed');
    }
  });

  app.post('/search-console/google/disconnect', strict, async (req, reply) => {
    try {
      return reply.send(await disconnectGoogle());
    } catch (error) {
      return fail(req, reply, error, 'gsc_google_disconnect_failed');
    }
  });
}
