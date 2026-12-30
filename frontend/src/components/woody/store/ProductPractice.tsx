import type { StoreProduct } from './types';

const activities = {
  basic: [
    'Masaya bir kitap ve bir kalem koyun. “Show me the book” deyin. Nesnelerin yerini değiştirin ve aynı isteği bu kez elinizle işaret etmeden tekrarlayın.',
    'Bir öğrenciye “Stand up”, diğerine “Sit down” deyin. İkinci turda yönergeleri ters sırayla verin. Çocukların arkadaşını izleyerek mi, dinleyerek mi hareket ettiğini gözlemleyin.',
    'Bir arkadaşınız iki farklı renkte nesne seçsin. “Show me red” dediğinde kırmızı nesneyi gösterin. Sonra nesnelerin yerini değiştirip soruyu siz sorun.',
  ],
  junior: [
    'İki küçük kaşık ve bir büyük kaşık seçin. “Two small spoons” deyip çocuktan uygun olanları vermesini isteyin. Ardından nesneleri o tarif etsin, siz seçin.',
    'Tahtaya farklı boylarda toplar çizin. Bir öğrenci “Two big balls” desin. Diğeri uygun topları işaretlesin. Bir sonraki turda boyutu sabit tutup yalnız sayıyı değiştirin.',
    'Bir arkadaşınızla sevdiğiniz yiyecekleri çizin. “I like apples” gibi kısa bir cümle kurun. Arkadaşınız doğru resmi seçsin. Sonra sevmediğiniz bir yiyeceği anlatın.',
  ],
  senior: [
    'Sabah yaptığınız üç işi birlikte çizin. Çizimleri karıştırın. Çocuktan sıralayıp “I wake up” gibi cümlelerle anlatmasını isteyin. Bir çizimi kaldırıp eksik adımı sorun.',
    'Bir öğrenci hava durumunu anlatsın, diğeri o havada nasıl hissettiğini söylesin. Ardından iki fikri tek cümlede birleştirmelerini isteyin. Hava değişince yanıtın nasıl değiştiğine bakın.',
    'Arkadaşınızla sırayla bir hareketi canlandırın. Yapabildiğiniz bir hareket için “I can jump” deyin. Ardından farklı bir hareket seçip yapamadığınız bir şeyi de anlatın.',
  ],
};

export default function ProductPractice({ product }: { product: StoreProduct }) {
  const { levelSlug, categorySlug, seriesSlug } = product;
  if (levelSlug !== 'basic' && levelSlug !== 'junior' && levelSlug !== 'senior') return null;
  const home = categorySlug === 'ev-ozel-ders-serisi' && seriesSlug === 'ogrenci';
  const workshop = categorySlug === 'atolye-serisi' && (seriesSlug === 'ogretmen' || seriesSlug === 'ogrenci');
  if (!home && !workshop) return null;
  return (
    <section className="mt-6 rounded-lg bg-white p-5 leading-7">
      <h3 className="font-bold">{home ? 'Evde kısa bir deneme' : 'Atölyede kısa bir deneme'}</h3>
      <p className="mt-2">{activities[levelSlug][home ? 0 : seriesSlug === 'ogretmen' ? 1 : 2]}</p>
      <p className="mt-3">Çocuğun hangi adımları kendi başına yaptığını, hangilerinde ipucu beklediğini not edin.
        {' '}<a className="font-bold underline" href="/tr/level-finder">Seviye Bulucu ile başlangıç düzeyini değerlendirin</a>.
      </p>
      {workshop && <a className="mt-3 inline-block underline" href="/tr/blog/anaokulu-ingilizce-ders-plani-nasil-hazirlanir#sinif-ici-akis">Örnek ders akışını inceleyin</a>}
    </section>
  );
}
