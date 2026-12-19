// =============================================================
// FILE: src/i18n/switchLocale.ts
// – Locale switcher (URL-prefix based) (DYNAMIC)
//  - ALWAYS "/{locale}/..." (matches app router: src/app/[locale]/...)
//  - activeLocales verilirse strip işlemi strict olur
// =============================================================

'use client';

import { localizePath, normLocaleTag, type RuntimeLocale } from '@/integrations/shared';

function safeAsPath(asPath?: string) {
  const v = String(asPath || '/').trim();
  return v.startsWith('/') ? v : `/${v}`;
}

function splitAsPath(asPath: string) {
  const s = String(asPath || '/');
  const [pathAndQuery, hash = ''] = s.split('#');
  const [pathname = '/', query = ''] = pathAndQuery.split('?');
  return {
    pathname: pathname || '/',
    query: query ? `?${query}` : '',
    hash: hash ? `#${hash}` : '',
  };
}

function storeLocalePath(pathname: string, nextLocale: string): string {
  if (typeof document === 'undefined' || !/^\/[^/]+\/store\/(?!checkout\/?$)[^/]+\/?$/.test(pathname)) {
    return pathname;
  }

  const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]');
  const alternate = Array.from(links).find((link) => normLocaleTag(link.hreflang) === nextLocale);
  if (alternate) {
    const destination = new URL(alternate.href);
    if (destination.pathname.startsWith(`/${nextLocale}/store/`)) return destination.pathname;
  }
  return '/store';
}

/**
 * ✅ Always "/{locale}/..." kuralı:
 * - App Router yapısı `src/app/[locale]/...` olduğu için prefix zorunlu.
 * - activeLocales verilirse strip işlemi strict olur.
 */
export async function switchLocale(
  router: { push: (url: string, opts?: any) => void; refresh?: () => void },
  currentPath: string,
  next: RuntimeLocale,
  activeLocales?: string[],
) {
  const asPath = safeAsPath(currentPath);
  const { pathname, query, hash } = splitAsPath(asPath);

  const nextLoc = normLocaleTag(next) || 'tr';
  const actives = Array.isArray(activeLocales) ? activeLocales : [];
  const defaultLocale = normLocaleTag(actives[0]) || 'tr';

  const search = new URLSearchParams(query);
  const returnTo = search.get('next');
  if (returnTo?.startsWith('/') && !returnTo.startsWith('//') && !/[\\\u0000-\u001f]/.test(returnTo)) {
    search.set('next', localizePath(nextLoc, returnTo, actives));
  }
  const nextQuery = search.toString() ? `?${search.toString()}` : '';
  const targetPath = storeLocalePath(pathname, nextLoc);
  const finalTarget = localizePath(nextLoc, `${targetPath}${nextQuery}${hash}`, actives, {
    defaultLocale,
  });

  if (finalTarget === asPath) return;

  // Cookie yaz (Next.js i18n / kendi boot mantığın için faydalı)
  try {
    const secure =
      typeof window !== 'undefined' && window.location && window.location.protocol === 'https:'
        ? '; secure'
        : '';
    document.cookie = `NEXT_LOCALE=${encodeURIComponent(nextLoc)}; path=/; max-age=31536000; samesite=lax${secure}`;
  } catch {
    // ignore
  }

  // App Router navigation (soft)
  await router.push(finalTarget, { scroll: false });

  // ✅ Ensure locale-dependent client data refetches
  // (RTK queries / UI strings / etc.), especially when only search/hash changes.
  try {
    router.refresh?.();
  } catch {
    // ignore
  }
}
