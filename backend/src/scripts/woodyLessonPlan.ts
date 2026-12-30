import { createHash } from 'node:crypto';

export const lessons = [
  {
    slug: 'okul-oncesi-ingilizce-sarkilari-12-sarki',
    digest: '0d880170b353dca2ebcf2a949f8e2a7a911aa46ed8405068d63fd48223226624',
    html: '<p><strong>Şarkı bitince oyuna devam edin.</strong> Vücudun bölümlerini çalışırken müziği durdurun ve “Touch your nose” deyin. Çocuk burnunu gösterince sırayı ona verin. Sınıfta aynı konuyu kartlarla sürdürmek için <a href="/tr/preschool" data-analytics-link-id="blog:songs_preschool">anaokulu İngilizce eğitim setini</a> inceleyebilirsiniz.</p>',
  },
  {
    slug: 'anaokulu-ingilizce-konulari',
    digest: 'be1f523f563b4c03ec0817105466753aa0c165d62c90a8572b631a8068ed1980',
    html: '<p><strong>Öğretmen için renk oyunu.</strong> Masaya kırmızı ve mavi birer kalem koyun. “Show me red” deyin. Küçük çocuk kalemi işaret edebilir. Hazır olan çocuğa kalemlerin yerini değiştirme ve arkadaşına yönerge verme sırasını bırakın. Konuyu sonraki derse taşımak için <a href="/tr/preschool" data-analytics-link-id="blog:topics_preschool">okul öncesi serisini</a> inceleyin.</p>',
  },
  {
    slug: '5-yas-ingilizce-ders-programi',
    digest: 'aaec1489c06706678d3dba0325bebcc093d30284d5176b2e58d1ce491f9df730',
    html: '<p><strong>5 yaş için örnek hafta.</strong> Pazartesi oyuncak ayıyı bir kutuya koyarken “in”, üstüne koyarken “on” deyin. Çarşamba çocuklar aynı oyunu başka bir oyuncakla yönetsin. Cuma günü hiç işaret etmeden “Put it on the box” deyin. Çocuğun sözlü yönergeyle mi, arkadaşını izleyerek mi hareket ettiğini not alın.</p>',
  },
] as const;

// Only prepare a review copy. Publication requires a fresh measurement-window check.
export function planLesson(slug: string, current: string) {
  const item = lessons.find(entry => entry.slug === slug);
  if (!item) throw new Error('Unknown article');
  if (current.includes(item.html)) return current;
  if (createHash('sha256').update(current).digest('hex') !== item.digest) throw new Error('Article changed');
  const end = current.indexOf('</p>');
  if (end < 0) throw new Error('Missing opening paragraph');
  return current.slice(0, end + 4) + item.html + current.slice(end + 4);
}

