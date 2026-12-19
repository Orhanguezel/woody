// =============================================================
// FILE: src/integrations/core/token.ts
// SSR-safe access_token depolama yardımcıları
// =============================================================

const TOKEN_KEY = "access_token";

const isBrowser = () => typeof window !== 'undefined';

export const tokenStore = {
  get(): string {
    if (!isBrowser()) return '';
    try {
      return (window.localStorage.getItem(TOKEN_KEY) || '').trim();
    } catch {
      return '';
    }
  },

  set(token?: string | null) {
    if (!isBrowser()) return;
    try {
      if (!token) window.localStorage.removeItem(TOKEN_KEY);
      else window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // localStorage disabled vs. – sessizce geç
    }
  },
};

/** Store the session before RTK invalidates/refetches authenticated queries. */
export function persistAuthSession<T extends { access_token: string; user: unknown }>(response: T): T {
  tokenStore.set(response.access_token);
  if (isBrowser()) {
    try { window.localStorage.setItem('user', JSON.stringify(response.user)); } catch { /* Cookies still support the session. */ }
  }
  return response;
}
