import { describe, expect, it } from 'bun:test';

import { selectActivityIdentity } from './identity';

describe('activity identity attribution', () => {
  it('prefers authenticated user ID and excludes shared network IPs', () => {
    expect(selectActivityIdentity('user-1', 2, ['192.0.2.1'])).toEqual({
      clause: 'user_id = ?', params: ['user-1'],
    });
  });

  it('uses order IP only when no authenticated identity exists', () => {
    expect(selectActivityIdentity('user-1', 0, ['192.0.2.1', '192.0.2.2'])).toEqual({
      clause: 'ip IN (?,?)', params: ['192.0.2.1', '192.0.2.2'],
    });
  });
});
