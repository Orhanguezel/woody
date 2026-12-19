export const ACCOUNT_ITEMS = [
  { path: '/me', label: 'Siparişlerim', description: 'Sipariş, ödeme ve kargo takibi' },
  { path: '/me/library', label: 'Kütüphanem', description: 'Satın aldığınız dijital içerikler' },
  { path: '/me/notifications', label: 'Bildirimler', description: 'Hesabınızla ilgili güncellemeler' },
  { path: '/me/settings', label: 'Hesap ayarları', description: 'Kişisel bilgiler ve tercihler' },
] as const;

export function isAccountPathActive(pathname: string, locale: string, path: string) {
  const target = `/${locale}${path}`;
  if (path === '/me/library' && pathname.startsWith(`/${locale}/me/contents/`)) return true;
  return pathname === target || (path !== '/me' && pathname.startsWith(`${target}/`));
}
