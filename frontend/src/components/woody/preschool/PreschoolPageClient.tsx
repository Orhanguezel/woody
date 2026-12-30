'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, ChevronRight, LibraryBig, Play, ShoppingBag, Target, X } from 'lucide-react';

import { FOCUS_RING } from '@/lib/a11y';
import { WhatsAppLink } from '@/components/common/WhatsAppLink';
import QuoteRequestForm, { type QuoteFormCopy } from '@/components/woody/quote/QuoteRequestForm';

import type { WoodyCard, WoodyPageContent, WoodySection } from '../content-loader.server';
type PreschoolPageUi = {
  teacherSet?: string;
  studentSet?: string;
  videoWatch?: string;
  quote?: string;
  playHero?: string;
  close?: string;
  closeVideo?: string;
  digitalTitle?: string;
  digitalDescription?: string;
  digitalCta?: string;
  quoteMessageTemplate?: string;
  proMessage?: string;
  faqTitle?: string;
};

const HERO_VIDEO =
  '/media/woody/reference/uplopykh_194136173ef7.mp4';
const DIGITAL_BANNER_IMAGE =
  '/media/woody/reference/y0tliapf_freepik_ultra-high-detail-cinemat_2769441228.png';

const LEVEL_UNDERLINE = ['bg-level-basic', 'bg-level-junior', 'bg-level-senior', 'bg-level-pro'] as const;

const LEVEL_MEDIA = [
  {
    name: 'Basic Level',
    tag: 'BASIC',
    image: '/media/woody/reference/3jgyyil9_1.png',
    student: '/media/woody/reference/3lhuchbm_Basic%20o%CC%88g%CC%86renci.mp4',
    teacher: '/media/woody/reference/a8v04k8o_Basic%20teachet.mp4',
  },
  {
    name: 'Junior Level',
    tag: 'JUNIOR',
    image: '/media/woody/reference/h5x59v59_3.png',
    student: '/media/woody/reference/che2qlij_jun%C4%B1or%20o%CC%88g%CC%86renci.mp4',
    teacher: '/media/woody/reference/icoq32rz_jun%C4%B1or%20ogretmen.mp4',
  },
  {
    name: 'Senior Level',
    tag: 'SENIOR',
    image: '/media/woody/reference/m4z26p5k_2.png',
    student: '/media/woody/reference/wmelrnc8_senior%20o%CC%88g%CC%86renci..mp4',
    teacher: '/media/woody/reference/2om7n0iq_senior%20teacher.mp4',
  },
  {
    name: 'PRO Level',
    tag: 'PRO',
    image:
      '/media/woody/reference/6qg348xf_Preschool%20Basic%20(297%20x%20210%20mm)%20(Instagram%20Go%CC%88nderisi%20(45)).png',
  },
] as const;

const EXPLORE_ICONS = [Target, LibraryBig, ShoppingBag] as const;
const EXPLORE_IMAGES = [
  '/media/woody/reference/onplu2u5_Seviye%20Bulucu%20sembolu%CC%88.png',
  '/media/woody/reference/5dxwajw5_Ads%C4%B1z%20tasar%C4%B1m%20(44).png',
  '/media/woody/reference/myf0t3nv_Gemini_Generated_Image_ip9cg9ip9cg9ip9c.png',
] as const;

