import type { FetchArgs } from "@reduxjs/toolkit/query";

import { baseApi } from "@/integrations/baseApi";
import type {
  GscAnalyticsResp,
  GscClientArgs,
  GscClientResp,
  GscEntityIndexArgs,
  GscEntityIndexResp,
  GscEntityInspectArgs,
  GscIndexItem,
  GscIndexReportResp,
  GscInspectResp,
  GscPageQueriesResp,
  GscQueryArgs,
  GscRefreshArgs,
  GscRefreshJob,
  GscRefreshResp,
  GscSitemapArgs,
  GscSitemapsResp,
  GscSitesResp,
  GscStatusDetail,
} from "@/integrations/shared";
import { SEARCH_CONSOLE_ADMIN_BASE } from "@/integrations/shared";

const B = SEARCH_CONSOLE_ADMIN_BASE;

export const searchConsoleAdminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    gscStatus: build.query<GscStatusDetail, void>({
      query: (): FetchArgs => ({ url: `${B}/status` }),
      providesTags: ["Settings"],
    }),
    gscEntityIndex: build.query<GscEntityIndexResp, GscEntityIndexArgs>({
      query: (params): FetchArgs => ({ url: `${B}/entity-index`, params }),
      providesTags: ["Settings"],
    }),
    gscEntityInspect: build.mutation<GscIndexItem, GscEntityInspectArgs>({
      query: (body): FetchArgs => ({ url: `${B}/entity-inspect`, method: "POST", body }),
      invalidatesTags: ["Settings"],
    }),
    gscSites: build.query<GscSitesResp, void>({
      query: (): FetchArgs => ({ url: `${B}/sites` }),
    }),
    gscAnalytics: build.query<GscAnalyticsResp, GscQueryArgs>({
      query: (params): FetchArgs => ({ url: `${B}/analytics`, params }),
    }),
    gscPageQueries: build.query<GscPageQueriesResp, GscQueryArgs & { page: string }>({
      query: (params): FetchArgs => ({ url: `${B}/page-queries`, params }),
    }),
    gscSitemaps: build.query<GscSitemapsResp, { site_url?: string }>({
      query: (params): FetchArgs => ({ url: `${B}/sitemaps`, params }),
      providesTags: ["Settings"],
    }),
    gscSubmitSitemap: build.mutation<{ ok: true }, GscSitemapArgs>({
      query: (body): FetchArgs => ({ url: `${B}/sitemaps`, method: "POST", body }),
      invalidatesTags: ["Settings"],
    }),
    gscDeleteSitemap: build.mutation<{ ok: true }, GscSitemapArgs>({
      query: (body): FetchArgs => ({ url: `${B}/sitemaps`, method: "DELETE", body }),
      invalidatesTags: ["Settings"],
    }),
    gscInspect: build.mutation<GscInspectResp, { url: string; site_url?: string }>({
      query: (body): FetchArgs => ({ url: `${B}/inspect`, method: "POST", body }),
      invalidatesTags: ["Settings"],
    }),
    gscIndexReport: build.query<GscIndexReportResp, void>({
      query: (): FetchArgs => ({ url: `${B}/index-report` }),
      providesTags: ["Settings"],
    }),
    gscIndexJob: build.query<GscRefreshJob, void>({
      query: (): FetchArgs => ({ url: `${B}/index/job` }),
    }),
    gscIndexRefresh: build.mutation<GscRefreshResp, GscRefreshArgs>({
      query: (body): FetchArgs => ({ url: `${B}/index/refresh`, method: "POST", body }),
    }),
    gscGoogleClient: build.query<GscClientResp, void>({
      query: (): FetchArgs => ({ url: `${B}/google/client` }),
      providesTags: ["Settings"],
    }),
    gscGoogleClientUpdate: build.mutation<GscClientResp, GscClientArgs>({
      query: (body): FetchArgs => ({ url: `${B}/google/client`, method: "PUT", body }),
      invalidatesTags: ["Settings"],
    }),
    gscGoogleAuthUrl: build.query<{ url: string; callback_uri: string }, void>({
      query: (): FetchArgs => ({ url: `${B}/google/auth-url` }),
    }),
    gscGoogleExchange: build.mutation<{ ok: true; scopes: string[] }, { code: string; state: string }>({
      query: (body): FetchArgs => ({ url: `${B}/google/exchange`, method: "POST", body }),
      invalidatesTags: ["Settings"],
    }),
    gscGoogleDisconnect: build.mutation<{ ok: true; revoked: boolean }, void>({
      query: (): FetchArgs => ({ url: `${B}/google/disconnect`, method: "POST" }),
      invalidatesTags: ["Settings"],
    }),
  }),
  overrideExisting: true,
});

export const {
  useGscStatusQuery,
  useGscEntityIndexQuery,
  useGscEntityInspectMutation,
  useGscSitesQuery,
  useGscAnalyticsQuery,
  useGscPageQueriesQuery,
  useGscSitemapsQuery,
  useGscSubmitSitemapMutation,
  useGscDeleteSitemapMutation,
  useGscInspectMutation,
  useGscIndexReportQuery,
  useGscIndexJobQuery,
  useGscIndexRefreshMutation,
  useGscGoogleClientQuery,
  useGscGoogleClientUpdateMutation,
  useLazyGscGoogleAuthUrlQuery,
  useGscGoogleExchangeMutation,
  useGscGoogleDisconnectMutation,
} = searchConsoleAdminApi;
