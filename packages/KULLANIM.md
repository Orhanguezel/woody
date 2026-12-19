# @shared/shared-backend — Kullanim Rehberi

## Hizli Baslangiç

```bash
# 1. Root'tan bun install (workspace linkleri kurulur)
cd tarim-dijital-ekosistem
bun install

# 2. shared-backend declaration dosyalarini olustur
bun run build:shared

# 3. Proje backend'ine gec ve calistir
cd projects/<proje>/backend
bun run dev
```

## Yeni Proje Ekleme (Sifirdan)

### Adim 1: Proje iskeletini olustur

```bash
mkdir -p projects/<proje-adi>/backend/src/{modules,db,core,plugins,types}
cd projects/<proje-adi>/backend
bun init
```

### Adim 2: package.json'a workspace dependency ekle

```json
{
  "name": "<proje-adi>-backend",
  "dependencies": {
    "@shared/shared-backend": "workspace:*",
    "@shared/shared-types": "workspace:*",
    "fastify": "^5",
    "drizzle-orm": "^0.44.0",
    "mysql2": "^3.15.0",
    "zod": "^3.23.0"
  }
}
```

### Adim 3: Root package.json'a workspace olarak ekle

```json
{
  "workspaces": [
    "packages/shared-backend",
    "packages/shared-types",
    "packages/shared-config",
    "projects/<proje-adi>/backend"
  ]
}
```

Sonra root'tan `bun install` calistir.

### Adim 4: tsconfig.json olustur

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "outDir": "dist",
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@shared/shared-backend/*": ["../../../packages/shared-backend/dist/*"],
      "@shared/shared-types": ["../../../packages/shared-types/index.ts"],
      "@shared/shared-types/*": ["../../../packages/shared-types/*"]
    },
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": [
    "src/**/*.ts",
    "src/**/*.d.ts",
    "../../../packages/shared-backend/dist/types.d.ts"
  ],
  "exclude": ["node_modules", "dist"]
}
```

### Adim 5: Ortak modulleri re-export ile bagla

Her ortak modul icin `src/modules/<modul>/index.ts` olustur:

```typescript
// src/modules/auth/index.ts
export * from '@shared/shared-backend/modules/auth';
```

Alt dosyalara da erisim gerekiyorsa (schema, router vs):

```typescript
// src/modules/auth/schema.ts
export * from '@shared/shared-backend/modules/auth/schema';
```

### Adim 6: Proje-spesifik modulleri yaz

```typescript
// src/modules/prices/schema.ts — PROJEYE OZEL, tam kod burada
import { mysqlTable, int, varchar, decimal, timestamp } from 'drizzle-orm/mysql-core';

