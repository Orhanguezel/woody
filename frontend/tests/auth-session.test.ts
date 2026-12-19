import { test } from 'node:test';
import assert from 'node:assert/strict';
import { persistAuthSession, tokenStore } from '../src/integrations/rtk/token';

test('session is persisted before the mutation result returns', () => {
  const values = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  } } });
  try {
    const session = { access_token: 'synthetic-token', user: { id: 'test-user' } };
    assert.equal(persistAuthSession(session), session);
    assert.equal(tokenStore.get(), 'synthetic-token');
    assert.equal(values.get('user'), JSON.stringify(session.user));
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
