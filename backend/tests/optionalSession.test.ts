import { describe, it, expect } from 'bun:test';
import { isAnonymousSessionProbe } from '../../packages/shared-backend/modules/auth/helpers/optional-session';

describe('anonymous public session probe', () => {
  it('only returns guest for an explicit probe without any credential', () => {
    expect(isAnonymousSessionProbe({ optional: '1' }, false)).toBe(true);
    for (const query of [undefined, null, {}, { optional: '0' }, { optional: true }]) {
      expect(isAnonymousSessionProbe(query, false)).toBe(false);
    }
  });
  it('preserves validation and refresh for every existing credential', () => {
    expect(isAnonymousSessionProbe({ optional: '1' }, true)).toBe(false);
  });
});
