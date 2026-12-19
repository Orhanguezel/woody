import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// injectEndpoints has side effects: the hook barrel eagerly registers every API.
// Keep the shared public shell on the endpoint modules it actually uses.
const shellFiles = [
  'i18n/LangBoot.tsx', 'i18n/activeLocales.ts', 'i18n/locale.ts',
  'i18n/ui.ts', 'i18n/uiDb.ts', 'layout/SiteLogo.tsx',
  'layout/banner/CookieConsentBanner.tsx', 'layout/footer/Footer.tsx',
  'layout/header/HeaderClient.tsx', 'layout/header/HeaderOffcanvas.tsx',
  'features/analytics/useAnalyticsSettings.ts', 'features/auth/auth.store.ts',
  'components/woody/WhatsAppFloatingButton.tsx',
];

test('public shell imports only the API endpoints it needs', () => {
  for (const file of shellFiles) {
    const source = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
    assert.ok(!source.includes("from '@/integrations/rtk/hooks'"), file);
  }
});

test('closed account menu is not mounted in the initial public shell', () => {
  const source = readFileSync(new URL('../src/layout/header/HeaderClient.tsx', import.meta.url), 'utf8');
  assert.match(source, /dynamic\(loadOffcanvas/);
  assert.match(source, /open \? <HeaderOffcanvas/);
  assert.doesNotMatch(source, /import HeaderOffcanvas from/);
});
