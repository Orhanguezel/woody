type Source = { title: string; url: string; date: string; approved: true };

export function publicSources(profile: unknown): Source[] {
  if (!profile || typeof profile !== 'object' || !('sources' in profile) || !Array.isArray(profile.sources)) return [];
  const sources = new Map<string, Source>();
  for (const row of profile.sources) {
    if (!row || row.approved !== true || typeof row.title !== 'string' || !row.title.trim() ||
        typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
        typeof row.url !== 'string' || !URL.canParse(row.url)) continue;
    const url = new URL(row.url);
    const date = new Date(row.date);
    if (url.protocol !== 'https:' || url.username || url.password || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== row.date) continue;
    sources.set(url.href, { title: row.title.trim(), url: url.href, date: row.date, approved: true });
  }
  return [...sources.values()];
}
