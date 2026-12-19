/**
 * 2026-12-19 · Onaylı Türkçe blog metin güncellemeleri (BRİF 1, 2, 4, 5). Yalın veri + saf işlevler; veritabanı yok.
 * Kaynak: koordinasyon/woody-seo-20261219/final-guncellemeler.md (metinler brifle birebir; markdown elle HTML'e çevrildi).
 * Uygulayıcı: applyWoodyBlogGuncellemeleri.ts. Her işlem tekrar çalıştırmada etkisizdir (idempotent).
 *
 * Yerleşim notları (brifte konum belirsiz olan yerler):
 *  - 1.2: yalnız ikinci cümle değişir; kalın birinci cümle brifteki metinle aynıdır, olduğu gibi kalır.
 *  - 1.7: brifteki cümlede bağlantı yok; bağlantı metni olarak istenen "anasınıfı İngilizce yıllık plan" cümleye eklendi.
 *  - 4.1: sayfada H1 içerikte yok (başlık ayrı sütun); rol paragrafı içeriğin başına, ilk bölümden önce konur.
 *  - 4.3: "Woody ile haftalık programı kurmak" bölümünde hub ve 6 yaş bağlantıları zaten var (çekimli: "...rehberini",
 *    "6 yaş İngilizce programını"). Hub bağlantısı değişmez; 6 yaş bağlantısının metni "6 yaş İngilizce eğitimini" olur
 *    (hedef aynı); 4 yaş bağlantısı yok olduğu için cümle olarak eklendi.
 *  - 4.4: "bölümün sonuna" = sonraki H2'den (Evde Aileye Düşen Rol) hemen önce; BRİF 5 değişiklikleriyle çakışmaz.
 *  - BRİF 5 #14: brifteki "temposudur" yazım hatası "tempodur" olarak düzeltildi.
 *  - BRİF 5 #20: brifteki "MEVCUT İFADE" sayfada #15 ile aynı kuyruğu paylaştığı için tekil olmuyordu; bağlam
 *    ("düzenli çalışma, ") eklendi, yeni ifade aynı bağlamla yazıldı.
 *  - 2.8, 4.5, 4.6 kapsam dışı (metin yok / ertelendi).
 */

export type BlogOp =
  | { id: string; kind: 'replace'; find: string; replace: string }
  | { id: string; kind: 'insertBefore' | 'insertAfter'; anchor: string; html: string };

export interface BlogGuncelleme {
  slug: string;
  brif: string;
  /** H1 (blog_posts_i18n.title) */
  title?: string;
  meta_title?: string;
  meta_description?: string;
  ops: BlogOp[];
}

export interface BlogFields {
  title: string;
  meta_title: string;
  meta_description: string;
  content: string;
}

const L1 = 'anaokulu-ingilizce-gunluk-plan-ornegi-2026-2027';
const L2 = 'anaokulu-ingilizce-egitim-sistemi-nedir';
const L4_HUB = '4-5-6-yas-ingilizce-egitimi';

