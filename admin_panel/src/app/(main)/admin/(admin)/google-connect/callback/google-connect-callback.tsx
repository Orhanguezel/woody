'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useGscGoogleExchangeMutation } from '@/integrations/hooks';
import { getErrorMessage, gscErrorText } from '@/integrations/shared';

/** Google OAuth geri donusu: kodu backend'e verir, refresh token sifreli saklanir. */
export function GoogleConnectCallback() {
  const router = useRouter();
  const params = useSearchParams();
  const [exchange] = useGscGoogleExchangeMutation();
  const [state, setState] = React.useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = React.useState('Google bağlantısı tamamlanıyor…');
  const started = React.useRef(false);

  React.useEffect(() => {
    if (started.current) return;
    started.current = true;
    const error = params.get('error');
    const code = params.get('code');
    const oauthState = params.get('state');
    if (error || !code || !oauthState) {
      setState('error');
      setMessage(error === 'access_denied' ? 'Google izni verilmedi.' : gscErrorText(error) || 'Google geri dönüşünde kod yok.');
      return;
    }
    exchange({ code, state: oauthState })
      .unwrap()
      .then(() => {
        setState('success');
        setMessage('Google hesabı bağlandı. Search Console’a yönlendiriliyorsunuz…');
        window.setTimeout(() => router.replace('/admin/search-console'), 1500);
      })
      .catch((err) => {
        setState('error');
        setMessage(gscErrorText(getErrorMessage(err)) || 'Bağlantı tamamlanamadı.');
      });
  }, [exchange, params, router]);

  const Icon = state === 'success' ? CheckCircle2 : state === 'error' ? XCircle : Loader2;
  return (
    <div className="flex min-h-[420px] items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-base">Google bağlantısı</CardTitle>
          <CardDescription>Search Console erişimi</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center gap-3">
            <Icon className={state === 'loading' ? 'size-5 animate-spin' : 'size-5'} />
            <span>{message}</span>
          </div>
          {state === 'error' ? (
            <Button size="sm" variant="outline" onClick={() => router.replace('/admin/search-console')}>
              Search Console’a dön
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
