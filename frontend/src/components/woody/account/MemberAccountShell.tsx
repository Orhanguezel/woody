'use client';

import { tUi } from '@/i18n/staticUi';

import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { Loader2, LogOut, ShoppingBag } from 'lucide-react';
import { useMeQuery } from '@/integrations/rtk/hooks';
import MemberAccountNav from './MemberAccountNav';
import Login from '@/components/containers/auth/Login';

// Reuses productsPark's grouped account sections, with Woody's existing routes/APIs.
export default function MemberAccountShell({ children }: { children: React.ReactNode }) {
  const { locale } = useParams<{ locale: string }>();
  const t = (key: string) => tUi(locale, key);
  const pathname = usePathname();
  const { data, isLoading, error, refetch } = useMeQuery(undefined, { refetchOnMountOrArgChange: true });
  const unauthorized = error && 'status' in error && error.status === 401;
  // One login form, reused directly at the account entry instead of an extra gate page.
  if (unauthorized) return <Login redirectTo={pathname} />;
  return (
    <div dir={locale === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#fff9ee] px-4 pb-16 pt-28 text-[#24333f] sm:px-6">
      <div className="mx-auto max-w-7xl">
        {isLoading ? <p role="status" className="flex items-center gap-2 py-16"><Loader2 className="size-5 animate-spin" />{t("Hesabınız yükleniyor…")}</p> : error || !data?.user ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-orange-100 bg-white p-8 text-center">
            <h1 className="text-2xl font-bold">{t("Hesabınız yüklenemedi")}</h1>
            <p className="mt-3 text-slate-600">{t("Bağlantıyı kontrol edip yeniden deneyin.")}</p>
            <button type="button" onClick={() => refetch()} className="mt-6 rounded-xl border px-6 py-3">{t('Yeniden dene')}</button>
            <Link className="ml-4 underline" href={`/${locale}/login`}>{t("Giriş ekranına dön")}</Link>
          </section>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
            <aside className="min-w-0 rounded-2xl border border-[#eadfce] bg-white p-4 lg:sticky lg:top-24">
              <div className="mb-5 border-b border-orange-100 px-2 pb-5">
                <p className="text-xs font-bold uppercase tracking-widest text-[#a7530a]">{t("Hesabım")}</p>
                <p className="mt-2 truncate font-bold">{data.user.full_name || t("Hoş geldiniz")}</p>
                <p className="mt-1 truncate text-xs text-slate-500">{data.user.email}</p>
              </div>
              <MemberAccountNav locale={locale} active={pathname} />
              <div className="mt-3 flex flex-wrap gap-4 border-t border-orange-100 px-2 pt-4 text-sm lg:flex-col">
                <Link href={`/${locale}/store`} className="flex items-center gap-2"><ShoppingBag className="size-4" />{t("Mağazaya dön")}</Link>
                <Link href={`/${locale}/logout`} className="flex items-center gap-2 text-slate-500"><LogOut className="size-4" />{t("Çıkış yap")}</Link>
              </div>
            </aside>
            <div className="min-w-0">{children}</div>
          </div>
        )}
      </div>
    </div>
  );
}
