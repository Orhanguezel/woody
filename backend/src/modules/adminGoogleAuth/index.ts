// =============================================================
// Admin paneli "Google ile giris".
//
// Public Google girisi (POST /auth/google) herkese aciktir ve bilinmeyen
// e-postaya musteri hesabi acar. Admin ucu ise fail-closed: Google kimligi
// dogrulanir, e-posta ADMIN_GOOGLE_EMAILS izin listesinde VE veritabaninda
// admin rolune sahip olmalidir. Ancak o zaman ortak oturum akisi calisir.
// =============================================================
import type { FastifyInstance } from 'fastify';
import { OAuth2Client } from 'google-auth-library';
import type { RowDataPacket } from 'mysql2';
import { z } from 'zod';

import { pool } from '@/db/client';
import { googleToken } from '@shared/shared-backend/modules/auth/controller';
import { getGoogleSettings } from '@shared/shared-backend/modules/siteSettings';

const body = z.object({ id_token: z.string().min(20).max(4096) });
const client = new OAuth2Client();

/** Izin listesi env'den; bos ise ozellik kapalidir (varsayilan e-posta yok). */
export function adminGoogleAllowlist(): Set<string> {
  return new Set(
    String(process.env.ADMIN_GOOGLE_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

type RoleRow = RowDataPacket & { role: string };

async function isAdminUser(email: string): Promise<boolean> {
  const [rows] = await pool.query<RoleRow[]>(
    `SELECT ur.role FROM users u JOIN user_roles ur ON ur.user_id = u.id
      WHERE LOWER(u.email) = ? AND u.is_active = 1 AND ur.role = 'admin' LIMIT 1`,
    [email],
  );
  return rows.length > 0;
}

export async function registerAdminGoogleAuthPublic(api: FastifyInstance) {
  const limited = { config: { rateLimit: { max: 10, timeWindow: '5 minutes' } } };

  api.get('/auth/admin/google/config', async (_req, reply) => {
    const { clientId } = await getGoogleSettings();
    const enabled = Boolean(clientId) && adminGoogleAllowlist().size > 0;
    return reply.send({ enabled, client_id: enabled ? clientId : null });
  });

  api.post('/auth/admin/google', limited, async (req, reply) => {
    const parsed = body.safeParse(req.body ?? {});
    if (!parsed.success) return reply.code(400).send({ error: { message: 'invalid_body' } });

    const allow = adminGoogleAllowlist();
    const { clientId } = await getGoogleSettings();
    if (!clientId || allow.size === 0) {
      return reply.code(503).send({ error: { message: 'admin_google_login_disabled' } });
    }

    let email = '';
    try {
      const ticket = await client.verifyIdToken({ idToken: parsed.data.id_token, audience: clientId });
      const payload = ticket.getPayload();
      if (!payload?.email || !payload.email_verified) throw new Error('unverified');
      email = payload.email.toLowerCase();
    } catch {
      return reply.code(401).send({ error: { message: 'invalid_google_token' } });
    }

    if (!allow.has(email) || !(await isAdminUser(email))) {
      req.log.warn({ event: 'admin_google_login_denied', email }, 'admin_google_login_denied');
      return reply.code(403).send({ error: { message: 'admin_google_not_allowed' } });
    }

    req.log.info({ event: 'admin_google_login', email }, 'admin_google_login');
    // Kimlik ve yetki dogrulandi; kullanici mevcut oldugu icin ortak akis yeni hesap acmaz.
    return googleToken(req, reply);
  });
}
