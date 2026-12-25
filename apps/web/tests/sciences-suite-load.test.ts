/** Chargement unique de la suite de physique et de chimie, sur une base pareille à la production d'avant : toutes les classes ouvertes, premier envoi en ligne. */
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { PHYSIQUE_CHIMIE as SCIENCE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { freshDb, makeReviewer } from "./helpers";
import { NOTION_NAMES, SCI_QUESTS, casOf, isNewQuest, premieresOf } from "../../../packages/pedagogy/src/arcade/sciences";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedSciences } from "../../../packages/db/prisma/seed-jeux";
import { loadSuiteMaths } from "../../../packages/db/prisma/suite-maths-au-deploiement";
import { COMMENT_SCIENCES_SUITE, VIA_SCIENCES_SUITE, loadSciencesSuite } from "../../../packages/db/prisma/sciences-suite-au-deploiement";

/** Types de jeux arrivés avec la suite : les scènes de rang nouveau et les étapes des nouvelles quêtes, dans les deux langues. */
const late = [...NOTION_NAMES.flatMap((n) => casOf(n).slice(premieresOf(n))), ...Object.keys(SCI_QUESTS).filter(isNewQuest).flatMap((q) => [1, 2, 3, 4, 5].map((i) => `quete-sc-${q}-${i}`))].flatMap((n) => [`${n}.fr.v1`, `${n}.en.v1`]);
const lateSet = new Set<string>(late), isNew = { generator: { in: late } };
const added = new Set(SCIENCE_CHAPTERS.flatMap((c) => c.games.filter((g) => /-cas-\d$|-controle$/.test(g.code) || isNewQuest(g.code.split("-quete-")[1] ?? "") || g.rules.rounds.every((r) => !r.generator.startsWith("cas-") || lateSet.has(r.generator)) && g.code.endsWith("-cas")).map((g) => g.code)));
let db: PrismaClient;
beforeAll(async () => {
  db = await freshDb();
  await seedReferentiel(db); const reviewer = await makeReviewer(db);
  await seedProgrammes(db); await seedSciences(db);
  await db.game.deleteMany({ where: { code: { in: [...added] } } });
  await db.exercise.deleteMany({ where: isNew });
  await publishJeux(db, reviewer);
  await db.curriculum.updateMany({ data: { status: "PUBLISHED" } });
}, 300_000);
afterAll(() => db?.$disconnect());

it("ajoute la suite, ne change rien de ce qui est en ligne, publie tout, une seule fois", async () => {
  const read = () => db.game.findMany({ select: { id: true, code: true, name: true, rules: true, config: true, status: true, chapterId: true, createdAt: true }, orderBy: { id: "asc" } }), before = await read();
  const exercises = () => db.exercise.findMany({ where: { NOT: isNew }, select: { id: true, status: true, generator: true, difficulty: true, lessonId: true, skillId: true, version: true }, orderBy: { id: "asc" } }), e0 = await exercises();
  const lessons = () => db.lesson.findMany({ select: { id: true, explanation: true, workedExample: true, status: true }, orderBy: { id: "asc" } }), l0 = await lessons();
  const chapters = () => db.chapter.findMany({ select: { id: true, status: true, title: true, order: true }, orderBy: { id: "asc" } }), c0 = await chapters();
  expect(before.length).toBe(2615); // la production d'avant
  const r = await loadSciencesSuite(db); if (r === "deja-fait") throw new Error("chargement sauté");
  const after = await read();
  expect(r.games).toBe(added.size);
  expect(after.filter((g) => !added.has(g.code))).toEqual(before);
  expect(await exercises()).toEqual(e0); expect(await lessons()).toEqual(l0); expect(await chapters()).toEqual(c0);
  expect(await db.exercise.count({ where: isNew })).toBe(r.exercises);
  // rien en relecture après
  for (const t of [db.game, db.exercise, db.lesson, db.chapter] as { count(o: object): Promise<number> }[]) expect(await t.count({ where: { status: { not: "PUBLISHED" } } })).toBe(0);
  // sur le site, les nouveaux viennent après tous les anciens du chapitre, dans l'ordre du programme
  const live = await db.chapter.findMany({ select: { slug: true, academicLevel: { select: { code: true } }, games: { orderBy: [{ createdAt: "asc" }, { code: "asc" }], select: { code: true } } } }), shown = new Map(live.map((c) => [`${c.academicLevel.code}/${c.slug}`, c.games.map((g) => g.code)]));
  for (const c of SCIENCE_CHAPTERS) expect(shown.get(`${c.level}/${c.slug}`), c.slug).toEqual(c.games.map((g) => g.code));
  console.log(`${r.games} jeux et ${r.exercises} exercices ajoutés, ${r.chapters} chapitres republiés`);
  expect(await loadSciencesSuite(db)).toBe("deja-fait");
}, 300_000);

