/**
 * 2026-12-19 · Yabancı dil blog arama sonucu metinleri ve İspanyolca başlık aksanları (Woody görevi 0c438d35).
 * Kanıt: GSC 19.11–16.12, FR/ES/IT/EN bloglarda poz ≤10 olup 0 tık alan sorgular; İspanyolca 8 başlık aksansızdı
 * ("Como se ensena ingles…"). Varsayılan dry-run; uygulama: cd backend && bun src/scripts/applyWoodyYabanciBlogMeta.ts --apply
 * Önceki değerler ../backups altına yazılır; tekrar çalıştırmada değişiklik yoksa hiçbir şey yazılmaz.
 */
import 'dotenv/config';

import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mysql from 'mysql2/promise';

export const META: Array<{ locale: string; slug: string; meta_title: string; meta_description: string }> = [
  {
    "locale": "es",
    "slug": "como-se-ensena-ingles-en-preescolar",
    "meta_title": "Cómo se enseña inglés en preescolar | Guía práctica",
    "meta_description": "Cómo se enseña inglés en preescolar: juego, canción, cuento, flashcards y rutinas de aula, con un ejemplo de clase paso a paso."
  },
  {
    "locale": "es",
    "slug": "como-preparar-un-curriculo-de-ingles-de-preescolar",
    "meta_title": "Currículo de inglés en preescolar | Plan completo",
    "meta_description": "Cómo preparar un currículo de inglés para preescolar: objetivos, flujo anual de temas, ciclo de repetición, juego, cuento, canción y evaluación."
  },
  {
    "locale": "it",
    "slug": "come-pianificare-insegnamento-inglese-4-5-6-anni",
    "meta_title": "Inglese per bambini di 4, 5 e 6 anni | Piano per età",
    "meta_description": "Come pianificare l'inglese a 4, 5 e 6 anni con gioco, storie, canzoni e domande, adattando la proposta all'attenzione e alla lingua di ogni età."
  },
  {
    "locale": "it",
    "slug": "come-si-insegna-inglese-scuola-infanzia",
    "meta_title": "Come si insegna l'inglese alla scuola dell'infanzia | Guida",
    "meta_description": "Come si insegna l'inglese alla scuola dell'infanzia: gioco, canzoni, storie, flashcard, personaggi e routine di classe, con un esempio di lezione."
  },
  {
    "locale": "fr",
    "slug": "comment-enseigner-anglais-en-maternelle",
    "meta_title": "Comment enseigner l'anglais en maternelle | Guide",
    "meta_description": "Comment enseigner l'anglais en maternelle ? Jeux, chansons, histoires, flashcards, personnages et routines de classe, avec un exemple de séance."
  },
  {
    "locale": "fr",
    "slug": "comment-preparer-programme-anglais-maternelle",
    "meta_title": "Programme d'anglais en maternelle | Plan complet",
    "meta_description": "Comment préparer un programme d'anglais en maternelle : objectifs, progression thématique annuelle, répétition, jeu, histoire, chanson et évaluation."
  },
  {
    "locale": "en",
    "slug": "english-education-for-6-year-olds",
    "meta_title": "English for 6-Year-Olds: Topics, Methods & Weekly Plan",
    "meta_description": "Which English topics suit 6-year-olds? Vocabulary themes, effective methods such as TPR and songs, and a sample weekly plan for home and class."
  }
];

