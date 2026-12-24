/**
 * Tek kayıt yanıtını okur. Yalnız 404 ve 400 (geçersiz slug) "kayıt yok" demektir.
 * 429, 5xx ve ağ hatası fırlatılır: `null` dönseydi sayfa notFound() çağırır,
 * yayındaki sayfa 404 olarak önbelleğe girerdi (2026-12-24: 31 adres).
 */
export async function readApiRecord(response: Response): Promise<unknown> {
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error(`API ${response.status}: ${response.url}`);
  return response.json();
}

/** Liste yanıtını okur; hata boş liste sayılmaz. */
export async function readApiList(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`API ${response.status}: ${response.url}`);
  return response.json();
}