/** Remet la base comme avant le chargement (les versions et les avis, eux, ne reviennent jamais en arrière). */
async function undo(via = VIA_SCIENCES_SUITE) {
  await db.game.deleteMany({ where: { code: { in: [...added] } } }); await db.exercise.deleteMany({ where: isNew });
  await db.auditLog.deleteMany({ where: { action: "games.publish", metadata: { path: ["via"], equals: via } } });
}
const some = (...levels: string[]) => SCIENCE_CHAPTERS.filter((c) => levels.includes(c.level));

it("le chemin court laisse exactement le même état que le chemin ordinaire (version, avis, publication)", async () => {
  await undo();
  const only = some("SECONDE", "TERMINALE", "FORM_1", "BT"), where = { academicLevel: { code: { in: [...new Set(only.map((c) => c.level))] } } };
  const versions = async () => new Map((await db.chapter.findMany({ where, select: { id: true, version: true } })).map((c) => [c.id, c.version]));
  const state = async (v0: Map<string, number>, since: Date) => (await db.chapter.findMany({
    where, orderBy: { id: "asc" },
    select: {
      id: true, status: true, version: true, publishedAt: true, title: true, order: true, authorUserId: true,
      reviews: { where: { createdAt: { gte: since } }, select: { chapterVersion: true, decision: true, comment: true, reviewerUserId: true } },
      lessons: { orderBy: { id: "asc" }, select: { id: true, status: true } },
      exercises: { orderBy: [{ generator: "asc" }, { difficulty: "asc" }, { lessonId: "asc" }], select: { generator: true, difficulty: true, lessonId: true, skillId: true, type: true, status: true, version: true, offlineAllowed: true, statement: true, answerSpec: true, solution: true, hints: true } },
      games: { orderBy: [{ createdAt: "asc" }, { code: "asc" }], select: { code: true, name: true, status: true, mechanic: true, rules: true, config: true, bossBattle: { select: { id: true } } } },
      diagnostics: { select: { id: true, status: true } },
    },
  })).map(({ version, publishedAt, reviews, ...c }) => ({ ...c, plus: version - v0.get(c.id)!, now: publishedAt! >= since, reviews: reviews.map((r) => ({ ...r, chapterVersion: r.chapterVersion - v0.get(c.id)! })) }));
  const log = async (via: string) => { const a = await db.auditLog.findFirstOrThrow({ where: { action: "games.publish", metadata: { path: ["via"], equals: via } } }), { games, exercises, chapters, newChapters, lessonsUpdated } = a.metadata as Record<string, unknown>; return { who: a.actorUserId, type: a.entityType, entity: a.entityId, games, exercises, chapters, newChapters, lessonsUpdated }; };
  const missions = () => db.mission.findMany({ orderBy: { code: "asc" }, select: { code: true, status: true } });

  const v1 = await versions(), t1 = new Date(); await loadSciencesSuite(db, only);
  const short = await state(v1, t1), l1 = await log(VIA_SCIENCES_SUITE), m1 = await missions();
  await undo();
  const v2 = await versions(), t2 = new Date(); await loadSuiteMaths(db, "essai-chemin-ordinaire", COMMENT_SCIENCES_SUITE, false, only);
  expect(short).toEqual(await state(v2, t2)); expect(l1).toEqual(await log("essai-chemin-ordinaire")); expect(m1).toEqual(await missions());
  // un chapitre qui n'a rien reçu (les combats) n'a pas changé de version ; les autres, d'une seule
  for (const c of short) expect([c.plus, c.reviews.length], c.title).toEqual(c.games.some((g) => added.has(g.code)) ? [1, 1] : [0, 0]);
  await undo("essai-chemin-ordinaire");
}, 300_000);

