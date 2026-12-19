'use client';

import React, { useMemo } from 'react';
import { tUi } from '@/i18n/staticUi';

import Link from 'next/link';
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

import SocialLinks from '@/components/common/public/SocialLinks';
import PaymentTrustStrip from './PaymentTrustStrip';
import { SiteLogo } from '@/layout/SiteLogo';
import { useGetSiteSettingByKeyQuery } from '@/integrations/rtk/public/site_settings.endpoints';
import { useListMenuItemsQuery } from '@/integrations/rtk/public/menu_items.endpoints';
import { useLocaleShort, useUiSection } from '@/i18n';
import { localizePath, type PublicMenuItemDto } from '@/integrations/shared';
import { FOCUS_RING } from '@/lib/a11y';
import { formatAddressLine, mergeContactDetails } from '@/lib/contact-details';
import { getCopyrightHolder, getDefaultContactInfo, getDefaultSocialUrls } from '@/lib/site-config';

type FooterLink = {
  id: string;
  url: string;
  title: string;
};

const ABOUT_LABELS: Record<string, string> = {
  tr: 'Hakkımızda', en: 'About Us', de: 'Über uns', ar: 'من نحن',
  fr: 'À propos', ru: 'О нас', es: 'Sobre nosotros', it: 'Chi siamo',
  nl: 'Over ons', 'pt-br': 'Sobre nós',
};

const isExternalHref = (href: string) =>
  /^https?:\/\//i.test(href) || /^mailto:/i.test(href) || /^tel:/i.test(href);

const cleanHashLink = (href: string) => {
  if (!href) return href;
  if (href === '/') return href;
  if (href.startsWith('#')) return `/${href.substring(1)}`;
  if (href.startsWith('/#')) return `/${href.substring(2)}`;
  if (href.includes('#')) return `/${href.split('#')[1]}`;
  return href;
};

function fallbackFooterLinks(locale: string): FooterLink[] {
  return [
    { id: 'preschool', url: '/preschool', title: tUi(locale, 'School') },
    { id: 'workshop', url: '/workshop', title: tUi(locale, 'Workshop') },
    { id: 'home-tutor', url: '/home-tutor', title: tUi(locale, 'Home & Private Lesson') },
    { id: 'academy', url: '/woody-academy', title: 'Woody Academy' },
    { id: 'library', url: '/library', title: tUi(locale, 'Library') },
    { id: 'store', url: '/store', title: 'Woody Store' },
    { id: 'blog', url: '/blog', title: 'Blog' },
  ];
}

const LEGAL_LABELS: Record<string, { url: string; labels: Record<string, string> }> = {
  kvkk: {
    url: '/kvkk',
    labels: { tr: 'KVKK', en: 'Privacy Notice', de: 'Datenschutzhinweis', ar: 'إشعار الخصوصية', fr: 'Avis de confidentialité', ru: 'Конфиденциальность (KVKK)', es: 'Aviso de privacidad', it: 'Privacy (KVKK)', nl: 'Privacyverklaring', 'pt-br': 'Aviso de Privacidade' },
  },
  privacy: {
    url: '/gizlilik',
    labels: { tr: 'Gizlilik Politikası', en: 'Privacy Policy', de: 'Datenschutz', ar: 'سياسة الخصوصية', fr: 'Confidentialité', ru: 'Политика конфиденциальности', es: 'Política de privacidad', it: 'Privacy', nl: 'Privacybeleid', 'pt-br': 'Política de Privacidade' },
  },
  cookies: {
    url: '/cerez-politikasi',
    labels: { tr: 'Çerez Politikası', en: 'Cookie Policy', de: 'Cookie-Richtlinie', ar: 'ملفات تعريف الارتباط', fr: 'Cookies', ru: 'Файлы cookie', es: 'Cookies', it: 'Cookie', nl: 'Cookiebeleid', 'pt-br': 'Cookies' },
  },
  terms: {
    url: '/kullanim-sartlari',
    labels: { tr: 'Kullanım Koşulları', en: 'Terms of Use', de: 'Nutzungsbedingungen', ar: 'شروط الاستخدام', fr: 'Conditions d’utilisation', ru: 'Условия использования', es: 'Términos de uso', it: 'Termini di utilizzo', nl: 'Gebruiksvoorwaarden', 'pt-br': 'Termos de Uso' },
  },
  // Ticari yasal metinler — mesafeli satista zorunlu, odeme saglayici denetiminde aranir.
  preliminaryInfo: {
    url: '/on-bilgilendirme',
    labels: { tr: 'Ön Bilgilendirme Formu', en: 'Preliminary Information Form', de: 'Vorabinformationsformular', ar: 'نموذج المعلومات المسبقة', fr: 'Formulaire d’information préalable', ru: 'Форма предварительной информации', es: 'Formulario de información previa', it: 'Informativa precontrattuale', nl: 'Voorafgaand informatieformulier', 'pt-br': 'Formulário de Informações Prévias' },
  },
  distanceSales: {
    url: '/mesafeli-satis',
    labels: { tr: 'Mesafeli Satış Sözleşmesi', en: 'Distance Sales Agreement', de: 'Fernabsatzvertrag', ar: 'عقد البيع عن بُعد', fr: 'Contrat de vente à distance', ru: 'Договор дистанционной продажи', es: 'Contrato de venta a distancia', it: 'Contratto di vendita a distanza', nl: 'Overeenkomst op afstand', 'pt-br': 'Contrato de Venda à Distância' },
  },
  refund: {
    url: '/iade-cayma',
    labels: { tr: 'İptal, İade ve Geri Ödeme', en: 'Cancellation & Refunds', de: 'Widerruf & Rückerstattung', ar: 'الإلغاء والاسترجاع', fr: 'Annulation et remboursement', ru: 'Отмена и возврат', es: 'Cancelación y reembolso', it: 'Recesso e rimborsi', nl: 'Annulering & terugbetaling', 'pt-br': 'Cancelamento e Reembolso' },
  },
  shipping: {
    url: '/teslimat-ve-kargo',
    labels: { tr: 'Teslimat ve Kargo', en: 'Shipping & Delivery', de: 'Versand & Lieferung', ar: 'الشحن والتسليم', fr: 'Livraison et expédition', ru: 'Доставка и отправка', es: 'Envío y entrega', it: 'Spedizione e consegna', nl: 'Verzending & levering', 'pt-br': 'Entrega e Envio' },
  },
};

