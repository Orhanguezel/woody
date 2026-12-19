// =============================================================
// FILE: src/lib/i18n/ui.ts  (DYNAMIC)
// =============================================================
'use client';

import { useMemo } from 'react';
import type { SupportedLocale, TranslatedLabel } from '@/integrations/shared';
import { useListSiteSettingsQuery } from '@/integrations/rtk/public/site_settings.endpoints';

/**
 * Tüm UI yazıları için tek noktadan EN fallback.
 * (Senin uzun obje AYNEN kalır)
 */
export const UI_FALLBACK_EN = {
  ui_header_nav_home: 'Home',
  ui_header_nav_about: 'About Us',
  ui_header_nav_blog: 'Blog',
  ui_header_nav_contact: 'Contact',
  ui_home_hero_title: 'Welcome to Our Website',
  ui_home_hero_subtitle: 'We provide the best solutions for your business.',
  ui_home_hero_cta_primary: 'Get Started',
  ui_home_hero_cta_secondary: 'Learn More',
  ui_404_title: 'Page Not Found',
  ui_404_subtitle: "The page you are looking for might have been moved, deleted, or doesn't exist.",
  ui_404_back_home: 'Back to Homepage',
  ui_404_redirect_info: 'You will be redirected to the homepage in {seconds} seconds.',
  ui_500_title: 'Internal Server Error',
  ui_500_subtitle: 'Something went wrong on our end. Please try again later.',
  ui_500_try_again: 'Try Again',
  ui_generic_error: 'An unexpected error occurred.',
  ui_loading: 'Loading...',
  ui_footer_tagline: 'Digital learning, content, and a focused user experience.',
  cc_aria_close: 'Close',
  cc_banner_aria_close: 'Close',
  cc_banner_aria_region: 'Cookie consent',
  cc_banner_btn_accept: 'Accept All',
  cc_banner_btn_reject: 'Reject All',
  cc_banner_btn_settings: 'Cookie Settings',
  cc_banner_desc:
    'We use cookies to improve your experience and optionally analyze traffic.',
  cc_banner_link_policy: 'Cookie Policy',
  cc_banner_title: 'Cookies',
  cc_btn_cancel: 'Cancel',
  cc_btn_save: 'Save',
  cc_desc_analytics: 'Helps us understand traffic and performance.',
  cc_desc_necessary: 'Required for core functions such as session, security, and language preference.',
  cc_description:
    'You can choose which cookie categories you allow. Necessary cookies are always enabled.',
  cc_label_analytics: 'Analytics',
  cc_label_necessary: 'Necessary',
  cc_pill_on: 'On',
  cc_title: 'Cookie Settings',
} as const;

export type UIKey = keyof typeof UI_FALLBACK_EN;

type SettingsValueRecord = {
  label?: TranslatedLabel;
  [k: string]: unknown;
};

function normShortLocale(x: unknown): string {
  return String(x || '')
    .trim()
    .toLowerCase()
    .replace('_', '-')
    .split('-')[0]
    .trim();
}

function tryParseJson(x: unknown): unknown {
  if (typeof x !== 'string') return x;
  const s = x.trim();
  if (!s) return x;
  if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
    try {
      return JSON.parse(s);
    } catch {
      return x;
    }
  }
  return x;
}

function normalizeValueToLabel(value: unknown): SettingsValueRecord {
  const v = tryParseJson(value);

  // 1) string -> {label:{en:string}} legacy
  if (typeof v === 'string') {
    return { label: { en: v } as TranslatedLabel };
  }

  // 2) object -> ya {label:{...}} ya da direkt {en:"",tr:""} gibi
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const obj = v as any;

    // { label: {...} }
    if (obj.label && typeof obj.label === 'object' && !Array.isArray(obj.label)) {
      return obj as SettingsValueRecord;
    }

    // { en:"", tr:"" } gibi -> label'a sar
    return { label: obj as TranslatedLabel };
  }

  return {};
}

/**
 * useUIStrings:
 * - keys: DB'deki site_settings.key listesi (örn: ui_header_nav_home)
 * - locale: DB query locale (örn: "de")
 *
 * Fallback:
 *  1) label[locale]
 *  2) label.en
 *  3) label.tr
 *  4) label first value
 *  5) UI_FALLBACK_EN[key]
 *  6) key
 */
export function useUIStrings(keys: readonly string[], locale?: SupportedLocale) {
  const keysForQuery = useMemo(() => keys.map((k) => String(k)), [keys]);

  const { data } = useListSiteSettingsQuery(
    keysForQuery.length
      ? {
          keys: keysForQuery,
          locale,
        }
      : undefined,
  );

  const map = useMemo(() => {
    const out: Record<string, SettingsValueRecord> = {};
    if (!data) return out;

    for (const item of data as any[]) {
      const k = String(item?.key || '').trim();
      if (!k) continue;

      out[k] = normalizeValueToLabel(item?.value);
    }

    return out;
  }, [data]);

  const t = (key: string): string => {
    const k = String(key || '').trim();
    if (!k) return '';

    const raw = map[k];
    const label = (raw?.label || {}) as TranslatedLabel;

    const l = normShortLocale(locale);
    const fallbackFromConst = (UI_FALLBACK_EN as Record<string, string>)[k] ?? '';

    const val =
      (l && (label as any)[l]) ||
      (label as any).en ||
      (label as any).tr ||
      (Object.values(label || {})[0] as string) ||
      fallbackFromConst ||
      k;

    const s = (typeof val === 'string' ? val : '').trim();
    return s || fallbackFromConst || k;
  };

  return { t, map };
}
