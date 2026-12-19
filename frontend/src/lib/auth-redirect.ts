/** Keep authentication callbacks on the current site. */
export function safeAuthRedirect(value: string | undefined, fallback: string): string {
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f]/.test(value)) return fallback;
  return value;
}
