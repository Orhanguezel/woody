// modules/analytics/sql.ts
// Pure SQL fragments + small helpers (no DB access). range is a closed set, so
// day-count interpolation is injection-safe; configured paths are escaped.

import type { AnalyticsRangeInfo } from './types';

export const BOT_UA_SQL =
  "LOWER(COALESCE(user_agent, '')) REGEXP 'bot|crawler|spider|slurp|facebookexternalhit|whatsapp|telegrambot|googlebot|bingbot|yandex|headless|lighthouse'";

export const DEVICE_CASE_SQL = `CASE
  WHEN LOWER(COALESCE(user_agent, '')) REGEXP 'mobile|android|iphone|ipod' THEN 'mobile'
  WHEN LOWER(COALESCE(user_agent, '')) REGEXP 'ipad|tablet' THEN 'tablet'
  ELSE 'desktop'
END`;

export const ATTRIBUTION_COLUMNS = ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] as const;

export function parseRange(value: unknown): AnalyticsRangeInfo {
  return value === '30d' ? { key: '30d', days: 30 } : { key: '7d', days: 7 };
}

export function n(value: unknown): number {
  return Number(value ?? 0) || 0;
}

export function since(days: number): string {
  return `created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)`;
}

export function humanPageviewWhere(): string {
  return `ip IS NOT NULL
    AND ip <> ''
    AND path NOT LIKE '/api/%'
    AND NOT (${BOT_UA_SQL})`;
}

export function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function quoteList(values: readonly string[]): string {
  return values.map(sqlString).join(', ');
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; value: unknown }>();

export function getCached<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return hit.value as T;
}

export function setCached<T>(key: string, value: T): T {
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
  return value;
}