function getLegalLinks(locale: string): FooterLink[] {
  return Object.entries(LEGAL_LABELS).map(([id, cfg]) => ({
    id,
    url: cfg.url,
    title: cfg.labels[locale] || cfg.labels.en,
  }));
}

const normalizePhone = (value: string) => value.replace(/\s+/g, '');
const normalizeWhatsApp = (value: string) => value.replace(/[^\d]/g, '');

const Footer: React.FC<{ locale?: string }> = ({ locale: localeProp }) => {
  const fallbackLocale = useLocaleShort();
  const locale = localeProp || fallbackLocale;
  const { ui } = useUiSection('ui_footer', locale);

  const { data: companyBrandSetting } = useGetSiteSettingByKeyQuery({ key: 'company_brand', locale });
  const { data: contactInfoSetting } = useGetSiteSettingByKeyQuery({ key: 'contact_info', locale });
  const { data: socialsSetting } = useGetSiteSettingByKeyQuery({ key: 'socials', locale });
  // Gelistirici kunyesi kodda YAZMAZ — site_settings.developer_branding'den gelir.
  // Admin panel kunyesi (admin-footer.tsx) zaten bu anahtari okuyordu; site footer'i
  // URL'yi koda gomuyordu, ajans alan adi degisince iki yer ayrisiyordu.
  const { data: developerBrandingSetting } = useGetSiteSettingByKeyQuery({
    key: 'developer_branding',
    locale,
  });
  const { data: footerMenuData } = useListMenuItemsQuery({
    location: 'footer',
    is_active: true,
    locale,
    nested: true,
  });

  const { socials } = useMemo(() => {
    const brandVal = (companyBrandSetting?.value ?? {}) as Record<string, unknown>;
    const socialsVal = (socialsSetting?.value ?? {}) as Record<string, string>;
    const mergedSocials: Record<string, string> = {
      ...getDefaultSocialUrls(),
      ...(brandVal.socials as Record<string, string> | undefined),
      ...socialsVal,
    };
    return { socials: mergedSocials };
  }, [companyBrandSetting?.value, socialsSetting?.value]);

  const menuItems: FooterLink[] = useMemo(() => {
    const raw = footerMenuData as unknown as { items?: PublicMenuItemDto[] } | PublicMenuItemDto[] | undefined;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
    if (!list.length) return fallbackFooterLinks(locale);
    return list
      .slice()
      .sort((a, b) => ((a as any)?.order_num ?? 0) - ((b as any)?.order_num ?? 0))
      .map((item) => ({
        id: String(item.id),
        url: item.url || item.href || '#',
        title: item.title || item.slug || 'Link',
      }));
  }, [footerMenuData, locale]);

  const developer = (developerBrandingSetting?.value ?? {}) as Record<string, unknown>;
  const developerUrl = String(developer.url || '').trim();
  const developerLabel =
    String(developer.label || '').trim() ||
    String(developer.full_name || '').trim();

  // Künye iki katmanlı: DB `contact_info` + site-defaults yedeği (aynı normalizasyon
  // iletişim sayfasında da kullanılıyor, iki taraf ayrışmasın).
  const contactDetails = useMemo(
    () => mergeContactDetails(contactInfoSetting?.value ?? null, getDefaultContactInfo()),
    [contactInfoSetting?.value],
  );
  const phone = contactDetails.phone;
  const secondPhone = contactDetails.phones[1] || '';
  const whatsapp = contactDetails.whatsapp;
  const email = contactDetails.email;
  const whatsappHref = whatsapp ? `https://wa.me/${normalizeWhatsApp(whatsapp)}` : '';
  const countryLabel =
    contactDetails.address.addressCountry === 'TR'
      ? tUi(locale, 'Turkey')
      : contactDetails.address.addressCountry || '';
  const addressLine = formatAddressLine(contactDetails.address, countryLabel);
  const companyLine = [contactDetails.legalName, contactDetails.companyName]
    .filter(Boolean)
    .join(' / ');
  const homeHref = localizePath(locale, '/');
  const contactHref = localizePath(locale, '/contact');

  return (
    <footer className="bg-gray-900 py-16 text-white lg:py-20">
      <div className="mx-auto max-w-[1200px] px-6 md:px-12">
        <div className="mb-12 grid grid-cols-1 gap-12 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Link
              href={homeHref}
              className={`mb-6 flex items-start no-underline rounded-md ${FOCUS_RING}`}
              aria-label={tUi(locale, 'Home')}
            >
              <SiteLogo
                variant="light"
                wrapperClassName="w-[32rem]"
                className="max-h-44 object-contain"
                priority={false}
              />
            </Link>
            <p className="max-w-[320px] text-sm leading-relaxed text-gray-400">
              {ui(
                'ui_footer_tagline',
                tUi(locale, 'A play-based and structured preschool English learning model.'),
              )}
            </p>

            {/* Açık adres — mesafeli satışta ve ödeme sağlayıcı denetiminde her sayfada aranır */}
            {addressLine ? (
              <div className="mt-6 flex max-w-[340px] gap-3 text-sm leading-relaxed text-gray-400">
                <MapPin className="mt-0.5 size-[18px] shrink-0" aria-hidden />
                <address className="not-italic">
                  {companyLine ? (
                    <span className="block font-medium text-white/90">{companyLine}</span>
                  ) : null}
                  <span className="block">{addressLine}</span>
                </address>
              </div>
            ) : null}

            <Link
              href={contactHref}
              className={`mt-5 inline-flex items-center gap-2 rounded-md text-sm font-medium text-white transition-colors hover:text-brand-primary ${FOCUS_RING}`}
            >
              <span>{tUi(locale, 'Contact Us')}</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>

          <div>
            <h4 className="mb-6 text-base font-semibold tracking-wide text-white">
              {tUi(locale, 'Corporate')}
            </h4>
            <ul className="m-0 list-none space-y-3 p-0">
              {!menuItems.some((item) => /(^|\/)about\/?(?:[?#].*)?$/.test(item.url)) ? (
                <li>
                  <Link
                    href={localizePath(locale, '/about')}
                    className={`rounded-md text-sm text-gray-400 transition-colors hover:text-white ${FOCUS_RING}`}
                  >
                    {ABOUT_LABELS[locale] || ABOUT_LABELS.en}
                  </Link>
                </li>
              ) : null}
              {!menuItems.some((item) => /(^|\/)faqs\/?(?:[?#].*)?$/.test(item.url)) ? (
                <li>
                  <Link
                    href={localizePath(locale, '/faqs')}
                    className={`rounded-md text-sm text-gray-400 transition-colors hover:text-white ${FOCUS_RING}`}
                  >
                    {tUi(locale, 'Frequently Asked Questions')}
                  </Link>
                </li>
              ) : null}
              {menuItems.map((item) => (
                <li key={item.id}>
                  <Link
                    href={isExternalHref(item.url) ? item.url : localizePath(locale, cleanHashLink(item.url))}
                    className={`rounded-md text-sm text-gray-400 transition-colors hover:text-white ${FOCUS_RING}`}
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-6 text-base font-semibold tracking-wide text-white">
              {tUi(locale, 'Contact')}
            </h4>
            <ul className="m-0 list-none space-y-4 p-0 text-sm text-gray-400">
              {phone ? (
                <li className="flex gap-3">
                  <Phone className="mt-0.5 size-[18px] shrink-0" aria-hidden />
                  <a
                    href={`tel:${normalizePhone(phone)}`}
                    className={`rounded-md hover:text-white ${FOCUS_RING}`}
                    aria-label={`${tUi(locale, 'Phone')}: ${phone}`}
                  >
                    {phone}
                  </a>
                </li>
              ) : null}
              {secondPhone ? (
                <li className="flex gap-3">
                  <Phone className="mt-0.5 size-[18px] shrink-0" aria-hidden />
                  <a
                    href={`tel:${normalizePhone(secondPhone)}`}
                    className={`rounded-md hover:text-white ${FOCUS_RING}`}
                    aria-label={`${tUi(locale, 'Phone')}: ${secondPhone}`}
                  >
                    {secondPhone}
                  </a>
                </li>
              ) : null}
              {whatsappHref ? (
              <li className="flex gap-3">
                <MessageCircle className="mt-0.5 size-[18px] shrink-0" aria-hidden />
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`rounded-md hover:text-[var(--gm-success)] ${FOCUS_RING}`}
                  aria-label={tUi(locale, 'Contact us on WhatsApp')}
                >
                  {tUi(locale, 'Contact us on WhatsApp')}
                </a>
              </li>
              ) : null}
              {email ? (
                <li className="flex gap-3">
                  <Mail className="mt-0.5 size-[18px] shrink-0" aria-hidden />
                  <a
                    href={`mailto:${email}`}
                    className={`rounded-md hover:text-white ${FOCUS_RING}`}
                    aria-label={`${tUi(locale, 'Email')}: ${email}`}
                  >
                    {email}
                  </a>
                </li>
              ) : null}
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-[18px] shrink-0" aria-hidden />
                <Link
                  href={contactHref}
                  className={`rounded-md hover:text-white ${FOCUS_RING}`}
                >
                  {tUi(locale, 'Official Contact Information')}
                </Link>
              </li>
            </ul>

            <h4 className="mb-4 mt-8 text-base font-semibold tracking-wide text-white">
              {tUi(locale, 'Follow Us')}
            </h4>
            <SocialLinks socials={socials} size="lg" tone="dark" />
          </div>
        </div>

        {whatsappHref ? (
        <div className="mb-8 mt-6">
          <a
            href={`${whatsappHref}?text=${encodeURIComponent(
              ui(
                'ui_footer_academy_wa_text',
                tUi(locale, 'Hello, I would like to apply as a Woody Academy teacher.'),
              ),
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`group mx-auto block max-w-[600px] rounded-lg bg-white/5 p-4 text-center no-underline transition-all duration-300 hover:bg-white/10 ${FOCUS_RING}`}
          >
            <p className="mb-1 text-sm text-gray-400 md:text-sm">Woody Academy {tUi(locale, 'Career')}</p>
            <p className="flex items-center justify-center gap-1 text-sm font-medium text-white md:text-sm">
              <span>{tUi(locale, 'Teacher Application')}</span>
              <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden>
                →
              </span>
            </p>
          </a>
        </div>
        ) : null}

        <nav
          aria-label={tUi(locale, 'Legal')}
          className="mb-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-sm"
        >
          {getLegalLinks(locale).map((link) => (
            <Link
              key={link.id}
              href={localizePath(locale, link.url)}
              className={`text-gray-300 transition-colors hover:text-white ${FOCUS_RING}`}
            >
              {link.title}
            </Link>
          ))}
        </nav>

        <PaymentTrustStrip locale={locale} />

        <div className="flex flex-col items-center justify-between gap-4 text-sm text-gray-200 md:flex-row">
          <p className="text-white/85">
            &copy; {new Date().getFullYear()} {getCopyrightHolder()}.{' '}
            {ui('ui_footer_rights', tUi(locale, 'ALL RIGHTS RESERVED.'))}
          </p>
          {developerUrl && developerLabel ? (
            <div className="flex gap-6 text-xs uppercase tracking-[0.1em]">
              <a
                href={developerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-md transition-colors hover:text-white ${FOCUS_RING}`}
                aria-label={developerLabel}
              >
                {developerLabel}
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
