// =============================================================
// FILE: src/modules/contact/admin.controller.ts
// =============================================================
import type { FastifyRequest, FastifyReply } from 'fastify';
import { handleRouteError, sendNotFound } from '../_shared';
import { ContactListParamsSchema, ContactUpdateSchema, ContactReplySchema } from './validation';
import { repoListContacts, repoGetContactById, repoUpdateContact, repoDeleteContact } from './repository';
import { sendMailRaw, escapeMailHtml, wrapMailBody } from '../mail';

/** GET /admin/contacts */
export async function listContactsAdmin(req: FastifyRequest, reply: FastifyReply) {
  try {
    const parsed = ContactListParamsSchema.parse(req.query ?? {});
    const list = await repoListContacts(parsed);
    return reply.send(list);
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_list_contacts');
  }
}

/** GET /admin/contacts/:id */
export async function getContactAdmin(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const row = await repoGetContactById(id);
    if (!row) return sendNotFound(reply);
    return reply.send(row);
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_get_contact');
  }
}

/** PATCH /admin/contacts/:id */
export async function updateContactAdmin(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const data = ContactUpdateSchema.parse(req.body ?? {});
    const updated = await repoUpdateContact(id, data);
    if (!updated) return sendNotFound(reply);
    return reply.send(updated);
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_update_contact');
  }
}

/** DELETE /admin/contacts/:id */
export async function removeContactAdmin(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const ok = await repoDeleteContact(id);
    return reply.send({ ok });
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_delete_contact');
  }
}

/**
 * POST /admin/contacts/:id/reply
 * Iletisim mesajina admin tarafindan e-posta cevabi gonderir.
 * Mail Reply-To header'ı ile gonderilir → kullanici cevap yazarsa belirlenen adrese gider.
 * Gonderim sonrasi admin_note'a audit notu eklenir ve status "in_progress"a alinir.
 */
export async function replyContactAdmin(req: FastifyRequest, reply: FastifyReply) {
  try {
    const { id } = req.params as { id: string };
    const parsed = ContactReplySchema.parse(req.body ?? {});

    const row = await repoGetContactById(id);
    if (!row) return sendNotFound(reply);
    if (!row.email) {
      return reply.status(422).send({ error: { message: 'Iletisim mesajinda e-posta adresi bulunamadi' } });
    }

    const safeName = escapeMailHtml(row.name || row.email);
    const safeBody = escapeMailHtml(parsed.message).replace(/\n/g, '<br/>');
    const safeSubject = escapeMailHtml(row.subject || '');
    const safeOriginal = escapeMailHtml(row.message || '').replace(/\n/g, '<br/>');

    const html = wrapMailBody(`
      <p>Sayin ${safeName},</p>
      <div style="white-space:pre-wrap">${safeBody}</div>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0"/>
      <p style="color:#64748b;font-size:12px;margin:0 0 6px 0">Orijinal mesajiniz:</p>
      <div style="border-left:3px solid #cbd5e1;padding:8px 12px;color:#475569;font-size:13px">
        <div style="margin-bottom:6px"><strong>Konu:</strong> ${safeSubject}</div>
        <div>${safeOriginal}</div>
      </div>
    `);

    await sendMailRaw({
      to: row.email,
      subject: parsed.subject,
      html,
      text: parsed.message,
      ...(parsed.replyTo ? { replyTo: parsed.replyTo } : {}),
    });

    const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const auditLine = `[${sentAt}] Cevap gonderildi: ${parsed.subject}`;
    const newNote = row.admin_note ? `${row.admin_note}\n${auditLine}` : auditLine;

    const updated = await repoUpdateContact(id, {
      status: 'in_progress',
      admin_note: newNote.slice(0, 2000),
    });

    return reply.send({ ok: true, message: 'Cevap gonderildi', contact: updated });
  } catch (e) {
    return handleRouteError(reply, req, e, 'admin_reply_contact');
  }
}
