import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { GUNCELLEMELER, applyOps, countOccurrences, planRow } from './woodyBlogGuncellemeleri';
import type { BlogFields, BlogGuncelleme } from './woodyBlogGuncellemeleri';

interface SnapshotRow extends BlogFields {
  blog_post_id: string;
  slug: string;
  status: string;
}

const snapshot = JSON.parse(
  readFileSync(new URL('./data/woody-blog-tr-20261219.json', import.meta.url), 'utf8'),
) as SnapshotRow[];
const bySlug = new Map(snapshot.map((r) => [r.slug, r]));

function row(slug: string): SnapshotRow {
  const r = bySlug.get(slug);
  if (!r) throw new Error(`fixture yok: ${slug}`);
  return r;
}
function update(slug: string): BlogGuncelleme {
  const u = GUNCELLEMELER.find((g) => g.slug === slug);
  if (!u) throw new Error(`güncelleme yok: ${slug}`);
  return u;
}
function nextHtml(slug: string): string {
  return planRow(row(slug), update(slug)).next.content;
}

test('her slug anlık görüntüde tüm işlemleri uygular, fırlatmaz', () => {
  expect(GUNCELLEMELER.length).toBe(new Set(GUNCELLEMELER.map((g) => g.slug)).size);
  for (const u of GUNCELLEMELER) {
    const plan = planRow(row(u.slug), u);
    expect(plan.applied.length).toBe(u.ops.length);
    expect(plan.skipped).toEqual([]);
    expect(plan.changedFields.length).toBeGreaterThan(0);
  }
  const ids = GUNCELLEMELER.flatMap((g) => g.ops.map((o) => `${g.slug}:${o.id}`));
  expect(new Set(ids).size).toBe(ids.length);
});

test('ikinci geçiş hiçbir şeyi değiştirmez', () => {
  for (const u of GUNCELLEMELER) {
    const first = planRow(row(u.slug), u);
    const second = planRow(first.next, u);
    expect(second.applied).toEqual([]);
    expect(second.skipped.length).toBe(u.ops.length);
    expect(second.changedFields).toEqual([]);
    expect(second.next).toEqual(first.next);
  }
});

test('başlık ve meta uzunluk sınırında', () => {
  for (const u of GUNCELLEMELER) {
    if (u.meta_title) expect(u.meta_title.length).toBeLessThanOrEqual(60);
    if (u.meta_description) expect(u.meta_description.length).toBeLessThanOrEqual(160);
  }
  expect(update('anaokulu-ingilizce-gunluk-plan-ornegi-2026-2027').title).toBe(
    'Anasınıfı İngilizce Yıllık Plan 2026-2027 ve Günlük Plan Örneği',
  );
  // 1.7 ve 2.7 karşı bağlantı sayfalarında meta değişmez
  for (const slug of ['anaokulu-ingilizce-ders-plani-nasil-hazirlanir', 'anaokulu-ingilizce-konulari']) {
    const plan = planRow(row(slug), update(slug));
    expect(plan.changedFields).toEqual(['content']);
  }
});

