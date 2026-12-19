import { afterEach, describe, expect, it } from 'bun:test';
import { reportFunnelEvent } from '../src/lib/analytics-events';

type W = { location: { pathname: string }; gtag?: (...a: unknown[]) => void; __pendingAnalyticsEvents?: unknown[] };
const g = globalThis as unknown as { window?: W };
afterEach(() => { delete g.window; });

describe('huni olayları', () => {
  it('gtag yokken kuyruğa alınır, kişisel veri taşımaz', () => {
    g.window = { location: { pathname: '/tr/preschool' } };
    reportFunnelEvent('form_view', { form_type: 'quote', source: 'preschool' });
    expect(g.window.__pendingAnalyticsEvents).toEqual([['form_view', { page_path: '/tr/preschool', form_type: 'quote', source: 'preschool' }]]);
  });
  it('gtag varsa doğrudan gönderilir', () => {
    const calls: unknown[][] = [];
    g.window = { location: { pathname: '/tr/level-finder' }, gtag: (...a) => { calls.push(a); } };
    reportFunnelEvent('level_finder_complete', { locale: 'tr', level: 'junior' });
    expect(calls).toEqual([['event', 'level_finder_complete', { page_path: '/tr/level-finder', locale: 'tr', level: 'junior' }]]);
  });
});
