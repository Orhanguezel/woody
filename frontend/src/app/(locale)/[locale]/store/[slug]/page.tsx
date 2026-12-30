import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { cache } from 'react';

import JsonLd from '@/seo/JsonLd';
import ProductPractice from '@/components/woody/store/ProductPractice';
import WoodyStoreClient from '@/components/woody/store/WoodyStoreClient';
import WoodyStoreProductDetail from '@/components/woody/store/WoodyStoreProductDetail';
import { findWoodyStoreProduct, loadWoodyPageContent, loadWoodyProducts } from '@/components/woody/content-loader.server';
import { loadDbStoreProduct, loadDbStoreProducts } from '@/components/woody/store/load-store-products.server';
import { loadPageContent } from '@/config/pages/loader';
import type { StoreProduct } from '@/components/woody/store/types';
import type { StoreUiCopy } from '@/components/woody/store/types';
import { WOODY_LOCALES } from '@/components/woody/routes';
import { storeProductMetaDescription } from '@/lib/store-product-meta';
import { woodyMetadata, woodyProductGraph } from '@/components/woody/seo';

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamic = 'force-dynamic';

// Eski numarali magaza adresleri (/tr/store/18 gibi). Hedefler 2026-08 revize katalogunun
// AKTIF slug'lari olmali; olmus slug'a yonlendirme 404 zinciri yaratir (10 Eylul'de 1/2/3/10/16
// oluydu, /tr/store/18 ise 60 gosterim/konum 1,4 ile 404 donuyordu). Haritada olmayan veya
// katalog disinda kalan numaralar magaza koku'ne 301 gider; numarali adres asla 404 vermez.
const legacyStoreSlugRedirects: Record<string, string> = {
  '1': 'home-basic-000d',
  '2': 'home-junior-000e',
  '3': 'home-senior-000f',
  '7': 'atolye-basic-0007',
  '8': 'atolye-junior-0008',
  '9': 'atolye-senior-0009',
  '13': 'home-basic-000d',
  '14': 'home-junior-000e',
  '15': 'home-senior-000f',
};

