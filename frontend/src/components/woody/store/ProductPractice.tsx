import type { StoreProduct } from './types';

const activities = {
  basic: [
    'Masaya bir kitap ve bir kalem koyun. “Show me the book” deyin. Nesnelerin yerini değiştirin ve aynı isteği bu kez elinizle işaret etmeden tekrarlayın.',
    'Bir öğrenciye “Stand up”, diğerine “Sit down” deyin. İkinci turda yönergeleri ters sırayla verin. Çocukların arkadaşını izleyerek mi, dinleyerek mi hareket ettiğini gözlemleyin.',
    'Bir arkadaşınız iki farklı renkte nesne seçsin. “Show me red” dediğinde kırmızı nesneyi gösterin. Sonra nesnelerin yerini değiştirip soruyu siz sorun.',
  ],
  junior: [
    'İki küçük kaşık ve bir büyük kaşık seçin. “Two small spoons” deyip çocuktan uygun olanları vermesini isteyin. Ardından nesneleri o tarif etsin, siz seçin.',
    'Tahtaya farklı boylarda toplar çizin. Bir öğrenci “Two big balls” desin. Diğeri uygun topları işaretlesin. Bir sonraki turda boyutu sabit tutup yalnız sayıyı değiştirin. Örneğin “three big balls” diyerek yeni bir seçim isteyin.',
    'Bir arkadaşınızla sevdiğiniz yiyecekleri çizin. “I like apples” gibi kısa bir cümle kurun. Arkadaşınız doğru resmi seçsin. Sonra sevmediğiniz bir yiyeceği anlatın.',
  ],
  senior: [
    'Sabah yaptığınız üç işi birlikte çizin. Çizimleri karıştırın. Çocuktan sıralayıp “I wake up” gibi cümlelerle anlatmasını isteyin. Bir çizimi kaldırıp eksik adımı sorun.',
    'Bir öğrenci hava durumunu anlatsın, diğeri o havada nasıl hissettiğini söylesin. Ardından iki fikri tek cümlede birleştirmelerini isteyin. Hava değişince yanıtın nasıl değiştiğine bakın.',
    'Arkadaşınızla sırayla bir hareketi canlandırın. Yapabildiğiniz bir hareket için “I can jump” deyin. Ardından farklı bir hareket seçip yapamadığınız bir şeyi de anlatın.',
  ],
};

const observations = {
  basic: [
    'Kitabı bu kez başka bir odaya götürün. Çocuk aynı sözcüğü yeni bir yerde duyduğunda da kitabı bulabiliyor mu? Yalnızca masanın üzerindeki sıraya bakıyorsa önce iki nesneyle yeniden deneyin.',
    'Her çocuğa sırayla yönerge verin. Diğer öğrenciler o sırada sessizce beklesin. Hareketi yapmadan önce size bakıp model olmanızı bekleyen çocuklara bir tur yardım edin. Sonraki turda aynı yönergeyi yalnız sesinizle verin.',
    'Bu kez iki farklı kırmızı nesne bulun. Arkadaşınız aynı rengi istediğinde önceki turda seçtiğiniz nesneden farklı bir şey gösterin. Sonra renk adını söyleme sırasını değiştirin.',
  ],
  junior: [
    'İkinci turda kaşık sayısını koruyup boyutunu değiştirin. Çocuk doğru sayıda ama farklı boyutta nesne verirse önce boyut sözcüğünü tek başına kullanın. Sonra sayıyı yeniden ekleyin.',
    'Çizimlerin bir bölümünü silin. Bu kez sınıfın verdiği ipuçlarına göre siz çizin. Çocuklar yanlış sayıda top çizdiğinizi fark edince düzeltmeyi hangi kelimelerle yaptıklarını dinleyin.',
    'Bu defa arkadaşınızın seçtiği yiyeceği tahmin edin. Arkadaşınız tahmininizi olumlu veya olumsuz bir cümleyle yanıtlasın. Aynı yiyeceği farklı kişiler seçtiğinde yanıtın değişebildiğine dikkat edin.',
  ],
  senior: [
    'Güne farklı başladığınız bir günü düşünün. Çocuğa hangi resmin yerini değiştirmek istediğini sorun. Ezberlediği sıradan ayrılıp gerçek bir sabahını kendi cümleleriyle anlatması için zaman verin.',
    'Aynı hava durumunu iki farklı öğrenciye verin. Yağmur birini mutlu ederken diğerini üzebilir. Her öğrencinin seçtiği duyguyu hava durumuyla aynı cümlede nasıl birleştirdiğini kaydedin.',
    'Bir arkadaşınızın yapabildiği ama sizin henüz yapamadığınız bir hareket seçin. İkiniz de aynı hareket için kendi cümlenizi kurun. Sonra birbirinizin söylediklerini dinleyerek doğru hareketi tahmin edin.',
  ],
};

const followUp = {
  basic: 'Sonraki gün aynı yönergeyi oyun başlamadan bir kez söyleyin. Çocuk doğru tepki verirse yeni bir sözcük ekleyin. Zorlanırsa önce hareketi birlikte yapıp ardından yardım etmeden yeniden deneyin.',
  junior: 'Bir sonraki oyunda yalnızca bir ayrıntıyı değiştirin. Çocuk tek sözcükle yanıt verirse sözcüğü kısa bir ifadeye dönüştürüp tekrar söyleyin. Yeni bir örneği kendi başına kurması için bekleyin.',
  senior: 'Bir sonraki buluşmada oyunu anlatma görevini çocuğa bırakın. Başka birinin verdiği cümleyi yinelediğinde kendi hayatından bir örnek isteyin. Söylemek istediğini ve hangi sözcükte yardım aradığını ayrı ayrı not edin.',
};

export default function ProductPractice({ product }: { product: StoreProduct }) {
  const { levelSlug, categorySlug, seriesSlug } = product;
  if (levelSlug !== 'basic' && levelSlug !== 'junior' && levelSlug !== 'senior') return null;
  const home = categorySlug === 'ev-ozel-ders-serisi' && seriesSlug === 'ogrenci';
  const workshop = categorySlug === 'atolye-serisi' && (seriesSlug === 'ogretmen' || seriesSlug === 'ogrenci');
  if (!home && !workshop) return null;
  const role = home ? 0 : seriesSlug === 'ogretmen' ? 1 : 2;
  return (
    <section className="mt-6 rounded-lg bg-white p-5 leading-7">
      <h3 className="font-bold">{home ? 'Evde kısa bir deneme' : 'Atölyede kısa bir deneme'}</h3>
      <p className="mt-2">{activities[levelSlug][role]}</p>
      <details className="mt-3 rounded-lg border p-3">
        <summary className="cursor-pointer font-bold">İkinci turda ne değişir?</summary>
        <h4 className="mt-3 font-semibold">Gözlem örneği</h4>
        <p>{observations[levelSlug][role]}</p>
        <h4 className="mt-3 font-semibold">Bir sonraki deneme</h4>
        <p>{followUp[levelSlug]}</p>
      </details>
      <p className="mt-3">Çocuğun hangi adımları kendi başına yaptığını, hangilerinde ipucu beklediğini not edin.
        {' '}<a className="font-bold underline" href="/tr/level-finder">Seviye Bulucu ile başlangıç düzeyini değerlendirin</a>.
      </p>
      {workshop && <a className="mt-3 inline-block underline" href="/tr/blog/anaokulu-ingilizce-ders-plani-nasil-hazirlanir#sinif-ici-akis">Örnek ders akışını inceleyin</a>}
    </section>
  );
}
