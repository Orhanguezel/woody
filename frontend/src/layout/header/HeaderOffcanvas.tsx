'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useClientSearchParams } from '@/lib/useClientSearchParams';
import { tUi } from '@/i18n/staticUi';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

import { SiteLogo } from '@/layout/SiteLogo';
import { useLocaleShort, switchLocale, useActiveLocales } from '@/i18n';
import { normLocaleTag, localizePath, getLanguageLabel, type SupportedLocale } from '@/integrations/shared';
import SocialLinks from '@/components/common/public/SocialLinks';
import { IconGlobe, IconMail, IconPhone } from '@/components/ui/icons';
import { useListMenuItemsQuery } from '@/integrations/rtk/public/menu_items.endpoints';
import { useGetSiteSettingByKeyQuery } from '@/integrations/rtk/public/site_settings.endpoints';
import type { PublicMenuItemDto } from '@/integrations/shared';
import { useUiSection } from '@/i18n';
import { useAuthStore } from '@/features/auth/auth.store';
import { FOCUS_RING } from '@/lib/a11y';
import { getHeaderFallbackMenu, getPublicAppName } from '@/lib/site-config';
import { WOODY_LOCALES } from '@/components/woody/routes';

export type SimpleBrand = {
  name: string;
  email?: string;
  phone?: string;
  website?: string;
  socials?: Record<string, string>;
};

export type HeaderOffcanvasProps = {
  open: boolean;
  onClose: () => void;
  brand?: SimpleBrand;
  locale?: string;
  menuItems?: MenuItemWithChildren[];
};

type MenuItemWithChildren = PublicMenuItemDto & {
  children?: MenuItemWithChildren[];
};

type FallbackMenuItem = {
  id: string;
  url?: string;
  label: Record<string, string>;
  children?: FallbackMenuItem[];
};

const FALLBACK_MENU = getHeaderFallbackMenu() as FallbackMenuItem[];

const REFERENCE_NAV = [
  { id: 'ref-home', url: '/', labels: { tr: 'HOME', en: 'HOME', de: 'HOME' } },
  { id: 'ref-store', url: '/store', labels: { tr: 'WOODY STORE', en: 'WOODY STORE', de: 'WOODY STORE' } },
  { id: 'ref-preschool', url: '/preschool', labels: { tr: 'OKUL', en: 'SCHOOL', de: 'SCHULE' } },
  { id: 'ref-workshop', url: '/workshop', labels: { tr: 'MINI SCHOOL', en: 'MINI SCHOOL', de: 'MINI SCHOOL' } },
  { id: 'ref-home-tutor', url: '/home-tutor', labels: { tr: 'EV & ÖZEL DERS', en: 'HOME & PRIVATE LESSON', de: 'ZUHAUSE & EINZELUNTERRICHT' } },
  { id: 'ref-academy', url: '/woody-academy', labels: { tr: 'WOODY ACADEMY', en: 'WOODY ACADEMY', de: 'WOODY ACADEMY' } },
  { id: 'ref-blog', url: '/blog', labels: { tr: 'BLOG', en: 'BLOG', de: 'BLOG' } },
] as const;

const cleanHashLink = (href: string) => {
  if (!href) return href;
  let clean = href;
  if (href.startsWith('#')) return `/${href.substring(1)}`;
  if (href.startsWith('/#')) return `/${href.substring(2)}`;
  const localePattern = WOODY_LOCALES.map((loc) => loc.replace('-', '\\-')).join('|');
  clean = clean.replace(new RegExp(`^\\/(${localePattern})(\\/|$)`, 'i'), '/');
  if (clean.includes('#')) return `/${clean.split('#')[1]}`;
  return clean;
};

