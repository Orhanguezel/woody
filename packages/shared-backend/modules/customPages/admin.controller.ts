import type { FastifyReply, FastifyRequest } from 'fastify';
import { handleRouteError, sendNotFound } from '../_shared';
import { createSchema, listQuerySchema, reorderSchema, updateSchema } from './validation';
import { getRuntimeDefaultLocale } from '../../core/i18n';
import {
  repoCreateCustomPage,
  repoDeleteCustomPage,
  repoGetCustomPageById,
  repoGetCustomPageBySlug,
  repoListCustomPages,
  repoReorderCustomPages,
  repoUpdateCustomPage,
} from './repository';

function normalizePage(row: any) {
  if (!row) return row;
  const p = { ...row };
  if (typeof p.images === 'string') { try { p.images = JSON.parse(p.images); } catch { /* ignore */ } }
  if (!Array.isArray(p.images)) p.images = [];
  if (typeof p.storage_image_ids === 'string') { try { p.storage_image_ids = JSON.parse(p.storage_image_ids); } catch { /* ignore */ } }
  if (!Array.isArray(p.storage_image_ids)) p.storage_image_ids = [];
  return p;
}

export async function adminListPages(req: FastifyRequest, reply: FastifyReply) {
  try {
    const params = listQuerySchema.parse(req.query ?? {});
    const rows = await repoListCustomPages(params);
    return reply.send(rows.map(normalizePage));
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_custom_pages_list');
  }
}

export async function adminGetPage(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const locale = (req.query as { locale?: string } | undefined)?.locale ?? getRuntimeDefaultLocale();
    const row = await repoGetCustomPageById(id, locale);
    if (!row) return sendNotFound(reply);
    return reply.send(normalizePage(row));
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_custom_page_get');
  }
}

/** GET /admin/custom-pages/by-slug/:slug — admin scope: is_published filtresi YOK (taslak da doner) */
export async function adminGetPageBySlug(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { slug } = req.params as { slug: string };
    const locale = (req.query as { locale?: string } | undefined)?.locale ?? getRuntimeDefaultLocale();
    const row = await repoGetCustomPageBySlug(slug, locale);
    if (!row) return sendNotFound(reply);
    return reply.send(normalizePage(row));
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_custom_page_get_by_slug');
  }
}

export async function adminCreatePage(req: FastifyRequest, reply: FastifyReply) {
  try {
    const data = createSchema.parse(req.body ?? {});
    const { id } = await repoCreateCustomPage(data);
    const row = await repoGetCustomPageById(id, data.locale);
    return reply.code(201).send(normalizePage(row));
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_custom_page_create');
  }
}

export async function adminUpdatePage(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const data = updateSchema.parse(req.body ?? {});
    const existing = await repoGetCustomPageById(id, data.locale);
    if (!existing) return sendNotFound(reply);
    await repoUpdateCustomPage(id, data);
    return reply.send(normalizePage(await repoGetCustomPageById(id, data.locale)));
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_custom_page_update');
  }
}

export async function adminDeletePage(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    // Silme dile BAGLI DEGILDIR: kayit hangi dilde girilmis olursa olsun
    // silinebilmelidir. Sabit 'tr' kontrolu, Ingilizce girilmis bir sayfanin
    // asla silinememesine yol aciyordu.
    const locale = (req.query as { locale?: string } | undefined)?.locale;
    const existing = (locale ? await repoGetCustomPageById(id, locale) : null)
      ?? await repoGetCustomPageById(id);
    if (!existing) return sendNotFound(reply);
    await repoDeleteCustomPage(id);
    return reply.send({ ok: true });
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_custom_page_delete');
  }
}

export async function adminReorderPages(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { items } = reorderSchema.parse(req.body ?? {});
    await repoReorderCustomPages(items);
    return reply.send({ ok: true });
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_custom_page_reorder');
  }
}
