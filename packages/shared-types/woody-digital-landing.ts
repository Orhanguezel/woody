export const WOODY_DIGITAL_PATH = '/digital-content';
export const WOODY_DIGITAL_LOCALE = 'tr';
export const WOODY_DIGITAL_SETTING = 'page_digital_landing';
export const WOODY_DIGITAL_APP_URL = 'https://woodyvearkadaslari.web.app/';

export const woodyDigitalLandingDefault = {
  title: 'Woody Dijital İçerikler',
  description: 'Sınıfta öğrenilen İngilizce kelime ve ifadeleri hikâyeler, şarkılar ve videolarla tekrar edin. Setinizin seviyesine göre içerik seçin ve Woody Dijital uygulamasında devam edin.',
  hero: { primaryCTA: 'Woody Dijital uygulamasını aç' },
  seo: {
    title: 'Woody Dijital · İngilizce Hikâye, Şarkı ve Videolar',
    description: 'Woody Dijital’de Storyland hikâyelerini, Musicland şarkılarını ve Movieland videolarını keşfedin. Kullandığınız sete uygun içeriklere ulaşın.',
  },
  cards: [
    {
      slug: 'storyland',
      title: 'Storyland',
      description: 'Hikâyeler, İngilizce kelime ve ifadeleri bir olayın içinde duymaya ve anlamlandırmaya yardımcı olur.',
      level: 'Basic, Junior ve Senior',
      features: [],
      href: '',
      cta: '',
    },
    {
      slug: 'musicland',
      title: 'Musicland',
      description: 'Şarkılar, sınıfta kullanılan kelimeleri ritim ve tekrarla hatırlamayı destekler.',
      level: 'Basic, Junior ve Senior',
      features: ['Basic · Greetings & Classroom Communication'],
      href: '/digital-content/basic/musicland',
      cta: 'Basic şarkı listesini inceleyin',
    },
    {
      slug: 'movieland',
      title: 'Movieland',
      description: 'Kısa videolar, temadaki kelime ve ifadeleri görüntülerle bir araya getirir.',
      level: 'Basic, Junior ve Senior',
      features: [],
      href: '',
      cta: '',
    },
  ],
  sections: [
    {
      title: 'Seviyenize uygun seti bulun',
      description: 'Başlangıç noktanızı belirlemek için yaş ve İngilizce deneyimini birlikte değerlendirin.',
      items: [
        { title: 'Seviye Bulucu', href: '/level-finder' },
        { title: 'Okul Serisi', href: '/preschool' },
        { title: 'Mini School setleri', href: '/workshop' },
        { title: 'Ev ve özel ders setleri', href: '/home-tutor' },
      ],
    },
  ],
};
