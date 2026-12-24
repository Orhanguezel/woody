import { afterEach, expect, mock, test } from 'bun:test';

mock.module('server-only', () => ({}));
process.env.API_BASE_URL = 'http://127.0.0.1:1/api/v1';
const { loadDbBlogPost, loadDbBlogPosts } = await import('../src/components/woody/blog-db-loader.server');
const { loadDbStoreProduct, loadDbStoreProducts } = await import('../src/components/woody/store/load-store-products.server');

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const reply = (status: number, body: unknown = {}) => {
  globalThis.fetch = (async () => Response.json(body, { status })) as unknown as typeof fetch;
};

test('yalnız "kayıt yok" yanıtı null döner', async () => {
  for (const status of [404, 400]) {
    reply(status);
    expect(await loadDbBlogPost('x', 'tr')).toBeNull();
    expect(await loadDbStoreProduct('x', 'tr')).toBeNull();
  }
});

test('kota ve sunucu hatası sayfayı "yok" saydırmaz', async () => {
  for (const status of [429, 500, 503]) {
    reply(status);
    await expect(loadDbBlogPost('x', 'tr')).rejects.toThrow(String(status));
    await expect(loadDbStoreProduct('x', 'tr')).rejects.toThrow(String(status));
    await expect(loadDbBlogPosts('tr')).rejects.toThrow(String(status));
    await expect(loadDbStoreProducts('tr')).rejects.toThrow(String(status));
  }
});

test('ağ hatası da fırlatılır, geçerli kayıt okunur', async () => {
  globalThis.fetch = (async () => { throw new Error('ağ'); }) as unknown as typeof fetch;
  await expect(loadDbBlogPost('x', 'tr')).rejects.toThrow('ağ');
  reply(200, { id: '1', title: 'Yazı', slug: 'yazi' });
  expect((await loadDbBlogPost('yazi', 'tr'))?.slug).toBe('yazi');
});