export const GUNCELLEMELER: BlogGuncelleme[] = [
  // ───────────────────────── BRİF 1 ─────────────────────────
  {
    slug: L1,
    brif: '1',
    title: 'Anasınıfı İngilizce Yıllık Plan 2026-2027 ve Günlük Plan Örneği',
    meta_title: 'Anasınıfı İngilizce Yıllık Plan ve Günlük Plan 2026-2027',
    meta_description:
      'Anasınıfı İngilizce yıllık plan 2026-2027: 36 hafta, 9 tema, 2. dönem planı ve 30 dakikalık günlük plan örneği. Öğretmen cümleleriyle hazır tablo.',
    ops: [
      {
        id: '1.2',
        kind: 'replace',
        find: `Bu yazıda 2026-2027 eğitim yılı için 36 haftalık yıllık plan iskeletini, ardından`,
        replace: `Bu yazıda anasınıfı İngilizce yıllık plan için 2026-2027 eğitim yılının 36 haftalık, 9 temalı iskeletini, ikinci dönemde (Şubat–Haziran) hangi temaların işleneceğini, ardından`,
      },
      {
        id: '1.3',
        kind: 'insertBefore',
        anchor: `<h2>Okul öncesi İngilizce günlük plan örneği: Hayvanlar teması, 21. hafta, 2. gün</h2>`,
        html: `<h2>2. dönem İngilizce planı (Şubat–Haziran): hangi temalar kalıyor?</h2>
<p>İkinci dönem genellikle 20. haftada başlayan Hayvanlar temasıyla açılır ve 36. haftada genel tekrarla biter. Okulunuzun yarıyıl tatili kayarsa hafta numaraları kayar, tema sırası değişmez; takvime göre Vücut temasının son haftaları da ikinci döneme denk gelebilir. Sıra şöyledir: hayvanlar, yiyecekler, hava ve mevsim, giysiler. Son tema olan Giysiler ve genel tekrar beş hafta sürer ve önceki temaların kelimelerini yeniden kullanır.</p>
<table>
<thead><tr><th>Dönem içi sıra</th><th>Haftalar</th><th>Tema</th><th>Örnek kalıp</th></tr></thead>
<tbody>
<tr><td>1</td><td>20–23</td><td>Hayvanlar</td><td><em>It's a cat. / I like dogs.</em></td></tr>
<tr><td>2</td><td>24–27</td><td>Yiyecekler</td><td><em>I like apples. / I don't like…</em></td></tr>
<tr><td>3</td><td>28–31</td><td>Hava ve mevsim</td><td><em>It's sunny today.</em></td></tr>
<tr><td>4</td><td>32–36</td><td>Giysiler ve genel tekrar</td><td><em>Put on your hat.</em> + tüm kalıplar</td></tr>
</tbody>
</table>
<p>Dört haftalık temalarda akış aynıdır: birinci hafta tanıtım, ikinci hafta pekiştirme, üçüncü hafta hikâye ve kullanım, dördüncü hafta karışık tekrar (ayrıntı aşağıdaki "Haftalık tekrar mantığı" bölümünde). Son temanın tekrar haftalarında yeni kelime eklemek yerine önceki temaların kelimelerini karıştırın: <em>It's a red cat.</em> gibi.</p>

`,
      },
      {
        id: '1.4',
        kind: 'insertBefore',
        anchor: `<section id="hayvan-kartlari-ogretmen-ornegi"`,
        html: `<h3>Aynı yapıda ikinci örnek: Hava ve mevsim teması, 29. hafta, 1. gün (tanıtım günü)</h3>
<p>Aşağıdaki plan 30 dakikalık, 6 yaş grubu içindir; 5 yaşta hikâye bölümünü kısaltarak süreyi 25 dakikaya indirebilirsiniz. Birinci gün olduğu için tanıtım bölümü uzun, oyun kısadır; kalıp <em>It's sunny today.</em> tek kalır.</p>
<table>
<thead><tr><th>Süre</th><th>Bölüm</th><th>Öğretmen cümlesi</th><th>Materyal</th><th>Gözlem</th></tr></thead>
<tbody>
<tr><td>0–4 dk</td><td>Giriş şarkısı</td><td><em>Hello, everyone! Song time!</em></td><td>Selamlaşma şarkısı kaydı, kukla</td><td>Şarkıya kaç çocuk sesle katıldı?</td></tr>
<tr><td>4–12 dk</td><td>Tanıtım</td><td><em>Look! It's sunny. Sunny! It's rainy. Rainy!</em></td><td>4 hava kartı: <em>sunny, rainy, windy, cloudy</em></td><td>Kelimeyi kendiliğinden tekrar eden çocuklar</td></tr>
<tr><td>12–18 dk</td><td>Oyun</td><td><em>Show me sunny! Point to rainy!</em></td><td>Duvara asılı kartlar</td><td>Doğru kartı gösteren / düzelten</td></tr>
<tr><td>18–25 dk</td><td>Hikâye</td><td><em>What's the weather today? It's sunny!</em></td><td>Resimli hikâye kitabı veya dijital sayfa</td><td>Soruya cevap veren, dinleyen</td></tr>
<tr><td>25–30 dk</td><td>Kapanış</td><td><em>Bye-bye, sunny! Bye-bye, everyone!</em></td><td>Kukla, sakin şarkı</td><td>Kapanış cümlesini kaç çocuk kendisi söyledi?</td></tr>
</tbody>
</table>

`,
      },
      {
        id: '1.5',
        kind: 'insertBefore',
        anchor: `<h2>Okul öncesi İngilizce ders planı yazarken 5 kural</h2>`,
        html: `<h2>Planı yaş grubuna uyarlamak: 3, 4, 5 ve 6 yaş farkı</h2>
<p>Aynı yıllık plan farklı yaş gruplarında farklı derinlikte işlenir. Tema ve kalıp sabit kalır; süre ve çocuktan beklenen tepki değişir.</p>
<ul>
<li><strong>3 yaş:</strong> 15–20 dakika. Hikâye bölümünü kısaltın, oyun ve şarkıyı koruyun. Çocuktan kalıbı söylemesi değil, hareketle karşılık vermesi beklenir.</li>
<li><strong>4 yaş:</strong> 15–20 dakika. Kart seçme, eşleştirme ve kısa şarkılar merkezdedir; tek kelimelik tepki yeterlidir.</li>
<li><strong>5 yaş:</strong> 20–25 dakika. Kısa kalıplar ve hikâye sırası eklenir. Haftalık örnek için <a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a> yazısına bakabilirsiniz.</li>
<li><strong>6 yaş:</strong> 25–30 dakika. Basit soru-cevap ve iletişim öne çıkar. Ayrıntı için <a href="/tr/blog/6-yas-ingilizce-egitimi">6 yaş İngilizce eğitimi</a> rehberini kullanın.</li>
</ul>
<p>Yaşlar arasındaki farkı yan yana görmek için <a href="/tr/blog/4-5-6-yas-ingilizce-egitimi">4-5-6 yaş İngilizce eğitimi</a> karşılaştırma sayfası da yardımcı olur.</p>

`,
      },
      {
        id: '1.6',
        kind: 'insertBefore',
        anchor: `<p>Bu iskeleti sınıfınızda kartlar, hikâyeler`,
        html: `<h3>Anasınıfı İngilizce yıllık plan örneği nasıl kullanılır?</h3>
<p>Bu sayfadaki 36 haftalık iskelet, önce çocuğun kendisi ve yakın çevresini (selamlaşma, renk, sayı, aile, vücut), sonra dış dünyayı (hayvan, yiyecek, hava, giysi) işler. Temaların çoğu dört haftadır; ilk tema üç, son tema beş haftadır. Kendi takviminize göre hafta numaralarını kaydırın, tema sırasını koruyun. Plan yazma yöntemi için <a href="/tr/blog/anaokulu-ingilizce-ders-plani-nasil-hazirlanir">anaokulu İngilizce ders planı nasıl hazırlanır</a> yazısına bakın.</p>
<h3>İkinci dönemde yeni konu mu işlenir, tekrar mı?</h3>
<p>İkinci dönemde Hayvanlar, Yiyecekler ve Hava ve mevsim temaları işlenir; son tema olan Giysiler ve genel tekrar, önceki temaların kelimelerini yeniden kullanır. Okulunuzun takvimi kayarsa tema sırasını koruyun, yalnız hafta numaralarını kaydırın.</p>
`,
      },
    ],
  },
  // 1.7 karşı bağlantı: meta değişmez
  {
    slug: 'anaokulu-ingilizce-ders-plani-nasil-hazirlanir',
    brif: '1.7',
    ops: [
      {
        id: '1.7',
        kind: 'insertAfter',
        anchor: `Yıllık konu sırası müfredattan, günlük akış ise bu plandan gelir.</p>`,
        html: `<p>Doldurulmuş 36 haftalık örnek ve günlük plan tablosu için <a href="/tr/blog/anaokulu-ingilizce-gunluk-plan-ornegi-2026-2027">anasınıfı İngilizce yıllık plan ve günlük plan örneği 2026-2027</a> sayfasına bakın.</p>`,
      },
    ],
  },

  // ───────────────────────── BRİF 2 ─────────────────────────
  {
    slug: L2,
    brif: '2',
    title: 'Anaokulu İngilizce Nedir? Eğitim Sistemi, Set ve Müfredat Farkı',
    meta_title: 'Anaokulu İngilizce Nedir? Sistem, Set ve Müfredat Farkı',
    meta_description:
      'Anaokulu İngilizce nedir, 3-6 yaşta nasıl işlenir? Eğitim sistemi, set ve müfredat arasındaki farkı ve okul için ilk soruları öğrenin.',
    ops: [
      {
        id: '2.2',
        kind: 'replace',
        find: `<p>2026 güncel okul öncesi İngilizce yaklaşımında anaokulu İngilizce eğitim sistemi, çocukların dili yalnızca duyması değil, sınıf içinde anlamlı biçimde kullanması için planlanmalıdır. Bir sistem, tek tek materyallerin toplamından daha fazlasıdır: kitap, öğretmen planı, oyun ve StoryLand/MusicLand dijital tekrarı aynı kazanım çevresinde birleşir. Parçaların aynı hedefe bağlı, uygulanabilir ve ölçülebilir biçimde çalışması gerekir.</p>`,
        replace: `<p>Anaokulu İngilizce, 3-6 yaş arasındaki çocuklara İngilizceyi oyun, şarkı, hikâye ve hareket yoluyla, kısa ve tekrar eden derslerle tanıtan okul öncesi dil eğitimidir. Amaç dilbilgisi kuralı öğretmek değil, çocuğun İngilizceyi duyması, anlaması ve kısa kalıpları kullanmaya başlamasıdır. Bir anaokulu İngilizce eğitim sistemi ise bunu rastgele materyallerle değil; kitap, öğretmen planı, oyun, karakter, şarkı, hikâye ve dijital tekrarın aynı kazanım çevresinde birlikte çalıştığı bütünlüklü bir yapıyla yürütür.</p>`,
      },
      {
        id: '2.3',
        kind: 'insertBefore',
        anchor: `<h2>Sistem ve set arasındaki fark</h2>`,
        html: `<h2>Anaokulu İngilizce ne demek?</h2><p>"Anaokulu İngilizce", "anasınıfı İngilizce" ya da "ingilizce anaokulu" aramalarında genellikle aynı şey kastedilir: okul öncesi yaşta, çoğunlukla 3-6 yaş arasında, oyun temelli İngilizce dersi. Dersin kendisi kısa ve hareketlidir. Çocuktan beklenen, önce dinlemek ve tepki vermek, zamanla kısa kalıpları söylemektir.</p><h2>3-6 yaşta bir ders ne kadar sürer, ne öğretilir?</h2><p>Süre ve beklenti yaşa göre değişir:</p><table><thead><tr><th>Yaş</th><th>Önerilen akış</th><th>Ana hedef</th></tr></thead><tbody><tr><td>3 yaş</td><td>15–20 dakika</td><td>Dinleme, hareketle karşılık verme</td></tr><tr><td>4 yaş</td><td>15–20 dakika</td><td>Dinleme, taklit ve tek kelimelik tepki</td></tr><tr><td>5 yaş</td><td>20–25 dakika</td><td>Kısa kalıp ve hikâye sırası</td></tr><tr><td>6 yaş</td><td>25–30 dakika</td><td>Basit cümle ve iletişim</td></tr></tbody></table><p>Konular çocuğun günlük hayatından gelir: selamlaşma, renkler, sayılar, aile, vücut, hayvanlar, yiyecekler, hava ve giysiler. Yıl boyunca hangi konunun hangi sırayla işleneceğini <a href="/tr/blog/anaokulu-ingilizce-konulari">anaokulu İngilizce konuları</a> yazısında bulabilirsiniz. Yaşlar arasındaki farkı yan yana görmek için <a href="/tr/blog/4-5-6-yas-ingilizce-egitimi">4-5-6 yaş İngilizce eğitimi</a> sayfasına bakın.</p>`,
      },
      {
        id: '2.4',
        kind: 'replace',
        find: `<h2>Sistem ve set arasındaki fark</h2><p>Bir set yalnızca kitap ve kartlardan oluşabilir. Eğitim sistemi ise bu materyallerin hangi sırayla, hangi yaşta, hangi kazanım için ve hangi öğretmen yönergesiyle kullanılacağını açıklar. Bu fark okul kalitesini doğrudan etkiler.</p>`,
        replace: `<h2>Eğitim sistemi, set ve müfredat arasındaki fark</h2><p>Bir set yalnızca kitap ve kartlardan oluşabilir. Müfredat, yıl boyunca hangi kazanımların hangi sırayla işleneceğini söyler. Eğitim sistemi ise bu materyallerin hangi sırayla, hangi yaşta, hangi kazanım için ve hangi öğretmen yönergesiyle kullanılacağını birleştirir. Yani set "ne ile", müfredat "ne zaman ve ne", sistem ise "nasıl birlikte" sorularını yanıtlar. Bu fark okul kalitesini doğrudan etkiler. Müfredatın nasıl kurulduğunu <a href="/tr/blog/anaokulu-ingilizce-mufredati-nasil-hazirlanir">anaokulu İngilizce müfredatı nasıl hazırlanır</a> yazısında, doğru seti seçmeyi <a href="/tr/blog/anaokulu-ingilizce-egitim-seti-nasil-secilir">anaokulu ve okul öncesi İngilizce eğitim seti nasıl seçilir</a> rehberinde bulabilirsiniz.</p>`,
      },
      {
        id: '2.5',
        kind: 'insertBefore',
        anchor: `<h2>Kontrol listesi</h2>`,
        html: `<h2>Ebeveyn ve okul için ilk sorular</h2><p>Anaokulunda İngilizce eğitimini değerlendirirken şu üç soruyu eklemek faydalıdır:</p><ul><li>Ders kaç dakika sürüyor ve yaş grubuna göre değişiyor mu?</li><li>Öğretmen için yazılı bir plan var mı, yoksa her öğretmen kendi akışını mı kuruyor?</li><li>Çocuk sınıfta gördüğü kelimeyi şarkı ve hikâye gibi başka bir bağlamda tekrar duyabiliyor mu?</li></ul><p>Aşağıdaki kontrol listesi bu soruları okul düzeyinde derinleştirir.</p>`,
      },
      {
        id: '2.7',
        kind: 'insertAfter',
        anchor: `<li>Okul bu sistemi velilere açıklayabiliyor mu?</li></ul>`,
        html: `<p>Başlangıç seviyesi için <a href="/tr/level-finder">Seviye Bulucu</a>'yu kullanabilirsiniz.</p>`,
      },
      {
        id: '2.6',
        kind: 'insertAfter',
        anchor: `<h2>Sıkça Sorulan Sorular</h2>`,
        html: `<h3>Anaokulu İngilizce ne demek?</h3><p>Anaokulu İngilizce, 3-6 yaş çocuklara İngilizceyi oyun, şarkı, hikâye ve hareketle tanıtan okul öncesi dil eğitimidir. Hedef kural öğretmek değil, dile güvenli aşinalık ve kısa kalıp kullanımıdır.</p><h3>Anaokulunda İngilizce hangi yaşta başlar?</h3><p>Woody and Friends rehberleri 3-6 yaş aralığını kapsar. Doğru yöntemle, yani kısa, hareketli ve oyun temelli bir akışla 3 yaş da erken değildir; 3 yaş için ayrıntı <a href="/tr/blog/3-6-yas-ingilizce-egitimi-nasil-olmali">3-6 yaş İngilizce eğitimi</a> rehberinde yer alır (3 yaş yazısı yayına girdiğinde bu bağlantı ona çevrilir). Başlangıç seviyesi belirlenirken yaş kadar çocuğun mevcut İngilizce deneyimi ve sınıf yönergelerini anlayıp anlamadığı da dikkate alınır; <a href="/tr/level-finder">Seviye Bulucu</a> bunun için kısa evet-hayır soruları sorar.</p>`,
      },
    ],
  },
  // 2.7 karşı bağlantı: konuları sayfası, başka hiçbir şey değişmez
  {
    slug: 'anaokulu-ingilizce-konulari',
    brif: '2.7',
    ops: [
      {
        id: '2.7-konulari',
        kind: 'insertAfter',
        anchor: `her temayı yaşa uygun kelime, kısa kalıp, oyun, hikâye ve gözlenebilir kazanımla eşleştirir.</p>`,
        html: `<p>Anaokulu İngilizcenin ne olduğunu ve eğitim sistemi, set ve müfredat farkını <a href="/tr/blog/anaokulu-ingilizce-egitim-sistemi-nedir">anaokulu İngilizce nedir</a> yazısında bulabilirsiniz.</p>`,
      },
    ],
  },

  // ───────────────────────── BRİF 4 ─────────────────────────
  {
    slug: L4_HUB,
    brif: '4.1',
    meta_title: '4-5-6 Yaş İngilizce Eğitimi: Yaşa Göre Karşılaştırma',
    meta_description:
      '4, 5 ve 6 yaş İngilizce eğitimini yan yana karşılaştırın: ders süresi, hedef ve etkinlik farkı. Ayrıntılı rehberlere bağlantılar.',
    ops: [
      {
        id: '4.1-rol',
        kind: 'insertBefore',
        anchor: `<section data-seo-block="age-plan-20260903">`,
        html: `<p>Bu sayfa 4, 5 ve 6 yaş gruplarını yan yana karşılaştırır ve "hangi yaşta ne bekleyeceğim" sorusunu yanıtlar. Her yaşın ayrıntılı programı, etkinlik fikirleri ve konuları kendi rehberindedir: <a href="/tr/blog/4-yas-ingilizce-etkinlikleri">4 yaş İngilizce etkinlikleri</a>, <a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a> ve <a href="/tr/blog/6-yas-ingilizce-egitimi">6 yaş İngilizce eğitimi</a>.</p>`,
      },
      {
        id: '4.1-tablo-4',
        kind: 'replace',
        find: `<tr><td>4 yaş</td>`,
        replace: `<tr><td><a href="/tr/blog/4-yas-ingilizce-etkinlikleri">4 yaş İngilizce etkinlikleri</a></td>`,
      },
      {
        id: '4.1-tablo-5',
        kind: 'replace',
        find: `<tr><td>5 yaş</td>`,
        replace: `<tr><td><a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a></td>`,
      },
      {
        id: '4.1-tablo-6',
        kind: 'replace',
        find: `<tr><td>6 yaş</td>`,
        replace: `<tr><td><a href="/tr/blog/6-yas-ingilizce-egitimi">6 yaş İngilizce eğitimi</a></td>`,
      },
      {
        id: '4.1-bolum',
        kind: 'insertBefore',
        anchor: `<section data-seo-block="age-level-finder-20260904">`,
        html: `<h2>Hangi sayfa hangi soruya cevap veriyor?</h2><ul><li><strong>"4 yaşa hangi oyunları oynatayım?"</strong> → <a href="/tr/blog/4-yas-ingilizce-etkinlikleri">4 yaş İngilizce etkinlikleri</a>: 10 oyun fikri ve 20 dakikalık örnek ders.</li><li><strong>"5 yaşta haftalık program nasıl olmalı?"</strong> → <a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a>: haftalık tablo ve 25 dakikalık ders akışı.</li><li><strong>"6 yaşta hangi konular, hangi yöntem?"</strong> → <a href="/tr/blog/6-yas-ingilizce-egitimi">6 yaş İngilizce eğitimi</a>: konular, yöntemler ve evde uygulama.</li><li><strong>"4, 5 ve 6 yaşı yan yana görmek istiyorum."</strong> → Bu sayfa.</li></ul>`,
      },
    ],
  },
  {
    slug: '4-yas-ingilizce-etkinlikleri',
    brif: '4.2',
    ops: [
      {
        id: '4.2-rol',
        kind: 'insertAfter',
        anchor: `daha uygulanabilir bir öğrenme akışı kurar.</p>`,
        html: `<p>Bu yazı yalnızca 4 yaş için sınıf ve ev etkinlikleri sunar. Yaşları karşılaştırmak için <a href="/tr/blog/4-5-6-yas-ingilizce-egitimi">4-5-6 yaş İngilizce eğitimi</a>, haftalık plan için <a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a> sayfasına geçebilirsiniz.</p>`,
      },
      {
        id: '4.2-capraz',
        kind: 'insertAfter',
        anchor: `<a href="/tr/blog/anaokulu-ingilizce-konulari">anaokulu İngilizce konuları</a> rehberini kullanabilirsiniz.</p>`,
        html: `<p>Dört yaşta seçim ve taklit merkezdeyken, bir sonraki basamakta kısa kalıp ve hikâye sırası öne çıkar: bu geçiş için <a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a>, daha önceki basamak için <a href="/tr/blog/3-6-yas-ingilizce-egitimi-nasil-olmali">3-6 yaş İngilizce eğitimi nasıl olmalı</a> rehberi uygundur.</p>`,
      },
    ],
  },
  {
    slug: '5-yas-ingilizce-ders-programi',
    brif: '4.3',
    ops: [
      {
        id: '4.3-rol',
        kind: 'insertAfter',
        anchor: `çocuk dili ezberlemek yerine kullanmaya başlar.</p>`,
        html: `<p>Bu sayfa yalnızca 5 yaşın haftalık programına odaklanır: ders akışı, haftalık tablo ve gözlem. 4, 5 ve 6 yaşı birlikte karşılaştırmak için <a href="/tr/blog/4-5-6-yas-ingilizce-egitimi">4-5-6 yaş İngilizce eğitimi</a>, bir sonraki basamak için <a href="/tr/blog/6-yas-ingilizce-egitimi">6 yaş İngilizce eğitimi</a> sayfasına bakın.</p>`,
      },
      {
        id: '4.3-capraz',
        kind: 'replace',
        find: `<a href="/tr/blog/6-yas-ingilizce-egitimi">6 yaş İngilizce programını</a> inceleyebilirsiniz.</p>`,
        replace: `<a href="/tr/blog/6-yas-ingilizce-egitimi">6 yaş İngilizce eğitimini</a> inceleyebilirsiniz. Önceki basamak için <a href="/tr/blog/4-yas-ingilizce-etkinlikleri">4 yaş İngilizce etkinliklerini</a> inceleyebilirsiniz.</p>`,
      },
    ],
  },
  {
    slug: '6-yas-ingilizce-egitimi',
    brif: '4.4+5',
    ops: [
      // BRİF 4.4
      {
        id: '4.4-rol',
        kind: 'insertAfter',
        anchor: `ilerleme, çocuğun kalıbı oyunda kendiliğinden kullanmasıyla gözlenir.</p>`,
        html: `<p>Bu rehber yalnızca 6 yaş için konuları, yöntemleri, evdeki rolü ve okula hazırlığı ele alır. Bir önceki basamağın haftalık sınıf akışını görmek için <a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a> yazısına, yaşları karşılaştırmak için <a href="/tr/blog/4-5-6-yas-ingilizce-egitimi">4-5-6 yaş İngilizce eğitimi</a> sayfasına bakabilirsiniz.</p>`,
      },
      {
        id: '4.4-capraz',
        kind: 'insertBefore',
        anchor: `<h2>Evde Aileye Düşen Rol</h2>`,
        html: `<p>Bir önceki basamakta çocukların kısa kalıpları nasıl kullanmaya başladığını görmek için <a href="/tr/blog/5-yas-ingilizce-ders-programi">5 yaş İngilizce ders programı</a> yazısını inceleyin.</p>

`,
      },
      // BRİF 5 (21 değişiklik)
      {
        id: 'B5-01',
        kind: 'replace',
        find: `Altı yaş, çocukların İngilizceyle tanışması için en verimli dönemlerden biridir. Bu yaşta çocuklar sesleri ayırt etme, taklit ve oyunla öğrenme becerileri en güçlü seviyededir;`,
        replace: `Altı yaş, çocukların oyun ve şarkı yoluyla İngilizceyle tanışması için uygun bir dönemdir. Bu yaştaki çocuklar genellikle sesleri ayırt etmeye, taklit etmeye ve oyunla öğrenmeye açıktır;`,
      },
      {
        id: 'B5-02',
        kind: 'replace',
        find: `3-6 yaş aralığındaki çocuğa uygun, kanıtlanmış ve uygulanabilir bir yol haritası`,
        replace: `3-6 yaş aralığındaki çocuğa uygun, uygulanabilir bir yol haritası`,
      },
      {
        id: 'B5-03',
        kind: 'replace',
        find: `<h2>6 Yaşta Dil Öğrenme Kapasitesi Neden Yüksek?</h2>`,
        replace: `<h2>6 Yaşta İngilizceye Nasıl Yaklaşılır?</h2>`,
      },
      {
        id: 'B5-04',
        kind: 'replace',
        find: `Altı yaş civarında çocuğun beyni yeni sesleri ve kalıpları şaşırtıcı bir hızla özümser. Bu dönem, dil ediniminde "kritik pencere" olarak anılan aralığın tam ortasındadır. Bu yaştaki çocuklar:`,
        replace: `Altı yaşındaki çocuklar genellikle yeni sesleri ve kısa kalıpları oyun ve şarkı içinde kolay benimser. Her çocuğun hızı farklıdır; bu nedenle ilerleme sınavla değil, gözlenebilir davranışlarla izlenir. Bu yaştaki çocuklar çoğunlukla:`,
      },
      {
        id: 'B5-05',
        kind: 'replace',
        find: `Yeni sözcükleri anadili öğrenir gibi, ezberlemeden edinir,`,
        replace: `Yeni sözcükleri ezberlemek yerine oyun ve tekrar içinde edinebilir,`,
      },
      {
        id: 'B5-06',
        kind: 'replace',
        find: `Dinledikleri sesleri doğru telaffuzla tekrar edebilir,`,
        replace: `Dinledikleri sesleri taklit etmeye çalışır,`,
      },
      {
        id: 'B5-07',
        kind: 'replace',
        find: `Hata yapmaktan henüz çekinmediği için konuşmaya isteklidir.`,
        replace: `Baskı olmadığında konuşmaya daha rahat katılır.`,
      },
      {
        id: 'B5-08',
        kind: 'replace',
        find: `Erken yaşta oluşan bu olumlu ilk deneyim, sonraki yılların en güçlü temelini kurar.`,
        replace: `Olumlu bir ilk deneyim, çocuğun sonraki yıllarda İngilizceye yaklaşımını destekleyebilir.`,
      },
      {
        id: 'B5-09',
        kind: 'replace',
        find: `çocuğun bilişsel yükünü hafifletir ve tekrar sayesinde kelimelerin kalıcılığını artırır`,
        replace: `çocuğun aynı anda öğreneceği kelime sayısını sınırlar ve tekrar fırsatı verir`,
      },
      {
        id: 'B5-10',
        kind: 'replace',
        find: `Beden ve dil birlikte çalışınca öğrenme hızlanır ve kelimeler kas hafızasına da yerleşir. TPR, sınıf içi uygulamada dikkat süresini uzatan en güvenilir tekniklerden biridir.`,
        replace: `Kelime ve hareket birlikte kullanıldığında anlamı kurmak kolaylaşır. TPR, okul öncesi sınıflarda sık kullanılan bir tekniktir.`,
      },
      {
        id: 'B5-11',
        kind: 'replace',
        find: `Ritim ve tekrar, kelimeleri hafızaya kazır. Günde 5–10 dakikalık İngilizce şarkı bile telaffuz ve tonlama açısından fark yaratır. Melodi, kelimeyi bağlamıyla birlikte hatırlamayı kolaylaştırır.`,
        replace: `Ritim ve tekrar, kelimeyi kulağa yerleştirmeye yardımcı olur. Günde 5–10 dakikalık kısa bir şarkı rutini önerilebilir. Melodi, kelimeyi bağlamıyla birlikte hatırlamayı kolaylaştırabilir.`,
      },
      {
        id: 'B5-12',
        kind: 'replace',
        find: `Karakterlerle bağ kuran çocuk dili duygusal olarak da benimser; bu da kalıcılığı belirgin biçimde yükseltir.`,
        replace: `Karakterlerle bağ kuran çocuk hikâyeye ve kelimelere daha istekli yaklaşabilir.`,
      },
      {
        id: 'B5-13',
        kind: 'replace',
        find: `Dijital içerikler, evde ekran süresini pasif izlemeden aktif öğrenmeye çevirir.`,
        replace: `Dijital içerikler, çocuk yanında bir yetişkinle birlikte söyleyip hareket ettiğinde yalnız izlemeden daha aktif bir tekrar sağlayabilir.`,
      },
      {
        id: 'B5-14',
        kind: 'replace',
        find: `Günde 15–20 dakika, haftada 4–5 gün ideal bir tempodur.`,
        replace: `Günde 15–20 dakika, haftada 4–5 gün uygulanabilir bir tempodur; grubun dikkat süresine göre kısaltılabilir.`,
      },
      {
        id: 'B5-15',
        kind: 'replace',
        find: `kısa, sık ve baskısız tekrar, uzun ama seyrek çalışmadan çok daha etkilidir`,
        replace: `kısa, sık ve baskısız tekrar, çoğu çocuk için uzun ama seyrek çalışmadan daha sürdürülebilirdir`,
      },
      {
        id: 'B5-16',
        kind: 'replace',
        find: `6 yaşında sağlam bir İngilizce temeli, ilkokulda çocuğun derse özgüvenle başlamasını sağlar. Erken kurulan dinleme ve konuşma alışkanlığı, ileride okuma-yazma becerisini de kolaylaştırır.`,
        replace: `6 yaşında dinleme ve kısa kalıp alışkanlığı kazanmak, çocuğun ilkokulda İngilizceyle tanışmasını destekleyebilir.`,
      },
      {
        id: 'B5-17',
        kind: 'replace',
        find: `Bu his bir kez oluştuğunda, sonraki yıllarda müfredat ne kadar ağırlaşırsa ağırlaşsın çocuk derse olumlu bir tutumla yaklaşır.`,
        replace: `Bu his, çocuğun sonraki yıllarda derse olumlu yaklaşmasına katkıda bulunabilir.`,
      },
      {
        id: 'B5-18',
        kind: 'replace',
        find: `Düzenli ve baskısız tekrar, en büyük fark yaratan unsurdur.`,
        replace: `Düzenli ve baskısız tekrar, evde en çok işe yarayan alışkanlıklardan biridir.`,
      },
      {
        id: 'B5-19',
        kind: 'replace',
        find: `Hayır. Altı yaş, dil edinimi için hâlâ çok verimli bir dönemdir. Oyun ve tekrarla hızlı ilerleme sağlanır.`,
        replace: `Hayır. Altı yaşında oyun, şarkı ve tekrarla İngilizceye başlamak uygundur; ilerleme hızı çocuktan çocuğa değişir.`,
      },
      {
        id: 'B5-20',
        kind: 'replace',
        find: `düzenli çalışma, uzun ama seyrek çalışmadan çok daha etkilidir`,
        replace: `düzenli çalışma, uzun ama seyrek çalışmadan çoğu çocuk için daha sürdürülebilirdir`,
      },
      {
        id: 'B5-21',
        kind: 'replace',
        find: `Bu tutarlılık kazanımı kalıcı kılar.`,
        replace: `Bu tutarlılık tekrarı destekler.`,
      },
    ],
  },
];