function localizedHref(locale: string, href?: string) {
  if (!href) return '#';
  if (/^https?:\/\//i.test(href)) return href;
  return href.startsWith('/') ? `/${locale}${href}` : `/${locale}/${href}`;
}

function findSection(content: WoodyPageContent, index: number): WoodySection {
  return content.sections?.[index] ?? {};
}

function splitNotice(description: string) {
  const marker = 'Woody Preschool';
  const at = description.indexOf(marker);
  if (at <= 0) return { intro: description, notice: '' };
  return {
    intro: description.slice(0, at).trim(),
    notice: description.slice(at).trim(),
  };
}

export default function PreschoolPageClient({
  content,
  locale,
}: {
  content: WoodyPageContent;
  locale: string;
}) {
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [heroOpen, setHeroOpen] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState<(typeof LEVEL_MEDIA)[number] | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const video = heroVideoRef.current;
      if (!video) return;
      video.currentTime = 2;
      video.play().catch(() => {});
    }, 2000);
    return () => window.clearTimeout(timer);
  }, []);

  const setSection = findSection(content, 0);
  const levelsSection = findSection(content, 1);
  const exploreSection = findSection(content, 2);
  const quoteForm = (content.raw as { quoteForm?: QuoteFormCopy } | undefined)?.quoteForm;
  const pageUi = ((content.raw as { pageUi?: PreschoolPageUi } | undefined)?.pageUi ?? {}) as PreschoolPageUi;
  const { intro, notice } = splitNotice(setSection.description || '');
  const levels = useMemo(
    () =>
      LEVEL_MEDIA.map((media) => ({
        ...media,
        copy: levelsSection.items?.find((item) => item.title === media.name),
      })),
    [levelsSection.items],
  );

  const teacherSet = pageUi.teacherSet || '';
  const studentSet = pageUi.studentSet || '';
  const videoWatch = pageUi.videoWatch || '';
  const quote = pageUi.quote || '';

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <section className="relative mt-[72px] overflow-hidden">
        <video ref={heroVideoRef} muted playsInline loop className="absolute inset-0 size-full object-cover">
          <source src={HERO_VIDEO} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10 flex min-h-[620px] flex-col items-center justify-center px-4 pb-24 pt-10 text-center text-white sm:min-h-[600px] sm:px-6 md:min-h-[620px] md:py-24">
          <h1 className="font-display text-hero-title font-black uppercase leading-[0.92] tracking-[0.06em] text-white drop-shadow-2xl md:text-7xl md:tracking-[0.08em] lg:text-8xl">
            {content.hero?.title || content.title}
          </h1>
          <button
            type="button"
            onClick={() => setHeroOpen(true)}
            className={`mt-6 flex size-[70px] shrink-0 items-center justify-center rounded-full border-2 border-white/70 bg-transparent transition hover:scale-110 hover:border-white ${FOCUS_RING}`}
            aria-label={pageUi.playHero}
          >
            <Play className="ml-1 size-7 text-white" fill="currentColor" aria-hidden />
          </button>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/90 drop-shadow-lg md:text-lg">
            {content.hero?.description || content.description}
          </p>
          {locale === 'tr' ? <Link href="#quote-form" className={`mt-4 rounded-lg bg-orange-600 px-5 py-3 text-sm font-bold text-white ${FOCUS_RING}`}>Kurumunuz için teklif alın</Link> : null}
        </div>
        <div className="absolute inset-x-0 bottom-0">
          <svg viewBox="0 0 1440 120" className="block h-16 w-full text-white md:h-24" preserveAspectRatio="none" aria-hidden>
            <path
              fill="currentColor"
              d="M0 40c120 38 240 56 360 54 143-2 230-50 360-50 137 0 244 54 378 56 106 1 214-28 342-72v92H0Z"
            />
          </svg>
        </div>
      </section>

      <section className="bg-gradient-to-r from-yellow-400 via-yellow-500 to-orange-400 py-4 shadow-md">
        <div className="mx-auto max-w-[1400px] px-6">
          <h2 className="text-center font-display text-lg font-bold leading-tight tracking-[0.08em] text-white drop-shadow sm:text-xl sm:tracking-[0.12em] md:text-3xl md:tracking-[0.15em]">
            {content.eyebrow}
          </h2>
        </div>
      </section>

      <section className="bg-white py-6">
        <div className="mx-auto max-w-[1000px] px-6 text-center">
          <p className="text-base font-medium text-gray-700 md:text-base">{intro || setSection.title}</p>
        </div>
      </section>

      {locale === 'tr' ? (
        <section className="bg-white py-10 md:py-14" aria-labelledby="preschool-materials">
          <div className="mx-auto max-w-[1000px] px-6">
            <h2 id="preschool-materials" className="mb-5 text-2xl font-semibold text-gray-900 md:text-3xl">
              Okul Serisi setleri ve seviyeleri
            </h2>
            <table className="w-full table-fixed border-collapse text-left text-sm leading-6 md:text-base">
              <caption className="sr-only">Öğretmen ve öğrenci materyali, seviyeler ve kurum koşulu</caption>
              <thead className="bg-gray-50 text-gray-900">
                <tr>
                  <th scope="col" className="w-[34%] px-3 py-3 md:px-4">Başlık</th>
                  <th scope="col" className="px-3 py-3 md:px-4">Kurumda nasıl kullanılır?</th>
                </tr>
              </thead>
              <tbody className="text-gray-700">
                <tr className="border-b border-gray-200">
                  <th scope="row" className="px-3 py-3 align-top font-semibold md:px-4">Öğretmen seti</th>
                  <td className="px-3 py-3 md:px-4">Haftalık plan, oyun ve görsellerle sınıfta aynı temayı işler.</td>
                </tr>
                <tr className="border-b border-gray-200">
                  <th scope="row" className="px-3 py-3 align-top font-semibold md:px-4">Öğrenci seti</th>
                  <td className="px-3 py-3 md:px-4">Çocuklar temayı kitap ve sınıf etkinlikleriyle tekrar eder. Hikâye ve şarkı çalışmaları tekrarı destekler.</td>
                </tr>
                <tr className="border-b border-gray-200">
                  <th scope="row" className="px-3 py-3 align-top font-semibold md:px-4">Dört seviye</th>
                  <td className="px-3 py-3 md:px-4">Basic, Junior, Senior ve PRO. Başlangıç seviyesi seçilirken yaş ve İngilizce deneyimi birlikte değerlendirilir.</td>
                </tr>
                <tr className="border-b border-gray-200">
                  <th scope="row" className="px-3 py-3 align-top font-semibold md:px-4">Kurum koşulu</th>
                  <td className="px-3 py-3 md:px-4">Okul Serisi için kurum mevcudu en az 30 öğrenci. Öğretmen seti, anlaşma sağlanan kurumlara öğrenci setleriyle birlikte sunulur.</td>
                </tr>
              </tbody>
            </table>
            <h3 className="mt-6 text-lg font-semibold text-gray-900">Anasınıfında renklerle bir ders örneği</h3>
            <p className="mt-2 max-w-[780px] text-sm leading-7 text-gray-700 md:text-base">
              Beş yaş grubunda haftanın teması renklerse öğretmen önce kırmızı ve mavi kartları gösterir.
              “Show me red” dediğinde çocuklar kırmızı kartı seçer. Sonra kartlar kaldırılır ve çocuklar
              sınıfta kırmızı bir eşya bulur. Bir sonraki derste öğretmen aynı yönergeyi kart göstermeden
              verir ve hangi çocukların görsel desteğe ihtiyaç duyduğunu gözlemler.
            </p>
            <p className="mt-3 max-w-[780px] text-sm leading-7 text-gray-700 md:text-base">
              <Link href="/tr/blog/5-yas-ingilizce-ders-programi" className={`font-semibold text-gray-900 underline underline-offset-2 ${FOCUS_RING}`}>
                Haftalık örnek ders planını inceleyin
              </Link>
              .{' '}
              <Link href="#quote-form" className={`font-semibold text-gray-900 underline underline-offset-2 ${FOCUS_RING}`}>
                Kurumunuz için teklif formunu açın
              </Link>
              .
            </p>
          </div>
        </section>
      ) : null}

      <section className="bg-gray-50 py-10 md:py-14">
        <div className="mx-auto max-w-[1100px] px-6 md:px-12">
          <div className="flex flex-col items-center justify-center gap-10 md:flex-row md:items-start md:gap-12">
            {[
              { label: teacherSet, id: '4dATV4o4q2s' },
              { label: studentSet, id: 'H1DextqOeX0' },
            ].map(({ label, id }) => (
              <div key={label} className="w-full max-w-[320px]">
                <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-black shadow-2xl">
                  <iframe
                    src={`https://www.youtube.com/embed/${id}`}
                    title={label}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="absolute inset-0 size-full"
                  />
                </div>
                <p className="mt-4 text-center text-base font-bold tracking-wide text-gray-800 md:text-lg">
                  {label}
                </p>
              </div>
            ))}
          </div>

          {notice ? (
            <div className="mt-8 rounded-xl border border-gray-200 bg-white px-5 py-4">
              <p className="text-sm leading-[1.7] text-gray-700 md:text-sm">
                <span className="mr-1.5 text-base font-bold text-red-500">!</span>
                {notice}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="bg-white py-16 md:py-20">
        <Link href={`/${locale}/digital-content`} className={`group block w-full no-underline ${FOCUS_RING}`}>
          <div className="relative h-[400px] w-full overflow-hidden md:h-[500px] lg:h-[600px]">
            <Image src={DIGITAL_BANNER_IMAGE} alt="" aria-hidden fill sizes="100vw" className="object-cover" />
            <div className="absolute left-8 top-8 max-w-[380px] md:left-12 md:top-12 md:max-w-[420px] lg:left-16 lg:top-16">
              <div className="rounded-xl bg-white/90 px-6 py-5 backdrop-blur-sm md:px-7 md:py-6">
                <h2 className="text-lg font-semibold leading-tight text-gray-900 md:text-2xl">
                  {pageUi.digitalTitle}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-gray-700 md:text-sm">
                  {pageUi.digitalDescription}
                </p>
                <span className="mt-4 inline-flex rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white md:text-sm">
                  {pageUi.digitalCta}
                </span>
              </div>
            </div>
          </div>
        </Link>
      </section>

      <section className="bg-white py-16 md:py-20">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12">
          <h2 className="mb-12 text-center text-2xl font-light tracking-wide text-gray-900 md:text-4xl">
            {levelsSection.title}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-4">
            {levels.map((level, index) => (
              <article key={level.name} className="group">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-gray-100 shadow-lg transition duration-500 group-hover:scale-[1.03] group-hover:shadow-2xl">
                  <Image src={level.image} alt={level.copy?.title || level.name} fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => setSelectedLevel(level)}
                      className={`flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-gray-900 shadow-lg transition hover:bg-gray-100 md:text-sm ${FOCUS_RING}`}
                    >
                      <Play className="size-4" fill="currentColor" aria-hidden />
                      {videoWatch}
                    </button>
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <h3 className="relative inline-block text-base font-semibold text-gray-800 md:text-base">
                    {level.copy?.title || level.name}
                    <span
                      className={`absolute bottom-0 left-0 h-[3px] w-0 transition-all duration-500 group-hover:w-full ${LEVEL_UNDERLINE[index % LEVEL_UNDERLINE.length]}`}
                    />
                  </h3>
                  <p className="mb-3 mt-1 text-sm text-gray-500">{level.copy?.description}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <WhatsAppLink
                      phone="905331570373"
                      text={
                        (pageUi.quoteMessageTemplate || '').replace('{{level}}', level.name)
                      }
                      className={`inline-flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-green-600 md:text-sm ${FOCUS_RING}`}
                    >
                      {quote}
                    </WhatsAppLink>
                    {quoteForm?.linkLabel ? (
                      <a
                        href="#quote-form"
                        className={`inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-800 shadow-sm transition hover:bg-gray-50 md:text-sm ${FOCUS_RING}`}
                      >
                        {quoteForm.linkLabel}
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <QuoteRequestForm copy={quoteForm} source="preschool" />

      {content.faq?.length ? (
        <section className="bg-gray-50 py-16 md:py-20" aria-labelledby="preschool-faq-title">
          <div className="mx-auto max-w-[900px] px-6 md:px-12">
            <h2 id="preschool-faq-title" className="text-center text-2xl font-semibold text-gray-900 md:text-4xl">
              {pageUi.faqTitle || 'Frequently Asked Questions'}
            </h2>
            <div className="mt-10 space-y-4">
              {content.faq.map((item) => (
                <details key={item.question} className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <summary className={`cursor-pointer list-none pr-8 text-base font-semibold text-gray-900 ${FOCUS_RING}`}>
                    {item.question}
                  </summary>
                  <p className="mt-3 text-base leading-7 text-gray-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-white py-20 md:py-24">
        <div className="mx-auto max-w-[1100px] px-6 md:px-12">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
            {(exploreSection.items ?? []).map((item: WoodyCard, index) => {
              const Icon = EXPLORE_ICONS[index % EXPLORE_ICONS.length] || BookOpen;
              return (
                <Link
                  key={item.title}
                  href={localizedHref(locale, item.href)}
                  className={`group text-center no-underline ${FOCUS_RING}`}
                >
                  <div className="mx-auto mb-5 size-20 overflow-hidden rounded-2xl">
                    <Image
                      src={EXPLORE_IMAGES[index % EXPLORE_IMAGES.length]}
                      alt={item.title}
                      width={96}
                      height={96}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <Icon className="sr-only" aria-hidden />
                  <h3 className="mb-3 text-lg font-semibold tracking-tight text-gray-900">{item.title}</h3>
                  <p className="px-3 text-sm leading-relaxed text-gray-500">{item.description}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {selectedLevel ? (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4">
          <div className="relative w-full max-w-[500px] rounded-2xl bg-white p-6">
            <button
              type="button"
              onClick={() => setSelectedLevel(null)}
              className={`absolute right-4 top-4 text-gray-400 transition hover:text-gray-600 ${FOCUS_RING}`}
              aria-label={pageUi.close}
            >
              <X className="size-6" aria-hidden />
            </button>
            <h3 className="mb-2 text-center text-lg font-bold text-gray-900 md:text-xl">
              {selectedLevel.name}
            </h3>
            {selectedLevel.name === 'PRO Level' ? (
              <p className="py-6 text-center text-base leading-relaxed text-gray-600 md:text-base">
                {pageUi.proMessage}
              </p>
            ) : (
              <div className="mt-6 space-y-3">
                {[
                  { label: teacherSet, url: selectedLevel.teacher, tone: 'blue' },
                  { label: studentSet, url: selectedLevel.student, tone: 'green' },
                ].map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => option.url && (setVideoUrl(option.url), setSelectedLevel(null))}
                    className={`flex w-full items-center justify-between rounded-xl border-2 p-4 text-left transition ${
                      option.tone === 'blue'
                        ? 'border-blue-200 bg-blue-50 hover:bg-blue-100'
                        : 'border-green-200 bg-green-50 hover:bg-green-100'
                    } ${FOCUS_RING}`}
                  >
                    <span className="font-semibold text-gray-900">{option.label}</span>
                    <ChevronRight className="size-5 text-gray-700" aria-hidden />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {(heroOpen || videoUrl) ? (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/90 p-4">
          <button
            type="button"
            onClick={() => {
              setHeroOpen(false);
              setVideoUrl(null);
            }}
            className={`absolute right-6 top-6 z-[10001] text-white/80 transition hover:text-white ${FOCUS_RING}`}
            aria-label={pageUi.closeVideo}
          >
            <X className="size-9" aria-hidden />
          </button>
          <div className={videoUrl ? 'flex h-full w-full items-center justify-center' : 'aspect-video w-full max-w-[1000px]'}>
            <video
              src={videoUrl || HERO_VIDEO}
              controls
              autoPlay
              className={videoUrl ? 'max-h-full max-w-full' : 'size-full rounded-lg'}
              style={videoUrl ? { aspectRatio: '9 / 16', width: 'auto', height: '100%' } : undefined}
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}
