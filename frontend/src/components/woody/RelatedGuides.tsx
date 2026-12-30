import Link from 'next/link';
import copy from '@/config/pages/tr/guide-links.json';

/** Server-rendered editorial links; no untranslated block in other locales. */
export default function RelatedGuides({ locale, keys = [], group, excludeHref, heading }: {
  locale: string;
  keys?: readonly string[];
  group?: keyof typeof copy.groups;
  excludeHref?: string;
  heading?: string;
}) {
  if (locale !== 'tr') return null;
  // Sıra çağıranın verdiği anahtar sırasıdır (öncelikli sayfa önce gelir).
  const collection = group ? copy.groups[group] : undefined;
  const ordered = collection?.links ?? keys.flatMap((key) => copy.links.find((link) => link.key === key) ?? []);
  const links = ordered.filter((link) => link.href !== excludeHref);
  if (!links.length) return null;
  const title = heading ?? collection?.heading ?? copy.heading;
  return (
    <section aria-label={title} className="mx-auto max-w-5xl px-6 py-10 text-gray-900">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.href} className="rounded-xl border border-gray-200 bg-white p-5">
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
