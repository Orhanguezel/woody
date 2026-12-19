/** Ortak IP'yi girisli kullanicinin kesin etkinligi gibi eslestirmeyin. */
export function selectActivityIdentity(userId: string, authenticatedRows: number, ips: string[]) {
  if (authenticatedRows > 0) return { clause: 'user_id = ?', params: [userId] };
  return { clause: `ip IN (${ips.map(() => '?').join(',')})`, params: ips };
}
