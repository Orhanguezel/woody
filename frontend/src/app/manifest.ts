import type { MetadataRoute } from 'next';
import { fetchSetting } from '@/i18n/server';
import { settingIcon } from '@/lib/settingIcon';
import { getDefaultTokenBranding, getManifestPwaStrings, getManifestStartUrl } from '@/lib/site-config';

const FALLBACK_BG = '#FFFFFF';
const FALLBACK_THEME = '#FF6A00';

async function readBrandColors(): Promise<{ bg: string; theme: string }> {
  try {
    const row = await fetchSetting('design_tokens', '*', { revalidate: 300 });
    const raw = row?.value;
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const bg = obj?.colors?.bg_base || FALLBACK_BG;
    const theme = obj?.branding?.theme_color || obj?.colors?.brand_primary || FALLBACK_THEME;
    return { bg, theme };
  } catch {
    return { bg: FALLBACK_BG, theme: FALLBACK_THEME };
  }
}

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [{ bg, theme }, favicon, appIcon] = await Promise.all([
    readBrandColors(),
    fetchSetting('site_favicon', '*', { revalidate: 300 }),
    fetchSetting('site_app_icon_512', '*', { revalidate: 300 }),
  ]);
  const primary = settingIcon(appIcon?.value) || getDefaultTokenBranding().favicon_url;
  const icon = settingIcon(favicon?.value);
  const icons = [primary, icon].filter((url, i, all) => url && all.indexOf(url) === i).map(src => {
    if (/\.svg(?:[?#]|$)/i.test(src)) return { src, sizes: 'any', type: 'image/svg+xml' };
    return src === primary ? { src, sizes: '512x512' } : { src };
  });
  const { name, short_name, description } = getManifestPwaStrings();
  return {
    name,
    short_name,
    description,
    start_url: getManifestStartUrl(),
    display: 'standalone',
    background_color: bg,
    theme_color: theme,
    icons,
  };
}
