import Link from 'next/link';
import copy from '@/config/pages/tr/guide-links.json';

/** Server-rendered editorial links; no untranslated block in other locales. */
export default function RelatedGuides({ locale, keys, excludeHref }: {
  locale: string;
  keys: readonly string[];
  excludeHref?: string;
}) {
  if (locale !== 'tr') return null;
  const links = copy.links.filter((link) => keys.includes(link.key) && link.href !== excludeHref);
  if (!links.length) return null;
  return (
    <section aria-label={copy.heading} className="mx-auto max-w-5xl px-6 py-10 text-gray-900">
      <h2 className="text-xl font-bold">{copy.heading}</h2>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.key} className="rounded-xl border border-gray-200 bg-white p-5">
            <Link href={link.href} prefetch={false} className="font-semibold text-blue-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
              {link.title}
            </Link>
            <p className="mt-3 text-sm leading-6 text-gray-700">{link.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
