import { tUi } from '@/i18n/staticUi';
import Link from 'next/link';
import { Bell, BookOpen, Package, Settings } from 'lucide-react';
import { ACCOUNT_ITEMS, isAccountPathActive } from './account-navigation';

const ICONS = [Package, BookOpen, Bell, Settings];

export default function MemberAccountNav({ locale, active }: { locale: string; active: string }) {
  const t = (key: string) => tUi(locale, key);
  return (
    <nav aria-label={t("Hesabım")} className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
      {ACCOUNT_ITEMS.map(({ path, label }, index) => {
        const Icon = ICONS[index];
        const selected = isAccountPathActive(active, locale, path);
        return (
          <Link
            key={path}
            href={`/${locale}${path}`}
            aria-current={selected ? 'page' : undefined}
            className={`inline-flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
              selected
                ? 'border-[#f58220] bg-[#f58220] text-white'
                : 'border-[#eadfce] bg-white text-[#5f6871] hover:border-[#f58220] hover:text-[#d96f12]'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {t(label)}
          </Link>
        );
      })}
    </nav>
  );
}
