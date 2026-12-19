import { extractHtmlFromAny } from '@/integrations/shared/common';

export type LegalRecord = {
  is_published?: boolean | number;
  title?: string;
  meta_title?: string;
  meta_description?: string;
  summary?: string;
  content?: unknown;
  content_html?: string;
};

/** Empty drafts and published placeholders cannot become indexable legal pages. */
export function selectPublishedLegalRecord(payload: unknown): LegalRecord | null {
  if (!Array.isArray(payload)) return null;
  return payload.find((row): row is LegalRecord =>
    Boolean(
      row &&
      typeof row === 'object' &&
      (row as LegalRecord).is_published &&
      extractHtmlFromAny(row).trim(),
    ),
  ) ?? null;
}
