// modules/analytics/repo-extra.ts
// Ads attribution/daily, device-daily, funnel, retention, heatmap aggregates.

import {
  BOT_UA_SQL,
  DEVICE_CASE_SQL,
  getCached,
  humanPageviewWhere,
  n,
  parseRange,
  setCached,
  since,
  sqlString,
} from './sql';
import { hasAttributionColumns, hasNewsletterTable, many } from './query';
import type {
  AdsDailyRowPacket,
  AdsRowPacket,
  AnalyticsAdsAttributionResult,
  AnalyticsAdsDailyResult,
  AnalyticsDeviceDailyResult,
  AnalyticsFunnelResult,
  AnalyticsHeatmapResult,
  AnalyticsOptions,
  AnalyticsRetentionResult,
  DeviceDailyRowPacket,
  HeatmapRowPacket,
  NameCountRow,
  RetentionCohortRowPacket,
} from './types';

export async function repoGetAdsAttribution(rangeValue: unknown): Promise<AnalyticsAdsAttributionResult> {
  const { days, key } = parseRange(rangeValue);
  if (!(await hasAttributionColumns())) return { range: key, items: [] };
  const cacheKey = `ads-attribution:${key}`;
  const cached = getCached<AnalyticsAdsAttributionResult>(cacheKey);
  if (cached) return cached;

  const rows = await many<AdsRowPacket>(
    `SELECT
      COALESCE(NULLIF(utm_campaign, ''), 'unknown') AS campaign,
      COALESCE(NULLIF(utm_source, ''), 'unknown') AS source,
      COALESCE(NULLIF(utm_medium, ''), 'unknown') AS medium,
      COUNT(*) AS pageviews, COUNT(DISTINCT ip) AS uniqueIps
     FROM audit_request_logs
     WHERE ${since(days)} AND gclid IS NOT NULL AND gclid <> ''
     GROUP BY campaign, source, medium ORDER BY pageviews DESC LIMIT 20`,
  );

  return setCached(cacheKey, {
    range: key,
    items: rows.map((row) => ({
      campaign: row.campaign ?? 'unknown',
      source: row.source ?? 'unknown',
      medium: row.medium ?? 'unknown',
      pageviews: n(row.pageviews),
      uniqueIps: n(row.uniqueIps),
    })),
  });
}

export async function repoGetAdsDaily(rangeValue: unknown): Promise<AnalyticsAdsDailyResult> {
  const { days, key } = parseRange(rangeValue);
  if (!(await hasAttributionColumns())) return { range: key, items: [] };
  const cacheKey = `ads-daily:${key}`;
  const cached = getCached<AnalyticsAdsDailyResult>(cacheKey);
  if (cached) return cached;

  const rows = await many<AdsDailyRowPacket>(
    `SELECT DATE(created_at) AS date,
      COALESCE(NULLIF(utm_campaign, ''), 'unknown') AS campaign,
      COALESCE(NULLIF(utm_source, ''), 'unknown') AS source,
      COALESCE(NULLIF(utm_medium, ''), 'unknown') AS medium,
      COUNT(*) AS pageviews, COUNT(DISTINCT ip) AS uniqueIps
     FROM audit_request_logs
     WHERE ${since(days)} AND gclid IS NOT NULL AND gclid <> ''
     GROUP BY DATE(created_at), campaign, source, medium
     ORDER BY DATE(created_at) DESC, pageviews DESC LIMIT 200`,
  );

  return setCached(cacheKey, {
    range: key,
    items: rows.map((row) => ({
      date: row.date,
      campaign: row.campaign ?? 'unknown',
      source: row.source ?? 'unknown',
      medium: row.medium ?? 'unknown',
      pageviews: n(row.pageviews),
      uniqueIps: n(row.uniqueIps),
    })),
  });
}

export async function repoGetDeviceDaily(rangeValue: unknown): Promise<AnalyticsDeviceDailyResult> {
  const { days, key } = parseRange(rangeValue);
  const hasAttr = await hasAttributionColumns();
  const adsRequestsSql = hasAttr
    ? "SUM(CASE WHEN gclid IS NOT NULL AND gclid <> '' THEN 1 ELSE 0 END) AS adsRequests"
    : '0 AS adsRequests';
  const adsUniqueIpsSql = hasAttr
    ? "COUNT(DISTINCT CASE WHEN gclid IS NOT NULL AND gclid <> '' THEN ip END) AS adsUniqueIps"
    : '0 AS adsUniqueIps';
  const cacheKey = `device-daily:${key}:${hasAttr ? 'attr' : 'base'}`;
  const cached = getCached<AnalyticsDeviceDailyResult>(cacheKey);
  if (cached) return cached;

  const rows = await many<DeviceDailyRowPacket>(
    `SELECT DATE(created_at) AS date, ${DEVICE_CASE_SQL} AS device,
      COUNT(*) AS requests, COUNT(DISTINCT ip) AS uniqueIps, ${adsRequestsSql}, ${adsUniqueIpsSql}
     FROM audit_request_logs
     WHERE ${since(days)} AND path NOT LIKE '/api/%' AND NOT (${BOT_UA_SQL})
     GROUP BY DATE(created_at), device ORDER BY DATE(created_at) DESC, device ASC`,
  );

  return setCached(cacheKey, {
    range: key,
    items: rows.map((row) => ({
      date: row.date,
      device: row.device,
      requests: n(row.requests),
      uniqueIps: n(row.uniqueIps),
      adsRequests: n(row.adsRequests),
      adsUniqueIps: n(row.adsUniqueIps),
    })),
  });
}

