// =============================================================
// FILE: src/modules/siteSettings/designTokens.validation.ts
// Gorunen tasarim degerlerinin sunucu tarafi sozlesmesi.
//
// Neden burada: frontend renkleri `site_settings/design_tokens` ve
// `site_settings/custom_css` uzerinden okur (frontend/src/lib/tokens/*).
// Bu iki anahtar artik API uzerinden dis bir yoneticiye (Ihracat Radari web
// modulu) da acildigi icin dogrulama panele birakilamaz: gecersiz bir renk
// ya da devasa bir CSS govdesi dogrudan ziyaretcinin ekranina yansir.
//
// Kural: bilinen alanlar tip/format denetiminden gecer, bilinmeyen alanlar
// KORUNUR (ileride eklenen token'lar bu dosya guncellenmeden kaybolmasin).
// =============================================================

import { z } from "zod";
import type { JsonLike } from "../_shared";

export const DESIGN_TOKEN_KEY = "design_tokens";
export const CUSTOM_CSS_KEY = "custom_css";

/** Ziyaretciye giden CSS gövdesi ust siniri. */
export const CUSTOM_CSS_MAX_BYTES = 64 * 1024;

/**
 * Kabul edilen renk bicimleri: #rgb/#rrggbb/#rrggbbaa, fonksiyonel notasyonlar
 * (rgb/rgba/hsl/hsla/color-mix/oklch/oklab/lab/lch/color/light-dark), `var(--x)`
 * ve adlandirilmis renkler.
 *
 * Ic ice parantez BIR SEVIYE kabul edilir: `var(--a, var(--b))` ve
 * `color-mix(in srgb, var(--a) 40%, white)` gercek kurulumlarda kullanilir;
 * tek seviyeli bir kalip bunlari haksiz yere reddederdi.
 *
 * Guvenlik siniri korunur: `<`, `>`, `{`, `}`, `;` ve `url(` HICBIR yerde
 * gecemez — CSS baglamindan cikmayi ve dis kaynak cekmeyi engelleyen budur,
 * parantez derinligi degil.
 */
const COLOR_FUNCTIONS = 'rgba?|hsla?|hwb|color-mix|oklch|oklab|lab|lch|color|light-dark|var';
const COLOR_PATTERN = new RegExp(
	'^(' +
		// hex
		'#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})' +
		'|' +
		// fonksiyonel notasyon; govdede bir seviye ic parantez serbest
		`(?:${COLOR_FUNCTIONS})\\((?:[^()<>{};]|\\([^()<>{};]{0,120}\\)){1,220}\\)` +
		'|' +
		'transparent|currentColor|inherit|initial|unset|none' +
		'|' +
		// adlandirilmis renk
		'[a-zA-Z]{3,24}' +
	')$',
);

/** CSS uzunluk/sure degeri: 1rem, 12px, .5s, 0, clamp(...), calc(...) */
const LENGTHISH_PATTERN =
	/^(0|[-+]?[0-9]*\.?[0-9]+(px|rem|em|%|vh|vw|vmin|vmax|ch|ex|s|ms|deg|fr)?|(?:clamp|calc|min|max)\([^)<>]{1,200}\)|var\(--[A-Za-z0-9_-]{1,60}(?:\s*,[^)<>]{0,120})?\))$/;

/** Gölge/geçiş gibi serbest ama sinirli CSS parcalari — `<`, `>`, `{`, `}`, `;` ve url() yasak. */
const SAFE_CSS_FRAGMENT = /^[^<>{};]{0,240}$/;

const colorValue = z
	.string()
	.trim()
	.min(1)
	.max(200)
	.refine((value) => COLOR_PATTERN.test(value), "gecersiz_renk_degeri");

const lengthValue = z
	.string()
	.trim()
	.min(1)
	.max(200)
	.refine((value) => LENGTHISH_PATTERN.test(value), "gecersiz_olcu_degeri");

