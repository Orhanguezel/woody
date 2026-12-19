import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountDestination } from '../src/lib/account-routes';

test('legacy account and order destinations use the single panel', () => {
  for (const path of ['/tr/orders', '/tr/me/orders', '/tr/profile', '/orders', undefined]) {
    assert.equal(accountDestination(path, 'tr'), '/tr/me');
  }
  assert.equal(accountDestination('/de/orders?from=mail', 'de'), '/de/me?from=mail');
});
test('checkout and account sections are preserved but external redirects are rejected', () => {
  assert.equal(accountDestination('/tr/store/checkout?product=1', 'tr'), '/tr/store/checkout?product=1');
  assert.equal(accountDestination('/tr/me/settings', 'tr'), '/tr/me/settings');
  assert.equal(accountDestination('//evil.test', 'tr'), '/tr/me');
});
