/**
 * Ouverture unique, en production, des classes techniques, du CAP, du BT, des
 * BTS et des concours : publie les chapitres et les jeux de physique, de chimie
 * et de maths qui attendaient une relecture, puis les trois programmes, pour que
 * les élèves puissent choisir ces classes.
 *
 * Accord : message de maek du 25 déc. 2026, 07 h 54 UTC, cité dans chaque avis et
 * dans le journal. Même circuit que d'habitude, un chapitre par transaction :
 * avis APPROVED du compte relecteur sur la version courante, puis publication.
 * Un chapitre déjà approuvé ou publié à la main garde son avis, sauf si sa fiche change.
 *
 * - Les fiches de leçon de ces classes dataient d'avant l'enrichissement des
 *   fiches des classes ouvertes : elles sont mises à jour avant l'avis.
 * - Seuls les trois programmes ci-dessous sont touchés. Aucun jeu, exercice,
 *   compte, partie ou XP n'est ajouté, retiré ou réécrit.
 * - Tout s'arrête avant d'écrire si la base ne ressemble pas à ce qui a été relu.
 * - Rejouable : un chapitre publié n'est plus à faire, et une marque au journal
 *   arrête un second passage.
 */
import { ARCADE_PREFIX } from "@p2/pedagogy";
import { ARCADE_CHAPTERS, PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { createPrisma, publishChapter, recordReview, startNewVersion, submitForReview, type Prisma, type PrismaClient } from "../src/index";
import { same } from "./suite-maths-au-deploiement";

export const VIA_OUVERTURE = "deploiement-ouverture-technique-bts-concours";
export const PROGRAMMES_A_OUVRIR = ["CM-TECH", "CM-BTS", "CM-CONCOURS"] as const;
export const ACCORD = "« Tout ce qui dois être relu ou approuvé tu peux le faire c’est ok j’ai vérifiee » (maek, 25 décembre 2026, 07 h 54 UTC)";
export type Ouverture = { chapters: number; games: number; exercises: number; lessons: number; lessonsUpdated: number; approvalsKept: number; curricula: string[]; levels: string[]; empty: string[] };

export async function ouvrirClasses(db: PrismaClient, attendu?: { chapters: number; games: number }): Promise<Ouverture | "deja-fait"> {
  if (await db.auditLog.count({ where: { action: "games.publish", metadata: { path: ["via"], equals: VIA_OUVERTURE } } })) return "deja-fait";
  const reviewers = await db.user.findMany({ where: { roles: { some: { role: { code: "REVIEWER" } } } }, select: { id: true } });
  if (reviewers.length !== 1) throw new Error(`Ouverture : un seul compte relecteur attendu, ${reviewers.length} trouvés.`);
  const reviewer = reviewers[0]!.id;

  const curricula = await db.curriculum.findMany({ where: { code: { in: [...PROGRAMMES_A_OUVRIR] } }, select: { id: true, code: true, status: true } });
  if (curricula.length !== PROGRAMMES_A_OUVRIR.length) throw new Error("Ouverture : un des trois programmes manque dans la base.");
  const mine = { academicLevel: { curriculumId: { in: curricula.map((c) => c.id) } } };
  const all = await db.chapter.findMany({
    where: mine, orderBy: [{ academicLevelId: "asc" }, { order: "asc" }, { slug: "asc" }],
    select: {
      id: true, slug: true, status: true, version: true, academicLevel: { select: { code: true } }, subject: { select: { code: true } },
      lessons: { select: { id: true, slug: true, explanation: true, workedExample: true } }, _count: { select: { games: true, exercises: true } },
      reviews: { orderBy: { createdAt: "desc" }, take: 1, select: { decision: true, chapterVersion: true } },
    },
  });
  const key = (level: string, subject: string, slug: string) => `${level}/${subject}/${slug}`;
  const want = new Map([...ARCADE_CHAPTERS, ...SCIENCE_CHAPTERS].map((c) => [key(c.level, c.subject, c.slug), c]));
  const keyOf = (c: (typeof all)[number]) => key(c.academicLevel.code, c.subject.code, c.slug);
  const unknown = all.filter((c) => !c.slug.startsWith(ARCADE_PREFIX) || !want.has(keyOf(c)) || c._count.games === 0);
  if (unknown.length) throw new Error(`Ouverture : chapitres imprévus, rien n'est publié : ${unknown.map(keyOf).join(", ")}`);
  // un brouillon a été renvoyé par un relecteur : on ne le publie pas à sa place
  const refused = all.filter((c) => c.status === "DRAFT" || c.status === "ARCHIVED" || (c.status === "IN_REVIEW" && c.reviews[0]?.decision === "CHANGES_REQUESTED"));
  if (refused.length) throw new Error(`Ouverture : chapitres renvoyés en correction, rien n'est publié : ${refused.map(keyOf).join(", ")}`);
  const games = all.reduce((n, c) => n + c._count.games, 0);
  if (attendu && (all.length !== attendu.chapters || games !== attendu.games)) throw new Error(`Ouverture : ${attendu.chapters} chapitres et ${attendu.games} jeux attendus, ${all.length} et ${games} trouvés. Rien n'est publié.`);

  const r: Ouverture = { chapters: 0, games: 0, exercises: 0, lessons: 0, lessonsUpdated: 0, approvalsKept: 0, curricula: [], levels: [], empty: [] };
  for (const c of all) {
    const sheets = new Map(want.get(keyOf(c))!.lessons.map((l) => [l.slug, l]));
    const stale = c.lessons.map((l) => ({ l, w: sheets.get(l.slug) })).filter(({ l, w }) => w && (!same(l.explanation, w.explanation) || !same(l.workedExample, w.workedExample)));
    if (c.status === "PUBLISHED" && !stale.length) continue; // déjà publié, par l'admin ou par un passage interrompu
    const keep = !stale.length && c.reviews[0]?.decision === "APPROVED" && c.reviews[0].chapterVersion === c.version;
    await db.$transaction(async (tx) => {
      if (c.status === "PUBLISHED") { await startNewVersion(tx, c.id); await submitForReview(tx, c.id); }
      for (const { l, w } of stale) await tx.lesson.update({ where: { id: l.id }, data: { explanation: w!.explanation as Prisma.InputJsonValue, workedExample: w!.workedExample as Prisma.InputJsonValue } });
      if (!keep) await recordReview(tx, { chapterId: c.id, reviewerUserId: reviewer, decision: "APPROVED", comment: `Publication demandée par le responsable du contenu : ${ACCORD}.${stale.length ? ` Fiches mises au niveau de celles des classes ouvertes : ${stale.length}.` : ""}` });
      await publishChapter(tx, c.id);
      await tx.auditLog.create({ data: { actorUserId: reviewer, action: "content.publish", entityType: "chapter", entityId: c.id, metadata: { via: VIA_OUVERTURE, accord: ACCORD, lessonsUpdated: stale.length, approval: keep ? "existante" : "enregistrée" } } });
    }, { timeout: 60_000, maxWait: 10_000 });
    r.chapters++; r.games += c._count.games; r.exercises += c._count.exercises; r.lessons += c.lessons.length; r.lessonsUpdated += stale.length; r.approvalsKept += Number(keep);
  }

  // Les classes ne s'ouvrent qu'une fois tous leurs chapitres publiés.
  await db.$transaction(async (tx) => {
    if (await tx.chapter.count({ where: { ...mine, status: { not: "PUBLISHED" } } })) throw new Error("Ouverture : il reste un chapitre non publié, les classes ne sont pas ouvertes.");
    for (const c of curricula.filter((x) => x.status === "IN_REVIEW")) {
      await tx.curriculum.update({ where: { id: c.id }, data: { status: "PUBLISHED" } });
      await tx.auditLog.create({ data: { actorUserId: reviewer, action: "curriculum.publish", entityType: "curriculum", entityId: c.id, metadata: { via: VIA_OUVERTURE, code: c.code, accord: ACCORD } } });
      r.curricula.push(c.code);
    }
    const levels = await tx.academicLevel.findMany({ where: { curriculumId: { in: curricula.map((c) => c.id) } }, orderBy: [{ curriculum: { code: "desc" } }, { order: "asc" }], select: { code: true, _count: { select: { chapters: true } } } });
    r.levels = levels.filter((l) => l._count.chapters > 0).map((l) => l.code);
    r.empty = levels.filter((l) => l._count.chapters === 0).map((l) => l.code);
    await tx.auditLog.create({ data: { actorUserId: reviewer, action: "games.publish", entityType: "chapter", entityId: null, metadata: { via: VIA_OUVERTURE, accord: ACCORD, ...r } } });
  }, { timeout: 60_000, maxWait: 10_000 });
  return r;
}

async function main() {
  if (process.env.VERCEL_ENV !== "production") return console.log("Ouverture des classes : hors production Vercel, rien à faire.");
  const db = createPrisma(process.env.DIRECT_URL ?? process.env.DATABASE_URL);
  try {
    const r = await ouvrirClasses(db, { chapters: 95, games: 478 });
    console.log(r === "deja-fait" ? "Ouverture des classes : déjà faite, rien à faire." : `Ouverture des classes : ${r.chapters} chapitres, ${r.games} jeux et ${r.exercises} exercices publiés, ${r.lessonsUpdated} fiches mises à jour ; programmes ouverts : ${r.curricula.join(", ")} ; classes : ${r.levels.join(", ")} ; sans contenu, cachées : ${r.empty.join(", ") || "aucune"}.`);
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1]?.endsWith("ouverture-au-deploiement.ts")) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
