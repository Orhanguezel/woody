/** One catalog for storefront + settings editor. Selection lives in design_tokens. */
export const SITE_FONTS = [
  { id: 'baloo', label: 'Baloo 2', variable: '--font-baloo' },
  { id: 'fredoka', label: 'Fredoka', variable: '--font-fredoka' },
  { id: 'quicksand', label: 'Quicksand', variable: '--font-quicksand' },
  { id: 'inter', label: 'Inter', variable: '--font-inter' },
  { id: 'source-serif', label: 'Source Serif 4', variable: '--font-source-serif' },
  { id: 'ibm-mono', label: 'IBM Plex Mono', variable: '--font-ibm-mono' },
] as const;

export type SiteFontId = (typeof SITE_FONTS)[number]['id'];
export const DEFAULT_SITE_FONT: SiteFontId = 'baloo';
export const DEFAULT_FONT_BASE_SIZE = '18px';

/** Font-only scale: changing type size must not enlarge spacing or breakpoints. */
export const SITE_TYPE_SIZES = { xs: 14, sm: 16, base: 18, lg: 20, xl: 24, '2xl': 28, '3xl': 32, '4xl': 36, '5xl': 48, '6xl': 60, '7xl': 72, '8xl': 96, '9xl': 128 } as const;

export function siteTypeSize(role: keyof typeof SITE_TYPE_SIZES, baseSize = DEFAULT_FONT_BASE_SIZE) {
  const base = /^(1[4-9]|20)px$/.test(baseSize) ? parseInt(baseSize, 10) : 18;
  return `${Math.round(SITE_TYPE_SIZES[role] * base / 18 * 1000) / 1000}px`;
}

export function resolveSiteFont(typography?: { font_family?: string; font_display?: string }) {
  const selected = SITE_FONTS.find((font) => font.id === typography?.font_family);
  if (selected) return selected;
  // Legacy records: match ONLY the first family, never a trailing fallback.
  const first = typography?.font_display?.split(',')[0].trim();
  return SITE_FONTS.find((font) => first === `var(${font.variable})` || first === font.label)
    ?? SITE_FONTS.find((font) => font.id === DEFAULT_SITE_FONT)!;
}

export function siteFontStack(typography?: { font_family?: string; font_display?: string }) {
  const font = resolveSiteFont(typography);
  // Explicit self-hosted Cyrillic / Arabic fallbacks for missing primary glyphs.
  return [...new Set([font.variable, '--font-inter', '--font-arabic'])]
    .map((variable) => `var(${variable})`).join(', ') + ', system-ui, sans-serif';
}

export function normalizeSiteTypography(typography: Record<string, string> = {}) {
  const font_family = resolveSiteFont(typography).id;
  const stack = siteFontStack({ font_family });
  const base_size = /^(1[4-9]|20)px$/.test(typography.base_size ?? '') ? typography.base_size : DEFAULT_FONT_BASE_SIZE;
  return { ...typography, font_family, font_display: stack, font_sans: stack, font_serif: stack, font_mono: stack, base_size };
}
