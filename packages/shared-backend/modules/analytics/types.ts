// modules/analytics/types.ts
// Shared web-analytics types derived from audit_request_logs (+ optional newsletter_subscribers).
// Single source of truth: consumed by every ecosystem project.

import type { RowDataPacket } from 'mysql2';

export type AnalyticsRange = '7d' | '30d';

export interface AnalyticsRangeInfo {
  key: AnalyticsRange;
  days: number;
}

// A funnel step counts either pageviews for a path, or new newsletter subscribers.
export interface AnalyticsFunnelStep {
  key: string;
  path?: string;
  source?: 'newsletter';
}

// Per-project configuration. Empty defaults degrade gracefully (e.g. vistaseeds).
export interface AnalyticsOptions {
  intentPaths?: string[];
  funnelSteps?: AnalyticsFunnelStep[];
}

export interface AnalyticsSummary {
  totalRequests: number;
  humanRequests: number;
  botRequests: number;
  uniqueIps: number;
  pageviews: number;
  pagesPerVisitor: number;
  directTrafficPct: number;
  returningIps: number;
  adsPageviews: number;
  adsUniqueIps: number;
  newsletterTotal: number;
  newsletterNew: number;
  newsletterAdsCapturePct: number;
  b2bLikeIps: number;
  b2bIntentIps: number;
}

export interface AnalyticsDailyPoint {
  date: string;
  requests: number;
  humans: number;
  bots: number;
  ads: number;
  uniqueIps: number;
  errors: number;
}

export interface AnalyticsNameCount {
  name: string;
  count: number;
}

export interface AnalyticsDeviceCount {
  device: string;
  count: number;
}

export interface AnalyticsIntentSignal {
  path: string;
  uniqueIps: number;
}

export interface AnalyticsOverviewResult {
  range: AnalyticsRange;
  summary: AnalyticsSummary;
  daily: AnalyticsDailyPoint[];
  topLandingPages: AnalyticsNameCount[];
  topReferrers: AnalyticsNameCount[];
  devices: AnalyticsDeviceCount[];
  intentSignals: AnalyticsIntentSignal[];
}

export interface AnalyticsAdsRow {
  campaign: string;
  source: string;
  medium: string;
  pageviews: number;
  uniqueIps: number;
}

export interface AnalyticsAdsAttributionResult {
  range: AnalyticsRange;
  items: AnalyticsAdsRow[];
}

export interface AnalyticsAdsDailyItem extends AnalyticsAdsRow {
  date: string;
}

export interface AnalyticsAdsDailyResult {
  range: AnalyticsRange;
  items: AnalyticsAdsDailyItem[];
}

export interface AnalyticsDeviceDailyRow {
  date: string;
  device: string;
  requests: number;
  uniqueIps: number;
  adsRequests: number;
  adsUniqueIps: number;
}

export interface AnalyticsDeviceDailyResult {
  range: AnalyticsRange;
  items: AnalyticsDeviceDailyRow[];
}

export interface AnalyticsFunnelResult {
  range: AnalyticsRange;
  items: AnalyticsNameCount[];
}

export interface AnalyticsRetentionCohort {
  date: string;
  visitors: number;
  d1: number;
  d1Pct: number;
  d3: number;
  d3Pct: number;
  d7: number;
  d7Pct: number;
}

export interface AnalyticsRetentionResult {
  range: AnalyticsRange;
  cohorts: AnalyticsRetentionCohort[];
}

export interface AnalyticsHeatmapCell {
  weekday: number;
  hour: number;
  humans: number;
  uniqueIps: number;
}

export interface AnalyticsHeatmapResult {
  range: AnalyticsRange;
  items: AnalyticsHeatmapCell[];
}

export interface CountRow extends RowDataPacket {
  value: number | string | null;
}

export interface SegmentRow extends RowDataPacket {
  b2bLikeIps: number | string | null;
  b2bIntentIps: number | string | null;
}

export interface OverviewSummaryRow extends RowDataPacket {
  totalRequests: number | string | null;
  humanRequests: number | string | null;
  botRequests: number | string | null;
  uniqueIps: number | string | null;
  pageviews: number | string | null;
  adsPageviews: number | string | null;
  adsUniqueIps: number | string | null;
  directPageviews: number | string | null;
}

export interface DailyRow extends RowDataPacket {
  date: string;
  requests: number | string;
  humans: number | string;
  bots: number | string;
  ads: number | string;
  uniqueIps: number | string;
  errors: number | string;
}

export interface NameCountRow extends RowDataPacket {
  name: string | null;
  count: number | string;
}

export interface DeviceRow extends RowDataPacket {
  device: string;
  count: number | string;
}

export interface AdsRowPacket extends RowDataPacket {
  campaign: string | null;
  source: string | null;
  medium: string | null;
  pageviews: number | string;
  uniqueIps: number | string;
}

export interface AdsDailyRowPacket extends AdsRowPacket {
  date: string;
}

export interface DeviceDailyRowPacket extends RowDataPacket {
  date: string;
  device: string;
  requests: number | string;
  uniqueIps: number | string;
  adsRequests: number | string;
  adsUniqueIps: number | string;
}

export interface RetentionCohortRowPacket extends RowDataPacket {
  date: string;
  visitors: number | string;
  d1: number | string;
  d3: number | string;
  d7: number | string;
}

export interface HeatmapRowPacket extends RowDataPacket {
  weekday: number | string;
  hour: number | string;
  humans: number | string;
  uniqueIps: number | string;
}

export interface ColumnRow extends RowDataPacket {
  Field: string;
}
