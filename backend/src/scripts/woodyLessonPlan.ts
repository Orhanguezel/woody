import { createHash } from 'node:crypto';

export const lessons = [
  {
    slug: 'okul-oncesi-ingilizce-sarkilari-12-sarki',
    digest: '0d880170b353dca2ebcf2a949f8e2a7a911aa46ed8405068d63fd48223226624',
    html: '<p><strong>Şarkı bitince oyuna devam edin.</strong> Vücudun bölümlerini çalışırken müziği durdurun ve “Touch your nose” deyin. Çocuk burnunu gösterince sırayı ona verin. Sınıfta aynı konuyu kartlarla sürdürmek için <a href="/tr/preschool" data-analytics-link-id="blog:songs_preschool">anaokulu İngilizce eğitim setini</a> inceleyebilirsiniz.</p>',
  },
  {
    slug: 'anaokulu-ingilizce-konulari',
    digest: 'be1f523f563b4c03ec0817105466753aa0c165d62c90a8572b631a8068ed1980',
    html: '<p><strong>Öğretmen için renk oyunu.</strong> Masaya kırmızı ve mavi birer kalem koyun. “Show me red” deyin. Küçük çocuk kalemi işaret edebilir. Hazır olan çocuğa kalemlerin yerini değiştirme ve arkadaşına yönerge verme sırasını bırakın. Konuyu sonraki derse taşımak için <a href="/tr/preschool" data-analytics-link-id="blog:topics_preschool">okul öncesi serisini</a> inceleyin.</p>',
  },
  {
    slug: '5-yas-ingilizce-ders-programi',
    digest: 'aaec1489c06706678d3dba0325bebcc093d30284d5176b2e58d1ce491f9df730',
    html: '<p><strong>5 yaş için örnek hafta.</strong> Pazartesi oyuncak ayıyı bir kutuya koyarken “in”, üstüne koyarken “on” deyin. Çarşamba çocuklar aynı oyunu başka bir oyuncakla yönetsin. Cuma günü hiç işaret etmeden “Put it on the box” deyin. Çocuğun sözlü yönergeyle mi, arkadaşını izleyerek mi hareket ettiğini not alın.</p>',
  },
] as const;

// Only prepare a review copy. Publication requires a fresh measurement-window check.
export function planLesson(slug: string, current: string) {
  const item = lessons.find(entry => entry.slug === slug);
  if (!item) throw new Error('Unknown article');
  if (current.includes(item.html)) return current;
  if (createHash('sha256').update(current).digest('hex') !== item.digest) throw new Error('Article changed');
  const end = current.indexOf('</p>');
  if (end < 0) throw new Error('Missing opening paragraph');
  return current.slice(0, end + 4) + item.html + current.slice(end + 4);
}


export function songChange(current: string, rollback: boolean, recent: boolean) {
  const song = lessons[0];
  const before = current.replace(song.html, '');
  if (createHash('sha256').update(before).digest('hex') !== song.digest) throw new Error('Article changed');
  const after = planLesson(song.slug, before);
  if (current !== before && current !== after) throw new Error('Unexpected placement');
  if (recent && !rollback && current === before) throw new Error('Measurement active');
  return rollback ? before : after;
}

async function releaseSong(mode: string) {
  const { DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, DB_PORT } = process.env;
  if (!DB_HOST || !DB_USER || !DB_PASSWORD || DB_NAME !== 'woody_db') throw new Error('Database mismatch');
  const mysql = await import('mysql2/promise');
  const db = await mysql.createConnection({host: DB_HOST, user: DB_USER, password: DB_PASSWORD,
    database: DB_NAME, port: Number(DB_PORT || 3306), charset: 'utf8mb4'});
  try {
    await db.beginTransaction();
    const [rows] = await db.execute<import('mysql2/promise').RowDataPacket[]>(
      `SELECT i.blog_post_id, i.content, i.updated_at > NOW() - INTERVAL 28 DAY AS recent
       FROM blog_posts_i18n i JOIN blog_posts b ON b.id=i.blog_post_id
       WHERE i.locale='tr' AND i.slug=? AND b.status='published' AND b.published_at<=NOW() FOR UPDATE`,
      [lessons[0].slug]);
    if (rows.length !== 1 || typeof rows[0]?.content !== 'string') throw new Error('Target missing');
    const row = rows[0];
    const next = songChange(row.content, mode === 'rollback', Boolean(row.recent));
    const changed = next !== row.content;
    if (changed && mode !== 'preview') {
      const [result] = await db.execute<import('mysql2/promise').ResultSetHeader>(
        "UPDATE blog_posts_i18n SET content=?,updated_at=NOW(3) WHERE blog_post_id=? AND locale='tr' AND slug=?",
        [next, row.blog_post_id, lessons[0].slug]);
      if (result.affectedRows !== 1) throw new Error('Unexpected count');
    }
    await db.commit();
    process.stdout.write(JSON.stringify({mode,changed,slug:lessons[0].slug}) + '\n');
  } catch (error) {
    await db.rollback();
    throw error;
  } finally { await db.end(); }
}

if (Reflect.get(import.meta, 'main') === true && ['preview','publish','rollback'].includes(process.env.SONG_RELEASE ?? '')) {
  await releaseSong(process.env.SONG_RELEASE!);
}