const cssFragment = z
	.string()
	.trim()
	.max(240)
	.refine(
		(value) => SAFE_CSS_FRAGMENT.test(value) && !/url\s*\(/i.test(value) && !/expression\s*\(/i.test(value),
		"gecersiz_css_parcasi",
	);

const fontStack = z
	.string()
	.trim()
	.min(1)
	.max(240)
	.refine((value) => !/[<>{};]/.test(value) && !/url\s*\(/i.test(value), "gecersiz_yazi_tipi");

/** Marka alanlari: metin ve URL. javascript:/data: semasi kabul edilmez. */
const assetUrl = z
	.string()
	.trim()
	.max(600)
	.refine(
		(value) => value === "" || /^(https?:\/\/|\/)/.test(value),
		"gecersiz_varlik_adresi",
	);

const brandingText = z.string().trim().max(300);

/** `*_url`, `url`, `image`, `icon`, `favicon` ile biten/baslayan anahtarlar adres olarak dogrulanir. */
const URLISH_BRANDING_KEY = /(^|_)(url|src|href|image|img|icon|favicon|logo)s?$/i;

export function isUrlishBrandingKey(key: string): boolean {
	return URLISH_BRANDING_KEY.test(key);
}

const colorsSchema = z.record(z.string(), colorValue);
const typographySchema = z.record(z.string(), z.union([fontStack, lengthValue]));
const lengthRecord = z.record(z.string(), lengthValue);
const fragmentRecord = z.record(z.string(), cssFragment);
/**
 * Marka alanlari karisik: bir kismi metin (app_name, tagline), bir kismi adres
 * (logo_url, favicon_url). Birlesik bir union kullanilirsa `javascript:alert(1)`
 * adres denetiminden duser ama "metin" olarak kabul edilir ve ekrana basilir.
 * Bu yuzden karar ANAHTAR ADINA gore verilir.
 */
const brandingSchema = z
	.record(z.string(), z.union([brandingText, z.number(), z.boolean(), z.null()]))
	.superRefine((record, ctx) => {
		for (const [key, value] of Object.entries(record)) {
			if (!isUrlishBrandingKey(key)) continue;
			const parsed = assetUrl.safeParse(typeof value === "string" ? value : "");
			if (typeof value !== "string" || !parsed.success) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					path: [key],
					message: "gecersiz_varlik_adresi",
				});
			}
		}
	});

export const designTokensSchema = z
	.object({
		version: z.union([z.string().trim().max(20), z.number()]).optional(),
		colors: colorsSchema.optional(),
		typography: typographySchema.optional(),
		radius: lengthRecord.optional(),
		shadows: fragmentRecord.optional(),
		layout: lengthRecord.optional(),
		motion: z.record(z.string(), z.union([lengthValue, cssFragment])).optional(),
		branding: brandingSchema.optional(),
	})
	.passthrough();

export type DesignTokensInput = z.infer<typeof designTokensSchema>;

function parseMaybeJson(value: unknown): unknown {
	if (typeof value !== "string") return value;
	const trimmed = value.trim();
	if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return value;
	try {
		return JSON.parse(trimmed);
	} catch {
		return value;
	}
}

export class SettingValueError extends Error {
	/** handleRouteError bu alani okuyup 400 dondurur. */
	httpStatus = 400;
	statusCode = 400;
	constructor(
		public code: string,
		public details?: unknown,
	) {
		super(code);
		this.name = "SettingValueError";
	}
}

/**
 * `design_tokens` degerini dogrular. Girdi JSON string olarak gelse de
 * nesne olarak gelse de ayni sozlesme uygulanir; cikti daima nesnedir.
 */
export function validateDesignTokens(value: JsonLike): JsonLike {
	const candidate = parseMaybeJson(value);
	if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
		throw new SettingValueError("design_tokens_nesne_olmali");
	}
	const parsed = designTokensSchema.safeParse(candidate);
	if (!parsed.success) {
		throw new SettingValueError("design_tokens_gecersiz", parsed.error.flatten());
	}
	return parsed.data as unknown as JsonLike;
}

/** `custom_css` icin boyut ve icerik siniri. */
export function validateCustomCss(value: JsonLike): JsonLike {
	if (value === null || value === undefined) return "";
	if (typeof value !== "string") {
		throw new SettingValueError("custom_css_metin_olmali");
	}
	const bytes = Buffer.byteLength(value, "utf8");
	if (bytes > CUSTOM_CSS_MAX_BYTES) {
		throw new SettingValueError("custom_css_cok_buyuk", {
			bytes,
			limit: CUSTOM_CSS_MAX_BYTES,
		});
	}
	if (/<\s*\/?\s*(script|iframe|object|embed)\b/i.test(value)) {
		throw new SettingValueError("custom_css_etiket_icermez");
	}
	if (/(javascript|vbscript)\s*:/i.test(value)) {
		throw new SettingValueError("custom_css_gecersiz_sema");
	}
	if (/@import\b/i.test(value)) {
		throw new SettingValueError("custom_css_import_yasak");
	}
	return value;
}

export const APPEARANCE_KEYS = new Set<string>([DESIGN_TOKEN_KEY, CUSTOM_CSS_KEY]);

export function validateAppearanceSettingValue(key: string, value: JsonLike): JsonLike {
	if (key === DESIGN_TOKEN_KEY) return validateDesignTokens(value);
	if (key === CUSTOM_CSS_KEY) return validateCustomCss(value);
	return value;
}