it("coupé en plein chargement ou en pleine publication, il se relance sans dégât", async () => {
  await undo();
  const only = some("FORM_2", "SECONDE", "CAP", "BT", "BTS_2", "CONCOURS_BAC"), levels = new Set(only.map((c) => c.level)), mine = new Set(only.flatMap((c) => c.games.map((g) => g.code)).filter((c) => added.has(c)));
  const old = () => db.game.findMany({ where: { code: { notIn: [...added] } }, select: { id: true, code: true, rules: true, status: true, createdAt: true }, orderBy: { id: "asc" } }), g0 = await old(), e0 = await db.exercise.count(), chapters = await db.chapter.count();
  const v0 = new Map((await db.chapter.findMany({ select: { id: true, version: true } })).map((c) => [c.id, c.version]));
  /** Coupe au n-ième bloc, une fois son travail fait mais pas encore validé. */
  const cut = (n: number) => { let k = 0; return new Proxy(db, { get: (d, key) => (key !== "$transaction" ? Reflect.get(d, key) : (fn: (tx: unknown) => Promise<unknown>, o: object) => d.$transaction(async (tx) => { const r = await fn(tx); if (++k === n) throw new Error("coupure"); return r; }, o)) }); };
  const seen: number[] = [];
  for (const n of [3, levels.size + 3]) {
    await expect(loadSciencesSuite(cut(n), only)).rejects.toThrow("coupure");
    // les élèves n'ont rien perdu : tous les chapitres restent publiés, les anciens jeux aussi, et aucun chapitre n'est publié à moitié
    expect(await db.chapter.count({ where: { status: "PUBLISHED" } })).toBe(chapters); expect(await old()).toEqual(g0);
    for (const c of await db.chapter.findMany({ select: { slug: true, games: { select: { status: true, code: true } }, exercises: { where: isNew, select: { status: true } } } })) expect(new Set([...c.games.filter((g) => added.has(g.code)), ...c.exercises].map((x) => x.status)).size, c.slug).toBeLessThanOrEqual(1);
    seen.push(await db.game.count({ where: { code: { in: [...mine] }, status: "PUBLISHED" } }));
  }
  expect(seen[0]).toBe(0); expect(seen[1]).toBeGreaterThan(0); expect(seen[1]).toBeLessThan(mine.size);
  expect(await loadSciencesSuite(db, only)).not.toBe("deja-fait");
  expect(await db.game.count({ where: { code: { in: [...mine] }, status: "PUBLISHED" } })).toBe(mine.size); expect(await old()).toEqual(g0);
  for (const t of [db.game, db.exercise, db.lesson, db.chapter] as { count(o: object): Promise<number> }[]) expect(await t.count({ where: { status: { not: "PUBLISHED" } } })).toBe(0);
  const twice = await db.$queryRaw<{ n: bigint }[]>`select count(*) n from (select 1 from exercises group by chapter_id, lesson_id, generator, difficulty having count(*) > 1) x`; expect(Number(twice[0]!.n)).toBe(0);
  expect(await db.exercise.count()).toBeGreaterThan(e0);
  for (const c of await db.chapter.findMany({ select: { id: true, slug: true, version: true, games: { select: { code: true } } } })) expect(c.version - v0.get(c.id)!, c.slug).toBe(c.games.some((g) => mine.has(g.code)) ? 1 : 0);
  expect(await loadSciencesSuite(db, only)).toBe("deja-fait");
  await undo();
}, 300_000);
