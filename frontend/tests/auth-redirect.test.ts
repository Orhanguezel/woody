import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeAuthRedirect } from '../src/lib/auth-redirect';

test('Google callback preserves a local checkout or account destination', () => {
  assert.equal(safeAuthRedirect('/tr/store/checkout?product=123', '/tr/me/orders'), '/tr/store/checkout?product=123');
  assert.equal(safeAuthRedirect(undefined, '/tr/me/orders'), '/tr/me/orders');
});

test('Google callback rejects external, protocol-relative and browser-normalized destinations', () => {
  for (const value of ['https://example.com', '//example.com', '/\\example.com', '/\n/example.com', 'javascript:alert(1)']) {
    assert.equal(safeAuthRedirect(value, '/tr/me/orders'), '/tr/me/orders');
  }
});
