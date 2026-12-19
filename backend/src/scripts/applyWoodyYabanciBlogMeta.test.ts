import { expect, test } from 'bun:test';
import { ES_TITLES, META } from './applyWoodyYabanciBlogMeta';

test('yabancı blog meta uzunlukları ve İspanyolca aksanlar', () => {
  for (const m of META) {
    expect(m.meta_title.length).toBeLessThanOrEqual(60);
    expect(m.meta_description.length).toBeLessThanOrEqual(155);
  }
  for (const t of ES_TITLES) {
    expect(t.title).toMatch(/[áéíóúñ¿]/);
    expect(t.title).not.toMatch(/\b(Como|ensena|ingles|educacion|anos|curriculo|pequena)\b/);
  }
});
