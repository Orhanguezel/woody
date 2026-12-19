// modules/analytics/index.ts
// External module surface for analytics. Keep explicit; no export *.

export { registerAnalyticsAdmin } from './admin.routes';

export { repoGetAnalyticsOverview } from './repo-overview';
export {
  repoGetAdsAttribution,
  repoGetAdsDaily,
  repoGetDeviceDaily,
  repoGetFunnel,
  repoGetRetention,
  repoGetHeatmap,
} from './repo-extra';

export type {
  AnalyticsRange,
  AnalyticsOptions,
  AnalyticsFunnelStep,
  AnalyticsOverviewResult,
  AnalyticsAdsAttributionResult,
  AnalyticsAdsDailyResult,
  AnalyticsDeviceDailyResult,
  AnalyticsFunnelResult,
  AnalyticsRetentionResult,
  AnalyticsHeatmapResult,
} from './types';