// Login/register arrangement reused from Konigsmassage HeaderOffcanvas.
const HeaderOffcanvas: React.FC<HeaderOffcanvasProps> = ({ open, onClose, brand, locale: localeProp, menuItems }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useClientSearchParams();
  const asPath = searchParams.toString() ? `${pathname}?${searchParams.toString()}` : pathname;

  const resolvedLocale = useLocaleShort(localeProp);
  const t = (key: string) => tUi(resolvedLocale, key);
  const { locales: activeLocales, isLoading: localesLoading } = useActiveLocales();
  const { ui } = useUiSection('ui_header', resolvedLocale);

  const { data: contactInfoSetting } = useGetSiteSettingByKeyQuery({ key: 'contact_info', locale: resolvedLocale });
  const { data: socialsSetting } = useGetSiteSettingByKeyQuery({ key: 'socials', locale: resolvedLocale });
  const { data: companyBrandSetting } = useGetSiteSettingByKeyQuery({ key: 'company_brand', locale: resolvedLocale });

  const brandFromSettings = useMemo(() => {
    const contact = (contactInfoSetting?.value ?? {}) as any;
    const socials = (socialsSetting?.value ?? {}) as Record<string, string>;
    const brandVal = (companyBrandSetting?.value ?? {}) as any;
    const name = (brandVal?.name as string) || (contact?.companyName as string) || getPublicAppName();
    const website = (brandVal?.website as string) || (contact?.website as string) || '';
    const phones = Array.isArray(contact?.phones) ? contact.phones : [];
    const phone = (phones[0] as string | undefined) || (contact?.whatsappNumber as string | undefined) || (brandVal?.phone as string | undefined) || '';
    const email = (contact?.email as string) || (brandVal?.email as string) || '';
    const mergedSocials: Record<string, string> = { ...(brandVal?.socials as Record<string, string> | undefined), ...(socials ?? {}) };
    return { name, website, phone, email, socials: mergedSocials };
  }, [contactInfoSetting?.value, socialsSetting?.value, companyBrandSetting?.value]);

  const effectiveBrand = useMemo(() => ({
    ...brandFromSettings, ...(brand ?? {}),
    socials: { ...(brandFromSettings.socials ?? {}), ...(brand?.socials ?? {}) },
  }), [brandFromSettings, brand]);

  const webHost = useMemo(() => (effectiveBrand.website || '').replace(/^https?:\/\//, ''), [effectiveBrand.website]);
  const safePhone = (effectiveBrand.phone || '').replace(/\s+/g, '');

  const onLangChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = normLocaleTag(e.target.value);
    if (!next) return;
    await switchLocale(router, asPath, next as SupportedLocale, activeLocales);
    onClose();
  };

  const { data: menuData, isLoading: isMenuLoading } = useListMenuItemsQuery({
    location: 'header', is_active: true, locale: resolvedLocale, nested: true,
  }, { skip: !!menuItems });

  const headerMenuItems: MenuItemWithChildren[] = useMemo(() => {
    if (menuItems) return menuItems;
    const raw = menuData as any;
    const list: MenuItemWithChildren[] = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
    const isPublicAuthMenuItem = (item: MenuItemWithChildren) => {
      const rawUrl = cleanHashLink(String(item.url || (item as any).href || '')).toLowerCase();
      const title = String(item.title || (item as any).label || '').toLowerCase();
      return /(^|\/)(login|register|logout|auth)(\/|$)/.test(rawUrl)
        || /\b(login|register|registrieren|anmelden|sign in|sign up)\b/i.test(title)
        || /\b(giriş|kayıt|çıkış)\b/i.test(title);
    };
    const filterPublicMenu = (items: MenuItemWithChildren[]): MenuItemWithChildren[] =>
      items
        .filter((item) => !isPublicAuthMenuItem(item))
        .map((item) => ({
          ...item,
          children: item.children?.length ? filterPublicMenu(item.children as MenuItemWithChildren[]) : undefined,
        }));
    const sortRecursive = (items: MenuItemWithChildren[]): MenuItemWithChildren[] =>
      filterPublicMenu(items).slice().sort((a, b) => ((a as any)?.order_num ?? 0) - ((b as any)?.order_num ?? 0))
        .map((it) => ({ ...it, children: it.children ? sortRecursive(it.children as MenuItemWithChildren[]) : undefined }));
    const mapItem = (item: FallbackMenuItem): MenuItemWithChildren => ({
      id: item.id,
      url: item.url ?? '',
      title: item.label[resolvedLocale] || item.label.tr || item.label.en,
      ...(item.children?.length ? { children: item.children.map(mapItem) } : {}),
    } as MenuItemWithChildren);
    // DB menusu TEK kaynak (URL dedupe ile) — REFERENCE_NAV kilidi yalnizca API bos ise fallback.
    if (list.length) {
      const flat = sortRecursive(list);
      const seen = new Set<string>();
      const out: MenuItemWithChildren[] = [];
      for (const item of flat) {
        const key = cleanHashLink(String(item.url || ''));
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(item);
      }
      if (out.length > 0) return out;
    }
    const source = filterPublicMenu(FALLBACK_MENU.map(mapItem));
    return REFERENCE_NAV.map((ref, index) => {
      const apiItem = source.find((item) => cleanHashLink(String(item.url || '')) === ref.url);
      return {
        id: apiItem?.id || ref.id,
        url: apiItem?.url || ref.url,
        title: ref.labels[resolvedLocale as keyof typeof ref.labels] || ref.labels.en,
        order_num: apiItem?.order_num ?? (index + 1) * 10,
      } as MenuItemWithChildren;
    });
  }, [menuData, resolvedLocale, menuItems]);

  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({});
  useEffect(() => { if (!open) setOpenSubmenus({}); }, [open]);
  const toggleSubmenu = (id: string) => setOpenSubmenus((prev) => ({ ...prev, [id]: !prev[id] }));

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && open) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const renderMenuItem = (item: MenuItemWithChildren, depth = 0) => {
    const rawUrl = item.url || (item as any).href || '#';
    const href = localizePath(resolvedLocale, rawUrl);
    const hasChildren = !!item.children && item.children.length > 0;
    const id = String(item.id ?? rawUrl ?? `menu-${depth}-${href}`);
    const isOpen = !!openSubmenus[id];

    if (!hasChildren) {
      return (
        <li key={id} className="border-b border-border-light last:border-0">
          <Link
            href={localizePath(resolvedLocale, cleanHashLink(item.url || '#'))}
            onClick={onClose}
            className={`block rounded-md py-3.5 font-normal text-sm text-text-primary transition-colors hover:text-brand-primary ${FOCUS_RING}`}
          >
            {item.title || rawUrl}
          </Link>
        </li>
      );
    }

    return (
      <li key={id} className="border-b border-border-light last:border-0">
        <button
          type="button"
          onClick={() => toggleSubmenu(id)}
          aria-expanded={isOpen}
          className={`flex w-full items-center justify-between rounded-md py-3.5 text-left font-normal text-sm transition-colors ${FOCUS_RING} ${isOpen ? 'text-brand-primary' : 'text-text-primary hover:text-brand-primary'}`}
        >
          <span>{item.title || rawUrl}</span>
          <svg
            className={`h-3 w-3 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        {isOpen && (
          <ul className="pl-4 border-l border-border-light mb-2">
            {item.children!.map((child) => renderMenuItem(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  const profileHref = localizePath(resolvedLocale, '/me');
  const logoutHref = localizePath(resolvedLocale, '/logout');
  const { isAuthenticated } = useAuthStore();

  return (
      <dialog
        ref={dialogRef}
        id="header-offcanvas"
        onCancel={onClose}
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return;
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), select:not(:disabled), [tabindex="0"]'))
            .filter((element) => element.getClientRects().length > 0);
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
        className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-md border-0 bg-white p-0 text-[#24333f] shadow-2xl backdrop:bg-black/45 open:animate-[offcanvas-enter_220ms_ease-out] motion-reduce:animate-none"
        aria-label={t("Menu")}
        dir={resolvedLocale === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="min-h-full overflow-y-auto p-6 sm:p-8">
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="flex justify-between items-center mb-10">
              <Link href={localizePath(resolvedLocale, '/')} onClick={onClose} aria-label={tUi(resolvedLocale, 'Home')} className={`rounded-md ${FOCUS_RING}`}>
                <SiteLogo alt={effectiveBrand.name}
                  wrapperClassName="!w-40 h-12" className="!h-12 !w-full object-contain" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("Menüyü kapat")}
                className={`flex h-10 w-10 items-center justify-center rounded-full border border-border-light text-text-muted transition-all hover:border-brand-primary hover:text-brand-primary ${FOCUS_RING}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-6 rounded-2xl border border-orange-100 bg-orange-50 p-5">
              <p className="font-bold">{isAuthenticated ? t("Hesabım") : t("Hesabınıza hoş geldiniz")}</p>
              <p className="mt-1 text-sm text-slate-600">{t("Siparişleriniz, dijital içerikleriniz ve hesap bilgileriniz bir arada.")}</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link href={isAuthenticated ? profileHref : `${localizePath(resolvedLocale, '/login')}?next=${encodeURIComponent(profileHref)}`} onClick={onClose} className={`rounded-xl bg-[#d96f12] px-3 py-3 text-center text-sm font-bold text-white ${FOCUS_RING}`}>
                  {isAuthenticated ? t("Hesabım") : t("Sign in")}
                </Link>
                <Link href={isAuthenticated ? logoutHref : localizePath(resolvedLocale, '/register')} onClick={onClose} className={`rounded-xl border border-orange-200 bg-white px-3 py-3 text-center text-sm font-bold ${FOCUS_RING}`}>
                  {isAuthenticated ? t("Çıkış yap") : t("Üye ol")}
                </Link>
              </div>
            </div>

            {/* Language */}
            <div className="flex flex-col gap-2 mb-8">
              <label htmlFor="lang-offcanvas" className="flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-brand-primary font-normal">
                <IconGlobe size={14} />
                <span>{ui('ui_header_language', tUi(resolvedLocale, 'Language'))}</span>
              </label>
              <div className="relative">
                <select
                  id="lang-offcanvas"
                  value={resolvedLocale}
                  onChange={onLangChange}
                  disabled={localesLoading}
                  className={`w-full cursor-pointer appearance-none border border-border-light bg-bg-card p-3 text-sm text-text-primary transition-colors focus:border-brand-primary focus:outline-none ${FOCUS_RING}`}
                >
                  {activeLocales.map((loc) => (
                    <option key={loc} value={loc}>{getLanguageLabel(loc, String(loc).toUpperCase())}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Menu */}
            <nav className="mb-8 flex-1" aria-label={tUi(resolvedLocale, 'Menu')}>
              <ul className="flex flex-col">
                {headerMenuItems.map((it) => renderMenuItem(it, 0))}
                {isMenuLoading && (
                  <li><span className="text-text-muted text-sm py-2 block">{ui('menu_loading', '...')}</span></li>
                )}
              </ul>
            </nav>

            {/* Contact */}
            <div className="mt-auto pt-6 border-t border-border-light">
              <p className="text-xs tracking-[0.15em] uppercase text-brand-primary mb-4">
                {ui('ui_header_contact_info', tUi(resolvedLocale, 'Contact'))}
              </p>
              <ul className="space-y-4">
                {effectiveBrand.website && (
                  <li className="flex items-center group">
                    <div className="w-10 h-10 rounded-full border border-border-light flex items-center justify-center text-text-muted mr-4 group-hover:border-brand-primary group-hover:text-brand-primary transition-all">
                      <IconGlobe size={16} />
                    </div>
                    <Link
                      target="_blank"
                      rel="noopener noreferrer"
                      href={effectiveBrand.website}
                      className={`rounded-md text-sm text-text-secondary transition-colors hover:text-brand-primary ${FOCUS_RING}`}
                    >
                      {webHost}
                    </Link>
                  </li>
                )}
                {effectiveBrand.phone && (
                  <li className="flex items-center group">
                    <div className="w-10 h-10 rounded-full border border-border-light flex items-center justify-center text-text-muted mr-4 group-hover:border-brand-primary group-hover:text-brand-primary transition-all">
                      <IconPhone size={16} />
                    </div>
                    <Link
                      href={safePhone ? `tel:${safePhone}` : localizePath(resolvedLocale, '/contact')}
                      className={`rounded-md text-sm text-text-secondary transition-colors hover:text-brand-primary ${FOCUS_RING}`}
                      aria-label={`${tUi(resolvedLocale, 'Phone')}: ${effectiveBrand.phone}`}
                    >
                      {effectiveBrand.phone}
                    </Link>
                  </li>
                )}
                {effectiveBrand.email && (
                  <li className="flex items-center group">
                    <div className="w-10 h-10 rounded-full border border-border-light flex items-center justify-center text-text-muted mr-4 group-hover:border-brand-primary group-hover:text-brand-primary transition-all">
                      <IconMail size={16} />
                    </div>
                    <Link
                      href={`mailto:${effectiveBrand.email}`}
                      className={`rounded-md text-sm text-text-secondary transition-colors hover:text-brand-primary ${FOCUS_RING}`}
                      aria-label={`${tUi(resolvedLocale, 'Email')}: ${effectiveBrand.email}`}
                    >
                      {effectiveBrand.email}
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="mt-6">
              <SocialLinks socials={effectiveBrand.socials} size="md" onClickItem={onClose} />
            </div>
          </div>
        </div>
      </dialog>
  );
};

export default HeaderOffcanvas;
