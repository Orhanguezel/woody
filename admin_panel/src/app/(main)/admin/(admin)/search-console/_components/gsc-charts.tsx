'use client';

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Button } from '@/components/ui/button';
import {
  formatGscCtr,
  formatGscNumber,
  formatGscPosition,
  type GscBreakdownRow,
  type GscDateRow,
  type GscRow,
} from '@/integrations/shared';

const CLICKS = 'var(--brand-gold-strong)';
const IMPRESSIONS = 'var(--primary)';

const shortDate = (d: string) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}` : '');

/** Tiklama ve gosterim olcekleri cok farkli; iki ayri eksen. */
export function SeriesChart({ data }: { data: GscDateRow[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--brand-gold-border)" />
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11 }} tickMargin={8} minTickGap={16} />
          <YAxis yAxisId="c" tick={{ fontSize: 11 }} width={36} allowDecimals={false} />
          <YAxis yAxisId="i" orientation="right" tick={{ fontSize: 11 }} width={44} allowDecimals={false} />
          <Tooltip
            labelFormatter={(d) => new Date(String(d)).toLocaleDateString('tr-TR')}
            formatter={(v, name) => [formatGscNumber(Number(v)), name === 'clicks' ? 'Tıklama' : 'Gösterim']}
          />
          <Legend formatter={(v) => (v === 'clicks' ? 'Tıklama' : 'Gösterim')} />
          <Line yAxisId="c" type="monotone" dataKey="clicks" stroke={CLICKS} strokeWidth={2} dot={false} />
          <Line yAxisId="i" type="monotone" dataKey="impressions" stroke={IMPRESSIONS} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BreakdownChart({ data, labels }: { data: GscBreakdownRow[]; labels?: Record<string, string> }) {
  const rows = data.slice(0, 8).map((r) => ({ ...r, label: labels?.[r.label.toLowerCase()] ?? r.label.toUpperCase() }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--brand-gold-border)" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} tickMargin={8} />
          <YAxis tick={{ fontSize: 11 }} width={44} allowDecimals={false} />
          <Tooltip formatter={(v, name) => [formatGscNumber(Number(v)), name === 'clicks' ? 'Tıklama' : 'Gösterim']} />
          <Bar dataKey="impressions" fill={IMPRESSIONS} radius={[4, 4, 0, 0]} />
          <Bar dataKey="clicks" fill={CLICKS} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RowTable({
  rows,
  head,
  onPick,
  empty = 'Bu aralıkta veri yok.',
}: {
  rows: GscRow[];
  head: string;
  onPick?: (key: string) => void;
  empty?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground text-xs">
            <th className="py-2 pr-3">{head}</th>
            <th className="py-2 pr-3 text-right">Tıklama</th>
            <th className="py-2 pr-3 text-right">Gösterim</th>
            <th className="py-2 pr-3 text-right">TO</th>
            <th className="py-2 text-right">Ort. sıra</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.key}-${i}`} className="border-b border-border/60">
              <td className="max-w-[460px] truncate py-1.5 pr-3 font-medium" title={r.key}>
                {onPick ? (
                  <Button variant="link" className="h-auto max-w-full truncate p-0 text-left" onClick={() => onPick(r.key)}>
                    {r.key}
                  </Button>
                ) : (
                  r.key
                )}
              </td>
              <td className="py-1.5 pr-3 text-right tabular-nums">{formatGscNumber(r.clicks)}</td>
              <td className="py-1.5 pr-3 text-right tabular-nums">{formatGscNumber(r.impressions)}</td>
              <td className="py-1.5 pr-3 text-right tabular-nums">{formatGscCtr(r.ctr)}</td>
              <td className="py-1.5 text-right tabular-nums">{formatGscPosition(r.position)}</td>
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-3 text-muted-foreground">{empty}</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