// ───────────────────────── saf işlevler ─────────────────────────

export function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  return haystack.split(needle).length - 1;
}

export interface ApplyOpsResult {
  html: string;
  applied: string[];
  skipped: string[];
}

/**
 * Sırayla uygular. Her işlem ya uygulanabilir (bulunacak ifade/çapa tam bir kez geçer) ya da zaten uygulanmıştır;
 * ikisi de değilse HATA FIRLATIR (çapa yok, birden çok ya da bozuk) ve slug tümüyle başarısız olur.
 */
export function applyOps(html: string, ops: BlogOp[]): ApplyOpsResult {
  let out = html;
  const applied: string[] = [];
  const skipped: string[] = [];
  for (const op of ops) {
    if (op.kind === 'replace') {
      const n = countOccurrences(out, op.find);
      if (n === 1) {
        out = out.replace(op.find, () => op.replace);
        applied.push(op.id);
      } else if (n === 0 && out.includes(op.replace)) {
        skipped.push(op.id);
      } else {
        throw new Error(`[${op.id}] replace: find ${n} kez bulundu (1 bekleniyordu), yeni ifade de yok: ${op.find.slice(0, 80)}`);
      }
      continue;
    }
    if (out.includes(op.html)) {
      skipped.push(op.id);
      continue;
    }
    const n = countOccurrences(out, op.anchor);
    if (n !== 1) throw new Error(`[${op.id}] ${op.kind}: çapa ${n} kez bulundu (1 bekleniyordu): ${op.anchor.slice(0, 80)}`);
    const at = out.indexOf(op.anchor);
    out =
      op.kind === 'insertBefore'
        ? out.slice(0, at) + op.html + out.slice(at)
        : out.slice(0, at + op.anchor.length) + op.html + out.slice(at + op.anchor.length);
    applied.push(op.id);
  }
  return { html: out, applied, skipped };
}

export interface RowPlan {
  slug: string;
  next: BlogFields;
  changedFields: Array<keyof BlogFields>;
  applied: string[];
  skipped: string[];
}

export function planRow(current: BlogFields, update: BlogGuncelleme): RowPlan {
  const { html, applied, skipped } = applyOps(current.content, update.ops);
  const next: BlogFields = {
    title: update.title ?? current.title,
    meta_title: update.meta_title ?? current.meta_title,
    meta_description: update.meta_description ?? current.meta_description,
    content: html,
  };
  const changedFields = (Object.keys(next) as Array<keyof BlogFields>).filter((k) => next[k] !== current[k]);
  return { slug: update.slug, next, changedFields, applied, skipped };
}