export async function repoGetFunnel(options: AnalyticsOptions, rangeValue: unknown): Promise<AnalyticsFunnelResult> {
  const { days, key } = parseRange(rangeValue);
  const steps = options.funnelSteps ?? [];
  if (!steps.length) return { range: key, items: [] };

  const hasNewsletter = await hasNewsletterTable();
  const parts: string[] = [];
  for (const step of steps) {
    const metric = sqlString(step.key);
    if (step.source === 'newsletter') {
      parts.push(
        hasNewsletter
          ? `SELECT ${metric} AS metric, COUNT(*) AS value FROM newsletter_subscribers WHERE unsubscribed_at IS NULL AND created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)`
          : `SELECT ${metric} AS metric, 0 AS value`,
      );
    } else if (step.path) {
      parts.push(
        `SELECT ${metric} AS metric, COUNT(*) AS value FROM audit_request_logs WHERE ${since(days)} AND path = ${sqlString(step.path)}`,
      );
    }
  }
  if (!parts.length) return { range: key, items: [] };

  const rows = await many<NameCountRow>(
    `SELECT metric AS name, value AS count FROM (${parts.join(' UNION ALL ')}) funnel`,
  );

  return setCached(`funnel:${key}`, {
    range: key,
    items: rows.map((row) => ({ name: row.name ?? '—', count: n(row.count) })),
  });
}

export async function repoGetRetention(rangeValue: unknown): Promise<AnalyticsRetentionResult> {
  const { days, key } = parseRange(rangeValue);
  const cacheKey = `retention:${key}`;
  const cached = getCached<AnalyticsRetentionResult>(cacheKey);
  if (cached) return cached;

  const firstSeenCutoffDays = Math.max(days - 1, 1);
  const rows = await many<RetentionCohortRowPacket>(
    `WITH first_seen AS (
       SELECT ip, DATE(MIN(created_at)) AS cohort_date FROM audit_request_logs
       WHERE ${humanPageviewWhere()}
       GROUP BY ip HAVING cohort_date >= DATE_SUB(CURDATE(), INTERVAL ${firstSeenCutoffDays} DAY)
     ),
     visits AS (
       SELECT DISTINCT ip, DATE(created_at) AS visit_date FROM audit_request_logs
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ${days} DAY) AND ${humanPageviewWhere()}
     )
     SELECT DATE_FORMAT(first_seen.cohort_date, '%Y-%m-%d') AS date,
       COUNT(DISTINCT first_seen.ip) AS visitors,
       COUNT(DISTINCT CASE WHEN DATEDIFF(visits.visit_date, first_seen.cohort_date) = 1 THEN first_seen.ip END) AS d1,
       COUNT(DISTINCT CASE WHEN DATEDIFF(visits.visit_date, first_seen.cohort_date) BETWEEN 1 AND 3 THEN first_seen.ip END) AS d3,
       COUNT(DISTINCT CASE WHEN DATEDIFF(visits.visit_date, first_seen.cohort_date) BETWEEN 1 AND 7 THEN first_seen.ip END) AS d7
     FROM first_seen
     LEFT JOIN visits ON visits.ip = first_seen.ip AND visits.visit_date > first_seen.cohort_date
     GROUP BY first_seen.cohort_date ORDER BY first_seen.cohort_date ASC`,
  );

  return setCached(cacheKey, {
    range: key,
    cohorts: rows.map((row) => {
      const visitors = n(row.visitors);
      const d1 = n(row.d1);
      const d3 = n(row.d3);
      const d7 = n(row.d7);
      return {
        date: row.date,
        visitors,
        d1,
        d1Pct: visitors > 0 ? Number(((d1 / visitors) * 100).toFixed(1)) : 0,
        d3,
        d3Pct: visitors > 0 ? Number(((d3 / visitors) * 100).toFixed(1)) : 0,
        d7,
        d7Pct: visitors > 0 ? Number(((d7 / visitors) * 100).toFixed(1)) : 0,
      };
    }),
  });
}

export async function repoGetHeatmap(rangeValue: unknown): Promise<AnalyticsHeatmapResult> {
  const { days, key } = parseRange(rangeValue);
  const cacheKey = `heatmap:${key}`;
  const cached = getCached<AnalyticsHeatmapResult>(cacheKey);
  if (cached) return cached;

  const rows = await many<HeatmapRowPacket>(
    `SELECT WEEKDAY(created_at) AS weekday, HOUR(created_at) AS hour,
       COUNT(*) AS humans, COUNT(DISTINCT ip) AS uniqueIps
     FROM audit_request_logs
     WHERE ${since(days)} AND ${humanPageviewWhere()}
     GROUP BY WEEKDAY(created_at), HOUR(created_at)
     ORDER BY WEEKDAY(created_at), HOUR(created_at)`,
  );

  return setCached(cacheKey, {
    range: key,
    items: rows.map((row) => ({
      weekday: n(row.weekday),
      hour: n(row.hour),
      humans: n(row.humans),
      uniqueIps: n(row.uniqueIps),
    })),
  });
}
