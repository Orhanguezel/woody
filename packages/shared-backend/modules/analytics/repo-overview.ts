// modules/analytics/repo-overview.ts
// Overview aggregate: traffic summary, daily series, top pages/referrers, devices,
// ads (if attribution columns exist), newsletter (if table exists), B2B intent (if configured).

import {
  BOT_UA_SQL,
  DEVICE_CASE_SQL,
  getCached,
  humanPageviewWhere,
  n,
  parseRange,
  quoteList,
  setCached,
  since,
} from './sql';
import { hasAttributionColumns, hasNewsletterTable, many, one } from './query';
import type {
  AnalyticsOptions,
  AnalyticsOverviewResult,
  CountRow,
  DailyRow,
  DeviceRow,
  NameCountRow,
  OverviewSummaryRow,
  SegmentRow,
} from './types';

export async function repoGetAnalyticsOverview(
  options: AnalyticsOptions,
  rangeValue: unknown,
): Promise<AnalyticsOverviewResult> {
  const { days, key } = parseRange(rangeValue);
  const intentPaths = options.intentPaths ?? [];
  const hasAttr = await hasAttributionColumns();
  const hasNewsletter = await hasNewsletterTable();

  const cacheKey = `overview:${key}:${hasAttr ? 'attr' : 'base'}:${hasNewsletter ? 'nl' : 'nonl'}:${intentPaths.join(',')}`;
  const cached = getCached<AnalyticsOverviewResult>(cacheKey);
  if (cached) return cached;

  const adsSummarySql = hasAttr
    ? `SUM(CASE WHEN gclid IS NOT NULL AND gclid <> '' THEN 1 ELSE 0 END) AS adsPageviews,
        COUNT(DISTINCT CASE WHEN gclid IS NOT NULL AND gclid <> '' THEN ip END) AS adsUniqueIps`
    : '0 AS adsPageviews, 0 AS adsUniqueIps';
  const dailyAdsSql = hasAttr
    ? "SUM(CASE WHEN gclid IS NOT NULL AND gclid <> '' THEN 1 ELSE 0 END) AS ads"
    : '0 AS ads';
  const hasIntentSql = intentPaths.length
    ? `MAX(CASE WHEN path IN (${quoteList(intentPaths)}) THEN 1 ELSE 0 END)`
    : '0';

  const summary = await one<OverviewSummaryRow>(
    `SELECT
      COUNT(*) AS totalRequests,
      SUM(CASE WHEN NOT (${BOT_UA_SQL}) THEN 1 ELSE 0 END) AS humanRequests,
      SUM(CASE WHEN ${BOT_UA_SQL} THEN 1 ELSE 0 END) AS botRequests,
      COUNT(DISTINCT ip) AS uniqueIps,
      SUM(CASE WHEN path NOT LIKE '/api/%' THEN 1 ELSE 0 END) AS pageviews,
      ${adsSummarySql},
      SUM(CASE WHEN path NOT LIKE '/api/%' AND (referer IS NULL OR referer = '') THEN 1 ELSE 0 END) AS directPageviews
     FROM audit_request_logs
     WHERE ${since(days)}`,
  );

  const newsletterTotal = hasNewsletter
    ? await one<CountRow>("SELECT COUNT(*) AS value FROM newsletter_subscribers WHERE unsubscribed_at IS NULL")
    : null;
  const newsletterNew = hasNewsletter
    ? await one<CountRow>(
        `SELECT COUNT(*) AS value FROM newsletter_subscribers WHERE unsubscribed_at IS NULL AND created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)`,
      )
    : null;

  const returningIps = await one<CountRow>(
    `SELECT COUNT(DISTINCT cur.ip) AS value
     FROM audit_request_logs cur
     WHERE cur.created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)
       AND cur.ip IN (
         SELECT DISTINCT prev.ip FROM audit_request_logs prev
         WHERE prev.created_at < DATE_SUB(NOW(), INTERVAL ${days} DAY)
       )`,
  );

  const segmentSummary = await one<SegmentRow>(
    `WITH ip_stats AS (
       SELECT
         ip,
         COUNT(*) AS pageviews,
         COUNT(DISTINCT DATE(created_at)) AS active_days,
         MAX(
           CASE
             WHEN LOWER(COALESCE(user_agent, '')) NOT REGEXP 'mobile|android|iphone|ipod|ipad|tablet'
              AND WEEKDAY(created_at) BETWEEN 0 AND 4
              AND HOUR(created_at) BETWEEN 8 AND 18
             THEN 1 ELSE 0
           END
         ) AS desktop_business_hour,
         ${hasIntentSql} AS has_intent
       FROM audit_request_logs
       WHERE ${since(days)} AND ${humanPageviewWhere()}
       GROUP BY ip
     )
     SELECT
       SUM(CASE WHEN desktop_business_hour = 1 AND (active_days >= 2 OR pageviews >= 5 OR has_intent = 1) THEN 1 ELSE 0 END) AS b2bLikeIps,
       SUM(CASE WHEN has_intent = 1 THEN 1 ELSE 0 END) AS b2bIntentIps
     FROM ip_stats`,
  );

  const [daily, topLandingPages, topReferrers, devices, intentSignals] = await Promise.all([
    many<DailyRow>(
      `SELECT DATE(created_at) AS date, COUNT(*) AS requests,
        SUM(CASE WHEN NOT (${BOT_UA_SQL}) THEN 1 ELSE 0 END) AS humans,
        SUM(CASE WHEN ${BOT_UA_SQL} THEN 1 ELSE 0 END) AS bots,
        ${dailyAdsSql}, COUNT(DISTINCT ip) AS uniqueIps,
        SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS errors
       FROM audit_request_logs WHERE ${since(days)}
       GROUP BY DATE(created_at) ORDER BY DATE(created_at) ASC`,
    ),
    many<NameCountRow>(
      `SELECT path AS name, COUNT(*) AS count FROM audit_request_logs
       WHERE ${since(days)} AND path NOT LIKE '/api/%'
       GROUP BY path ORDER BY count DESC LIMIT 10`,
    ),
    many<NameCountRow>(
      `SELECT COALESCE(NULLIF(referer, ''), 'Direct') AS name, COUNT(*) AS count FROM audit_request_logs
       WHERE ${since(days)} AND path NOT LIKE '/api/%'
       GROUP BY COALESCE(NULLIF(referer, ''), 'Direct') ORDER BY count DESC LIMIT 10`,
    ),
    many<DeviceRow>(
      `SELECT ${DEVICE_CASE_SQL} AS device, COUNT(*) AS count FROM audit_request_logs
       WHERE ${since(days)} AND path NOT LIKE '/api/%' AND NOT (${BOT_UA_SQL})
       GROUP BY device ORDER BY count DESC`,
    ),
    intentPaths.length
      ? many<NameCountRow>(
          `SELECT path AS name, COUNT(DISTINCT ip) AS count FROM audit_request_logs
           WHERE ${since(days)} AND path IN (${quoteList(intentPaths)})
           GROUP BY path ORDER BY count DESC`,
        )
      : Promise.resolve([]),
  ]);

  const pageviews = n(summary?.pageviews);
  const directPageviews = n(summary?.directPageviews);
  const uniqueIps = n(summary?.uniqueIps);
  const adsUniqueIps = n(summary?.adsUniqueIps);
  const newsletterNewCount = n(newsletterNew?.value);

  return setCached(cacheKey, {
    range: key,
    summary: {
      totalRequests: n(summary?.totalRequests),
      humanRequests: n(summary?.humanRequests),
      botRequests: n(summary?.botRequests),
      uniqueIps,
      pageviews,
      pagesPerVisitor: uniqueIps > 0 ? Number((pageviews / uniqueIps).toFixed(2)) : 0,
      directTrafficPct: pageviews > 0 ? Number(((directPageviews / pageviews) * 100).toFixed(1)) : 0,
      returningIps: n(returningIps?.value),
      adsPageviews: n(summary?.adsPageviews),
      adsUniqueIps,
      newsletterTotal: n(newsletterTotal?.value),
      newsletterNew: newsletterNewCount,
      newsletterAdsCapturePct: adsUniqueIps > 0 ? Number(((newsletterNewCount / adsUniqueIps) * 100).toFixed(1)) : 0,
      b2bLikeIps: n(segmentSummary?.b2bLikeIps),
      b2bIntentIps: n(segmentSummary?.b2bIntentIps),
    },
    daily: daily.map((row) => ({
      date: row.date,
      requests: n(row.requests),
      humans: n(row.humans),
      bots: n(row.bots),
      ads: n(row.ads),
      uniqueIps: n(row.uniqueIps),
      errors: n(row.errors),
    })),
    topLandingPages: topLandingPages.map((row) => ({ name: row.name ?? '—', count: n(row.count) })),
    topReferrers: topReferrers.map((row) => ({ name: row.name ?? 'Direct', count: n(row.count) })),
    devices: devices.map((row) => ({ device: row.device, count: n(row.count) })),
    intentSignals: intentSignals.map((row) => ({ path: row.name ?? '—', uniqueIps: n(row.count) })),
  });
}
