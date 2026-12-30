'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { StoreProduct } from '../store/types';
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, ShoppingCart } from 'lucide-react';

import { FOCUS_RING } from '@/lib/a11y';
import { reportFunnelEvent } from '@/lib/analytics-events';
import { WhatsAppLink } from '@/components/common/WhatsAppLink';
import { tUi } from '@/i18n/staticUi';

import type { BlockKey, LevelKey } from './selection';
import { canVisitBlock, homeProduct, nextResult, questions } from './selection';

const blocks: BlockKey[] = ['A', 'B', 'C'];
const blockLabels: Record<BlockKey, { name: string; color: string; icon: string }> = {
  A: { name: 'Temel Seviye', color: '#2196F3', icon: 'Basic' },
  B: { name: 'Junior Seviye', color: '#F5C518', icon: 'Junior' },
  C: { name: 'Senior Seviye', color: '#E91E90', icon: 'Senior' },
};

const levelResults: Record<LevelKey, { name: string; color: string; title: string; desc: string; image: string }> = {
  basic: {
    name: 'Basic Level',
    color: '#2196F3',
    title: 'Önerilen başlangıç düzeyi',
    desc: 'Basit yönergeler ve tanıdık nesnelerle başlayın. Bu öneriyi çocuğun dersteki deneyimiyle birlikte değerlendirin.',
    image: '/media/woody/reference/3jgyyil9_1.png',
  },
  junior: {
    name: 'Junior Level',
    color: '#F5C518',
    title: 'Önerilen başlangıç düzeyi',
    desc: 'Renk, sayı ve nesne adlarını kısa ifadelerde birleştirmeyi deneyin. Bu öneriyi çocuğun dersteki deneyimiyle birlikte değerlendirin.',
    image: '/media/woody/reference/h5x59v59_3.png',
  },
  senior: {
    name: 'Senior Level',
    color: '#E91E90',
    title: 'Önerilen başlangıç düzeyi',
    desc: 'Günlük olayları ve tercihleri cümlelerle anlatmayı deneyin. Bu öneriyi çocuğun dersteki deneyimiyle birlikte değerlendirin.',
    image: '/media/woody/reference/m4z26p5k_2.png',
  },
};