function ProductSeoSummary({ product, locale }: { product: StoreProduct; locale: string }) {
  const isTr = locale.toLowerCase().startsWith('tr');
  const contents = (product.contents ?? [])
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((content) => content.title)
    .filter(Boolean);
  const { 'Sık sorulan soru': question, 'Yanıt': answer, ...education } = (isTr ? product.educationDetails : undefined) ?? {};
  const fields = Object.entries(education);
  const price = Number(product.price);
  const formattedPrice = product.purchaseMode === 'online' && price > 0
    ? new Intl.NumberFormat(isTr ? 'tr-TR' : 'en-US', {
        style: 'currency', currency: product.currency || 'TRY', maximumFractionDigits: 2,
      }).format(price)
    : '';

  return (
    <section className="bg-white px-6 pb-16" aria-label={isTr ? 'Ürün bilgisi' : 'Product information'}>
      <div className="mx-auto max-w-4xl rounded-lg border border-gray-100 bg-gray-50 p-6 text-gray-700 md:p-8">
        <h2 className="text-2xl font-black text-gray-900">{isTr ? 'Ürün bilgisi' : 'Product information'}</h2>
        <p className="mt-4 leading-8">
          {product.title}. {product.description || ''}
          {product.categoryName ? ` ${isTr ? 'Kategori' : 'Category'}: ${product.categoryName}.` : ''}
          {product.seriesName ? ` ${isTr ? 'Seri' : 'Series'}: ${product.seriesName}.` : ''}
          {product.levelName ? ` ${isTr ? 'Seviye' : 'Level'}: ${product.levelName}.` : ''}
        </p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2">
          {product.hasPhysical !== undefined ? (
            <div><dt className="font-bold">{isTr ? 'Teslim biçimi' : 'Delivery type'}</dt><dd>{product.hasPhysical ? (isTr ? 'Fiziksel ürün' : 'Physical product') : (isTr ? 'Dijital ürün' : 'Digital product')}</dd></div>
          ) : null}
          {formattedPrice ? (
            <div><dt className="font-bold">{isTr ? 'Ürün fiyatı' : 'Product price'}</dt><dd>{formattedPrice}</dd></div>
          ) : null}
          {product.minQuantity && product.minQuantity > 1 ? (
            <div><dt className="font-bold">{isTr ? 'En az sipariş adedi' : 'Minimum order quantity'}</dt><dd>{product.minQuantity}</dd></div>
          ) : null}
          {isTr && product.accessDurationDays != null && product.accessDurationDays > 0 && product.purchaseMode === 'online' ? (
            <div><dt className="font-bold">Hesaba tanımlanan erişim süresi</dt><dd>{product.accessDurationDays} gün</dd></div>
          ) : null}
          {product.product_code ? (
            <div><dt className="font-bold">{isTr ? 'Ürün kodu' : 'Product code'}</dt><dd>{product.product_code}</dd></div>
          ) : null}
        </dl>
        {fields.length ? (
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {fields.map(([label, detail]) => (
              <div key={label}>
                <dt className="font-bold">{label}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {isTr && <ProductPractice product={product} />}
        {question && answer ? (
          <section className="mt-6">
            <h3 className="font-bold text-gray-900">{question}</h3>
            <p className="mt-2">{answer}</p>
          </section>
        ) : null}
        {contents.length ? (
          <div className="mt-6">
            <h3 className="font-bold text-gray-900">{isTr ? 'Katalogda listelenen içerik' : 'Listed contents'}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {contents.map((content, index) => <li key={`${content}-${index}`}>{content}</li>)}
            </ul>
          </div>
        ) : null}
        <p className="mt-5 leading-8">
          {product.purchaseMode === 'online'
            ? (isTr
                ? 'Ürünü ve sipariş adedini kontrol edip sepete ekleyebilirsiniz. Teslimat ve ödeme bilgileri sipariş adımlarında gösterilir.'
                : 'Check the product and quantity before adding it to your cart. Delivery and payment details appear during checkout.')
            : (isTr
                ? 'Bu ürün için kapsam, teslimat ve fiyat bilgisini teklif isteyerek teyit edin.'
                : 'Request a quote to confirm the contents, delivery, and price of this product.')}
        </p>
      </div>
    </section>
  );
}

const loadStoreCatalogs = cache(async () => Promise.all(
  WOODY_LOCALES.map(async (locale) => ({ locale, products: await loadDbStoreProducts(locale) })),
));

function productPath(slug: string): string {
  return `/store/${encodeURIComponent(slug)}`;
}

async function redirectNumericStoreSlug(slug: string, locale: string) {
  if (!/^\d+$/.test(slug)) return;

  const legacyTarget = legacyStoreSlugRedirects[slug];
  const products = await loadDbStoreProducts(locale);
  if (legacyTarget) {
    const source = locale === 'tr' ? products : await loadDbStoreProducts('tr');
    const original = source.find((product) => product.slug === legacyTarget);
    const translated = original && products.find((product) => product.id === original.id);
    if (translated?.slug) permanentRedirect(`/${locale}${productPath(translated.slug)}`);
  } else {
    const target = products[Number(slug) - 1];
    if (target?.slug) permanentRedirect(`/${locale}${productPath(target.slug)}`);
  }

  permanentRedirect(`/${locale}/store`);
}

async function redirectLocalizedStoreSlug(slug: string, locale: string) {
  const catalogs = await loadStoreCatalogs();
  const ids = new Set(catalogs.flatMap(({ products }) =>
    products.filter((product) => product.slug === slug).map((product) => product.id),
  ));
  if (ids.size !== 1) return;

  const target = catalogs.find((catalog) => catalog.locale === locale)?.products
    .find((product) => ids.has(product.id));
  if (target?.slug && target.slug !== slug) {
    permanentRedirect(`/${locale}${productPath(target.slug)}`);
  }
}

export async function generateStaticParams() {
  // DB urunlerini yalniz cevirisinin gercekten bulundugu locale icin prerender et.
  // Turkce urun listesini tum dillere carpmak soft-duplicate/noindex/404 sayfalari
  // uretiyor ve sitemap ile uygulama rotasini birbirinden kopariyordu.
  const perLocale = await Promise.all(
    WOODY_LOCALES.map(async (locale) => {
      const dbProducts = await loadDbStoreProducts(locale);
      const products = dbProducts.length
        ? dbProducts
        : locale === 'tr'
          ? await loadWoodyProducts('store-products', locale)
          : [];
      return products
        .filter((product) => product.slug)
        .map((product) => ({ locale, slug: product.slug as string }));
    }),
  );
  return perLocale.flat();
}

const resolveStoreProduct = cache(async (slug: string, locale: string) => {
  await redirectNumericStoreSlug(slug, locale);
  const dbItem = await loadDbStoreProduct(slug, locale);
  const item = dbItem ?? await findWoodyStoreProduct(slug, locale);
  if (!item) {
    await redirectLocalizedStoreSlug(slug, locale);
    notFound();
  }
  if (item.slug && item.slug !== slug) permanentRedirect(`/${locale}${productPath(item.slug)}`);
  return { dbItem, item };
});

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const { dbItem, item } = await resolveStoreProduct(slug, locale);
  const pathname = productPath(item.slug || slug);
  const localizedPaths: Record<string, string> = { [locale]: pathname };
  if (dbItem) {
    for (const { locale: candidateLocale, products } of await loadStoreCatalogs()) {
      if (candidateLocale === locale) continue;
      const translation = products.find((product) => product.id === dbItem.id);
      if (translation?.slug) localizedPaths[candidateLocale] = productPath(translation.slug);
    }
  }
  const description = storeProductMetaDescription({
    locale,
    title: item.title,
    description: item.description,
    metaDescription: 'meta_description' in item ? item.meta_description : undefined,
    purchasable: dbItem?.purchaseMode === 'online' && Number(dbItem.price) > 0,
  });
  return woodyMetadata({
    locale,
    pageKey: 'store-product',
    pathname,
    localizedPaths,
    content: {
      key: 'store-product',
      title: item.title,
      description,
      seo: {
        title: 'meta_title' in item && item.meta_title ? item.meta_title : item.title,
        description,
        image: item.image,
      },
    },
  });
}

export default async function StoreProductPage({ params }: Props) {
  const { locale, slug } = await params;
  const [{ dbItem, item }, storeContent, storeProductsConfig, products] = await Promise.all([
    resolveStoreProduct(slug, locale),
    loadWoodyPageContent('store', locale),
    loadPageContent<Record<string, any>>('store-products', locale),
    loadDbStoreProducts(locale),
  ]);
  const pathname = productPath(item.slug || slug);
  const raw = (storeContent?.raw ?? {}) as Record<string, unknown>;
  const rawUi = raw.ui && typeof raw.ui === 'object' && !Array.isArray(raw.ui) ? raw.ui as StoreUiCopy : undefined;
  // ui etiketleri store-products.json'da tanimli; DB eksiklerini oradan tamamla
  const ui = { ...(storeProductsConfig?.ui ?? {}), ...(rawUi ?? {}) } as StoreUiCopy;
  // Sepet/checkout yalniz showCart aciksa render edilir (teklif-bazli magazada kapali);
  // aksi halde detay sayfasinda bos/bozuk sepet + fiyat gorunuyordu.
  const showCart = Boolean(raw.showCart);
  const relatedProducts = dbItem?.levelSlug
    ? products.filter((product) => product.slug !== dbItem.slug && product.levelSlug === dbItem.levelSlug).slice(0, 6)
    : [];
  return (
    <>
      <JsonLd
        id="woody-store-product"
        data={woodyProductGraph({
          locale,
          pathname,
          item,
          product: dbItem
            ? {
                title: dbItem.title,
                description: dbItem.meta_description || dbItem.description,
                image: dbItem.image,
                price: dbItem.price,
                currency: dbItem.currency,
                productCode: dbItem.product_code,
                id: dbItem.id,
                purchaseMode: dbItem.purchaseMode,
                stockQuantity: dbItem.stock_quantity,
                minQuantity: dbItem.minQuantity,
              }
            : null,
        })}
      />
      {dbItem ? (
        <>
          <WoodyStoreProductDetail product={dbItem} locale={locale} ui={ui}>
            <ProductSeoSummary product={dbItem} locale={locale} />
            {relatedProducts.length ? (
              <section className="bg-white px-6 pb-16" aria-label={ui.youMayAlsoLike || 'Related sets'}>
                <div className="mx-auto max-w-4xl">
                  <h2 className="text-2xl font-black text-gray-900">
                    {ui.youMayAlsoLike || (locale === 'tr' ? 'Aynı seviyedeki diğer setler' : 'Other sets at this level')}
                  </h2>
                  <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                    {relatedProducts.map((product) => (
                      <li key={product.id}>
                        <Link href={`/${locale}/store/${product.slug}`} className="block rounded-lg border border-gray-200 p-4 font-semibold text-blue-900 underline underline-offset-2 hover:border-blue-500">
                          {product.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ) : null}
          </WoodyStoreProductDetail>
        </>
      ) : null}
      {showCart && dbItem ? <div id="checkout"><WoodyStoreClient products={[dbItem]} locale={locale} ui={ui} /></div> : null}
    </>
  );
}