test('BRİF 1: yeni bölümler ve anahtar cümleler tam bir kez', () => {
  const html = nextHtml('anaokulu-ingilizce-gunluk-plan-ornegi-2026-2027');
  for (const s of [
    '<h2>2. dönem İngilizce planı (Şubat–Haziran): hangi temalar kalıyor?</h2>',
    '<h3>Aynı yapıda ikinci örnek: Hava ve mevsim teması, 29. hafta, 1. gün (tanıtım günü)</h3>',
    '<h2>Planı yaş grubuna uyarlamak: 3, 4, 5 ve 6 yaş farkı</h2>',
    '<h3>Anasınıfı İngilizce yıllık plan örneği nasıl kullanılır?</h3>',
    '<h3>İkinci dönemde yeni konu mu işlenir, tekrar mı?</h3>',
    'Bu yazıda anasınıfı İngilizce yıllık plan için 2026-2027 eğitim yılının 36 haftalık, 9 temalı iskeletini',
  ]) {
    expect(countOccurrences(html, s)).toBe(1);
  }
  // SSS ekleri kapanış tanıtım paragrafından önce gelir; PDF/ürün bağlantıları değişmedi
  expect(html.indexOf('İkinci dönemde yeni konu mu işlenir')).toBeLessThan(html.indexOf('<p>Bu iskeleti sınıfınızda kartlar'));
  expect(html.indexOf('Anasınıfı İngilizce yıllık plan örneği nasıl')).toBeGreaterThan(html.indexOf('<h2>Sık sorulan sorular</h2>'));
  for (const link of ['/uploads/ogretmen-kaynaklari/hayvanlar-dinle-eslestir-20261208.pdf', '/tr/store/atolye-basic-0007']) {
    expect(countOccurrences(html, link)).toBe(countOccurrences(row('anaokulu-ingilizce-gunluk-plan-ornegi-2026-2027').content, link));
  }
  // 1.7 karşı bağlantı
  const plan = nextHtml('anaokulu-ingilizce-ders-plani-nasil-hazirlanir');
  expect(
    countOccurrences(plan, '<a href="/tr/blog/anaokulu-ingilizce-gunluk-plan-ornegi-2026-2027">anasınıfı İngilizce yıllık plan ve günlük plan örneği 2026-2027</a>'),
  ).toBe(1);
});

test('BRİF 2: yeni bölümler, yeniden adlandırılan H2 ve SSS başı', () => {
  const html = nextHtml('anaokulu-ingilizce-egitim-sistemi-nedir');
  for (const s of [
    '<h2>Anaokulu İngilizce ne demek?</h2>',
    '<h2>3-6 yaşta bir ders ne kadar sürer, ne öğretilir?</h2>',
    '<h2>Eğitim sistemi, set ve müfredat arasındaki fark</h2>',
    '<h2>Ebeveyn ve okul için ilk sorular</h2>',
    '<h3>Anaokulu İngilizce ne demek?</h3>',
    '<h3>Anaokulunda İngilizce hangi yaşta başlar?</h3>',
    `<p>Başlangıç seviyesi için <a href="/tr/level-finder">Seviye Bulucu</a>'yu kullanabilirsiniz.</p>`,
  ]) {
    expect(countOccurrences(html, s)).toBe(1);
  }
  expect(html).not.toContain('<h2>Sistem ve set arasındaki fark</h2>');
  expect(html).not.toContain('2026 güncel okul öncesi İngilizce yaklaşımında anaokulu');
  expect(html.indexOf('<h2>Sıkça Sorulan Sorular</h2><h3>Anaokulu İngilizce ne demek?</h3>')).toBeGreaterThan(0);
  const konulari = nextHtml('anaokulu-ingilizce-konulari');
  expect(countOccurrences(konulari, '<a href="/tr/blog/anaokulu-ingilizce-egitim-sistemi-nedir">anaokulu İngilizce nedir</a>')).toBe(1);
});