export default function LevelFinderClient({ locale = 'tr', products = [], phone, app }: { locale?: string; products?: StoreProduct[]; phone: string; app: string }) {
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const [currentBlock, setCurrentBlock] = useState<BlockKey>('A');
  const [result, setResult] = useState<LevelKey | null>(null);
  const [transition, setTransition] = useState('');
  const startedRef = useRef(false);
  // Huni: ilk cevapta level_finder_start, sonuçta level_finder_complete (yalnız seviye adı).
  const answer = (id: number, value: boolean) => {
    if (!startedRef.current) {
      startedRef.current = true;
      reportFunnelEvent('level_finder_start', { locale });
    }
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };
  const finish = (level: LevelKey) => {
    setResult(level);
    reportFunnelEvent('level_finder_complete', { locale, level });
  };

  const currentQuestions = useMemo(() => questions.filter((question) => question.block === currentBlock), [currentBlock]);
  const blockIndex = blocks.indexOf(currentBlock);
  const answered = Object.keys(answers).length;
  const progress = (answered / questions.length) * 100;
  const allBlockAnswered = currentQuestions.every((question) => answers[question.id] !== undefined);

  const handleNext = () => {
    const yesCount = currentQuestions.reduce((sum, question) => sum + (answers[question.id] === true ? 1 : 0), 0);
    const calculated = nextResult(currentBlock, yesCount);
    if (calculated) {
      finish(calculated);
      return;
    }
    const nextBlock = blocks[blockIndex + 1];
    if (!nextBlock) {
      finish('senior');
      return;
    }
    setTransition(nextBlock === 'B' ? 'Junior seviyeye geçiyoruz!' : 'Senior seviyeye geçiyoruz!');
    window.setTimeout(() => {
      setTransition('');
      setCurrentBlock(nextBlock);
    }, 1200);
  };

  if (result) {
    const item = levelResults[result];
    const product = homeProduct(products, result);
    const message = `Merhaba, ${app} Level Finder testini tamamladım ve ${item.name} önerildi. Ürün hakkında bilgi almak istiyorum.`;
    return (
      <main className="min-h-screen bg-white text-gray-900">
        <div className="pt-[72px]" />
        <section className="w-full py-16 md:py-24">
          <div className="mx-auto max-w-[900px] px-6 md:px-12">
            <div className="flex flex-col items-center gap-10 md:flex-row md:gap-16">
              <div className="w-full md:w-[40%]">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl shadow-xl">
                  <Image src={item.image} alt={item.name} fill sizes="(max-width: 768px) 100vw, 40vw" className="object-contain" />
                </div>
              </div>
              <div className="w-full text-center md:w-[60%] md:text-left">
                <span className="mb-5 inline-block rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ backgroundColor: item.color }}>
                  {item.title}
                </span>
                <h1 className="mb-4 font-display text-4xl font-bold text-gray-900 md:text-5xl">{item.name}</h1>
                <p className="mb-8 text-base leading-[1.7] text-gray-500">{item.desc}</p>
                <div className="mb-6 rounded-xl border-2 border-yellow-400 bg-gradient-to-r from-yellow-50 to-orange-50 p-6 shadow-md">
                  <h2 className="mb-3 flex items-center justify-center gap-2 text-base font-bold text-gray-800 md:justify-start">
                    <ShoppingCart className="size-6 text-yellow-600" aria-hidden />
                    Online Satış
                  </h2>
                  <p className="mb-4 text-sm text-gray-600">Önerilen seviyeyi ev ve özel ders için inceleyebilir veya kurumunuz için teklif isteyebilirsiniz.</p>
                  <div className="mb-4 flex flex-wrap justify-center gap-3 md:justify-start">
                    {product && <Link className="self-center font-bold underline" href={`/${locale}/store/${encodeURIComponent(product.slug)}`}>Seti incele</Link>}
                    <Link className={`rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white ${FOCUS_RING}`} href={product ? `/${locale}/store/checkout?product=${encodeURIComponent(product.slug)}` : `/${locale}/home-tutor#home-levels`}>
                      {product ? 'Ev setini satın al' : 'Ev setleri hakkında bilgi al'}
                    </Link>
                    <Link className={`rounded-xl border border-blue-700 px-5 py-3 font-semibold text-blue-800 ${FOCUS_RING}`} href={`/${locale}/preschool#quote-form`}>Kurum için teklif al</Link>
                  </div>
                  {phone && <WhatsAppLink
                    phone={phone}
                    text={message}
                    className={`inline-flex items-center gap-3 rounded-xl bg-green-500 px-6 py-3 text-base font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-green-600 ${FOCUS_RING}`}
                  >
                    WhatsApp ile bilgi al
                  </WhatsAppLink>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    startedRef.current = false;
                    setAnswers({});
                    setCurrentBlock('A');
                  }}
                  className={`text-sm text-gray-500 underline hover:text-gray-700 ${FOCUS_RING}`}
                >
                  Testi tekrarla
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-gray-900">
      <div className="pt-[72px]" />

      {transition ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="mx-4 max-w-md rounded-3xl bg-white px-12 py-10 text-center shadow-2xl">
            <h2 className="mb-3 font-display text-2xl font-bold text-gray-900 md:text-3xl">{transition}</h2>
            <p className="text-base text-gray-500">Yükleniyor...</p>
          </div>
        </div>
      ) : null}

      <div className="sticky top-[72px] z-40 h-[4px] w-full bg-gray-100">
        <div className="h-full bg-yellow-400 transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
      </div>

      <section className="w-full py-10 md:py-16">
        <div className="mx-auto max-w-[800px] px-6 md:px-12">
          <div className="mb-10 text-center">
            <h1 className="mb-3 font-display text-3xl font-bold text-gray-900 md:text-4xl">{app} {tUi(locale, 'Level finder')}</h1>
            <p className="text-base text-gray-500">Öğrencinin seviyesini belirlemek için aşağıdaki soruları yanıtlayın.</p>
          </div>

          <div className="mb-10 flex items-center justify-center gap-3">
            {blocks.map((block, index) => (
              <div key={block} className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!canVisitBlock(block, answers)}
                  onClick={() => setCurrentBlock(block)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                    currentBlock === block ? 'text-white shadow-md' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  } ${FOCUS_RING}`}
                  style={currentBlock === block ? { backgroundColor: blockLabels[block].color } : undefined}
                >
                  <span className="hidden sm:inline">{blockLabels[block].name}</span>
                  <span className="sm:hidden">Blok {block}</span>
                </button>
                {index < blocks.length - 1 ? <div className="h-[2px] w-6 bg-gray-200" /> : null}
              </div>
            ))}
          </div>

          <div>
            {currentQuestions.map((question) => (
              <div key={question.id} className="border-b border-gray-100 py-7 last:border-b-0">
                <div className="flex items-start gap-4">
                  <span className="mt-0.5 w-6 shrink-0 text-sm font-bold text-gray-300">{question.id}.</span>
                  <div className="flex-1">
                    <p className="mb-2 text-base font-medium leading-relaxed text-gray-800 md:text-base">{question.text}</p>
                    <p className="mb-5 text-sm italic text-gray-400">({question.examples})</p>
                    <div className="flex items-center gap-6">
                      {[
                        { label: 'Evet', value: true, color: 'green' },
                        { label: 'Hayır', value: false, color: 'red' },
                      ].map((option) => {
                        const active = answers[question.id] === option.value;
                        return (
                          <button
                            key={option.label}
                            type="button"
                            onClick={() => answer(question.id, option.value)}
                            className={`flex items-center gap-2.5 rounded-xl border-2 px-5 py-2.5 text-sm font-semibold transition ${
                              active
                                ? option.color === 'green'
                                  ? 'border-green-500 bg-green-50 text-green-700'
                                  : 'border-red-400 bg-red-50 text-red-600'
                                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                            } ${FOCUS_RING}`}
                          >
                            {active ? <CheckCircle2 className="size-[18px]" aria-hidden /> : <Circle className="size-[18px] text-gray-300" aria-hidden />}
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-center justify-between border-t border-gray-100 pt-6">
            <button
              type="button"
              onClick={() => setCurrentBlock(blocks[Math.max(0, blockIndex - 1)])}
              disabled={blockIndex === 0}
              className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition ${
                blockIndex === 0 ? 'cursor-not-allowed bg-gray-100 text-gray-300' : `bg-gray-100 text-gray-700 hover:bg-gray-200 ${FOCUS_RING}`
              }`}
            >
              <ChevronLeft className="size-[18px]" aria-hidden />
              Önceki Blok
            </button>
            <span className="text-sm text-gray-400">{answered}/18 yanıtlandı</span>
            <button
              type="button"
              onClick={handleNext}
              disabled={!allBlockAnswered}
              className={`flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold transition ${
                allBlockAnswered ? `text-white shadow-md hover:scale-105 ${FOCUS_RING}` : 'cursor-not-allowed bg-gray-100 text-gray-300'
              }`}
              style={allBlockAnswered ? { backgroundColor: blockLabels[currentBlock].color } : undefined}
            >
              {currentBlock === 'C' ? 'Sonucu Gör' : 'Değerlendir'}
              <ChevronRight className="size-[18px]" aria-hidden />
            </button>
          </div>

          {locale === 'tr' ? (
            <section aria-labelledby="level-finder-method" className="mt-16 border-t border-gray-200 pt-10 text-gray-700">
              <h2 id="level-finder-method" className="mb-4 font-display text-2xl font-bold text-gray-900">
                Seviye bulucu nasıl öneri veriyor?
              </h2>
              <p className="mb-4 leading-relaxed">
                Sorular; sınıf yönergelerini anlama, kelimeyi tanıma ve kısa cümle kurma gibi becerileri
                Temel, Junior ve Senior bloklarında ele alır. Her blokta altı soruya evet veya hayır yanıtı
                verirsiniz. Temel ve Junior bloklarında dört veya daha fazla evet yanıtı varsa sonraki
                bloğa geçilir; daha azında ilgili set önerilir. Senior son değerlendirme bloğudur.
              </p>
              <p className="mb-5 leading-relaxed">
                Sonuç bir sınav veya resmi dil seviyesi belgesi değildir. Çocuğun gerçek kullanımını
                gözlemleyen öğretmen ve veli, öneriyi birlikte değerlendirmelidir. Evde çalışma için{' '}
                <Link href="/tr/home-tutor" className="font-semibold text-blue-800 underline underline-offset-2">
                  ev ve özel ders setlerini
                </Link>
                , sınıf uygulaması için{' '}
                <Link href="/tr/preschool" className="font-semibold text-blue-800 underline underline-offset-2">
                  anaokulu sistemini
                </Link>{' '}
                inceleyebilirsiniz.
              </p>
            </section>
          ) : null}
        </div>
      </section>
    </main>
  );
}
