// =============================================================
// Search Console — Google kimligi. Iki yol:
//  1) Servis hesabi (onerilen): JSON anahtar panele yapistirilir, hesap
//     e-postasi GSC mulkune kullanici olarak eklenir. Suresi dolmaz.
//  2) Panel ici OAuth: Google hesabiyla bagla/kes (refresh token).
//
// Kimlik bilgileri site_settings'te durur; secret, refresh token ve servis
// hesabi anahtari secretBox ile SIFRELI yazilir (mysqldump yedegi calisan
// bir Google kimligi tasimasin). Yalniz Search Console kapsami istenir.
// =============================================================
import { createSign, randomBytes, randomUUID } from 'crypto';
import type { RowDataPacket } from 'mysql2';

import { env } from '@/core/env';
import { isSealed, maskSecret, openSecret, sealSecret } from '@/core/secretBox';
import { pool } from '@/db/client';

const SECRET_PURPOSE = 'gsc-oauth';
export const GSC_OAUTH_SCOPE = 'https://www.googleapis.com/auth/webmasters';

const KEYS = {
  clientId: 'gsc_oauth_client_id',
  clientSecret: 'gsc_oauth_client_secret',
  refreshToken: 'gsc_oauth_refresh_token',
  connectedAt: 'gsc_oauth_connected_at',
  serviceAccount: 'gsc_service_account',
  site: 'gsc_site_url',
  publicBaseUrl: 'public_base_url',
} as const;

const SEALED_KEYS = new Set<string>([KEYS.clientSecret, KEYS.refreshToken, KEYS.serviceAccount]);

type SettingRow = RowDataPacket & { key: string; value: string };

function settingValue(key: string, raw: string | null | undefined): string {
  if (!raw) return '';
  let value = raw.trim();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'string') value = parsed.trim();
  } catch {
    value = value.replace(/^"|"$/g, '');
  }
  if (SEALED_KEYS.has(key) && isSealed(value)) return openSecret(SECRET_PURPOSE, value) ?? '';
  return value;
}

async function readSettings(): Promise<Map<string, string>> {
  const keys = Object.values(KEYS);
  const [rows] = await pool.query<SettingRow[]>(
    `SELECT \`key\`, value FROM site_settings WHERE locale = '*' AND \`key\` IN (${keys.map(() => '?').join(', ')})`,
    keys,
  );
  return new Map(rows.map((row) => [row.key, settingValue(row.key, row.value)]));
}

async function writeSetting(key: string, value: string) {
  const stored = value && SEALED_KEYS.has(key) ? sealSecret(SECRET_PURPOSE, value) : value;
  await pool.execute(
    `INSERT INTO site_settings (id, \`key\`, locale, value)
     VALUES (?, ?, '*', ?)
     ON DUPLICATE KEY UPDATE value = VALUES(value), updated_at = CURRENT_TIMESTAMP(3)`,
    [randomUUID(), key, JSON.stringify(stored)],
  );
}

function siteToOrigin(site: string, publicBaseUrl: string): string {
  if (publicBaseUrl) return publicBaseUrl.replace(/\/+$/, '');
  if (site.startsWith('sc-domain:')) return `https://${site.slice('sc-domain:'.length).replace(/\/+$/, '')}`;
  return site.replace(/\/+$/, '');
}

function defaultSite(): string {
  const host = env.FRONTEND_URL.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '');
  return host ? `sc-domain:${host}` : '';
}

type ServiceAccount = { client_email: string; private_key: string; token_uri?: string };

export function parseServiceAccount(raw: string): ServiceAccount | null {
  if (!raw) return null;
  try {
    const sa = JSON.parse(raw) as Partial<ServiceAccount> & { type?: string };
    if (!sa.client_email || !sa.private_key?.includes('PRIVATE KEY')) return null;
    return { client_email: sa.client_email, private_key: sa.private_key, token_uri: sa.token_uri };
  } catch {
    return null;
  }
}

export async function getGoogleConfig() {
  const settings = await readSettings();
  const site = settings.get(KEYS.site) || defaultSite();
  return {
    serviceAccount: parseServiceAccount(settings.get(KEYS.serviceAccount) || ''),
    clientId: settings.get(KEYS.clientId) || '',
    clientSecret: settings.get(KEYS.clientSecret) || '',
    refreshToken: settings.get(KEYS.refreshToken) || '',
    connectedAt: settings.get(KEYS.connectedAt) || '',
    site,
    origin: siteToOrigin(site, settings.get(KEYS.publicBaseUrl) || ''),
  };
}

let tokenCache: { token: string; expiresAt: number } | null = null;

export function resetGoogleTokenCache() {
  tokenCache = null;
}

function serviceAccountAssertion(sa: ServiceAccount): string {
  const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: sa.client_email,
    scope: GSC_OAUTH_SCOPE,
    aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url');
  return `${unsigned}.${signature}`;
}

export async function getGoogleAccessToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now()) return tokenCache.token;
  const config = await getGoogleConfig();
  let grant: URLSearchParams;
  if (config.serviceAccount) {
    grant = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: serviceAccountAssertion(config.serviceAccount),
    });
  } else if (config.clientId && config.clientSecret && config.refreshToken) {
    grant = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
    });
  } else {
    throw new Error('google_oauth_missing');
  }
  const response = await fetch(config.serviceAccount?.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: grant,
  });
  const body = (await response.json().catch(() => null)) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  } | null;
  if (!response.ok || !body?.access_token) {
    throw new Error(body?.error_description || body?.error || 'google_oauth_failed');
  }
  // Google 3600 sn verir; bir dakika erken yenile.
  tokenCache = { token: body.access_token, expiresAt: Date.now() + Math.max(60, (body.expires_in ?? 3600) - 60) * 1000 };
  return body.access_token;
}

