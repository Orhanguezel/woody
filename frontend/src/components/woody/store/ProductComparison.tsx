import type { StoreProduct } from './types';

export default function ProductComparison({ products }: { products: StoreProduct[] }) {
  if (products.length < 2) return null;
  const rows = [...products].sort((a, b) =>
    (a.categoryName ?? '').localeCompare(b.categoryName ?? '', 'tr') ||
    (a.seriesName ?? '').localeCompare(b.seriesName ?? '', 'tr') ||
    (a.levelRank ?? 0) - (b.levelRank ?? 0));
  return (
    <details className="container mx-auto mt-6 max-w-[1100px] rounded-xl border border-[var(--gm-border-soft)] bg-white p-4">
      <summary className="cursor-pointer font-bold text-[var(--gm-text)]">Setleri ve minimum sipariş tutarlarını karşılaştırın</summary>
      <p className="my-4 text-sm">Okulunuz için sınıf materyali arıyorsanız <a className="font-bold underline" href="/tr/preschool#quote-form">Okul Serisi için teklif isteyin</a>. Aşağıdaki tutarlar kargo hariç ürün toplamıdır.</p>
      <div className="overflow-x-auto" role="region" aria-label="Set karşılaştırması" tabIndex={0}>
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Katalogdaki setler ve sipariş koşulları</caption>
          <thead><tr>{['Seri ve set', 'Birim fiyat', 'En az adet', 'Ürün toplamı'].map(label =>
            <th key={label} scope="col" className="px-2 py-3">{label}</th>)}</tr></thead>
          <tbody>{rows.map(product => {
            const quantity = product.minQuantity ?? 1;
            const canPrice = product.purchaseMode === 'online' && !product.isFree && product.price > 0;
            const money = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: product.currency });
            return (
              <tr key={product.id} className="border-t border-[var(--gm-border-soft)]">
                <th scope="row" className="min-w-36 px-2 py-3">
                  <span className="block text-xs font-normal">{product.categoryName}</span>
                  <a className="underline underline-offset-2" href={`/tr/store/${encodeURIComponent(product.slug)}`}>{product.title}</a>
                </th>
                <td className="px-2">{canPrice ? money.format(product.price) : product.isFree ? 'Ücretsiz' : 'Teklif'}</td>
                <td className="px-2">{canPrice ? quantity : '—'}</td>
                <td className="px-2 font-semibold">{canPrice ? money.format(product.price * quantity) : '—'}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </details>
  );
}
