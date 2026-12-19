'use client';

import { tUi } from '@/i18n/staticUi';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Bell, 
  ShieldAlert, 
  Save,
  CreditCard,
} from 'lucide-react';
import { 
  useGetMyProfileQuery, 
  useUpsertMyProfileMutation,
} from '@/integrations/rtk/hooks';
import { toast } from 'sonner';
import { useSubscriptionAccess } from '@/hooks/useSubscriptionAccess';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useGetUnreadNotificationsCountQuery } from '@/integrations/rtk/hooks';


export default function SettingsPage() {
  const { data: profile, isLoading, isError, refetch } = useGetMyProfileQuery();
  const [upsertProfile, saveState] = useUpsertMyProfileMutation();
  const subscription = useSubscriptionAccess('library');
  const params = useParams();
  const locale = String((params as Record<string, unknown>)?.locale ?? 'tr');
  const t = (key: string) => tUi(locale, key);
  const { data: unread } = useGetUnreadNotificationsCountQuery();
  const unreadCount = Number(unread?.count ?? 0);

  const [formData, setFormData] = useState({
    full_name: '',
    push_notifications: true,
    email_notifications: true
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        push_notifications: !!profile.push_notifications,
        email_notifications: !!profile.email_notifications
      });
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    try {
      await upsertProfile({
        profile: {
          full_name: formData.full_name,
          push_notifications: formData.push_notifications ? 1 : 0,
          email_notifications: formData.email_notifications ? 1 : 0
        }
      }).unwrap();
      toast.success(t("Profil güncellendi"));
    } catch (err) {
      toast.error(t("Güncelleme başarısız"));
    }
  };

  return (
    <main className="rounded-2xl border border-[#eadfce] bg-white p-5 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-12">
        <div className="text-center space-y-4">
          <h1 className="font-display text-4xl md:text-5xl text-foreground">{t("Ayarlar")}</h1>
          <p className="text-muted-foreground italic font-serif">{t("Kişisel bilgilerinizi ve tercihlerinizi yönetin.")}</p>
        </div>

        {isLoading ? <p role="status">{t("Bilgileriniz yükleniyor…")}</p> : null}
        {isError ? <p role="alert" className="text-rose-700">{t("Hesap bilgileri yüklenemedi.")}{' '}<button type="button" onClick={() => refetch()} className="underline">{t('Yeniden dene')}</button></p> : null}

        <div className="space-y-8">
          {/* Kişisel Bilgiler */}
          <section className="bg-surface/30 border border-border/20 rounded-[2.5rem] p-8 md:p-10 space-y-8">
            <div className="flex items-center gap-4 text-brand-gold">
              <User className="w-6 h-6" />
              <h2 className="font-display text-xl tracking-wider">{t("Kişisel Bilgiler")}</h2>
            </div>

            <div className="grid gap-6">
               <div className="space-y-2">
                  <label htmlFor="account-full-name" className="text-xs font-bold text-muted-foreground tracking-widest uppercase ml-4">{t('Ad Soyad')}</label>
                  <input
                    id="account-full-name"
                    type="text"
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                    className="w-full bg-surface-high/50 border border-border/20 rounded-2xl py-4 px-6 focus:ring-2 focus:ring-brand-gold/20 focus:border-brand-gold/50 transition-all text-foreground outline-none"
                  />
               </div>

            </div>
          </section>

          {/* Bildirim Tercihleri */}
          <section className="bg-surface/30 border border-border/20 rounded-[2.5rem] p-8 md:p-10 space-y-8">
            <div className="flex items-center gap-4 text-brand-gold">
              <Bell className="w-6 h-6" />
              <h2 className="font-display text-xl tracking-wider">{t("Bildirimler")}</h2>
            </div>

            <Link
              href={`/${locale}/me/notifications`}
              className="flex items-center justify-between gap-4 rounded-2xl border border-border/20 bg-surface-high/30 px-6 py-4 transition-colors hover:border-brand-gold/40"
            >
              <div className="space-y-1">
                <div className="font-bold text-foreground">{t("Bildirimlerim")}</div>
                <div className="text-sm text-muted-foreground">{t("Sipariş ve ödeme bildirimlerinizi görüntüleyin.")}</div>
              </div>
              {unreadCount > 0 ? (
                <span className="shrink-0 rounded-full bg-brand-gold px-3 py-1 text-xs font-bold text-black">
                  {unreadCount}
                </span>
              ) : null}
            </Link>

            <div className="space-y-6">
               {[
                 { key: 'push_notifications', label: t("Anlık Bildirimler (Push)"), desc: t("Sistem bildirimleri ve önemli duyurular.") },
                 { key: 'email_notifications', label: t("E-posta Bildirimleri"), desc: t("Sistem güncellemeleri ve önemli hatırlatmalar.") },
               ].map((item) => (
                 <div key={item.key} className="flex items-center justify-between gap-8">
                    <div className="space-y-1">
                       <div className="text-foreground font-bold">{item.label}</div>
                       <div className="text-sm text-muted-foreground">{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(formData[item.key as keyof typeof formData])}
                      aria-label={item.label}
                      onClick={() => setFormData({...formData, [item.key]: !formData[item.key as keyof typeof formData]})}
                      className={`relative w-14 h-8 rounded-full transition-colors ${formData[item.key as keyof typeof formData] ? 'bg-brand-gold' : 'bg-surface-high'}`}
                    >
                      <motion.div
                        animate={{ x: formData[item.key as keyof typeof formData] ? 24 : 4 }}
                        className="absolute top-1 w-6 h-6 bg-white rounded-full shadow-md"
                      />
                    </button>
                 </div>
               ))}
            </div>
          </section>

          <section className="bg-surface/30 border border-border/20 rounded-[2.5rem] p-8 md:p-10 space-y-6">
            <div className="flex items-center gap-4 text-brand-gold">
              <CreditCard className="w-6 h-6" />
              <h2 className="font-display text-xl tracking-wider">{t("Aboneliğim")}</h2>
            </div>
            <div className="rounded-2xl border border-border/20 bg-surface-high/30 p-5">
              <div className="text-sm font-bold text-foreground">{t("Library erişimi")}</div>
              <div className="mt-1 text-sm text-muted-foreground">{t("Durum:")}{subscription.status === 'active' ? t("aktif") : subscription.status === 'loading' ? t("yükleniyor") : t("yok")}
              </div>
            </div>
          </section>

          {/* Tehlikeli Bölge */}
          <section className="bg-rose-500/5 border border-rose-500/10 rounded-[2.5rem] p-8 md:p-10 space-y-8">
            <div className="flex items-center gap-4 text-rose-400">
              <ShieldAlert className="w-6 h-6" />
              <h2 className="font-display text-xl tracking-wider">{t("Tehlikeli Bölge")}</h2>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
               <div className="space-y-1 text-center md:text-left">
                  <div className="text-foreground font-bold">{t("Hesabı Kapat")}</div>
                  <div className="text-sm text-muted-foreground">{t("Hesap kapatma talebiniz için bizimle iletişime geçin.")}</div>
               </div>
               <Link href={`/${locale}/contact`} className="rounded-xl border border-rose-200 px-5 py-3 text-sm font-bold text-rose-700">{t("İletişime geç")}</Link>
            </div>
          </section>

          <div className="flex justify-center pt-8">
            <button
              onClick={handleSaveProfile}
              disabled={isLoading || isError || saveState.isLoading}
              className="flex items-center gap-3 px-12 py-5 rounded-2xl bg-brand-gold text-bg-base font-bold tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand-gold/20"
            >
              <Save className="w-5 h-5" /> {saveState.isLoading ? t("KAYDEDİLİYOR…") : t("DEĞİŞİKLİKLERİ KAYDET")}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