let statusCache: { connected: boolean; error: string; expiresAt: number } | null = null;

/** Token alinabiliyor VE hesabin mulke yetkisi var mi? (servis hesabi GSC'ye eklenmemis olabilir) */
async function probeSiteAccess(site: string): Promise<void> {
  const token = await getGoogleAccessToken();
  const response = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(response.status === 403 || response.status === 404 ? 'site_permission_missing' : `gsc_http_${response.status}`);
}

export async function getGscStatus() {
  const config = await getGoogleConfig();
  const mode = config.serviceAccount ? 'service_account' : config.refreshToken ? 'oauth' : null;
  const base = {
    site: config.site,
    auth_mode: mode,
    service_account_email: config.serviceAccount?.client_email ?? null,
    has_client: Boolean(config.clientId && config.clientSecret),
    connected_at: config.connectedAt || null,
  };
  if (!mode) {
    return { ...base, connected: false, error: config.clientId ? 'not_connected' : 'client_missing' };
  }
  if (!statusCache || statusCache.expiresAt <= Date.now()) {
    let connected = false;
    let error = '';
    try {
      await probeSiteAccess(config.site);
      connected = true;
    } catch (err) {
      // Ayarlarin dolu olmasi tek basina yetki kaniti degildir (silinmis OAuth, GSC'ye eklenmemis hesap).
      error = err instanceof Error ? err.message : 'google_oauth_failed';
    }
    statusCache = { connected, error, expiresAt: Date.now() + (connected ? 5 : 1) * 60_000 };
  }
  return { ...base, connected: statusCache.connected, error: statusCache.error || null };
}

function invalidateStatus() {
  statusCache = null;
  tokenCache = null;
}

// ---------------- Panel ici OAuth akisi ----------------

export function callbackUri(): string {
  return `${env.FRONTEND_URL.replace(/\/+$/, '')}/admin/google-connect/callback`;
}

// state tek surec icinde tutulur (PM2 fork, tek ornek); 10 dk gecerli.
const pendingStates = new Map<string, number>();

export async function buildGoogleAuthUrl() {
  const { clientId } = await getGoogleConfig();
  if (!clientId) throw new Error('google_oauth_client_missing');
  const now = Date.now();
  for (const [key, exp] of pendingStates) if (exp < now) pendingStates.delete(key);
  const state = randomBytes(18).toString('base64url');
  pendingStates.set(state, now + 10 * 60_000);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUri(),
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    scope: GSC_OAUTH_SCOPE,
    state,
  });
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, callback_uri: callbackUri() };
}

export async function exchangeGoogleCode(code: string, state: string) {
  const exp = pendingStates.get(state);
  pendingStates.delete(state);
  if (!exp || exp < Date.now()) throw new Error('google_oauth_state_mismatch');

  const { clientId, clientSecret } = await getGoogleConfig();
  if (!clientId || !clientSecret) throw new Error('google_oauth_client_missing');
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: code.trim(),
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: callbackUri(),
      grant_type: 'authorization_code',
    }),
  });
  const body = (await response.json().catch(() => null)) as {
    refresh_token?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  } | null;
  if (!response.ok || !body?.refresh_token) {
    throw new Error(`google_oauth: ${body?.error_description ?? body?.error ?? 'no_refresh_token'}`);
  }
  await writeSetting(KEYS.refreshToken, body.refresh_token);
  await writeSetting(KEYS.connectedAt, new Date().toISOString());
  invalidateStatus();
  return { ok: true as const, scopes: (body.scope ?? '').split(/\s+/).filter(Boolean) };
}

export async function disconnectGoogle() {
  const { refreshToken } = await getGoogleConfig();
  let revoked = false;
  if (refreshToken) {
    const response = await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(refreshToken)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }).catch(() => null);
    revoked = Boolean(response?.ok);
  }
  await writeSetting(KEYS.refreshToken, '');
  await writeSetting(KEYS.connectedAt, '');
  invalidateStatus();
  return { ok: true as const, revoked };
}

export async function updateGoogleClient(input: {
  clientId?: string;
  clientSecret?: string;
  site?: string;
  serviceAccountJson?: string;
}) {
  if (input.serviceAccountJson !== undefined) {
    const raw = input.serviceAccountJson.trim();
    if (raw && !parseServiceAccount(raw)) throw new Error('service_account_invalid');
    await writeSetting(KEYS.serviceAccount, raw);
  }
  if (input.clientId !== undefined) await writeSetting(KEYS.clientId, input.clientId);
  if (input.clientSecret !== undefined) await writeSetting(KEYS.clientSecret, input.clientSecret);
  if (input.site !== undefined) await writeSetting(KEYS.site, input.site);
  invalidateStatus();
  return getClientSummary();
}

/** Panel ekranina donen ozet — secret asla tam donmez. */
export async function getClientSummary() {
  const config = await getGoogleConfig();
  return {
    service_account_email: config.serviceAccount?.client_email ?? '',
    client_id: config.clientId,
    client_secret_preview: maskSecret(config.clientSecret),
    site: config.site,
    callback_uri: callbackUri(),
  };
}
