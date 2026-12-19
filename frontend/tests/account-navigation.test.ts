import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACCOUNT_ITEMS, isAccountPathActive } from '../src/components/woody/account/account-navigation';

test('the default orders tab is not active for other account sections', () => {
  assert.equal(isAccountPathActive('/tr/me', 'tr', '/me'), true);
  assert.equal(isAccountPathActive('/tr/me/settings', 'tr', '/me'), false);
  assert.equal(ACCOUNT_ITEMS.filter((item) => item.label === 'Siparişlerim').length, 1);
  assert.equal(ACCOUNT_ITEMS[0].path, '/me');
});
test('nested content belongs to library; locale and segment boundaries are respected', () => {
  assert.equal(isAccountPathActive('/tr/me/contents/123', 'tr', '/me/library'), true);
  assert.equal(isAccountPathActive('/de/me/orders', 'tr', '/me/orders'), false);
  assert.equal(isAccountPathActive('/tr/me/orders-other', 'tr', '/me/orders'), false);
  assert.equal(new Set(ACCOUNT_ITEMS.map((item) => item.path)).size, ACCOUNT_ITEMS.length);
});
