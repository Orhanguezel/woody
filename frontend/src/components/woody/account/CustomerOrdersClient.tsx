'use client';

import { tUi } from '@/i18n/staticUi';

// Adapted from QuickEcommerce siparislerim/orders-client.tsx and Kamanilan
// hesabim/siparislerim/siparisler-client.tsx. Keep Woody's RTK, statuses and PayTR ledger.

import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Loader2, Package, Pencil, Truck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  useListMyOrdersQuery,
  useUpdateMyOrderMutation,
} from '@/integrations/rtk/hooks';
import type {
  CustomerOrder,
  CustomerOrderStatus,
  CustomerOrderUpdate,
} from '@/integrations/shared';

const STATUS_OPTIONS: Array<{ value: CustomerOrderStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Bekliyor' },
  { value: 'confirmed', label: 'Onaylandı' },
  { value: 'shipped', label: 'Kargoda' },
  { value: 'completed', label: 'Tamamlandı' },
  { value: 'cancelled', label: 'İptal' },
];

const STATUS_META: Record<CustomerOrderStatus, { label: string; className: string }> = {
  pending: { label: 'Bekliyor', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  confirmed: { label: 'Onaylandı', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
  shipped: { label: 'Kargoda', className: 'bg-violet-50 text-violet-800 ring-violet-200' },
  completed: { label: 'Tamamlandı', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  cancelled: { label: 'İptal', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
};

const PAYMENT_LABELS: Record<CustomerOrder['payment_status'], string> = {
  unpaid: 'Ödenmedi',
  pending: 'Ödeme bekliyor',
  paid: 'Ödendi',
  failed: 'Ödeme başarısız',
  refunded: 'İade edildi',
};

const EMPTY_FORM: CustomerOrderUpdate = {
  shipping_name: '',
  shipping_phone: '',
  shipping_address: '',
  shipping_city: '',
  shipping_district: '',
  shipping_postal_code: '',
};

function formatMoney(value: number | string, locale: string) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'TRY' }).format(Number(value) || 0);
}

function formatDate(value: string, locale: string) {
  return new Date(value).toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short' });
}

function shortOrderId(id: string) {
  return id.split('-')[0]?.toUpperCase() || id;
}

function formFromOrder(order: CustomerOrder): CustomerOrderUpdate {
  return {
    shipping_name: order.shipping_name || '',
    shipping_phone: order.shipping_phone || '',
    shipping_address: order.shipping_address || '',
    shipping_city: order.shipping_city || '',
    shipping_district: order.shipping_district || '',
    shipping_postal_code: order.shipping_postal_code || '',
  };
}

export default function CustomerOrdersClient({ locale }: { locale: string }) {
  const t = (key: string) => tUi(locale, key);
  const money = (value: number | string) => formatMoney(value, locale);
  const date = (value: string) => formatDate(value, locale);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<CustomerOrderStatus | ''>('');
  const [editing, setEditing] = useState<CustomerOrder | null>(null);
  const [form, setForm] = useState<CustomerOrderUpdate>(EMPTY_FORM);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (editing) dialogRef.current?.showModal();
  }, [editing]);
  const { data, isLoading, isError, error } = useListMyOrdersQuery({ page, limit: 10, status, locale });
  const [updateOrder, updateState] = useUpdateMyOrderMutation();
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / (data?.limit || 10)));
  const unauthorized = useMemo(
    () => Boolean(error && typeof error === 'object' && 'status' in error && error.status === 401),
    [error],
  );

  function openEditor(order: CustomerOrder) {
    setEditing(order);
    setForm(formFromOrder(order));
  }

  function setField(field: keyof CustomerOrderUpdate, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function saveOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    try {
      await updateOrder({ id: editing.id, body: form }).unwrap();
      toast.success(t("Sipariş bilgileri güncellendi"));
      setEditing(null);
    } catch {
      toast.error(t("Sipariş güncellenemedi"));
    }
  }

  return (
    <section className="text-[#24333f]">
      <div className="mx-auto max-w-5xl">
        <div className="space-y-5">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#d96f12]">{t("Hesabım")}</p>
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="font-display text-3xl font-black md:text-4xl">{t("Siparişlerim")}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#68727b]">{t("Siparişlerinizi, ödeme ve kargo durumunu izleyin. Kargoya verilmeden teslimat bilgilerini güncelleyin.")}</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-2" aria-label={t("Sipariş durumu filtresi")}>
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value || 'all'}
              type="button"
              onClick={() => { setStatus(option.value); setPage(1); }}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                status === option.value
                  ? 'bg-[#24333f] text-white'
                  : 'bg-white text-[#68727b] ring-1 ring-[#eadfce] hover:text-[#d96f12]'
              }`}
            >
              {t(option.label)}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex min-h-72 items-center justify-center" aria-label={t("Siparişler yükleniyor")}>
            <Loader2 className="h-8 w-8 animate-spin text-[#f58220]" aria-hidden />
          </div>
        ) : unauthorized ? (
          <section className="mt-8 rounded-2xl bg-white p-10 text-center ring-1 ring-[#eadfce]">
            <Package className="mx-auto h-12 w-12 text-[#f58220]" aria-hidden />
            <h2 className="mt-4 text-xl font-black">{t("Siparişlerinizi görmek için giriş yapın")}</h2>
            <Link
              href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/me`)}`}
              className="mt-5 inline-flex rounded-full bg-[#f58220] px-6 py-3 text-sm font-black text-white hover:bg-[#d96f12]"
            >{t("Sign in")}</Link>
          </section>
        ) : isError ? (
          <section className="mt-8 rounded-2xl bg-white p-10 text-center text-rose-700 ring-1 ring-rose-200">{t("Siparişler şu anda yüklenemiyor. Lütfen daha sonra yeniden deneyin.")}</section>
        ) : !data?.data.length ? (
          <section className="mt-8 rounded-2xl bg-white p-10 text-center ring-1 ring-[#eadfce]">
            <Package className="mx-auto h-12 w-12 text-[#d9c9b1]" aria-hidden />
            <h2 className="mt-4 text-xl font-black">{status ? t("Bu durumda sipariş bulunamadı") : t("Henüz siparişiniz yok")}</h2>
            <p className="mt-2 text-sm text-[#68727b]">{t("Mağazadaki eğitim setlerini inceleyerek başlayabilirsiniz.")}</p>
            <Link
              href={`/${locale}/store`}
              className="mt-5 inline-flex rounded-full bg-[#f58220] px-6 py-3 text-sm font-black text-white hover:bg-[#d96f12]"
            >{t("Mağazaya git")}</Link>
          </section>
        ) : (
          <div className="mt-8 space-y-5">
            {data.data.map((order) => {
              const meta = STATUS_META[order.status];
              return (
                <article key={order.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#eadfce]">
                  <header className="flex flex-col justify-between gap-4 border-b border-[#f0e6d8] p-5 sm:flex-row sm:items-start md:p-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-black">{t("Sipariş #")}{shortOrderId(order.id)}</h2>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${meta.className}`}>
                          {t(meta.label)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#8b7963]">{date(order.created_at)}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="font-display text-xl font-black text-[#d96f12]">{money(order.total)}</p>
                      <p className="mt-1 text-xs font-bold text-[#68727b]">{t(PAYMENT_LABELS[order.payment_status])}</p>
                    </div>
                  </header>

                  <div className="space-y-4 p-5 md:p-6">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-4">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#fff9ee] ring-1 ring-[#eadfce]">
                          {item.image_url ? (
                            <Image src={item.image_url} alt={item.product_title || t("Product")} fill sizes="64px" className="object-contain p-1" />
                          ) : (
                            <Package className="absolute inset-0 m-auto h-6 w-6 text-[#d9c9b1]" aria-hidden />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-black">{item.product_title || t("Product")}</p>
                          <p className="mt-1 text-xs text-[#68727b]">{item.quantity} {t('adet')} × {money(item.unit_price)}</p>
                        </div>
                        <p className="text-sm font-black">{money(item.total_price)}</p>
                      </div>
                    ))}

                    <div className="grid gap-4 rounded-xl bg-[#fff9ee] p-4 text-sm md:grid-cols-2">
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider text-[#9a8a74]">{t("Teslimat")}</p>
                        <p className="mt-2 font-bold">{order.shipping_name || t("Dijital teslimat")}</p>
                        {order.shipping_address ? (
                          <p className="mt-1 leading-6 text-[#68727b]">
                            {[order.shipping_address, order.shipping_district, order.shipping_city, order.shipping_postal_code]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        ) : null}
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase tracking-wider text-[#9a8a74]">{t("Kargo")}</p>
                        {order.shipping_tracking_no ? (
                          <p className="mt-2 flex items-center gap-2 font-bold"><Truck className="h-4 w-4" /> {order.shipping_carrier || t("Kargo")} · {order.shipping_tracking_no}</p>
                        ) : (
                          <p className="mt-2 text-[#68727b]">{t("Henüz kargo bilgisi oluşmadı.")}</p>
                        )}
                      </div>
                    </div>

                    {order.can_edit ? (
                      <button
                        type="button"
                        onClick={() => openEditor(order)}
                        className="inline-flex items-center gap-2 rounded-full border border-[#f58220] px-4 py-2 text-sm font-black text-[#d96f12] hover:bg-[#fff3e0]"
                      >
                        <Pencil className="h-4 w-4" aria-hidden />{t("Teslimat bilgilerini düzenle")}</button>
                    ) : (
                      <p className="text-xs text-[#8b7963]">{t("Bu siparişin teslimat bilgileri artık düzenlenemiyor.")}{' '}<Link href={`/${locale}/contact`} className="underline">{t("Destek için bize ulaşın.")}</Link></p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {data && totalPages > 1 ? (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-full border border-[#eadfce] bg-white p-2 disabled:opacity-40" aria-label={t("Önceki sayfa")}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-[#68727b]">{page} / {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-full border border-[#eadfce] bg-white p-2 disabled:opacity-40" aria-label={t("Sonraki sayfa")}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        ) : null}
      </div>

      {editing ? (
        <dialog ref={dialogRef} onCancel={() => setEditing(null)} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl bg-transparent p-0 backdrop:bg-black/50" aria-labelledby="edit-order-title">
          <form onSubmit={saveOrder} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl md:p-8">
            <h2 id="edit-order-title" className="text-xl font-black">{t("Teslimat bilgilerini düzenle")}</h2>
            <p className="mt-1 text-sm text-[#68727b]">{t("Sipariş #")}{shortOrderId(editing.id)}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {([
                ['shipping_name', t('Ad Soyad')],
                ['shipping_phone', t("Phone")],
                ['shipping_city', t("Şehir")],
                ['shipping_district', t("İlçe")],
                ['shipping_postal_code', t("Posta kodu")],
              ] as const).map(([field, label]) => (
                <label key={field} className="block">
                  <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[#8b7963]">{label}</span>
                  <input required={field === 'shipping_name' || field === 'shipping_phone' || field === 'shipping_city'} maxLength={field === 'shipping_name' ? 160 : field === 'shipping_phone' ? 32 : field === 'shipping_postal_code' ? 16 : 100} value={form[field] || ''} onChange={(event) => setField(field, event.target.value)} className="w-full rounded-lg border border-[#eadfce] px-3.5 py-2.5 outline-none focus:border-[#f58220] focus:ring-2 focus:ring-[#f58220]/20" />
                </label>
              ))}
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-black uppercase tracking-wider text-[#8b7963]">{t("Address")}</span>
                <textarea required maxLength={500} value={form.shipping_address || ''} onChange={(event) => setField('shipping_address', event.target.value)} rows={3} className="w-full rounded-lg border border-[#eadfce] px-3.5 py-2.5 outline-none focus:border-[#f58220] focus:ring-2 focus:ring-[#f58220]/20" />
              </label>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-[#eadfce] px-5 py-2.5 text-sm font-black text-[#68727b]">{t("Vazgeç")}</button>
              <button type="submit" disabled={updateState.isLoading} className="inline-flex items-center gap-2 rounded-full bg-[#f58220] px-5 py-2.5 text-sm font-black text-white disabled:opacity-60">
                {updateState.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{t("Kaydet")}</button>
            </div>
          </form>
        </dialog>
      ) : null}
    </section>
  );
}
