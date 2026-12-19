'use client';

import * as React from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button, SelectTrigger } from './gsc-ui';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGscIndexReportQuery, useGscSitesQuery, useGscStatusQuery } from '@/integrations/hooks';
import {
  GSC_RANGES,
  GSC_RANGE_LABELS,
  GSC_SEARCH_TYPES,
  GSC_SEARCH_TYPE_LABELS,
  type GscRange,
  type GscSearchType,
} from '@/integrations/shared';

import { ConnectionTab } from './connection-tab';
import { IndexTab } from './index-tab';
import { PerformanceTab } from './performance-tab';
import { SitemapTab } from './sitemap-tab';

export default function SearchConsoleClient() {
  const status = useGscStatusQuery(undefined, { pollingInterval: 30_000, refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const connected = status.data?.connected === true;
  const sites = useGscSitesQuery(connected ? undefined : skipToken);
  const report = useGscIndexReportQuery(undefined, { pollingInterval: 60_000, refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const [tab, setTab] = React.useState<string | null>(null);
  const [site, setSite] = React.useState('');
  const [range, setRange] = React.useState<GscRange>('LAST_28_DAYS');
  const [type, setType] = React.useState<GscSearchType>('web');

  const activeSite = site || status.data?.site || '';
  // Bagli degilken once Baglanti sekmesi; bagliyken Indeks Durumu.
  const currentTab = tab ?? (status.isSuccess && !connected ? 'connection' : 'index');
  const siteOptions = sites.data?.items ?? [];

  async function refreshConnection() {
    try {
      const [current] = await Promise.all([status.refetch().unwrap(), report.refetch().unwrap()]);
      toast[current.connected ? 'success' : 'error'](
        current.connected ? 'Google Search Console bağlantısı ve veriler yenilendi.' : 'Google bağlantısı henüz doğrulanamadı.',
      );
    } catch {
      toast.error('Search Console verileri yenilenemedi. Tekrar deneyin.');
    }
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3"><span className="h-px w-8 bg-gm-gold" /><span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gm-gold">Google arama</span></div>
          <h1 className="font-serif text-4xl text-gm-text">Search Console</h1>
          <p className="max-w-xl font-serif text-sm italic text-gm-muted">
            Sayfaların Google’daki indeks durumu, arama performansı ve site haritaları.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="outline" className="rounded-full border-gm-border-soft bg-gm-surface/20 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-gm-text">
            {connected ? 'Google bağlı' : 'Google bağlı değil'}
          </Badge>
          <Button type="button" variant="outline" size="sm" className="h-12 border-gm-border-soft bg-gm-surface/20 px-8 hover:bg-gm-surface" onClick={() => void refreshConnection()} disabled={status.isFetching || report.isFetching}>
            <RefreshCw className={status.isFetching || report.isFetching ? 'mr-1.5 size-3.5 animate-spin' : 'mr-1.5 size-3.5'} />
            Bağlantıyı yenile
          </Button>
          {siteOptions.length > 1 ? (
            <Select value={activeSite} onValueChange={setSite}>
              <SelectTrigger className="w-full sm:w-72"><SelectValue placeholder="Mülk seçin" /></SelectTrigger>
              <SelectContent>
                {siteOptions.map((s) => (
                  <SelectItem key={s.site_url} value={s.site_url}>{s.site_url}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : activeSite ? (
            <span className="max-w-full truncate rounded-full border border-gm-border-soft bg-gm-surface/20 px-4 py-2 font-mono text-xs text-gm-muted">{activeSite}</span>
          ) : null}
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={setTab} className="min-w-0 gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 max-w-full overflow-x-auto pb-1"><TabsList className="h-auto min-w-max justify-start border border-gm-border-soft bg-gm-surface/30">
            <TabsTrigger value="index">İndeks durumu</TabsTrigger>
            <TabsTrigger value="performance" disabled={!connected}>Performans</TabsTrigger>
            <TabsTrigger value="sitemaps" disabled={!connected}>Site haritası & denetim</TabsTrigger>
            <TabsTrigger value="connection">Bağlantı</TabsTrigger>
          </TabsList></div>
          {currentTab === 'performance' ? (
            <div className="flex gap-2">
              <Select value={range} onValueChange={(v) => setRange(v as GscRange)}>
                <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GSC_RANGES.map((r) => <SelectItem key={r} value={r}>{GSC_RANGE_LABELS[r]}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={type} onValueChange={(v) => setType(v as GscSearchType)}>
                <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {GSC_SEARCH_TYPES.map((r) => <SelectItem key={r} value={r}>{GSC_SEARCH_TYPE_LABELS[r]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
        <TabsContent value="index"><IndexTab site={activeSite} /></TabsContent>
        <TabsContent value="performance">
          {connected ? <PerformanceTab params={{ range, type, ...(activeSite ? { site_url: activeSite } : {}) }} /> : null}
        </TabsContent>
        <TabsContent value="sitemaps">
          {connected ? <SitemapTab site={activeSite} origin={report.data?.origin ?? ''} /> : null}
        </TabsContent>
        <TabsContent value="connection"><ConnectionTab status={status.data} /></TabsContent>
      </Tabs>
    </div>
  );
}
