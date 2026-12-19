export const WOODY_SEO_LOCALES = [
  'tr',
  'en',
  'de',
  'ar',
  'fr',
  'ru',
  'es',
  'it',
  'nl',
  'pt-br',
] as const;

export type WoodySeoLocale = (typeof WOODY_SEO_LOCALES)[number];

export type WoodySeoPageGroup =
  | 'core'
  | 'education'
  | 'catalog'
  | 'content'
  | 'corporate'
  | 'legal'
  | 'local'
  | 'dynamic';

export type WoodyOgTemplate =
  | 'brand'
  | 'education'
  | 'academy'
  | 'catalog'
  | 'digital'
  | 'editorial'
  | 'corporate'
  | 'legal'
  | 'local';

export type WoodySeoPageDefinition = {
  key: string;
  path: string;
  group: WoodySeoPageGroup;
  ogTemplate: WoodyOgTemplate;
  indexable: boolean;
  multilingual: boolean;
  dynamic?: boolean;
  trOnly?: boolean;
};

export type WoodyOgMode = 'generated' | 'custom' | 'content';

export type WoodyPageOgConfig = {
  mode: WoodyOgMode;
  title: string;
  description: string;
  eyebrow: string;
  template: WoodyOgTemplate;
  background_image: string;
  foreground_image: string;
  /** Materialized 1200x630 image stored in the central storage library. */
  generated_image: string;
  custom_image: string;
  alt: string;
};

export type WoodyPageSeoConfig = {
  title: string;
  description: string;
  keywords: string;
  canonical_path: string;
  no_index: boolean;
  og: WoodyPageOgConfig;
};

export const WOODY_SEO_PAGE_CATALOG: readonly WoodySeoPageDefinition[] = [
  { key: 'home', path: '/', group: 'core', ogTemplate: 'brand', indexable: true, multilingual: true },
  {
    key: 'preschool',
    path: '/preschool',
    group: 'education',
    ogTemplate: 'education',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'workshop',
    path: '/workshop',
    group: 'education',
    ogTemplate: 'education',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'home-tutor',
    path: '/home-tutor',
    group: 'education',
    ogTemplate: 'education',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'woody-academy',
    path: '/woody-academy',
    group: 'education',
    ogTemplate: 'academy',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'level-finder',
    path: '/level-finder',
    group: 'education',
    ogTemplate: 'education',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'library',
    path: '/library',
    group: 'content',
    ogTemplate: 'digital',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'store',
    path: '/store',
    group: 'catalog',
    ogTemplate: 'catalog',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'digital-content',
    path: '/digital-content',
    group: 'content',
    ogTemplate: 'digital',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'blog',
    path: '/blog',
    group: 'content',
    ogTemplate: 'editorial',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'about',
    path: '/about',
    group: 'corporate',
    ogTemplate: 'corporate',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'contact',
    path: '/contact',
    group: 'corporate',
    ogTemplate: 'corporate',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'faqs',
    path: '/faqs',
    group: 'corporate',
    ogTemplate: 'corporate',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'kvkk',
    path: '/kvkk',
    group: 'legal',
    ogTemplate: 'legal',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'privacy-policy',
    path: '/gizlilik',
    group: 'legal',
    ogTemplate: 'legal',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'cookie-policy',
    path: '/cerez-politikasi',
    group: 'legal',
    ogTemplate: 'legal',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'terms',
    path: '/kullanim-sartlari',
    group: 'legal',
    ogTemplate: 'legal',
    indexable: true,
    multilingual: true,
  },
  {
    key: 'local-istanbul',
    path: '/lokal/istanbul-anaokulu-ingilizce-egitimi',
    group: 'local',
    ogTemplate: 'local',
    indexable: true,
    multilingual: false,
    trOnly: true,
  },
  {
    key: 'local-ankara',
    path: '/lokal/ankara-anaokulu-ingilizce-egitimi',
    group: 'local',
    ogTemplate: 'local',
    indexable: true,
    multilingual: false,
    trOnly: true,
  },
  {
    key: 'local-izmir',
    path: '/lokal/izmir-anaokulu-ingilizce-egitimi',
    group: 'local',
    ogTemplate: 'local',
    indexable: true,
    multilingual: false,
    trOnly: true,
  },
  {
    key: 'local-bursa',
    path: '/lokal/bursa-anaokulu-ingilizce-egitimi',
    group: 'local',
    ogTemplate: 'local',
    indexable: true,
    multilingual: false,
    trOnly: true,
  },
  {
    key: 'blog-post',
    path: '/blog/[slug]',
    group: 'dynamic',
    ogTemplate: 'editorial',
    indexable: true,
    multilingual: true,
    dynamic: true,
  },
  {
    key: 'store-product',
    path: '/store/[slug]',
    group: 'dynamic',
    ogTemplate: 'catalog',
    indexable: true,
    multilingual: true,
    dynamic: true,
  },
  {
    key: 'digital-product',
    path: '/digital-content/[level]/[product]',
    group: 'dynamic',
    ogTemplate: 'digital',
    indexable: true,
    multilingual: true,
    dynamic: true,
  },
];

export const WOODY_STATIC_SEO_PAGES = WOODY_SEO_PAGE_CATALOG.filter((page) => !page.dynamic);
export const WOODY_DYNAMIC_SEO_PAGES = WOODY_SEO_PAGE_CATALOG.filter((page) => page.dynamic);

export function getWoodySeoPageDefinition(key: string): WoodySeoPageDefinition | undefined {
  return WOODY_SEO_PAGE_CATALOG.find((page) => page.key === key);
}

export function isWoodySeoLocale(value: string): value is WoodySeoLocale {
  return WOODY_SEO_LOCALES.includes(value.toLowerCase() as WoodySeoLocale);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asOgMode(value: unknown): WoodyOgMode {
  return value === 'custom' || value === 'content' || value === 'generated'
    ? value
    : 'generated';
}

export function normalizeWoodyPageSeoConfig(
  value: unknown,
  definition: Pick<WoodySeoPageDefinition, 'ogTemplate' | 'indexable' | 'dynamic'>,
): WoodyPageSeoConfig {
  const page = asRecord(value);
  const og = asRecord(page.og);
  const legacyOgImage = asString(page.og_image);
  const customImage = asString(og.custom_image) || legacyOgImage;
  const explicitMode = asString(og.mode);

  return {
    title: asString(page.title),
    description: asString(page.description),
    keywords: asString(page.keywords),
    canonical_path: asString(page.canonical_path),
    no_index: typeof page.no_index === 'boolean' ? page.no_index : !definition.indexable,
    og: {
      mode: explicitMode
        ? asOgMode(explicitMode)
        : customImage
          ? 'custom'
          : definition.dynamic
            ? 'content'
            : 'generated',
      title: asString(og.title),
      description: asString(og.description),
      eyebrow: asString(og.eyebrow),
      template:
        (asString(og.template) as WoodyOgTemplate) || definition.ogTemplate,
      background_image: asString(og.background_image),
      foreground_image: asString(og.foreground_image),
      generated_image: asString(og.generated_image),
      custom_image: customImage,
      alt: asString(og.alt),
    },
  };
}
