// =============================================================
// FILE: src/components/containers/auth/Register.tsx
// FINAL – Auth Register
// =============================================================

'use client';

import { tUi } from '@/i18n/staticUi';

import React, { useState, useMemo, FormEvent } from 'react';
import { useClientSearchParams } from '@/lib/useClientSearchParams';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  useSignupMutation,
} from '@/integrations/rtk/hooks';
import { normalizeError } from '@/integrations/shared';
import SocialLoginButtons from '@/components/auth/SocialLoginButtons';

// i18n
import { useLocaleShort, useUiSection } from '@/i18n';
import { localizePath } from '@/integrations/shared';
import { AUTH_FIELD_CLS, FOCUS_RING } from '@/lib/a11y';
import { getSampleEmailPlaceholder } from '@/lib/site-config';

const Register: React.FC = () => {
  const router = useRouter();
  const locale = useLocaleShort();
  const t = (key: string) => tUi(locale, key);
  const searchParams = useClientSearchParams();
  const { ui } = useUiSection('ui_auth', locale as any);

  const nextHref = useMemo(() => {
    const raw = searchParams.get('next') || '';
    return raw.startsWith('/') ? raw : '';
  }, [searchParams]);
  const nextQuery = nextHref ? `&next=${encodeURIComponent(nextHref)}` : '';
  const loginHref = useMemo(() => {
    const base = localizePath(locale, '/login');
    return nextHref ? `${base}?next=${encodeURIComponent(nextHref)}` : base;
  }, [locale, nextHref]);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordAgain, setPasswordAgain] = useState('');
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [signup, signupState] = useSignupMutation();

  const isLoading = signupState.isLoading;

  const apiErrorMessage = useMemo(() => {
    if (!signupState.error) return null;
    return normalizeError(signupState.error).message;
  }, [signupState.error]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email.trim() || !password) {
      setFormError(ui('register_error_required', t("E-posta ve şifre zorunludur.")));
      return;
    }
    if (password.length < 6) {
      setFormError(ui('register_error_password_length', t("Password must be at least 6 characters.")));
      return;
    }
    if (password !== passwordAgain) {
      setFormError(ui('register_error_password_mismatch', t("Passwords do not match.")));
      return;
    }
    if (!rulesAccepted) {
      setFormError(ui('register_error_rules_required', t("Kullanım koşullarını ve KVKK metnini kabul etmelisiniz.")));
      return;
    }

    try {
      const payload = {
        email: email.trim(),
        password,
        full_name: fullName.trim() || undefined,
        phone: phone.trim() || undefined,
        rules_accepted: true,
        options: {
          data: {
            full_name: fullName.trim() || undefined,
            phone: phone.trim() || undefined,
          },
        },
      } as const;

      await signup(payload).unwrap();
      router.push(
        `${localizePath(locale, '/verify-email')}?mode=pending&email=${encodeURIComponent(
          email.trim(),
        )}${nextQuery}`,
      );
    } catch {
      // Error handled by signupState
    }
  };

  const errorToShow = formError || apiErrorMessage;

  return (
    <section className="bg-bg-primary py-20 min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-brand-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-bg-card-hover/20 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-md mx-auto bg-bg-card p-8 md:p-12 rounded-lg shadow-soft">
          
          <div className="text-center mb-8">
            <h3 className="text-3xl font-serif font-light text-text-primary mb-3">
              {ui('register_title', t("Kayıt Ol"))}
            </h3>
            <p className="text-text-secondary leading-relaxed">
              {ui('register_lead_has_account', t("Zaten hesabınız var mı?"))}{' '}
              <Link
                href={loginHref}
                className={`rounded-sm font-bold text-brand-primary transition-colors hover:text-brand-hover ${FOCUS_RING}`}
              >
                {ui('register_login_link', t("Sign in"))}
              </Link>
              .
            </p>
          </div>

          {errorToShow && (
            <div
              role="alert"
              aria-live="polite"
              className="bg-rose-50 border border-rose-100 text-rose-700 px-4 py-3 rounded-md mb-6 text-sm flex items-start gap-2"
            >
              <span className="mt-0.5">⚠️</span>
              <span className="font-medium">{errorToShow}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-fullname" className="block text-sm font-bold text-text-primary mb-1 uppercase tracking-wide">
                {ui('register_fullname_label', t("Ad Soyad"))}
              </label>
              <input
                id="reg-fullname"
                type="text"
                className={`${AUTH_FIELD_CLS} ${FOCUS_RING}`}
                placeholder={ui('register_fullname_placeholder', t("Adınız ve soyadınız"))}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-bold text-text-primary mb-1 uppercase tracking-wide">
                {ui('register_phone_label', t("Phone"))}
              </label>
              <input
                id="reg-phone"
                type="tel"
                className={`${AUTH_FIELD_CLS} ${FOCUS_RING}`}
                placeholder={ui('register_phone_placeholder', '+90 5xx xxx xx xx')}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-bold text-text-primary mb-1 uppercase tracking-wide">
                {ui('register_email_label', t("Email"))}
              </label>
              <input
                id="reg-email"
                type="email"
                className={`${AUTH_FIELD_CLS} ${FOCUS_RING}`}
                placeholder={ui(
                  'register_email_placeholder',
                  getSampleEmailPlaceholder(locale),
                )}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-password" className="block text-sm font-bold text-text-primary mb-1 uppercase tracking-wide">
                  {ui('register_password_label', t("Şifre"))}
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className={`${AUTH_FIELD_CLS} ${FOCUS_RING}`}
                  placeholder={ui('register_password_placeholder', t("Şifre"))}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div>
                <label htmlFor="reg-password-again" className="block text-sm font-bold text-text-primary mb-1 uppercase tracking-wide">
                  {ui('register_password_again_label', t("Tekrar"))}
                </label>
                <input
                  id="reg-password-again"
                  type="password"
                  className={`${AUTH_FIELD_CLS} ${FOCUS_RING}`}
                  placeholder={ui('register_password_again_placeholder', t("Şifreyi tekrar girin"))}
                  autoComplete="new-password"
                  value={passwordAgain}
                  onChange={(e) => setPasswordAgain(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>
            </div>

            <div className="flex items-start gap-3 pt-2">
              <input
                id="reg-rules"
                type="checkbox"
                className={`mt-1 h-4 w-4 rounded border-border-light text-brand-primary accent-brand-primary ${FOCUS_RING}`}
                checked={rulesAccepted}
                onChange={(e) => setRulesAccepted(e.target.checked)}
                required
              />
              <label htmlFor="reg-rules" className="text-sm text-text-secondary leading-snug">
                {t('Kabul ediyorum:')}{' '}
                <Link href={localizePath(locale, '/kullanim-sartlari')} target="_blank" rel="noopener noreferrer" className={`rounded-sm text-brand-primary hover:underline ${FOCUS_RING}`}>{t("Kullanım Koşullarını")}</Link>{' '}{t('ve')}{' '}
                <Link href={localizePath(locale, '/kvkk')} target="_blank" rel="noopener noreferrer" className={`rounded-sm text-brand-primary hover:underline ${FOCUS_RING}`}>{t("KVKK Aydınlatma Metnini")}</Link>
              </label>
            </div>

            <div className="pt-6">
              <button
                type="submit"
                className={`flex w-full items-center justify-center rounded-sm bg-brand-primary px-4 py-3.5 text-sm font-bold uppercase tracking-widest text-text-on-dark shadow-soft transition-all duration-300 hover:bg-brand-hover hover:shadow-medium disabled:cursor-not-allowed disabled:opacity-70 ${FOCUS_RING}`}
                disabled={isLoading}
              >
                {signupState.isLoading
                  ? ui('register_loading', t("Hesap oluşturuluyor..."))
                  : ui('register_submit', t("Kayıt Ol"))}
              </button>
            </div>
          </form>

          <div className="relative my-8 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border-light" />
            </div>
            <div className="relative">
              <span className="px-3 bg-bg-card text-text-muted text-sm uppercase tracking-wider font-medium">
                {ui('register_or', t('veya'))}
              </span>
            </div>
          </div>

          <SocialLoginButtons nextHref={nextHref || undefined} layout="row" />
        </div>
      </div>
    </section>
  );
};

export default Register;
