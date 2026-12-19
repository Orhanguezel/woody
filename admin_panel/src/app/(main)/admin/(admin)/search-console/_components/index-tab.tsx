'use client';

import { Button, Card, CardContent, CardHeader, CardTitle, Input, SelectTrigger } from './gsc-ui';

import * as React from 'react';
import { ExternalLink, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { useGscIndexJobQuery, useGscIndexRefreshMutation, useGscIndexReportQuery, useGscInspectMutation } from '@/integrations/hooks';
import {
  GSC_CATEGORY_META,
  formatGscCtr,
  formatGscNumber,
  formatGscPosition,
  getErrorMessage,
  gscErrorText,
  type GscEntityIndexCategory,
  type GscPageType,
  type GscReportItem,
} from '@/integrations/shared';
import { cn } from '@/lib/utils';

const CATEGORIES: { key: GscEntityIndexCategory; hint: string }[] = [
  { key: 'indexed', hint: 'Google aramada gösterebilir' },
  { key: 'not_indexed', hint: 'Google biliyor ama dizine almadı' },
  { key: 'issue', hint: 'Kopya, noindex, yönlendirme, 404…' },
  { key: 'unknown', hint: 'Google net durum vermedi' },
  { key: 'unchecked', hint: 'Henüz Google’a sorulmadı' },
];

// Acil olan uste: sorun → indexsiz → bilinmiyor → denetlenmedi → indexli
const URGENCY: Record<GscEntityIndexCategory, number> = { issue: 0, not_indexed: 1, unknown: 2, unchecked: 3, indexed: 4 };

type SortKey = 'urgency' | 'impressions' | 'clicks' | 'position';
const PAGE_SIZE = 50;
const dt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('tr-TR') : '—');

