import type { StoreProduct } from '../store/types';

export type BlockKey = 'A' | 'B' | 'C';
export type LevelKey = 'basic' | 'junior' | 'senior';

export const questions: Array<{ id: number; block: BlockKey; text: string; examples: string }> = [
  { id: 1, block: 'A', text: 'Sınıf komutlarını anlar ve uygular mı?', examples: 'Stand up, Sit down, Raise your hand, Come here, Go there' },
  { id: 2, block: 'A', text: 'Nesneleri, hayvanları ve meyve-sebzeleri tanıyıp isimlendirebilir mi?', examples: 'book, dog, apple, carrot vb.' },
  { id: 3, block: 'A', text: 'Renkleri ve sayıları doğru tanıyıp eşleştirebilir mi?', examples: 'red, blue / one, two vb.' },
  { id: 4, block: 'A', text: 'Araçları ve kıyafetleri tanıyıp doğru seçebilir mi?', examples: 'car, bus / t-shirt, shoes vb.' },
  { id: 5, block: 'A', text: '"What is this?" sorusuna doğru cevap verebilir mi?', examples: 'It is a ...' },
  { id: 6, block: 'A', text: 'Vücut bölümlerini tanıyıp gösterebilir mi?', examples: 'head, eyes, nose, arm vb.' },
  { id: 7, block: 'B', text: 'Günlük aksiyonları ifade edebilir mi?', examples: 'I draw, I run, I go to school, I eat' },
  { id: 8, block: 'B', text: 'Oda, oyuncak ve nesneleri tanıyıp cümle kurabilir mi?', examples: 'This is a..., These are...' },
  { id: 9, block: 'B', text: 'Renk, sayı ve sıfatları birlikte kullanabilir mi?', examples: 'red apple, two big balls' },
  { id: 10, block: 'B', text: 'Yiyecekler hakkında tercih belirtir mi?', examples: "I like..., I don't like..." },
  { id: 11, block: 'B', text: 'Vücut bakımı ile ilgili ifadeleri anlayıp uygular mı?', examples: 'Wash your hands, Brush your teeth' },
  { id: 12, block: 'B', text: 'Sokak, binalar ve yön ifadelerini anlayıp kullanabilir mi?', examples: 'school, hospital, park / Go straight, Turn left/right' },
  { id: 13, block: 'C', text: 'Günlük rutinleri cümle ile ifade edebilir mi?', examples: 'I wake up, I brush my teeth, I go to school' },
  { id: 14, block: 'C', text: 'Gün, zaman ve etkinlikleri birlikte ifade edebilir mi?', examples: "It is 9 o'clock, I go to sleep" },
  { id: 15, block: 'C', text: 'Meslekleri ve çalışma yerlerini birlikte söyleyebilir mi?', examples: 'He is a doctor, He works in a hospital' },
  { id: 16, block: 'C', text: 'Hava durumu ve duyguyu birlikte ifade edebilir mi?', examples: 'It is rainy and I feel sad' },
  { id: 17, block: 'C', text: 'Yapabildiği ve yapamadığı eylemleri ifade edebilir mi?', examples: "I can swim, I can't fly" },
  { id: 18, block: 'C', text: 'İstek, tercih ve ihtiyaçlarını cümle ile ifade edebilir mi?', examples: "I want pizza, I don't want milk, I'm hungry" },
];

export function nextResult(block: BlockKey, yesCount: number): LevelKey | null {
  if (block === 'A') return yesCount >= 4 ? null : 'basic';
  if (block === 'B') return yesCount >= 4 ? null : 'junior';
  return 'senior';
}


export function canVisitBlock(block: BlockKey, answers: Record<number, boolean>): boolean {
  const required: BlockKey[] = block === 'A' ? [] : block === 'B' ? ['A'] : ['A', 'B'];
  return required.every(key => {
    const group = questions.filter(question => question.block === key);
    return group.every(q => answers[q.id] !== undefined) &&
      nextResult(key, group.filter(q => answers[q.id]).length) === null;
  });
}

export function homeProduct(products: StoreProduct[], level: LevelKey) {
  return products.find(p => p.categorySlug === 'ev-ozel-ders-serisi' && p.seriesSlug === 'ogrenci' &&
    p.levelSlug === level && p.purchaseMode === 'online' && (p.stock_quantity == null || p.stock_quantity >= (p.minQuantity || 1)));
}