export const prices = mysqlTable('prices', {
  id: int('id').autoincrement().primaryKey(),
  productName: varchar('product_name', { length: 255 }).notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  market: varchar('market', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
});
```

### Adim 7: routes.ts'de ortak + ozel modulleri birlikte kaydet

```typescript
// src/routes.ts
import type { FastifyInstance } from 'fastify';

// Ortak moduller — @shared'dan geliyor
import { registerAuth } from '@/modules/auth';
import { registerStorage } from '@/modules/storage';
import { registerAudit } from '@/modules/audit';
import { registerContact } from '@/modules/contact';

// Proje-spesifik moduller — src/modules/ icinde
import { registerPrices } from './modules/prices/router';

export async function registerAllRoutes(app: FastifyInstance) {
  await app.register(registerAuth, { prefix: '/api' });
  await app.register(registerStorage, { prefix: '/api' });
  await app.register(registerAudit, { prefix: '/api' });
  await app.register(registerContact, { prefix: '/api' });
  await app.register(registerPrices, { prefix: '/api' });
}
```

## Mevcut Projeyi (Bereketfide/VistaSeed) Gecirme

### Strateji: kademeli, guvenli

```
1. tsconfig.json'a @shared/ path alias ekle
2. package.json'a @shared/shared-backend: "workspace:*" ekle
3. Root'tan bun install
4. bun run build:shared
5. Ortak modul dizinlerini tek satirlik re-export'a donustur
   (once 1 modul, test et, sonra digerlerini)
6. Alt dosya import'lari icin de re-export dosyalari olustur
7. typecheck -> 0 hata oldugunu dogrula
```

### Kural: Sprint basina en fazla 3 modul

Canli projelerde toplu degisiklik yapma. Her sprint'te 2-3 modul gecir, test et, deploy et.

## Gunluk Calisma Akisi

```bash
# Sabah — packages degisti mi kontrol et
bun run build:shared

# Proje gelistirme
cd projects/<proje>/backend
bun run dev

# Typecheck
bun run typecheck    # veya: npx tsc --noEmit
```

## packages/shared-backend Degisikligi Yaptiginda

```bash
# 1. packages icinde degisiklik yap
# 2. packages icinde typecheck
bun run check:shared

# 3. Declaration dosyalarini guncelle
bun run build:shared

# 4. Kullanan projelerde typecheck
cd projects/vistaseed/backend && npx tsc --noEmit
cd projects/bereketfide/backend && npx tsc --noEmit
```

## Ortak 22 Modul Listesi

| Modul | Import | Ne Yapar |
|-------|--------|----------|
| `_shared` | `@shared/shared-backend/modules/_shared` | Barrel: tum ortak util'ler |
| `auth` | `@shared/shared-backend/modules/auth` | JWT, RBAC, session |
| `products` | `@shared/shared-backend/modules/products` | Urun katalogu |
| `categories` | `@shared/shared-backend/modules/categories` | Kategori yonetimi |
| `subcategories` | `@shared/shared-backend/modules/subcategories` | Alt kategoriler |
| `gallery` | `@shared/shared-backend/modules/gallery` | Gorsel galeri |
| `library` | `@shared/shared-backend/modules/library` | Dijital kaynak |
| `references` | `@shared/shared-backend/modules/references` | Referanslar |
| `storage` | `@shared/shared-backend/modules/storage` | Dosya yukleme |
| `customPages` | `@shared/shared-backend/modules/customPages` | CMS sayfalari |
| `siteSettings` | `@shared/shared-backend/modules/siteSettings` | Site ayarlari |
| `contact` | `@shared/shared-backend/modules/contact` | Iletisim formu |
| `newsletter` | `@shared/shared-backend/modules/newsletter` | Abone yonetimi |
| `emailTemplates` | `@shared/shared-backend/modules/emailTemplates` | Email sablonlari |
| `notifications` | `@shared/shared-backend/modules/notifications` | Bildirimler |
| `telegram` | `@shared/shared-backend/modules/telegram` | Bot entegrasyonu |
| `theme` | `@shared/shared-backend/modules/theme` | UI tema |
| `audit` | `@shared/shared-backend/modules/audit` | Audit log |
| `ai` | `@shared/shared-backend/modules/ai` | AI icerik |
| `mail` | `@shared/shared-backend/modules/mail` | Email gonderim |
| `userRoles` | `@shared/shared-backend/modules/userRoles` | Rol yonetimi |
| `profiles` | `@shared/shared-backend/modules/profiles` | Kullanici profilleri |
| `health` | `@shared/shared-backend/modules/health` | Health check |

## Ortak Tipler

```typescript
import type { EcosystemProduct, EcosystemUser, Locale, Platform } from '@shared/shared-types';
```

## Monorepo: tek `packages/` (coklu proje)

Tum projeler (`projects/vistaseed`, `projects/bereketfide`, ileride digerleri) **yalnizca** ekosistem kokundeki `packages/` dizinini kullanir.

- **Yerel:** `tarim-dijital-ekosistem/packages/{shared-backend,shared-types,shared-config,shared-ui}`
- **Proje icinde** `projects/<ad>/packages` **olusturmayin**; kod tekrari ve drift olur.
- Her proje `package.json` workspace listesinde ortak paketleri `../../packages/...` ile referanslar ( `projects/<proje>` icinden ).
- `tsconfig` path mapping: `backend/`, `frontend/`, `admin_panel/` icinden `@shared/*` -> `../../../packages/...`
- **VPS:** ortak kod tek kopya: `/var/www/packages` (projelerde `projects/<ad>/packages` yok).

## Kurallar

- Hard kod YASAK
- Kod tekrari YASAK
- 2+ projede kullanilan modul -> packages/'a tasinir
- Tek projeye ozel modul -> projenin src/modules/ icinde kalir
- `@/modules/_shared` barrel uzerinden import, alt dosyaya direkt erisim yok
- Dosya 200 satiri gecmez
- Gereksiz yorum yok

---

## Logo / Favicon / OG Image — Otomatik Kirpma (ZORUNLU)

**Sorun:** Kullanicilar logo PNG/JPG'lerini kendi icinde beyaz veya seffaf
padding ile yukluyor. Her yeni sitede header "sisik" gorunuyor, CSS ile
kovalamak saatler yiyor.

**Cozum:** Ekosistem genelinde **upload sirasinda sharp.trim() otomatik
calisir**. Her yeni proje bunu kullanmak ZORUNDA — CSS hack'i yerine
backend'de bir kez kirp, her yerde duzgun goster.

### Backend tarafi (zaten aktif)

`@shared/shared-backend/modules/storage` kullaniyorsan **hic bir sey
yapmana gerek yok**. `uploadToBucket` handler'i otomatik olarak logo,
favicon, apple-touch, brand, og-image, mark, symbol pattern'ine uyan
dosyalari kirpar.

Kendi storage handler'in varsa:

```typescript
import { maybeTrimUploadBuffer } from '@shared/shared-backend/modules/_shared';

const rawBuf = await file.toBuffer();
const buf = await maybeTrimUploadBuffer(rawBuf, mime, filename);
// buf artik kirpilmis, trim-pattern disindaki dosyalar degismedi
```

### Frontend tarafi (zorunlu sinif)

Her proje `globals.css`'inde:

```css
@import '@shared/shared-config/brand-logo';
```

HTML'de logo kullanimi:

```html
<a class="eco-brand" href="/">
  <img src="/logo.png" alt="TarimIKlim" class="eco-brand-logo" />
</a>
```

Varyantlar:
- `eco-brand-logo` → default header (44px)
- `eco-brand-logo--md` → 64px (genis header)
- `eco-brand-logo--lg` → 96px (hero)
- `eco-brand-logo--footer` → 140px

**Kesin kural:** Kendi `.brand-logo` CSS'ini yazma, `@shared/shared-config/brand-logo`
import et. Boyut farki gerekirse varyantlari kullan, CSS'i proje icinde
override etme.

### Eski (kirpilmamis) logolari geri donuk kirpma

Yeni sistem once yuklenen logolar kirpilmamis olabilir. Tek seferlik
batch script:

```bash
# dry-run ile once bak
bun run packages/shared-backend/scripts/trim-existing-logos.ts \
  /var/www/<proje>/backend/uploads --dry-run

# onayliysa uygula (dosyalar yerine yazilir)
bun run packages/shared-backend/scripts/trim-existing-logos.ts \
  /var/www/<proje>/backend/uploads
```

### Yeni proje checklist

- [ ] Backend `@shared/shared-backend/modules/storage` kullaniyor mu? Evet → hazir.
- [ ] Kendi upload handler'in varsa `maybeTrimUploadBuffer` cagiriyor mu?
- [ ] Frontend `globals.css`'e `@import '@shared/shared-config/brand-logo';` ekli mi?
- [ ] Logolar `<img class="eco-brand-logo">` ile mi render ediliyor?
- [ ] Deploy sonrasi eski yuklenmis logolar varsa `trim-existing-logos.ts`
      dry-run ile dogrulandi ve uygulandi mi?

Bu 5 madde tamamlanmadan yeni site canliya cikmamali.
