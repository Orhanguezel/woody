// Herkese acik site_settings uclarindan SIR sizmasini engeller.
//
// NEDEN VAR (2026-09-08 olayi): GET /site_settings kimlik dogrulamasi olmadan
// TUM ayarlari donduruyordu. Canli bir sitede google_ads_client_id,
// google_ads_client_secret ve google_ads_refresh_token internete acikti.
// Bu ucu birlikte reklam hesabina TAM ERISIM demektir — para harcanabilir,
// kampanya degistirilebilir, veri disari cikarilabilir.
//
// TASARIM: fail-closed. Sir gibi GORUNEN anahtar gizlenir. Yanlislikla gizlenen
// mesru bir ayar sitede hemen fark edilir ve geri alinir; sizan bir kimlik
// bilgisi geri alinamaz.

/**
 * Sir DESENLERI. Anahtar adinda bunlardan biri gecerse herkese acik uclarda
 * gorunmez.
 */
const SECRET_PATTERNS: RegExp[] = [
  /secret/i,
  /password/i,
  /passwd/i,
  /credential/i,
  /private/i,
  /\bsalt\b/i,
  /_salt/i,
  /api_?key/i,
  /access_?token/i,
  /refresh_?token/i,
  /client_id/i,
  /client_secret/i,
  /webhook_?url/i,
];

/**
 * Desene TAKILAN ama gercekte herkese acik olmasi GEREKEN anahtarlar.
 *
 * design_tokens bunun tipik ornegi: adinda "token" gecer ama tema
 * degiskenleridir ve gizlenirse sitenin gorunumu bozulur. Bu listeye bir sey
 * eklerken "bu deger ele gecerse ne yapilabilir?" sorusu sorulmalidir.
 */
const PUBLIC_ALLOWLIST = new Set<string>([
  'design_tokens',
]);

/** Anahtar herkese acik uclarda gosterilebilir mi? */
export function isPublicSafeSettingKey(key: unknown): boolean {
  const name = String(key ?? '').trim();
  if (!name) return false;
  if (PUBLIC_ALLOWLIST.has(name)) return true;
  return !SECRET_PATTERNS.some((pattern) => pattern.test(name));
}

/** Liste uclarinda kullanilir: sir tasiyan kayitlari eler. */
export function filterPublicSafeSettings<T extends { key?: unknown }>(rows: T[]): T[] {
  return rows.filter((row) => isPublicSafeSettingKey(row?.key));
}