test('BRİF 4: rol paragrafları, hub tablo bağlantıları ve yeni bölüm', () => {
  const hub = nextHtml('4-5-6-yas-ingilizce-egitimi');
  expect(countOccurrences(hub, '<h2>Hangi sayfa hangi soruya cevap veriyor?</h2>')).toBe(1);
  expect(hub.indexOf('Hangi sayfa hangi soruya')).toBeLessThan(hub.indexOf('Doğru başlangıç seviyesini nasıl seçersiniz?'));
  for (const a of ['4 yaş İngilizce etkinlikleri', '5 yaş İngilizce ders programı', '6 yaş İngilizce eğitimi']) {
    expect(hub).toContain(`<tr><td><a href="/tr/blog/`);
    expect(hub).toContain(`>${a}</a></td><td>`);
  }
  expect(hub.startsWith('<p>Bu sayfa 4, 5 ve 6 yaş gruplarını yan yana karşılaştırır')).toBe(true);

  expect(nextHtml('4-yas-ingilizce-etkinlikleri')).toContain('<p>Bu yazı yalnızca 4 yaş için sınıf ve ev etkinlikleri sunar.');
  expect(nextHtml('4-yas-ingilizce-etkinlikleri')).toContain('<p>Dört yaşta seçim ve taklit merkezdeyken, bir sonraki basamakta');
  const five = nextHtml('5-yas-ingilizce-ders-programi');
  expect(five).toContain('<p>Bu sayfa yalnızca 5 yaşın haftalık programına odaklanır');
  expect(countOccurrences(five, '/tr/blog/4-yas-ingilizce-etkinlikleri')).toBe(1);
  expect(five).toContain('>6 yaş İngilizce eğitimini</a>');
  const six = nextHtml('6-yas-ingilizce-egitimi');
  expect(six).toContain('<p>Bu rehber yalnızca 6 yaş için konuları');
  expect(six).toContain('<p>Bir önceki basamakta çocukların kısa kalıpları');
});

test('BRİF 5: 21 değişikliğin hepsi uygulanır, mevcut ifade tam bir kez bulunur', () => {
  const u = update('6-yas-ingilizce-egitimi');
  const b5 = u.ops.filter((o) => o.id.startsWith('B5-'));
  expect(b5.length).toBe(21);
  const original = row('6-yas-ingilizce-egitimi').content;
  for (const op of b5) {
    if (op.kind !== 'replace') throw new Error('B5 yalnız replace olmalı');
    expect(countOccurrences(original, op.find)).toBe(1);
  }
  const html = nextHtml('6-yas-ingilizce-egitimi');
  for (const op of b5) {
    if (op.kind !== 'replace') continue;
    expect(countOccurrences(html, op.find)).toBe(0);
    expect(countOccurrences(html, op.replace)).toBe(1);
  }
  for (const gone of ['kritik pencere', 'kanıtlanmış', 'en güvenilir tekniklerden', 'kas hafızasına']) expect(html).not.toContain(gone);
  // PDF/ürün/mağaza bağlantıları dokunulmadı
  for (const link of ['/tr/store', '/tr/preschool']) expect(countOccurrences(html, link)).toBe(countOccurrences(original, link));
});

test('bozuk çapa ya da bulunacak ifade fırlatır, sessizce atlamaz', () => {
  expect(() => applyOps('<p>a</p>', [{ id: 'x', kind: 'insertBefore', anchor: '<h2>yok</h2>', html: '<p>b</p>' }])).toThrow();
  expect(() => applyOps('<p>a</p><p>a</p>', [{ id: 'x', kind: 'insertAfter', anchor: '<p>a</p>', html: '<p>b</p>' }])).toThrow();
  expect(() => applyOps('<p>a</p>', [{ id: 'x', kind: 'replace', find: 'yok', replace: 'var' }])).toThrow();
  expect(() => applyOps('<p>a a</p>', [{ id: 'x', kind: 'replace', find: 'a', replace: 'b' }])).toThrow();
  // anlık görüntüde bozulmuş içerik tüm slug'ı başarısız kılar
  const u = update('6-yas-ingilizce-egitimi');
  const broken = { ...row('6-yas-ingilizce-egitimi'), content: row('6-yas-ingilizce-egitimi').content.replace('<h2>Evde Aileye Düşen Rol</h2>', '') };
  expect(() => planRow(broken, u)).toThrow();
});

test('eklenen etiketler dengeli', () => {
  for (const u of GUNCELLEMELER) {
    const before = row(u.slug).content;
    const after = nextHtml(u.slug);
    for (const tag of ['h2', 'h3', 'table', 'ul', 'p', 'a', 'li']) {
      const open = (s: string) => (s.match(new RegExp(`<${tag}[\\s>]`, 'g')) ?? []).length;
      const close = (s: string) => countOccurrences(s, `</${tag}>`);
      expect(open(after) - close(after)).toBe(open(before) - close(before));
    }
  }
});
