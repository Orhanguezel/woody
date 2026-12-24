type ProductMetaInput = {
  locale: string;
  title: string;
  description?: string;
  metaDescription?: string;
  /** Fiyatı açık, sepete eklenebilen ürün; değilse teklifle satılır. */
  purchasable: boolean;
};

/** Kısa ürün metnini arama açıklamasına tamamlar; çağrı ürünün gerçek satış biçimine uyar. */
export function storeProductMetaDescription(input: ProductMetaInput): string {
  const supplied = (input.metaDescription || input.description || '').trim();
  if (supplied.length >= 70) return supplied;

  const isTr = input.locale.toLowerCase().startsWith('tr');
  const summary = (input.description?.trim() || (isTr ? 'Okul öncesi İngilizce eğitim seti' : 'Preschool English learning set'))
    .replace(/[.\s]+$/, '');
  const action = input.purchasable
    ? isTr
      ? 'Fiyatı ve teslimat bilgisini inceleyin, online sipariş verin.'
      : 'Check the price and delivery details, then order online.'
    : isTr
      ? 'Set kapsamını inceleyin; fiyat ve teslimat bilgisi için teklif isteyin.'
      : 'Review the set and request a quote for pricing and delivery details.';
  return `${input.title}: ${summary}. ${action}`;
}