export const ES_TITLES: Array<{ slug: string; title: string }> = [
  {
    "slug": "como-mantener-pequena-la-rutina-de-ingles-en-casa",
    "title": "¿Cómo mantener pequeña la rutina de inglés en casa?"
  },
  {
    "slug": "como-se-abre-de-forma-segura-el-contenido-digital-en-la-escuela",
    "title": "¿Cómo se abre de forma segura el contenido digital en la escuela?"
  },
  {
    "slug": "como-elegir-un-set-de-educacion-de-ingles-de-preescolar",
    "title": "¿Cómo elegir un set de educación de inglés de preescolar?"
  },
  {
    "slug": "como-preparar-un-plan-de-clase-de-ingles-para-preescolar",
    "title": "¿Cómo preparar un plan de clase de inglés para preescolar?"
  },
  {
    "slug": "como-debe-ser-la-educacion-de-ingles-de-3-a-6-anos",
    "title": "¿Cómo debe ser la educación de inglés de 3 a 6 años?"
  },
  {
    "slug": "como-preparar-un-curriculo-de-ingles-de-preescolar",
    "title": "¿Cómo preparar un currículo de inglés de preescolar?"
  },
  {
    "slug": "como-se-ensena-ingles-en-preescolar",
    "title": "Cómo se enseña inglés en preescolar"
  },
  {
    "slug": "como-planificar-la-educacion-de-ingles-de-4-5-y-6-anos",
    "title": "¿Cómo planificar la educación de inglés de 4, 5 y 6 años?"
  }
];

const APPLY = process.argv.includes('--apply');
type Row = mysql.RowDataPacket & { locale: string; slug: string; title: string; meta_title: string | null; meta_description: string | null };

async function main() {
  for (const key of ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME']) if (!String(process.env[key] || '').trim()) throw new Error(`Missing database environment: ${key}`);
  const db = await mysql.createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME, charset: 'utf8mb4' });
  try {
    const keys = [...META.map((m) => [m.locale, m.slug]), ...ES_TITLES.map((t) => ['es', t.slug])];
    const [rows] = await db.query<Row[]>(
      `SELECT locale, slug, title, meta_title, meta_description FROM blog_posts_i18n WHERE (locale, slug) IN (${keys.map(() => '(?,?)').join(',')})`, keys.flat());
    const find = (locale: string, slug: string) => rows.find((r) => r.locale === locale && r.slug === slug);
    const edits: Array<{ locale: string; slug: string; set: Record<string, string>; before: Record<string, unknown> }> = [];
    for (const m of META) {
      const r = find(m.locale, m.slug); if (!r) throw new Error(`kayıt yok: ${m.locale}/${m.slug}`);
      if (r.meta_title !== m.meta_title || r.meta_description !== m.meta_description)
        edits.push({ locale: m.locale, slug: m.slug, set: { meta_title: m.meta_title, meta_description: m.meta_description }, before: { meta_title: r.meta_title, meta_description: r.meta_description } });
    }
    for (const t of ES_TITLES) {
      const r = find('es', t.slug); if (!r) throw new Error(`kayıt yok: es/${t.slug}`);
      if (r.title !== t.title) {
        const existing = edits.find((e) => e.locale === 'es' && e.slug === t.slug);
        if (existing) { existing.set.title = t.title; existing.before.title = r.title; }
        else edits.push({ locale: 'es', slug: t.slug, set: { title: t.title }, before: { title: r.title } });
      }
    }
    console.log(JSON.stringify({ event: 'woody_yabanci_blog_meta', mode: APPLY ? 'apply' : 'dry-run', changes: edits.length,
      edits: edits.map((e) => ({ locale: e.locale, slug: e.slug, fields: Object.keys(e.set) })) }));
    if (!APPLY || !edits.length) return;
    const dir = resolve(process.cwd(), '../backups'); mkdirSync(dir, { recursive: true });
    const path = resolve(dir, `woody-yabanci-blog-meta-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    writeFileSync(path, JSON.stringify(edits.map(({ locale, slug, before }) => ({ locale, slug, before })), null, 2), { flag: 'wx', mode: 0o600 });
    console.log(`Backup written: ${path}`);
    await db.beginTransaction();
    try {
      for (const e of edits) {
        const cols = Object.keys(e.set);
        await db.query(`UPDATE blog_posts_i18n SET ${cols.map((c) => `${c}=?`).join(', ')}, updated_at=NOW(3) WHERE locale=? AND slug=?`,
          [...cols.map((c) => e.set[c]), e.locale, e.slug]);
      }
      await db.commit(); console.log('Applied');
    } catch (err) { await db.rollback(); throw err; }
  } finally { await db.end(); }
}

if (process.argv[1]?.endsWith('applyWoodyYabanciBlogMeta.ts')) main().catch((err) => { console.error(err); process.exit(1); });
