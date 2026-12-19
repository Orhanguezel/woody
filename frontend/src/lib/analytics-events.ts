// Dönüşüm sayılmayan huni olayları (form görüntüleme/başlama, Seviye Bulucu). Kişisel veri taşımaz.
// gtag yüklenmemişse ads-conversion ile aynı kuyruğa girer; AnalyticsScripts boşaltır.
// Rıza: gtag onay moduna tabidir, bu modül ayrıca çerez yazmaz.
export type FunnelEvent = 'form_view' | 'form_start' | 'level_finder_start' | 'level_finder_complete';

export function reportFunnelEvent(name: FunnelEvent, params: Record<string, string> = {}): void {
  if (typeof window === 'undefined') return;
  const payload = { page_path: window.location.pathname, ...params };
  const gtag = window.gtag;
  if (typeof gtag !== 'function') {
    window.__pendingAnalyticsEvents = window.__pendingAnalyticsEvents || [];
    window.__pendingAnalyticsEvents.push([name, payload]);
    return;
  }
  try {
    gtag('event', name, payload);
  } catch {
    // Analytics opsiyonel — sayfa akışını bozmaz.
  }
}
