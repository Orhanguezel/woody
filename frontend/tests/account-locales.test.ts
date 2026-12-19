import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localizePath, stripLocalePrefix, normLocaleTag } from '../src/integrations/shared/local';
import { ACCOUNT_UI_ROWS } from '../src/i18n/accountUi';
import { STATIC_UI, tUi } from '../src/i18n/staticUi';
import { WOODY_SEO_LOCALES } from '@shared/shared-types/woody-seo-catalog';
import { switchLocale } from '../src/i18n/switchLocale';

test('short application routes are not mistaken for language prefixes', () => {
  for (const locale of WOODY_SEO_LOCALES) {
    for (const route of ['/me', '/me/settings', '/login', '/register', '/faq', '/api']) {
      assert.equal(localizePath(locale, route), `/${locale}${route}`);
      assert.equal(localizePath(locale, `/tr${route}`), `/${locale}${route}`);
    }
    assert.equal(localizePath(locale, '/me?tab=orders#details'), `/${locale}/me?tab=orders#details`);
  }
  assert.equal(stripLocalePrefix('/me'), '/me');
  assert.equal(stripLocalePrefix('/de/me', ['tr', 'de']), '/me');
  assert.equal(normLocaleTag('pt'), 'pt-br');
  assert.equal(localizePath('pt-br', '/pt/me'), '/pt-br/me');
});

test('all account strings have all ten translations and preserve placeholders', () => {
  assert.equal(new Set(ACCOUNT_UI_ROWS.map(row => row[0])).size, ACCOUNT_UI_ROWS.length);
  for (const row of ACCOUNT_UI_ROWS) {
    assert.equal(row.length, WOODY_SEO_LOCALES.length);
    for (const locale of WOODY_SEO_LOCALES) {
      const value = STATIC_UI[row[0]][locale];
      assert.ok(value?.trim(), `${row[0]}: missing ${locale}`);
      assert.equal(tUi(locale, row[0]), value);
      if (row[0].includes('{count}')) assert.ok(value.includes('{count}'));
    }
  }
});

test('changing language preserves the account return destination in the new language', async () => {
  let target = '';
  await switchLocale({ push: (url) => { target = url; } }, '/tr/login?next=%2Ftr%2Fme%2Flibrary', 'de', ['tr', 'de']);
  assert.equal(target, '/de/login?next=%2Fde%2Fme%2Flibrary');
});
