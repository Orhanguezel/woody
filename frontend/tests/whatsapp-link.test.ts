import { expect, test } from 'bun:test';

import { whatsappHref } from '../src/lib/contact-details';
import { buildWhatsAppHref, buildWhatsAppWebHref } from '../src/lib/whatsapp';

test('yerel yazılan numara ülke koduyla bağlanır', () => {
  for (const raw of ['0533 157 03 73', '533 157 03 73', '+90 533 157 03 73', '905331570373']) {
    expect(whatsappHref(raw)).toBe('https://wa.me/905331570373');
    expect(buildWhatsAppHref(raw)).toBe('https://wa.me/905331570373');
    expect(buildWhatsAppWebHref(raw)).toBe('https://web.whatsapp.com/send?phone=905331570373');
  }
});
