'use client';

import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from './gsc-ui';

import * as React from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { X } from 'lucide-react';

import { useGscAnalyticsQuery, useGscPageQueriesQuery } from '@/integrations/hooks';
import {
  formatGscCtr,
  formatGscNumber,
  formatGscPosition,
  getErrorMessage,
  gscErrorText,
  type GscQueryArgs,
} from '@/integrations/shared';
import { cn } from '@/lib/utils';

import { BreakdownChart, RowTable, SeriesChart } from './gsc-charts';

const DEVICE_LABELS: Record<string, string> = { desktop: 'Masaüstü', mobile: 'Mobil', tablet: 'Tablet' };

function Delta({ value }: { value: number }) {
  if (Math.abs(value) < 0.1) return <span className="text-muted-foreground">değişim yok</span>;
  const up = value > 0;
  return (
    <span className={up ? 'text-gm-success' : 'text-gm-error'}>
      {up ? '▲' : '▼'} %{Math.abs(value).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} önceki döneme göre
    </span>
  );
}

export function PerformanceTab({ params }: { params: GscQueryArgs }) {
  const { data, isFetching, error } = useGscAnalyticsQuery(params);
  const [page, setPage] = React.useState('');
  const drill = useGscPageQueriesQuery(page ? { ...params, page } : skipToken);

  if (error) return <p className="py-8 text-destructive text-sm">Veri alınamadı: {gscErrorText(getErrorMessage(error))}</p>;

  const t = data?.totals;
  const cards = [
    { label: 'Tıklama', value: formatGscNumber(t?.clicks ?? 0), delta: data?.delta.clicks ?? 0 },
    { label: 'Gösterim', value: formatGscNumber(t?.impressions ?? 0), delta: data?.delta.impressions ?? 0 },
    { label: 'Tıklama oranı', value: formatGscCtr(t?.ctr ?? 0), delta: data?.delta.ctr ?? 0 },
    // delta.position backend'de "iyilesme pozitif" olarak hesaplanir.
    { label: 'Ortalama sıra', value: formatGscPosition(t?.position ?? 0), delta: data?.delta.position ?? 0 },
  ];

  return (
    <div className={cn('space-y-6', isFetching && 'opacity-70')}>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-[28px] border border-gm-border-soft bg-gm-surface/20 p-5 shadow-lg backdrop-blur-sm">
            <div className="text-[10px] font-bold uppercase tracking-widest text-gm-muted">{c.label}</div>
            <div className="mt-3 font-serif text-3xl tabular-nums text-gm-text">{data ? c.value : '…'}</div>
            <div className="mt-1 text-xs">{data ? <Delta value={c.delta} /> : null}</div>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Günlük tıklama ve gösterim</CardTitle>
          <CardDescription>Google verisi yaklaşık 2 gün geriden gelir.</CardDescription>
        </CardHeader>
        <CardContent>
          <SeriesChart data={data?.series ?? []} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Cihaz</CardTitle></CardHeader>
          <CardContent><BreakdownChart data={data?.devices ?? []} labels={DEVICE_LABELS} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Ülke</CardTitle></CardHeader>
          <CardContent><BreakdownChart data={data?.countries ?? []} /></CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Arama sorguları</CardTitle>
            <CardDescription>İnsanların sitenizi bulduğu kelimeler (ilk 100).</CardDescription>
          </CardHeader>
          <CardContent><RowTable rows={data?.queries ?? []} head="Sorgu" /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Sayfalar</CardTitle>
            <CardDescription>Bir sayfaya tıklayın, o sayfayı getiren sorguları görün.</CardDescription>
          </CardHeader>
          <CardContent><RowTable rows={data?.pages ?? []} head="Sayfa" onPick={setPage} /></CardContent>
        </Card>
      </div>

      {page ? (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>Bu sayfayı getiren sorgular</CardTitle>
              <CardDescription className="truncate" title={page}>{page}</CardDescription>
            </div>
            <Button size="icon" variant="ghost" className="size-8" onClick={() => setPage('')} aria-label="Kapat">
              <X className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <RowTable rows={drill.data?.items ?? []} head="Sorgu" empty={drill.isFetching ? 'Yükleniyor…' : 'Bu sayfa için sorgu verisi yok.'} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
