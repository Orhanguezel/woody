import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import {
  getWoodySeoPageDefinition,
  isWoodySeoLocale,
  normalizeWoodyPageSeoConfig,
} from '@shared/shared-types/woody-seo-catalog';
import { fetchSeoPageObject } from '@/seo/serverMetadata';
import { woodyOgArtwork } from '@/lib/og/woody-og-artwork';

export const runtime = 'nodejs';
export const revalidate = 3600;

// Share language-neutral raster masters. Localized titles remain in HTML metadata.
const artworks = new Map<string, Promise<Buffer>>();
function readArtwork(file: string): Promise<Buffer> {
  let pending = artworks.get(file);
  if (!pending) {
    pending = readFile(path.join(process.cwd(), 'public/assets/woody/og', file));
    artworks.set(file, pending);
    pending.catch(() => artworks.delete(file));
  }
  return pending;
}

export async function GET(request: Request, { params }: {
  params: Promise<{ locale: string; pageKey: string }>;
}) {
  const { locale: rawLocale, pageKey } = await params;
  const locale = rawLocale.toLowerCase();
  const definition = getWoodySeoPageDefinition(pageKey);
  if (!definition || !isWoodySeoLocale(locale) || (definition.trOnly && locale !== 'tr')) {
    return new Response('Not found', { status: 404 });
  }
  const seo = normalizeWoodyPageSeoConfig(await fetchSeoPageObject(locale, pageKey), definition);
  const buffer = await readArtwork(woodyOgArtwork(pageKey, seo.og.template));
  const etag = `"${createHash('sha256').update(buffer).digest('hex')}"`;
  const headers = {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=3600, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    ETag: etag,
  };
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(new Uint8Array(buffer), { headers });
}
