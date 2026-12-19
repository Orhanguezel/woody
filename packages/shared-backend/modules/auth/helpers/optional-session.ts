/** Guest probes must never bypass validation of an access or refresh credential. */
export function isAnonymousSessionProbe(query: unknown, hasCredentials: boolean): boolean {
  return !hasCredentials && typeof query === 'object' && query !== null
    && 'optional' in query && query.optional === '1';
}
