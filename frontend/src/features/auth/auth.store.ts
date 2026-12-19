'use client';

import { useMemo } from 'react';
import { useMeQuery } from '@/integrations/rtk/public/auth.endpoints';
import type { User } from '@/integrations/shared';

type AuthState = {
  isAuthenticated: boolean;
  /** True iken ME sorgusu hala beklemekte; redirect kararı vermeyin. */
  isLoading: boolean;
  /** True olunca ilk oturum sorgusu tamamlanmıştır. */
  isReady: boolean;
  user: User | null;
};

export function useAuthStore(): AuthState {
  // Cookie sessions are valid even without a localStorage bearer token.
  const { data, isLoading, isUninitialized, isError } = useMeQuery();

  return useMemo<AuthState>(() => {
    const user = data?.user ?? null;

    // İlk oturum sorgusu bitmeden giriş kararı verme; arka plan yenilemesinde kullanıcıyı gizleme.
    const stillLoading = isUninitialized || isLoading;
    if (stillLoading && !isError) {
      return { isAuthenticated: false, isLoading: true, isReady: false, user: null };
    }

    // Sorgu bitti
    return {
      isAuthenticated: !isError && !!user,
      isLoading: false,
      isReady: true,
      user: isError ? null : user,
    };
  }, [data, isLoading, isUninitialized, isError]);
}
