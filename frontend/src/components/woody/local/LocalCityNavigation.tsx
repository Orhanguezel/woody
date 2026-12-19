import Link from 'next/link';

import copy from '@/config/pages/tr/local-index.json';

const cities = [
  { slug: 'istanbul-anaokulu-ingilizce-egitimi', label: copy.cities['local-istanbul'] },
  { slug: 'ankara-anaokulu-ingilizce-egitimi', label: copy.cities['local-ankara'] },
  { slug: 'izmir-anaokulu-ingilizce-egitimi', label: copy.cities['local-izmir'] },
  { slug: 'bursa-anaokulu-ingilizce-egitimi', label: copy.cities['local-bursa'] },
];

export default function LocalCityNavigation({ currentSlug }: { currentSlug: string }) {
  return (
    <nav aria-label={copy.sectionTitle} className="mx-auto max-w-5xl px-6 pb-16 text-gray-900">
      <h2 className="text-2xl font-bold">{copy.sectionTitle}</h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {cities.filter((city) => city.slug !== currentSlug).map((city) => (
          <li key={city.slug}>
            <Link href={`/tr/lokal/${city.slug}`} className="block rounded-xl border border-gray-200 bg-white p-4 font-semibold text-blue-800 underline underline-offset-2 hover:border-blue-500">
              {city.label}
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/tr/lokal" className="mt-5 inline-block font-semibold text-blue-800 underline underline-offset-2">
        {copy.title}
      </Link>
    </nav>
  );
}
