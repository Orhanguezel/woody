'use client';

import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from './gsc-ui';

import * as React from 'react';
import { Copy, Power, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  useGscGoogleClientQuery,
  useGscGoogleClientUpdateMutation,
  useGscGoogleDisconnectMutation,
  useLazyGscGoogleAuthUrlQuery,
} from '@/integrations/hooks';
import { getErrorMessage, gscErrorText, type GscStatusDetail } from '@/integrations/shared';

export function ConnectionTab({ status }: { status?: GscStatusDetail }) {
  const { data: client } = useGscGoogleClientQuery();
  const [saveClient, saveState] = useGscGoogleClientUpdateMutation();
  const [disconnect, disconnectState] = useGscGoogleDisconnectMutation();
  const [fetchAuthUrl, authState] = useLazyGscGoogleAuthUrlQuery();
  const [clientId, setClientId] = React.useState('');
  const [clientSecret, setClientSecret] = React.useState('');
  const [site, setSite] = React.useState('');
  const [saJson, setSaJson] = React.useState('');

  const saveServiceAccount = async (value: string) => {
    try {
      await saveClient({ service_account_json: value }).unwrap();
      setSaJson('');
      toast.success(value ? 'Servis hesabı kaydedildi.' : 'Servis hesabı kaldırıldı.');
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Kaydedilemedi.');
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Kopyalandı.');
    } catch {
      toast.error('Kopyalanamadı.');
    }
  };

  React.useEffect(() => {
    if (client) {
      setClientId(client.client_id);
      setSite(client.site);
    }
  }, [client]);

  const handleSave = async () => {
    try {
      await saveClient({
        client_id: clientId.trim(),
        site: site.trim(),
        ...(clientSecret.trim() ? { client_secret: clientSecret.trim() } : {}),
      }).unwrap();
      setClientSecret('');
      toast.success('Google istemci bilgileri kaydedildi.');
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Kaydedilemedi.');
    }
  };

  const handleConnect = async () => {
    try {
      const res = await fetchAuthUrl().unwrap();
      // Ayni sekmede git: geri donus /admin/google-connect/callback sayfasina gelir.
      window.location.href = res.url;
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Bağlantı başlatılamadı.');
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Google bağlantısı kesilsin mi? Search Console verileri görünmez olur.')) return;
    try {
      await disconnect().unwrap();
      toast.success('Google bağlantısı kesildi.');
    } catch (err) {
      toast.error(gscErrorText(getErrorMessage(err)) || 'Bağlantı kesilemedi.');
    }
  };

  const copyCallback = async () => {
    try {
      await navigator.clipboard.writeText(client?.callback_uri ?? '');
      toast.success('Adres kopyalandı.');
    } catch {
      toast.error('Kopyalanamadı.');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="lg:col-span-2">
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Servis hesabı (önerilen)</CardTitle>
            <Badge variant={status?.auth_mode === 'service_account' && status.connected ? 'default' : 'secondary'}>
              {status?.auth_mode === 'service_account' ? (status.connected ? 'Bağlı' : 'Erişim bekliyor') : 'Kurulmadı'}
            </Badge>
          </div>
          <CardDescription>
            Süresi dolmayan bağlantı. Kaydedilen servis hesabının e-postasını Search Console → Ayarlar → Kullanıcılar ve
            izinler → “Kullanıcı ekle” ile <b>Tam</b> izinle ekleyin. Servis hesabı kayıtlıysa OAuth yerine o kullanılır.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {status?.service_account_email ? (
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-2xl border border-gm-border-soft bg-gm-surface/40 px-4 py-3 text-xs">{status.service_account_email}</code>
              <Button variant="outline" size="icon" className="size-8" onClick={() => void copyText(status.service_account_email ?? '')} aria-label="E-postayı kopyala">
                <Copy className="size-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void saveServiceAccount('')} disabled={saveState.isLoading}>
                Kaldır
              </Button>
            </div>
          ) : null}
          {status?.auth_mode === 'service_account' && status.error ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-destructive">{gscErrorText(status.error)}</div>
          ) : null}
          {status?.auth_mode === 'service_account' && status.connected ? (
            <p className="rounded-md border border-gm-success/30 bg-gm-success/5 p-3 text-gm-success">
              Servis hesabı bu Search Console mülküne erişebiliyor. İndeks ve performans sekmelerindeki veriler canlı Google API bağlantısıyla güncellenir.
            </p>
          ) : null}
          <textarea
            value={saJson}
            onChange={(e) => setSaJson(e.target.value)}
            rows={3}
            placeholder={status?.service_account_email ? 'Değiştirmek için yeni JSON anahtarını yapıştırın' : 'Servis hesabı JSON anahtarını yapıştırın ({"type":"service_account",…})'}
            className="w-full rounded-2xl border border-gm-border-soft bg-gm-surface/40 px-4 py-3 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gm-gold/50"
          />
          <Button size="sm" onClick={() => void saveServiceAccount(saJson.trim())} disabled={saveState.isLoading || !saJson.trim()}>
            Servis hesabını kaydet
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Google hesabı (OAuth)</CardTitle>
            <Badge variant={status?.auth_mode === 'oauth' && status.connected ? 'default' : 'secondary'}>
              {status?.auth_mode === 'oauth' && status.connected ? 'Bağlı' : 'Bağlı değil'}
            </Badge>
          </div>
          <CardDescription>
            Alternatif: Search Console mülkünün sahibi olan Google hesabıyla bağlanın. Yalnız Search Console yetkisi istenir.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {status?.auth_mode === 'oauth' && status.error && !status.connected ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-destructive">{gscErrorText(status.error)}</div>
          ) : null}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
            <dt className="text-muted-foreground">Mülk</dt>
            <dd className="break-all font-medium">{status?.site || '—'}</dd>
            <dt className="text-muted-foreground">Bağlandı</dt>
            <dd>{status?.connected_at ? new Date(status.connected_at).toLocaleString('tr-TR') : '—'}</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleConnect} disabled={authState.isFetching || !status?.has_client}>
              <ShieldCheck className="mr-2 size-4" />
              {status?.auth_mode === 'oauth' && status.connected ? 'Yeniden bağlan' : 'Google’a bağlan'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDisconnect}
              disabled={disconnectState.isLoading || status?.auth_mode !== 'oauth' || !status.connected}
            >
              <Power className="mr-2 size-4" />
              Bağlantıyı kes
            </Button>
          </div>
          {!status?.has_client ? (
            <p className="text-muted-foreground text-xs">Önce sağdaki OAuth istemci bilgilerini kaydedin.</p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>OAuth istemcisi</CardTitle>
          <CardDescription>
            Google Cloud Console → API’ler ve Hizmetler → Kimlik Bilgileri’ndeki “Web uygulaması” istemcisi. Projede
            “Google Search Console API” etkin olmalı.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="space-y-1.5">
            <Label>Yetkili yönlendirme URI’si (istemciye ekleyin)</Label>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-2xl border border-gm-border-soft bg-gm-surface/40 px-4 py-3 text-xs">{client?.callback_uri ?? '—'}</code>
              <Button variant="outline" size="icon" className="size-8" onClick={copyCallback} aria-label="Adresi kopyala">
                <Copy className="size-4" />
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gsc-client-id">Client ID</Label>
            <Input id="gsc-client-id" name="gsc-client-id" autoComplete="off" data-1p-ignore data-lpignore="true" value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="….apps.googleusercontent.com" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gsc-client-secret">Client secret</Label>
            <Input
              id="gsc-client-secret"
              name="gsc-client-secret"
              type="password"
              autoComplete="new-password"
              data-1p-ignore
              data-lpignore="true"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder={client?.client_secret_preview ? `Kayıtlı: ${client.client_secret_preview} (değiştirmek için yazın)` : 'GOCSPX-…'}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gsc-site">Search Console mülkü</Label>
            <Input id="gsc-site" name="gsc-site" autoComplete="off" value={site} onChange={(e) => setSite(e.target.value)} placeholder="https://site.com/ veya sc-domain:site.com" />
          </div>
          <Button size="sm" onClick={handleSave} disabled={saveState.isLoading || !clientId.trim()}>
            Kaydet
          </Button>
          <p className="text-muted-foreground text-xs">Client secret ve Google yetki anahtarı veritabanında şifreli saklanır.</p>
        </CardContent>
      </Card>
    </div>
  );
}
