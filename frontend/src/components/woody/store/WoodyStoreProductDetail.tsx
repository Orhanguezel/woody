'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { LockKeyhole, PlayCircle, RotateCcw, ShieldCheck, Truck } from 'lucide-react';

import { FOCUS_RING } from '@/lib/a11y';
import { reportViewItem } from '@/lib/ecommerce-events';
import AddToCartButton from './AddToCartButton';
import { tokenStore } from '@/integrations/rtk/token';
import type { StoreProduct, StoreUiCopy } from './types';
import { assuranceHrefs, storeAssurance } from './assurance';
import { tUi } from '@/i18n/staticUi';

type LibraryItem = {
  productId?: string;
  expiresAt?: string | null;
  remainingDays?: number | null;
};


function remainingText(item: LibraryItem | null, ui: StoreUiCopy) {
  if (!item) return '';
  if (item.remainingDays == null) return ui.unlimitedAccess || '';
  return (ui.remainingDays || '').replace('{{days}}', String(item.remainingDays));
}

export default function WoodyStoreProductDetail({
  product,
  locale,
  ui = {},
  children,
}: {
  product: StoreProduct;
  locale: string;
  ui?: StoreUiCopy;
  children?: React.ReactNode;
}) {
  const [libraryItem, setLibraryItem] = React.useState<LibraryItem | null>(null);
  const [message, setMessage] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    reportViewItem({
      currency: 'TRY',
      value: Number(product.price) || 0,
      items: [{
        item_id: String(product.id),
        item_name: product.title,
        price: Number(product.price) || undefined,
        quantity: 1,
      }],
    });
  }, [product.id, product.price, product.title]);

  React.useEffect(() => {
    const token = tokenStore.get();
    if (!token) return;
    let cancelled = false;
    fetch('/api/v1/me/library', {
      credentials: 'include',
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled || !payload) return;
        const rows = Array.isArray(payload)
          ? payload
          : Array.isArray(payload.items)
            ? payload.items
            : Array.isArray(payload.data)
              ? payload.data
              : [];
        const match = rows.find((item: LibraryItem) => item.productId === product.id);
        setLibraryItem(match ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [product.id]);

  React.useEffect(() => {
    if (!product.isFree || libraryItem) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('free') === '1') void addFreeToLibrary();
  }, [libraryItem, product.isFree]);

  const hasAccess = Boolean(libraryItem);
  const quantity = Math.max(1, Number(product.minQuantity) || 1);
  const unitPrice = Number(product.price) || 0;
  const currency = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: product.currency || 'TRY',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const formattedPrice = unitPrice > 0 ? currency.format(unitPrice) : '';
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const previewId = React.useId();
  const videoUrl = product.videoUrl?.trim();
  const previewOpen = Boolean(videoUrl && videoUrl === previewUrl);
  const minQuantityText = quantity > 1
    ? (ui.minQuantityBadge || '').replace(/\{\{count\}\}/g, String(quantity))
    : '';

  async function addFreeToLibrary() {
    setMessage('');
    setBusy(true);
    try {
      const token = tokenStore.get();
      if (!token) {
        const next = `/${locale}/store/${product.slug}?free=1`;
        window.location.href = `/${locale}/login?next=${encodeURIComponent(next)}`;
        return;
      }
      const res = await fetch(`/api/v1/me/library/free/${product.id}`, {
        method: 'POST',
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        const next = `/${locale}/store/${product.slug}?free=1`;
        window.location.href = `/${locale}/login?next=${encodeURIComponent(next)}`;
        return;
      }
      if (!res.ok) throw new Error('free_add_failed');
      setLibraryItem({ productId: product.id, remainingDays: null, expiresAt: null });
      setMessage(ui.freeAdded || '');
    } catch {
      setMessage(ui.freeAddFailed || '');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bg-white pt-28 text-gray-900">
      <section className="container grid gap-10 pb-16 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
        <div className="min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
            {product.image ? (
              <Image
                src={product.image}
                alt={product.alt || product.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-contain"
              />
            ) : null}
          </div>
          {videoUrl && /^\/media\/[a-z0-9_/-]+\.mp4$/i.test(videoUrl) && ui.productVideo ? (
            <div className="mt-4">
              <button
                type="button"
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-300 px-4 font-bold text-gray-900 ${FOCUS_RING}`}
                aria-controls={previewId}
                aria-expanded={previewOpen}
                onClick={() => setPreviewUrl(previewOpen ? null : videoUrl)}
              >
                <PlayCircle className="size-5" aria-hidden />
                {ui.productVideo}
              </button>
              <div id={previewId} hidden={!previewOpen}>
                {previewOpen ? (
                  <video controls playsInline preload="metadata" src={videoUrl}
                    aria-label={`${product.title} · ${ui.productVideo}`}
                    className="mt-3 h-auto max-h-[65svh] w-full rounded-lg bg-black object-contain" />
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            {product.seriesName ? <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold">{product.seriesName}</span> : null}
            {product.levelName ? <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold">{product.levelName}</span> : null}
            {product.isFree ? <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">{ui.free || ''}</span> : null}
          </div>
          <h1 className="text-4xl font-black leading-tight md:text-5xl">{product.title}</h1>
          {product.description ? (
            <p className="mt-5 text-lg leading-8 text-gray-600">{product.description}</p>
          ) : null}

          {product.purchaseMode === 'online' && !product.isFree && formattedPrice ? (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="font-display text-3xl font-black text-brand-primary">{formattedPrice}</span>
              {minQuantityText ? (
                <span className="rounded-full bg-orange-50 px-3 py-1 text-sm font-bold text-orange-800">
                  {minQuantityText}
                </span>
              ) : null}
              {quantity > 1 && ui.total ? (
                <p className="basis-full font-semibold text-gray-900">
                  {ui.total} ({quantity} × {formattedPrice}) = {currency.format(quantity * unitPrice)}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            {product.purchaseMode === 'online' && product.isFree ? (
              <button
                type="button"
                onClick={addFreeToLibrary}
                disabled={busy}
                className={`inline-flex min-h-12 items-center gap-2 rounded-md bg-brand-primary px-5 py-3 font-bold text-white disabled:opacity-60 ${FOCUS_RING}`}
              >
                <PlayCircle className="size-4" aria-hidden />
                {busy ? (ui.freeAdding || '') : (ui.freeWatch || '')}
              </button>
            ) : product.purchaseMode === 'online' && unitPrice > 0 ? (
              <div className="flex flex-wrap gap-2">
                <AddToCartButton
                  item={{
                    productId: String(product.id),
                    slug: String(product.slug || product.id),
                    title: product.title,
                    image: product.image,
                    unitPrice,
                    minQuantity: quantity,
                  }}
                  locale={locale}
                  label={ui.addToCart || ''}
                  addedLabel={ui.cartAdded}
                  viewCartLabel={ui.viewCart}
                  className="inline-flex min-h-12 items-center gap-2 rounded-md bg-brand-primary px-5 py-3 font-bold text-white"
                />
                <AddToCartButton
                  item={{
                    productId: String(product.id),
                    slug: String(product.slug || product.id),
                    title: product.title,
                    image: product.image,
                    unitPrice,
                    minQuantity: quantity,
                  }}
                  locale={locale}
                  label={ui.buyNow || ''}
                  goToCart
                  className="inline-flex min-h-12 items-center gap-2 rounded-md border border-brand-primary bg-white px-5 py-3 font-bold text-brand-primary"
                />
              </div>
            ) : (
              <Link
                href={`/${locale}/store#quote-form`}
                className={`inline-flex min-h-12 items-center rounded-md bg-brand-primary px-5 py-3 font-bold text-white ${FOCUS_RING}`}
              >
                {ui.quoteCta || ui.requestQuote || ''}
              </Link>
            )}
          </div>

          {product.hasPhysical ? (
            <p className="mt-5 inline-flex items-center gap-2 rounded-md bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-800">
              <Truck className="size-4" aria-hidden />
              {ui.physicalShippingNote || ''}
            </p>
          ) : null}
          {product.purchaseMode === 'online' && unitPrice > 0 && !product.isFree ? (
            // Teslimat / iade / odeme guvencesi urun kararina yakin; hedefler CMS yasal sayfalari.
            <div className="mt-4 grid gap-1.5 text-sm font-semibold text-gray-600" data-testid="store-assurance">
              {product.hasPhysical ? (
                <Link href={assuranceHrefs(locale).shipping} className={`inline-flex items-center gap-2 hover:text-orange-700 ${FOCUS_RING}`}>
                  <Truck className="size-4 shrink-0 text-emerald-700" aria-hidden />
                  {storeAssurance(locale).shipping}
                </Link>
              ) : null}
              <Link href={assuranceHrefs(locale).returns} className={`inline-flex items-center gap-2 hover:text-orange-700 ${FOCUS_RING}`}>
                <RotateCcw className="size-4 shrink-0 text-emerald-700" aria-hidden />
                {storeAssurance(locale).returns}
              </Link>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="size-4 shrink-0 text-emerald-700" aria-hidden />
                {storeAssurance(locale).payment}
              </span>
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-blue-800">
            <Link href={`/${locale}/level-finder`} className={`underline underline-offset-2 hover:text-blue-950 ${FOCUS_RING}`}>
              {tUi(locale, 'Level finder')}
            </Link>
            <Link href={`/${locale}/preschool`} className={`underline underline-offset-2 hover:text-blue-950 ${FOCUS_RING}`}>
              {tUi(locale, 'School')}
            </Link>
            <Link href={`/${locale}/home-tutor`} className={`underline underline-offset-2 hover:text-blue-950 ${FOCUS_RING}`}>
              {tUi(locale, 'Home & Private Lesson')}
            </Link>
          </div>
          {libraryItem ? (
            <p className="mt-4 text-sm font-semibold text-green-700">{remainingText(libraryItem, ui)}</p>
          ) : null}
          {message ? <p className="mt-4 text-sm font-semibold text-gray-700">{message}</p> : null}
        </div>
      </section>

      {product.contents?.length ? (
        <section className="border-y border-gray-100 bg-gray-50 py-12">
          <div className="container">
            <h2 className="text-2xl font-black">{ui.contents || ''}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {product.contents.map((content) => {
                const canOpen = content.kind === 'digital' && (hasAccess || content.isPreview);
                return (
                  <article key={content.id} className="rounded-lg border border-gray-100 bg-white p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="mb-2 flex flex-wrap gap-2">
                          <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-bold uppercase">
                            {content.kind === 'physical' ? (ui.physical || '') : content.mediaType || ui.digital || ''}
                          </span>
                          {content.isPreview ? (
                            <span className="rounded-full bg-green-50 px-2 py-1 text-xs font-bold text-green-700">
                              {ui.preview || ''}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="text-lg font-bold">{content.title}</h3>
                        {content.description ? <p className="mt-2 text-sm leading-6 text-gray-600">{content.description}</p> : null}
                      </div>
                      {canOpen ? (
                        <Link
                          href={`/${locale}/me/contents/${content.id}?${new URLSearchParams({
                            title: content.title,
                            mediaType: content.mediaType || '',
                          }).toString()}`}
                          className={`inline-flex shrink-0 items-center gap-2 rounded-md bg-gray-900 px-3 py-2 text-sm font-bold text-white ${FOCUS_RING}`}
                        >
                          <PlayCircle className="size-4" aria-hidden />
                          {ui.open || ''}
                        </Link>
                      ) : content.kind === 'physical' ? null : (
                        <span className="inline-flex shrink-0 items-center gap-2 rounded-md border border-gray-200 px-3 py-2 text-sm font-bold text-gray-500">
                          <LockKeyhole className="size-4" aria-hidden />
                          {ui.locked || ''}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}
      {children}
    </main>
  );
}
