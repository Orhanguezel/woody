export const WOODY_EDUCATION_FIELDS = [
  'Yaş aralığı',
  'Hedef kullanıcı',
  'Kullanım grubu',
  'Set içeriği ve adetleri',
  'Kitap önizlemesi',
  'Karakter ve oyuncaklar',
  'Dijital erişim',
  'Örnek ders planı',
  'Kullanım koşulları',
  'Kazanımlar',
  'Sık sorulan soru',
  'Yanıt',
] as const;

export type WoodyEducationField = (typeof WOODY_EDUCATION_FIELDS)[number];
export type WoodyEducationDetails = Partial<Record<WoodyEducationField, string>>;

export function readWoodyEducationDetails(value: unknown): WoodyEducationDetails {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const raw = value as Record<string, unknown>;
  const details: WoodyEducationDetails = {};
  for (const field of WOODY_EDUCATION_FIELDS) {
    const text = raw[field];
    if (typeof text === 'string' && text.trim()) details[field] = text.trim();
  }
  return details;
}
