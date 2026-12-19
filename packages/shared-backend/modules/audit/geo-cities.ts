// =============================================================
// FILE: src/modules/audit/geo-cities.ts
// Country/city breakdown from audit_request_logs. LOCAL (sunucu-içi) hariç.
// =============================================================

import type { RowDataPacket } from 'mysql2';
import { getPool } from '../../db/client';

export type AuditGeoTrafficKind = 'all' | 'human' | 'bot';

export interface AuditGeoCityRow {
  country: string;
  city: string;
  hits: number;
  uniqueIps: number;
  botHits: number;
}

export interface AuditGeoCitiesResult {
  days: number;
  traffic: AuditGeoTrafficKind;
  items: AuditGeoCityRow[];
}

const BOT_UA_SQL =
  "LOWER(COALESCE(user_agent, '')) REGEXP 'bot|crawler|spider|slurp|facebookexternalhit|whatsapp|telegrambot|googlebot|bingbot|yandex|headless|lighthouse'";

interface GeoCityRowPacket extends RowDataPacket {
  country: string | null;
  city: string | null;
  hits: number | string;
  uniqueIps: number | string;
  botHits: number | string;
}

function parseDays(value: unknown): number {
  const raw = Number(value ?? 30);
  if (!Number.isFinite(raw)) return 30;
  return Math.min(90, Math.max(1, Math.trunc(raw)));
}

function parseTrafficKind(value: unknown): AuditGeoTrafficKind {
  return value === 'human' || value === 'bot' ? value : 'all';
}

function n(value: unknown): number {
  return Number(value ?? 0) || 0;
}

export async function repoGetAuditGeoCities(q: {
  days?: unknown;
  traffic?: unknown;
}): Promise<AuditGeoCitiesResult> {
  const days = parseDays(q.days);
  const traffic = parseTrafficKind(q.traffic);
  const trafficSql =
    traffic === 'bot' ? `AND ${BOT_UA_SQL}` : traffic === 'human' ? `AND NOT (${BOT_UA_SQL})` : '';

  const [rows] = await getPool().query<GeoCityRowPacket[]>(
    `SELECT
       COALESCE(NULLIF(country, ''), 'UNKNOWN') AS country,
       COALESCE(NULLIF(city, ''), 'UNKNOWN') AS city,
       COUNT(*) AS hits,
       COUNT(DISTINCT ip) AS uniqueIps,
       SUM(CASE WHEN ${BOT_UA_SQL} THEN 1 ELSE 0 END) AS botHits
     FROM audit_request_logs
     WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       AND country IS NOT NULL
       AND country <> ''
       AND country <> 'LOCAL'
       ${trafficSql}
     GROUP BY country, city
     ORDER BY hits DESC
     LIMIT 50`,
    [days],
  );

  return {
    days,
    traffic,
    items: rows.map((row) => ({
      country: row.country || 'UNKNOWN',
      city: row.city || 'UNKNOWN',
      hits: n(row.hits),
      uniqueIps: n(row.uniqueIps),
      botHits: n(row.botHits),
    })),
  };
}
