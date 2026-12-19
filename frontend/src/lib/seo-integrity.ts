/** Preserve source dates; never invent a publication or a later modification. */
export function articleDates(published?: string, modified?: string) {
  const publishedTime = published ? Date.parse(published) : NaN;
  const modifiedTime = modified ? Date.parse(modified) : NaN;
  const datePublished = Number.isFinite(publishedTime) ? published : undefined;
  const dateModified = datePublished && Number.isFinite(modifiedTime) && modifiedTime >= publishedTime
    ? modified : undefined;
  return { datePublished, dateModified };
}

/** E.g. "Topic | Brand | Brand Blog" → "Topic | Brand Blog". */
export function collapseRepeatedTitleSuffix(title: string): string {
  const parts = title.split('|').map((part) => part.trim());
  while (parts.length > 2) {
    const previous = parts[parts.length - 2].toLocaleLowerCase();
    const last = parts[parts.length - 1].toLocaleLowerCase();
    if (!previous || (last !== previous && !last.startsWith(`${previous} `))) break;
    parts.splice(parts.length - 2, 1);
  }
  return parts.join(' | ');
}
