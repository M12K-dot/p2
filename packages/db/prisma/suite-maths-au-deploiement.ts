/**
 * Chargement unique, en production, de la suite des maths (déc. 2026) : jeux des
 * leçons restantes (198/198), classes de concours (fermées) et fiches de leçon
 * enrichies. Ne fait rien hors production Vercel, ni si le chargement est déjà
 * fait (marque dans le journal). Fait le 25 déc. 2026 par le build Vercel (96 jeux,
 * 351 fiches mises à jour), puis retiré du build.
 *
 * - Rien n'est retiré ni réécrit côté jeux : seed-jeux n'ajoute que ce qui manque.
 * - Seules les classes déjà ouvertes reçoivent des contenus publiés ; les classes
 *   fermées (technique, concours) restent en relecture.
 * - Une fiche de leçon publiée qui a changé est mise à jour dans une nouvelle
 *   version du chapitre (nouvelle version, relecture, avis du relecteur,
 *   publication), dans une transaction ; ses exercices, jeux et la progression
 *   des élèves ne bougent pas.
 * - « Équations du second degré », les comptes, les parties et l'XP ne sont pas touchés.
 */
import { createPrisma, publishChapter, recordReview, startNewVersion, submitForReview, type PrismaClient, type Prisma } from "../src/index";
import { ARCADE_PREFIX, type ArcadeChapter } from "@p2/pedagogy";
import { ARCADE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { seedJeux } from "./seed-jeux";

export const VIA = "deploiement-suite-maths";
/** Comparaison indépendante de l'ordre des clés (jsonb les range à sa façon). */
const canon = (x: unknown): unknown => (Array.isArray(x) ? x.map(canon) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, canon(v)])) : x);
export const same = (a: unknown, b: unknown) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

export async function loadSuiteMaths(db: PrismaClient, via = VIA, comment = "Jeux des leçons restantes et fiches de leçon enrichies", updateLessons = true, only?: readonly ArcadeChapter[]): Promise<{ games: number; exercises: number; chapters: number; newChapters: number; lessonsUpdated: number; levels: string[] } | "deja-fait"> {
  const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
  if (reviewers.length !== 1) throw new Error(`Jeux : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
  const reviewer = reviewers[0]!.id;
  if (await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: via } } })) return "deja-fait";
  const open = [...new Set((await db.chapter.findMany({ where: { slug: { startsWith: ARCADE_PREFIX }, status: "PUBLISHED" }, select: { academicLevel: { select: { code: true } } } })).map((c) => c.academicLevel.code))].sort();
  const before = new Set((await db.chapter.findMany({ where: { slug: { startsWith: ARCADE_PREFIX } }, select: { id: true } })).map((c) => c.id));
  const s = await seedJeux(db, only ? { chapters: only } : {});
  const inOpen = { slug: only ? { in: [...new Set(only.map((c) => c.slug))] } : { startsWith: ARCADE_PREFIX }, academicLevel: { code: { in: open } } };

  // fiches de leçon attendues, par classe, chapitre et leçon
  const want = new Map((only ?? ARCADE_CHAPTERS).flatMap((c) => c.lessons.map((l) => [`${c.level}/${c.slug}/${l.slug}`, l] as const)));
  const published = await db.chapter.findMany({
    where: { ...inOpen, status: "PUBLISHED" },
    select: { id: true, slug: true, academicLevel: { select: { code: true } }, lessons: { select: { id: true, slug: true, explanation: true, workedExample: true } }, games: { where: { status: "IN_REVIEW" }, select: { id: true } }, exercises: { where: { status: "IN_REVIEW" }, select: { id: true } } },
  });
  let lessonsUpdated = 0, chapters = 0;
  for (const c of published) {
    const stale = !updateLessons ? [] : c.lessons.map((l) => ({ l, w: want.get(`${c.academicLevel.code}/${c.slug}/${l.slug}`) })).filter(({ l, w }) => w && (!same(l.explanation, w.explanation) || !same(l.workedExample, w.workedExample)));
    const pendingNew = await db.lesson.count({ where: { chapterId: c.id, status: "IN_REVIEW" } });
    if (!stale.length && !c.games.length && !c.exercises.length && !pendingNew) continue;
    await db.$transaction(async (tx) => {
      await startNewVersion(tx, c.id);
      for (const { l, w } of stale) await tx.lesson.update({ where: { id: l.id }, data: { explanation: w!.explanation as Prisma.InputJsonValue, workedExample: w!.workedExample as Prisma.InputJsonValue } });
      await submitForReview(tx, c.id);
      await recordReview(tx, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED", comment });
      await publishChapter(tx, c.id);
    }, { timeout: 60_000, maxWait: 10_000 });
    lessonsUpdated += stale.length; chapters++;
  }
  const fresh = (await db.chapter.findMany({ where: { ...inOpen, status: "IN_REVIEW" }, select: { id: true }, orderBy: [{ academicLevelId: "asc" }, { order: "asc" }] })).filter((c) => !before.has(c.id));
  for (const c of fresh) {
    await db.$transaction(async (tx) => {
      await recordReview(tx, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED", comment: "Nouveau chapitre de jeux" });
      await publishChapter(tx, c.id);
    });
  }
  await db.auditLog.create({ data: { actorUserId: reviewer, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via, games: s.games, exercises: s.exercises, chapters, newChapters: fresh.length, lessonsUpdated, levels: open } } });
  return { games: s.games, exercises: s.exercises, chapters, newChapters: fresh.length, lessonsUpdated, levels: open };
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Suite des maths : hors production Vercel, rien à charger.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await loadSuiteMaths(db);
    console.log(r === "deja-fait" ? "Suite des maths : déjà chargée, rien à faire." : `Suite des maths : ${r.games} jeux et ${r.exercises} exercices chargés, ${r.chapters} chapitres republiés, ${r.newChapters} chapitres neufs, ${r.lessonsUpdated} fiches mises à jour.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("suite-maths-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
