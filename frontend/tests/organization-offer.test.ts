import { expect, test } from 'bun:test';
import { educationIdentity, localBusiness, orderAvailability } from '../src/seo/jsonld.js';

test('kurumun kimliği sayfaya göre değişmez ve doğrulanmamış üst kuruluş eklenmez', () => {
  const org = educationIdentity('https://example.org', 'Example', '/logo.svg');
  expect(org['@id']).toBe('https://example.org/#org');
  expect(org.logo).toBe('https://example.org/logo.svg');
  expect(org).not.toHaveProperty('parentOrganization');
  const contact = localBusiness({ name: 'Example', url: 'https://example.org/contact', description: 'Contact' });
  expect(contact['@type']).toBe('LocalBusiness');
  expect(contact).not.toHaveProperty('geo');
});

test('stok yalnız biliniyorsa ve minimum sipariş karşılanıyorsa var', () => {
  expect(orderAvailability(undefined, 1)).toEqual({});
  expect(orderAvailability(NaN, 1)).toEqual({});
  expect(orderAvailability(2, 3)).toEqual({ availability: 'https://schema.org/OutOfStock' });
  expect(orderAvailability(3, 3)).toEqual({ availability: 'https://schema.org/InStock' });
});
