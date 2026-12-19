'use client';

import type { GscEntityIndexResp } from '@/integrations/shared';

export function GscListSummary({ data, connected }: { data?: GscEntityIndexResp; connected?: boolean }) {
  if (!data) return null;
  const values = Object.values(data.items);
  const latest = values.map((item) => item.checked_at).filter((value): value is string => Boolean(value)).sort().at(-1);
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gm-border-soft bg-gm-surface/20 px-5 py-4 text-xs text-gm-text">
      <strong className="font-serif text-base">Google indeks</strong>
      <span className="text-gm-success">Son denetimde indeksli: {data.summary.indexed}</span>
      <span className="text-gm-gold">İndeks dışı: {data.summary.not_indexed}</span>
      <span className="text-gm-error">Sorun: {data.summary.issue}</span>
      <span className="text-gm-muted">Denetlenmedi: {data.summary.unchecked}</span>
      <span className="ml-auto text-gm-muted">
        {latest ? `Son sorgu: ${new Date(latest).toLocaleDateString('tr-TR')}` : 'Kayıtlı denetim yok'}
        {connected === false ? ' · Canlı GSC bağlantısı yok' : ''}
      </span>
    </div>
  );
}
