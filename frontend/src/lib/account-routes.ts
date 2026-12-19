import { safeAuthRedirect } from './auth-redirect';

export const ACCOUNT_PATH = '/me';

/** All legacy account/order entry points lead to the same customer panel. */
export function accountDestination(value: string | undefined, locale: string) {
  const fallback = `/${locale}${ACCOUNT_PATH}`;
  const safe = safeAuthRedirect(value, fallback);
  const url = new URL(safe, 'https://local.invalid');
  const path = url.pathname.replace(/\/$/, '');
  if (['/orders', '/profile', '/me/orders', `/${locale}/orders`, `/${locale}/profile`, `/${locale}/me/orders`].includes(path)) {
    return `${fallback}${url.search}${url.hash}`;
  }
  return safe;
}