export function IndexTab({ site }: { site: string }) {
  const report = useGscIndexReportQuery();
  const data = report.data;
  const [refresh, refreshState] = useGscIndexRefreshMutation();
  const [inspect] = useGscInspectMutation();
  const [inspecting, setInspecting] = React.useState<string | null>(null);

  const running = Boolean(data?.job.running);
  const [polling, setPolling] = React.useState(false);
  const job = useGscIndexJobQuery(undefined, { pollingInterval: polling ? 3000 : 0, skip: !polling });
  const liveJob = polling && job.data ? job.data : data?.job;

  React.useEffect(() => {
    if (running) setPolling(true);
  }, [running]);
  React.useEffect(() => {
    if (polling && job.data && !job.data.running) {
      setPolling(false);
      void report.refetch();
      toast.success(`Denetim bitti: ${job.data.checked} adres denetlendi${job.data.failed ? `, ${job.data.failed} hata` : ''}.`);
    }
  }, [polling, job.data, report]);

  const [category, setCategory] = React.useState<GscEntityIndexCategory | 'all'>('all');
  const [type, setType] = React.useState<GscPageType | 'all'>('all');
  const [locale, setLocale] = React.useState('all');
  const [sitemapOnly, setSitemapOnly] = React.useState(true);
  const [q, setQ] = React.useState('');
  const [sort, setSort] = React.useState<SortKey>('urgency');
  const [page, setPage] = React.useState(1);

  React.useEffect(() => setPage(1), [category, type, locale, q, sort, sitemapOnly]);

  const items = data?.items ?? [];
  const locales = React.useMemo(() => [...new Set(items.map((i) => i.locale).filter(Boolean))].sort(), [items]);
  const base = React.useMemo(
    () => items.filter((i) => (!sitemapOnly || i.in_sitemap) && (locale === 'all' || i.locale === locale)),
    [items, sitemapOnly, locale],
  );

  const byType = React.useMemo(() => {
    const map = new Map<GscPageType, Record<GscEntityIndexCategory, number> & { total: number }>();
    for (const i of base) {
      const row = map.get(i.type) ?? { indexed: 0, not_indexed: 0, issue: 0, unknown: 0, unchecked: 0, total: 0 };
      row[i.category] += 1;
      row.total += 1;
      map.set(i.type, row);
    }
    return [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [base]);

  const counts = React.useMemo(() => {
    const c: Record<GscEntityIndexCategory, number> = { indexed: 0, not_indexed: 0, issue: 0, unknown: 0, unchecked: 0 };
    for (const i of base) if (type === 'all' || i.type === type) c[i.category] += 1;
    return c;
  }, [base, type]);

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = base.filter(
      (i) =>
        (category === 'all' || i.category === category) &&
        (type === 'all' || i.type === type) &&
        (!needle || i.path.toLowerCase().includes(needle)),
    );
    const cmp: Record<SortKey, (a: GscReportItem, b: GscReportItem) => number> = {
      urgency: (a, b) => URGENCY[a.category] - URGENCY[b.category] || b.impressions - a.impressions,
      impressions: (a, b) => b.impressions - a.impressions,
      clicks: (a, b) => b.clicks - a.clicks,
      position: (a, b) => (a.position || 999) - (b.position || 999),
    };
    return rows.sort(cmp[sort]);
  }, [base, category, type, q, sort]);

  const countTotal = Object.values(counts).reduce((a, b) => a + b, 0);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  async function runRefresh(force: boolean) {
    try {
      const res = await refresh(force ? { force: true, limit: 1000 } : { stale_days: 1, limit: 300 }).unwrap();
      if (!res.started) {
        toast.info(res.reason === 'nothing_to_check' ? 'Denetlenecek eski adres yok; hepsi son 24 saatte denetlenmiş.' : 'Denetim zaten çalışıyor.');
      } else {
        toast.success(`${res.job.total} adres arka planda Google’a soruluyor.`);
      }
      setPolling(true);
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Denetim başlatılamadı.');
    }
  }

  async function inspectOne(url: string) {
    setInspecting(url);
    try {
      await inspect({ url }).unwrap();
      toast.success('Google’dan güncel durum alındı.');
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Denetlenemedi.');
    } finally {
      setInspecting(null);
    }
  }

  const gscInspectLink = (url: string) =>
    `https://search.google.com/search-console/inspect?resource_id=${encodeURIComponent(site)}&id=${encodeURIComponent(url)}`;

  if (report.isLoading) return <p className="py-8 text-muted-foreground text-sm">Rapor hazırlanıyor…</p>;
  if (report.isError) {
    return (
      <p className="py-8 text-destructive text-sm">
        Rapor alınamadı: {gscErrorText(getErrorMessage(report.error))}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {CATEGORIES.map((c) => {
          const active = category === c.key;
          const meta = GSC_CATEGORY_META[c.key];
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(active ? 'all' : c.key)}
              className={cn(
                'min-h-36 rounded-[28px] border border-gm-border-soft bg-gm-surface/20 p-5 text-left shadow-lg backdrop-blur-sm transition-all hover:border-gm-gold/50 hover:bg-gm-surface/40',
                active && 'border-gm-gold bg-gm-gold/10 ring-1 ring-gm-gold/20',
              )}
            >
              <span className={cn('inline-flex rounded-full border px-2 py-0.5 font-semibold text-[11px]', meta.tone)}>{meta.label}</span>
              <div className="mt-3 font-serif text-3xl tabular-nums text-gm-text">{counts[c.key]}</div>
              <div className="mt-1 text-xs text-gm-muted">
                {countTotal ? `%${Math.round((counts[c.key] / countTotal) * 100)} · ` : ''}
                {c.hint}
              </div>
            </button>
          );
        })}
      </div>

      <Card className="bg-gm-bg-deep/50 shadow-2xl">
        <CardContent className="space-y-4 pt-6 md:pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-serif text-sm text-gm-muted">
              Site haritasında <b className="text-foreground">{data?.sitemap_size ?? 0}</b> adres
              {data?.last_checked ? ` · son Google denetimi ${new Date(data.last_checked).toLocaleString('tr-TR')}` : ''}
              {' · '}performans: son 28 gün
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => runRefresh(false)} disabled={running || polling || refreshState.isLoading || !data?.connected}>
                <RefreshCw className={cn('mr-2 size-4', (running || polling) && 'animate-spin')} />
                Denetimi başlat
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="border-gm-border-soft bg-gm-surface/20"
                onClick={() => runRefresh(true)}
                disabled={running || polling || refreshState.isLoading || !data?.connected}
              >
                Tümünü yeniden denetle
              </Button>
            </div>
          </div>
          {liveJob && (liveJob.running || polling) ? (
            <div className="space-y-1.5">
              <Progress value={liveJob.total ? ((liveJob.checked + liveJob.failed) / liveJob.total) * 100 : 0} />
              <p className="text-muted-foreground text-xs">
                Google’a soruluyor: {liveJob.checked + liveJob.failed} / {liveJob.total}
                {liveJob.failed ? ` · ${liveJob.failed} hata` : ''} — sayfadan ayrılabilirsiniz, arka planda devam eder.
              </p>
            </div>
          ) : liveJob?.last_error ? (
            <p className="text-destructive text-xs">Son denetimde hata: {gscErrorText(liveJob.last_error)}</p>
          ) : null}
          {!data?.connected ? (
            <p className="text-destructive text-sm">Google bağlı değil — “Bağlantı” sekmesinden bağlayın. Önceden kaydedilmiş sonuçlar gösteriliyor.</p>
          ) : null}
          {data?.sitemap_error ? <p className="text-destructive text-sm">Site haritası okunamadı: {data.sitemap_error}</p> : null}
          {data?.metrics_error ? <p className="text-destructive text-sm">Performans verisi alınamadı: {gscErrorText(data.metrics_error)}</p> : null}
          <p className="text-muted-foreground text-xs">
            Her gece 03:00’te 7 günden eski veya hiç denetlenmemiş en fazla 300 adres otomatik denetlenir. Google günde 2.000 denetime izin verir.
          </p>
        </CardContent>
      </Card>

      {byType.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Sayfa türüne göre</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground text-xs">
                  <th className="py-2 pr-3">Tür</th>
                  <th className="py-2 pr-3 text-right">Toplam</th>
                  {CATEGORIES.map((c) => (
                    <th key={c.key} className="py-2 pr-3 text-right">{GSC_CATEGORY_META[c.key].label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {byType.map(([t, row]) => (
                  <tr
                    key={t}
                    onClick={() => setType(type === t ? 'all' : t)}
                    className={cn('cursor-pointer border-b border-gm-border-soft hover:bg-gm-gold/5', type === t && 'bg-gm-gold/10')}
                  >
                    <td className="py-1.5 pr-3 font-medium">{data?.type_labels[t] ?? t}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">{row.total}</td>
                    {CATEGORIES.map((c) => (
                      <td key={c.key} className={cn('py-1.5 pr-3 text-right tabular-nums', !row[c.key] && 'text-muted-foreground')}>
                        {row[c.key] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="space-y-3">
          <CardTitle>
            {category === 'all' ? 'Tüm sayfalar' : GSC_CATEGORY_META[category].label}
            {type !== 'all' ? ` · ${data?.type_labels[type]}` : ''} · {filtered.length}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gm-muted" />
              <Input className="w-full pl-10 sm:w-72" placeholder="Adreste ara" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Select value={locale} onValueChange={setLocale}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tüm diller</SelectItem>
                {locales.map((l) => (
                  <SelectItem key={l} value={l}>{l.toUpperCase()}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="urgency">Önce sorunlular</SelectItem>
                <SelectItem value="impressions">En çok gösterim</SelectItem>
                <SelectItem value="clicks">En çok tıklama</SelectItem>
                <SelectItem value="position">En iyi sıra</SelectItem>
              </SelectContent>
            </Select>
            <label className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <input type="checkbox" checked={sitemapOnly} onChange={(e) => setSitemapOnly(e.target.checked)} />
              Yalnız site haritasındakiler
            </label>
            {category !== 'all' || type !== 'all' || locale !== 'all' || q ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setCategory('all');
                  setType('all');
                  setLocale('all');
                  setQ('');
                }}
              >
                Süzgeci temizle
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground text-xs">
                  <th className="py-2 pr-3">Sayfa</th>
                  <th className="py-2 pr-3">Google durumu</th>
                  <th className="py-2 pr-3 text-right">Tık / Gösterim</th>
                  <th className="py-2 pr-3 text-right">Sıra</th>
                  <th className="py-2 pr-3">Son tarama</th>
                  <th className="py-2 pr-3">Ne yapmalı</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {visible.map((i) => (
                  <tr key={i.url} className="border-b border-border/60 align-top">
                    <td className="max-w-[300px] py-2 pr-3">
                      <a href={i.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 font-medium hover:underline" title={i.url}>
                        <span className="truncate">{i.path}</span>
                        <ExternalLink className="size-3 shrink-0 text-muted-foreground" />
                      </a>
                      <span className="block text-muted-foreground text-xs">
                        {i.type_label}
                        {!i.in_sitemap ? ' · site haritasında değil' : ''}
                      </span>
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={cn('inline-flex rounded-full border px-2 py-0.5 font-semibold text-[11px]', GSC_CATEGORY_META[i.category].tone)}
                        title={i.coverage_state || undefined}
                      >
                        {i.label}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">
                      {formatGscNumber(i.clicks)} / {formatGscNumber(i.impressions)}
                      {i.impressions ? <span className="block text-muted-foreground text-xs">TO {formatGscCtr(i.ctr)}</span> : null}
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{formatGscPosition(i.position)}</td>
                    <td className="py-2 pr-3 text-muted-foreground">
                      {dt(i.last_crawl)}
                      <span className="block text-xs">denetim {dt(i.checked_at)}</span>
                    </td>
                    <td className="max-w-[360px] py-2 pr-3 text-muted-foreground">{i.recommendation}</td>
                    <td className="whitespace-nowrap py-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!data?.connected || inspecting === i.url}
                        onClick={() => void inspectOne(i.url)}
                      >
                        {inspecting === i.url ? 'Soruluyor…' : 'Denetle'}
                      </Button>
                      <Button size="sm" variant="ghost" asChild>
                        <a href={gscInspectLink(i.url)} target="_blank" rel="noreferrer" title="Search Console’da aç (dizine eklenmesini iste)">
                          GSC
                        </a>
                      </Button>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-4 text-muted-foreground">
                      {report.isFetching ? 'Yükleniyor…' : 'Bu süzgeçte sayfa yok.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          {pages > 1 ? (
            <div className="flex items-center justify-end gap-2 text-sm">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Önceki</Button>
              <span className="tabular-nums">{page} / {pages}</span>
              <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sonraki</Button>
            </div>
          ) : null}
          <div className="rounded-md border bg-muted/30 p-3 text-muted-foreground text-xs">
            “Google durumu”, Search Console URL Denetimi’nin son sonucudur. “Denetle” tek adresi hemen sorar. Google’dan dizine
            eklemesini istemek için “GSC” ile adresi Search Console’da açıp “Dizine eklenmesini iste”ye basın (bu adım API ile
            yapılamıyor). <Badge variant="outline" className="ml-1">TO</Badge> = tıklama oranı.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
