'use client';

import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from './gsc-ui';

import * as React from 'react';
import { ExternalLink, Search, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import {
  useGscDeleteSitemapMutation,
  useGscInspectMutation,
  useGscSitemapsQuery,
  useGscSubmitSitemapMutation,
} from '@/integrations/hooks';
import { GSC_VERDICT_LABELS, getErrorMessage, gscErrorText, type GscInspectResp } from '@/integrations/shared';

const dt = (v: string) => (v ? new Date(v).toLocaleString('tr-TR') : '—');

export function SitemapTab({ site, origin }: { site: string; origin: string }) {
  const { data, error } = useGscSitemapsQuery(site ? { site_url: site } : {});
  const [submit, submitState] = useGscSubmitSitemapMutation();
  const [remove, removeState] = useGscDeleteSitemapMutation();
  const [inspect, inspectState] = useGscInspectMutation();
  const [feedpath, setFeedpath] = React.useState('');
  const [url, setUrl] = React.useState('');
  const [result, setResult] = React.useState<GscInspectResp | null>(null);

  React.useEffect(() => {
    if (origin && !feedpath) setFeedpath(`${origin}/sitemap.xml`);
  }, [origin, feedpath]);

  const submitFeed = async () => {
    try {
      await submit({ feedpath: feedpath.trim(), site_url: site || undefined }).unwrap();
      toast.success('Site haritası Google’a gönderildi.');
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Gönderilemedi.');
    }
  };

  const removeFeed = async (path: string) => {
    if (!window.confirm(`${path} Search Console’dan kaldırılsın mı?`)) return;
    try {
      await remove({ feedpath: path, site_url: site || undefined }).unwrap();
      toast.success('Site haritası kaldırıldı.');
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Kaldırılamadı.');
    }
  };

  const runInspect = async () => {
    try {
      setResult(await inspect({ url: url.trim(), site_url: site || undefined }).unwrap());
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Denetlenemedi.');
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Site haritaları</CardTitle>
          <CardDescription>Google’a gönderilmiş site haritaları ve okunma durumu.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input value={feedpath} onChange={(e) => setFeedpath(e.target.value)} className="min-w-0 flex-1" />
            <Button size="sm" onClick={submitFeed} disabled={!feedpath.trim() || submitState.isLoading}>
              <Send className="mr-2 size-4" />
              Gönder
            </Button>
          </div>
          {error ? <p className="text-destructive text-sm">{gscErrorText(getErrorMessage(error))}</p> : null}
          <ul className="space-y-2 text-sm">
            {(data?.items ?? []).map((s) => (
              <li key={s.path} className="rounded-2xl border border-gm-border-soft bg-gm-surface/20 p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0 break-all font-medium">{s.path}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    disabled={removeState.isLoading}
                    onClick={() => void removeFeed(s.path)}
                    aria-label="Kaldır"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                  {s.errors > 0 ? <Badge variant="destructive">{s.errors} hata</Badge> : null}
                  {s.warnings > 0 ? <Badge variant="secondary">{s.warnings} uyarı</Badge> : null}
                  {s.errors === 0 && s.warnings === 0 ? <Badge>Sorunsuz</Badge> : null}
                  {s.is_pending ? <Badge variant="outline">İşleniyor</Badge> : null}
                  <span>{s.submitted} adres</span>
                  <span>· gönderildi {dt(s.last_submitted)}</span>
                  <span>· Google okudu {dt(s.last_downloaded)}</span>
                </div>
              </li>
            ))}
            {data && data.items.length === 0 ? <li className="text-muted-foreground">Gönderilmiş site haritası yok.</li> : null}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tek adres denetle</CardTitle>
          <CardDescription>Bir sayfanın Google’daki güncel durumunu sorun (sonuç İndeks Durumu’na da yazılır).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`${origin || 'https://site.com'}/tr/blog/...`} className="min-w-0 flex-1" />
            <Button size="sm" onClick={runInspect} disabled={!url.trim() || inspectState.isLoading}>
              <Search className="mr-2 size-4" />
              {inspectState.isLoading ? 'Soruluyor…' : 'Denetle'}
            </Button>
          </div>
          {result ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">Sonuç</dt>
              <dd><Badge variant={result.verdict === 'PASS' ? 'default' : 'secondary'}>{GSC_VERDICT_LABELS[result.verdict] ?? result.verdict}</Badge></dd>
              <dt className="text-muted-foreground">Kapsam</dt>
              <dd>{result.coverage || '—'}</dd>
              <dt className="text-muted-foreground">Son tarama</dt>
              <dd>{dt(result.last_crawl)}</dd>
              <dt className="text-muted-foreground">robots.txt</dt>
              <dd>{result.robots || '—'}</dd>
              <dt className="text-muted-foreground">Sizin canonical</dt>
              <dd className="break-all">{result.user_canonical || '—'}</dd>
              <dt className="text-muted-foreground">Google canonical</dt>
              <dd className="break-all">{result.google_canonical || '—'}</dd>
              <dt className="text-muted-foreground">Zengin sonuç</dt>
              <dd>{result.rich_result_types.length ? result.rich_result_types.join(', ') : 'Algılanmadı'}</dd>
            </dl>
          ) : null}
          {url.trim() ? (
            <Button size="sm" variant="outline" asChild>
              <a
                href={`https://search.google.com/search-console/inspect?resource_id=${encodeURIComponent(site)}&id=${encodeURIComponent(url.trim())}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="mr-2 size-4" />
                Search Console’da aç / dizine eklenmesini iste
              </a>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
